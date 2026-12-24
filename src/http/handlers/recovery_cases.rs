use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use crate::actions::recovery::{build_copilot_brief, compute_priority};
use crate::models::{
    Applicant, AuditLog, Conversation, Message, RecoveryCase, RecoveryIntervention, User,
};

const ALLOWED_RECOVERY_STATUSES: &[&str] = &[
    "monitoring",
    "pending_recovery",
    "ai_assistance",
    "human_handoff",
    "assigned",
    "in_progress",
    "resolved",
    "closed",
];

#[laravel::query]
pub struct RecoveryFilters {
    pub status: Option<String>,
    pub category: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateRecoveryCaseInput {
    #[validate(required)]
    pub recovery_status: String,
    pub handoff_reason: Option<String>,
}

pub async fn index(Query(filters): Query<RecoveryFilters>) -> laravel::Result<Page> {
    let mut query = RecoveryCase::query()
        .with(RecoveryCase::applicant)
        .order_by(RecoveryCase::id.desc());

    if let Some(status) = filters.status.as_deref().filter(|s| !s.is_empty()) {
        query = query.filter(RecoveryCase::recovery_status.eq(status));
    }
    if let Some(category) = filters.category.as_deref().filter(|s| !s.is_empty()) {
        query = query.filter(RecoveryCase::issue_category.eq(category));
    }

    let cases = query.get().await?;
    let applicants = Applicant::query().get().await?;
    let interventions = RecoveryIntervention::query()
        .order_by(RecoveryIntervention::id.desc())
        .get()
        .await?;

    let mut rows: Vec<_> = cases
        .into_iter()
        .map(|c| {
            let applicant = applicants.iter().find(|a| a.id == c.applicant_id);
            let latest_iv = interventions
                .iter()
                .find(|i| i.recovery_case_id == Some(c.id))
                .or_else(|| interventions.iter().find(|i| i.applicant_id == c.applicant_id));
            let case_iv_count = interventions
                .iter()
                .filter(|i| i.recovery_case_id == Some(c.id))
                .count();
            let prio = compute_priority(&c);
            let (priority_rank, priority_label, priority_reason, effective_tier) =
                (prio.rank, prio.label, prio.reason, prio.tier);
            let masked_id = applicant
                .map(|a| mask_applicant_id(&a.applicant_code, &a.full_name))
                .unwrap_or_else(|| format!("USR-{}", c.applicant_id));
            let stage_label = friendly_stage_label(
                applicant
                    .map(|a| a.current_stage.as_str())
                    .unwrap_or(&c.issue_category),
            );
            let prev_help_summary = if let Some(iv) = latest_iv {
                let response_note = if iv.user_responded {
                    "sudah dibalas"
                } else {
                    "belum dibalas"
                };
                format!("{}x {} • {}", case_iv_count.max(1), iv.strategy_label, response_note)
            } else {
                "Belum ada bantuan terkirim".to_string()
            };
            let kanban_status = if applicant
                .is_some_and(|a| a.consent_status == "revoked")
                || latest_iv.is_some_and(|i| i.outcome == "opted_out")
            {
                "Opted Out"
            } else if matches!(c.recovery_status.as_str(), "resolved" | "closed") {
                "Completed"
            } else if matches!(
                c.recovery_status.as_str(),
                "human_handoff" | "assigned" | "in_progress"
            ) {
                "Escalated"
            } else if latest_iv.is_some_and(|i| i.user_resumed_onboarding) {
                "Resumed"
            } else if latest_iv.is_some_and(|i| i.user_responded) {
                "Responded"
            } else if c.recovery_status == "monitoring" {
                "Monitoring"
            } else {
                "New"
            };
            (
                priority_rank,
                json!({
                    "id": c.id,
                    "applicant_id": c.applicant_id,
                    "masked_id": masked_id,
                    "stage_label": stage_label,
                    "issue_category": c.issue_category,
                    "issue_label": friendly_issue_label(&c.issue_category),
                    "priority_label": priority_label,
                    "priority_reason": priority_reason,
                    "risk_tier": effective_tier,
                    "recovery_status": c.recovery_status,
                    "kanban_status": kanban_status,
                    "status_label": friendly_status_label(&c.recovery_status),
                    "prev_help_summary": prev_help_summary,
                    "next_action_label": friendly_next_action(c.recommended_action.as_deref()),
                    "updated_at": c.updated_at,
                }),
            )
        })
        .collect();

    rows.sort_by_key(|(rank, _)| *rank);
    let ordered_rows: Vec<_> = rows.into_iter().map(|(_, v)| v).collect();

    let status_palette = [
        ("New", "#f59e0b"),
        ("Monitoring", "#64748b"),
        ("Responded", "#3b82f6"),
        ("Resumed", "#0ea5e9"),
        ("Escalated", "#ea580c"),
        ("Completed", "#16a34a"),
        ("Opted Out", "#dc2626"),
    ];
    let status_distribution: Vec<_> = status_palette
        .iter()
        .map(|(st, color)| {
            let count = ordered_rows
                .iter()
                .filter(|r| r["kanban_status"].as_str() == Some(*st))
                .count();
            json!({ "status": st, "count": count, "color": color })
        })
        .collect();

    let issue_distribution: Vec<_> = [
        ("ekyc", "Verifikasi Wajah"),
        ("document", "Unggah KTP"),
        ("risk_profile", "Profil Risiko"),
        ("npwp", "NPWP"),
        ("registration", "Registrasi"),
    ]
    .iter()
    .map(|(cat, label)| {
        let count = ordered_rows
            .iter()
            .filter(|r| r["issue_category"].as_str() == Some(*cat))
            .count();
        json!({ "category": cat, "label": label, "count": count })
    })
    .collect();

    Ok(inertia::render(
        "RecoveryCases/Index",
        props! {
            cases => ordered_rows,
            statusDistribution => status_distribution,
            issueDistribution => issue_distribution,
            filters => json!({
                "status": filters.status.unwrap_or_default(),
                "category": filters.category.unwrap_or_default(),
            }),
        },
    ))
}

fn mask_applicant_id(code: &str, full_name: &str) -> String {
    let initial = full_name
        .split_whitespace()
        .next()
        .map(|p| {
            let mut chars = p.chars();
            match chars.next() {
                Some(ch) => format!("{ch}***"),
                None => "***".to_string(),
            }
        })
        .unwrap_or_else(|| "***".to_string());
    format!("{code} ({initial})")
}

fn friendly_stage_label(stage: &str) -> &'static str {
    match stage {
        "registration" => "Pendaftaran Awal",
        "document_upload" | "document" => "Unggah KTP",
        "ekyc" => "Verifikasi Wajah",
        "risk_profile" => "Profil Risiko",
        "npwp" => "NPWP",
        "verification" => "Sedang Diverifikasi",
        "completed" => "Selesai",
        "activated" => "Akun Aktif",
        _ => "Pendaftaran",
    }
}

