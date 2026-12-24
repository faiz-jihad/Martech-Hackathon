use laravel::inertia::{self, Page, props};
use serde_json::json;

use crate::actions::recovery::compute_priority;
use crate::models::{Applicant, RecoveryCase, RecoveryIntervention};

#[laravel::auth::page(home)]
pub async fn show() -> laravel::Result<Page> {
    let applicants = Applicant::query().get().await?;
    let cases = RecoveryCase::query()
        .with(RecoveryCase::applicant)
        .order_by(RecoveryCase::id.desc())
        .get()
        .await?;
    let interventions = RecoveryIntervention::query()
        .order_by(RecoveryIntervention::id.desc())
        .get()
        .await?;

    let need_help = cases
        .iter()
        .filter(|c| {
            matches!(
                c.recovery_status.as_str(),
                "pending_recovery" | "ai_assistance" | "monitoring"
            )
        })
        .count();
    let need_staff = cases
        .iter()
        .filter(|c| {
            matches!(
                c.recovery_status.as_str(),
                "human_handoff" | "assigned" | "in_progress"
            )
        })
        .count();
    let resolved_cases = cases
        .iter()
        .filter(|c| matches!(c.recovery_status.as_str(), "resolved" | "closed"))
        .count();
    let completed_after_help = applicants
        .iter()
        .filter(|a| matches!(a.onboarding_status.as_str(), "completed" | "activated"))
        .filter(|a| cases.iter().any(|c| c.applicant_id == a.id))
        .count();

    let mut priority_cases: Vec<_> = cases
        .iter()
        .filter(|c| !matches!(c.recovery_status.as_str(), "resolved" | "closed"))
        .map(|c| {
            let latest_iv = interventions
                .iter()
                .find(|i| i.recovery_case_id == Some(c.id))
                .or_else(|| interventions.iter().find(|i| i.applicant_id == c.applicant_id));
            let iv_count = interventions
                .iter()
                .filter(|i| i.recovery_case_id == Some(c.id))
                .count();
            let applicant = applicants.iter().find(|a| a.id == c.applicant_id);
            let masked_id = applicant
                .map(|a| {
                    let ch = a
                        .full_name
                        .trim()
                        .chars()
                        .next()
                        .map(|c| format!("{c}***"))
                        .unwrap_or_else(|| "***".to_string());
                    format!("{} ({ch})", a.applicant_code)
                })
                .unwrap_or_else(|| format!("USR-{}", c.applicant_id));
            let stage_label = match applicant
                .map(|a| a.current_stage.as_str())
                .unwrap_or(&c.issue_category)
            {
                "registration" => "Pendaftaran Awal",
                "document_upload" | "document" => "Unggah KTP",
                "ekyc" => "Verifikasi Wajah",
                "risk_profile" => "Profil Risiko",
                "npwp" => "NPWP",
                "verification" => "Sedang Diverifikasi",
                _ => "Pendaftaran",
            };
            let issue_label = match c.issue_category.as_str() {
                "ekyc" => "Verifikasi wajah terkendala",
                "document" => "Foto KTP kurang jelas",
                "risk_profile" => "Bingung profil risiko",
                "npwp" => "Persyaratan NPWP",
                _ => "Kendala pendaftaran",
            };
            let prio = compute_priority(c);
            let (priority_rank, priority_label, priority_reason, effective_tier) =
                (prio.rank, prio.label, prio.reason, prio.tier);
            let prev_help_summary = if let Some(iv) = latest_iv {
                let resp = if iv.user_responded {
                    "sudah dibalas"
                } else {
                    "belum dibalas"
                };
                format!("{}x {} • {resp}", iv_count.max(1), iv.strategy_label)
            } else {
                "Belum ada bantuan terkirim".to_string()
            };
            let next_action_label = match c.recommended_action.as_deref() {
                Some("proactive_human_handoff") => "Ambil alih & hubungi langsung",
                Some("guided_alternative_recovery") => "Kirim panduan alternatif",
                Some("guided_step_recovery") => "Kirim panduan sederhana",
                Some("light_education") => "Beri penjelasan singkat netral",
                Some("respect_stop_no_contact") => "Jangan kirim pesan (STOP)",
                Some("wait_quietly") => "Pantau sementara",
                _ => "Tinjau percakapan",
            };
            let status_label = match c.recovery_status.as_str() {
                "human_handoff" | "assigned" | "in_progress" => "Perlu Petugas",
                "ai_assistance" => "Sedang Dibantu",
                _ => "Perlu Bantuan",
            };

            (
                priority_rank,
                json!({
                    "id": c.id,
                    "applicant_id": c.applicant_id,
                    "masked_id": masked_id,
                    "stage_label": stage_label,
                    "issue_label": issue_label,
                    "priority_label": priority_label,
                    "priority_reason": priority_reason,
                    "risk_tier": effective_tier,
                    "prev_help_summary": prev_help_summary,
                    "next_action_label": next_action_label,
                    "status_label": status_label,
                }),
            )
        })
        .collect();

    priority_cases.sort_by_key(|(rank, _)| *rank);
    let top_cases: Vec<_> = priority_cases.into_iter().take(6).map(|(_, v)| v).collect();

    // Executive visuals (all strictly derived from database rows — zero fake data).
    let total_applicants = applicants.len();
    let data_entered = applicants
        .iter()
        .filter(|a| a.current_stage != "registration" && a.onboarding_status != "not_started")
        .count();
    let identity_stage = applicants
        .iter()
        .filter(|a| {
            matches!(
                a.current_stage.as_str(),
                "document_upload" | "ekyc" | "verification" | "completed" | "activated"
            )
        })
        .count();
    let completed_total = applicants
        .iter()
        .filter(|a| matches!(a.onboarding_status.as_str(), "completed" | "activated"))
        .count();
    let activated_total = applicants
        .iter()
        .filter(|a| a.onboarding_status == "activated")
        .count();

    let funnel = json!([
        { "label": "Mulai Pendaftaran", "count": total_applicants },
        { "label": "Pengisian Data", "count": data_entered },
        { "label": "Verifikasi Identitas", "count": identity_stage },
        { "label": "Onboarding Selesai", "count": completed_total },
        { "label": "Akun Aktif", "count": activated_total },
    ]);

    let by_issue: Vec<_> = [
        ("ekyc", "Verifikasi Wajah"),
        ("document", "Unggah KTP"),
        ("risk_profile", "Profil Risiko"),
        ("npwp", "NPWP"),
        ("registration", "Registrasi"),
    ]
    .iter()
    .map(|(k, label)| {
        let count = cases.iter().filter(|c| c.issue_category == *k).count();
        json!({ "category": k, "label": label, "count": count })
    })
    .filter(|row| row["count"].as_u64().unwrap_or(0) > 0)
    .collect();

    let by_priority = json!([
        {
            "label": "Tinggi",
            "count": cases.iter().filter(|c| c.risk_tier == "high" || c.recovery_status == "human_handoff" || c.failed_attempts >= 2).count(),
            "color": "#dc2626"
        },
        {
            "label": "Sedang",
            "count": cases.iter().filter(|c| c.risk_tier == "medium" && c.recovery_status != "human_handoff" && c.failed_attempts < 2).count(),
            "color": "#d97706"
        },
        {
            "label": "Rendah",
            "count": cases.iter().filter(|c| c.risk_tier == "low" && c.recovery_status != "human_handoff" && c.failed_attempts < 2).count(),
            "color": "#64748b"
        },
    ]);

    let mut trend_map: std::collections::BTreeMap<String, (usize, usize)> =
        std::collections::BTreeMap::new();
    for c in &cases {
        let day = c.created_at.to_string().chars().take(10).collect::<String>();
        trend_map.entry(day).or_insert((0, 0)).0 += 1;
        if let Some(r) = c.resolved_at {
            let rday = r.to_string().chars().take(10).collect::<String>();
            trend_map.entry(rday).or_insert((0, 0)).1 += 1;
        }
    }
    let trend: Vec<_> = trend_map
        .into_iter()
        .map(|(date, (opened, resolved))| json!({ "date": date, "opened": opened, "resolved": resolved }))
        .collect();

    Ok(inertia::render(
        "Dashboard",
        props! {
            kpis => json!({
                "totalApplicants": total_applicants,
                "needHelp": need_help,
                "needStaff": need_staff,
                "resolvedCases": resolved_cases,
                "completedTotal": completed_total,
                "completedAfterHelp": completed_after_help,
                "activatedTotal": activated_total,
            }),
            priorityCases => top_cases,
            funnel => funnel,
            byIssue => by_issue,
            byPriority => by_priority,
            trend => trend,
        },
    ))
}