fn friendly_issue_label(category: &str) -> &'static str {
    match category {
        "ekyc" => "Verifikasi wajah terkendala",
        "document" => "Foto KTP kurang jelas",
        "risk_profile" => "Bingung profil risiko",
        "npwp" => "Persyaratan NPWP",
        "registration" => "Tahap awal pendaftaran",
        _ => "Kendala pendaftaran",
    }
}

fn friendly_status_label(status: &str) -> &'static str {
    match status {
        "human_handoff" | "assigned" | "in_progress" => "Perlu Petugas",
        "ai_assistance" => "Sedang Dibantu",
        "resolved" | "closed" => "Selesai",
        _ => "Perlu Bantuan",
    }
}

fn friendly_next_action(action: Option<&str>) -> &'static str {
    match action {
        Some("proactive_human_handoff") => "Ambil alih & hubungi langsung",
        Some("guided_alternative_recovery") => "Kirim panduan alternatif",
        Some("guided_step_recovery") => "Kirim panduan sederhana",
        Some("light_education") => "Beri penjelasan singkat netral",
        Some("respect_stop_no_contact") => "Jangan kirim pesan (STOP)",
        Some("wait_quietly") => "Pantau sementara",
        _ => "Tinjau percakapan",
    }
}

pub async fn show(
    Authenticated(user): Authenticated<User>,
    recovery_case: RecoveryCase,
) -> laravel::Result<Page> {
    let applicant = Applicant::find(recovery_case.applicant_id).await?;
    let conv = Conversation::query()
        .filter(Conversation::applicant_id.eq(recovery_case.applicant_id))
        .order_by(Conversation::id.desc())
        .first()
        .await?;

    let messages = if let Some(c) = conv {
        Message::query()
            .filter(Message::conversation_id.eq(c.id))
            .order_by(Message::id.asc())
            .get()
            .await?
    } else {
        vec![]
    };

    let interventions = RecoveryIntervention::query()
        .filter(RecoveryIntervention::recovery_case_id.eq(recovery_case.id))
        .order_by(RecoveryIntervention::id.desc())
        .get()
        .await?;

    let copilot_brief = applicant
        .as_ref()
        .map(|a| build_copilot_brief(a, &recovery_case, &interventions, &messages));

    Ok(inertia::render(
        "RecoveryCases/Show",
        props! {
            recoveryCase => recovery_case,
            applicant => applicant,
            messages => messages,
            interventions => interventions,
            copilotBrief => copilot_brief,
            isAdmin => user.is_admin(),
        },
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut recovery_case: RecoveryCase,
    Valid(input): Valid<UpdateRecoveryCaseInput>,
) -> laravel::Result<Redirect> {
    if !ALLOWED_RECOVERY_STATUSES.contains(&input.recovery_status.as_str()) {
        invalid!(recovery_status => "Status recovery case tidak valid.");
    }

    let resolved_at = if matches!(input.recovery_status.as_str(), "resolved" | "closed") {
        Some(laravel::now().timestamp())
    } else {
        recovery_case.resolved_at
    };

    let assigned_to = if matches!(input.recovery_status.as_str(), "assigned" | "in_progress") {
        Some(user.id)
    } else {
        recovery_case.assigned_to
    };

    update!(recovery_case {
        recovery_status: &input.recovery_status,
        handoff_reason: input.handoff_reason.clone(),
        assigned_to: assigned_to,
        resolved_at: resolved_at,
    })
    .await?;

    if let Some(mut latest_iv) = RecoveryIntervention::query()
        .filter(RecoveryIntervention::recovery_case_id.eq(recovery_case.id))
        .order_by(RecoveryIntervention::id.desc())
        .first()
        .await?
    {
        if matches!(input.recovery_status.as_str(), "resolved" | "closed") {
            update!(latest_iv {
                outcome: "completed",
                resolved_at: resolved_at,
            })
            .await?;
        } else if matches!(
            input.recovery_status.as_str(),
            "human_handoff" | "assigned" | "in_progress"
        ) && latest_iv.outcome != "completed"
        {
            update!(latest_iv {
                handoff_required: true,
                outcome: "escalated_handoff",
            })
            .await?;
        }
    }

    if input.recovery_status == "ai_assistance"
        && let Some(mut conv) = Conversation::query()
            .filter(Conversation::applicant_id.eq(recovery_case.applicant_id))
            .order_by(Conversation::id.desc())
            .first()
            .await?
    {
        update!(conv {
            conversation_status: "active",
        })
        .await?;
    }

    create!(AuditLog {
        actor_id: Some(user.id),
        action: "recovery_case.status_updated",
        entity_type: "recovery_cases",
        entity_id: Some(recovery_case.id),
        metadata: json!({ "status": input.recovery_status }),
    })
    .await?;

    Ok(Redirect::back().with("success", "Status recovery case berhasil diperbarui."))
}

