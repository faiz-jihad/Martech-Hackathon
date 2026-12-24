use std::collections::HashMap;

use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use serde_json::json;

use crate::actions::recovery::friendly_strategy_label;
use crate::models::{
    AuditLog, ClarityTestResult, ClarityTestRun, ExperimentAssignment, KnowledgeArticle,
    KnowledgeGap, Message, RecoveryCase, RecoveryIntervention, User,
};

#[laravel::input]
#[validate(authenticated)]
pub struct ApproveGapInput {
    #[validate(required, max_length(200))]
    pub title: String,
    #[validate(required)]
    pub content: String,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    if !user.is_admin() {
        return Err(laravel::abort(403));
    }

    let cases = RecoveryCase::query().get().await?;
    let interventions = RecoveryIntervention::query()
        .order_by(RecoveryIntervention::id.desc())
        .get()
        .await?;
    let users = User::query().get().await?;
    let messages = Message::query().get().await?;
    let gaps = KnowledgeGap::query()
        .order_by(KnowledgeGap::occurrences.desc())
        .get()
        .await?;
    let latest_run = ClarityTestRun::query()
        .order_by(ClarityTestRun::id.desc())
        .first()
        .await?;
    let clarity_results = if let Some(ref run) = latest_run {
        ClarityTestResult::query()
            .filter(ClarityTestResult::clarity_test_run_id.eq(run.id))
            .get()
            .await?
    } else {
        vec![]
    };
    let exp_assignments = ExperimentAssignment::query().get().await?;

    // 1. Friction Root Cause Intelligence (correlational — never claims proven causality).
    let mut rc_map: HashMap<String, (usize, usize)> = HashMap::new();
    for c in &cases {
        let key = c
            .friction_tag
            .clone()
            .unwrap_or_else(|| c.issue_category.clone());
        let entry = rc_map.entry(key).or_insert((0, 0));
        entry.0 += 1;
        if matches!(
            c.recovery_status.as_str(),
            "human_handoff" | "assigned" | "in_progress"
        ) {
            entry.1 += 1;
        }
    }
    let total_cases = cases.len().max(1);
    let mut friction_root_causes: Vec<_> = rc_map
        .into_iter()
        .map(|(tag, (count, handoffs))| {
            let recommendation = match tag.as_str() {
                "selfie_lighting" => "Perjelas instruksi pencahayaan di halaman kamera SimInvest.",
                "ktp_blur_or_crop" => "Tambahkan bingkai pemandu sudut KTP & validasi blur lokal.",
                "risk_term_confusion" => "Sederhanakan glosarium istilah risiko (tetap netral).",
                "npwp_missing_or_unclear" => "Perbarui panduan NPWP resmi & tautan bantuan pajak.",
                "consent_missing" => "Tinjau ulang titik opt-in WhatsApp agar transparan.",
                _ => "Pantau tren mingguan sebelum mengubah alur.",
            };
            json!({
                "tag": tag,
                "count": count,
                "sharePct": ((count as f64 / total_cases as f64) * 1000.0).round() / 10.0,
                "handoffs": handoffs,
                "recommendation": recommendation,
            })
        })
        .collect();
    friction_root_causes.sort_by(|a, b| {
        b["count"]
            .as_u64()
            .unwrap_or(0)
            .cmp(&a["count"].as_u64().unwrap_or(0))
    });

    // 2. Recovery Memory (what worked vs what failed — guides anti-repeat orchestration).
    let mut mem_map: HashMap<String, (usize, usize, usize)> = HashMap::new();
    for iv in &interventions {
        let entry = mem_map.entry(iv.strategy_code.clone()).or_insert((0, 0, 0));
        entry.0 += 1;
        if matches!(iv.outcome.as_str(), "resumed" | "completed") {
            entry.1 += 1;
        } else if matches!(iv.outcome.as_str(), "opted_out" | "escalated_handoff") {
            entry.2 += 1;
        }
    }
    let recovery_memory: Vec<_> = mem_map
        .into_iter()
        .map(|(code, (total, succeeded, failed))| {
            let success_rate = if total > 0 {
                (succeeded as f64 / total as f64) * 100.0
            } else {
                0.0
            };
            json!({
                "code": code,
                "label": friendly_strategy_label(&code),
                "total": total,
                "succeeded": succeeded,
                "failed": failed,
                "successRate": (success_rate * 10.0).round() / 10.0,
            })
        })
        .collect();

    // 3. CS Workload Intelligence (recommendations only — NO silent auto-assignment).
    let unassigned_urgent = cases
        .iter()
        .filter(|c| {
            c.assigned_to.is_none()
                && matches!(c.recovery_status.as_str(), "human_handoff" | "pending_recovery")
        })
        .count();
    let cs_workload: Vec<_> = users
        .iter()
        .filter(|u| u.role != "admin")
        .map(|u| {
            let my_open: Vec<_> = cases
                .iter()
                .filter(|c| {
                    c.assigned_to == Some(u.id)
                        && !matches!(c.recovery_status.as_str(), "resolved" | "closed")
                })
                .collect();
            let complexity_score: i32 = my_open
                .iter()
                .map(|c| {
                    let tier_w = if c.risk_tier == "high" { 3 } else if c.risk_tier == "medium" { 2 } else { 1 };
                    tier_w + c.failed_attempts.min(3)
                })
                .sum();
            let status_hint = if complexity_score >= 12 {
                "Beban Tinggi — tahan penugasan baru"
            } else if complexity_score >= 6 {
                "Seimbang"
            } else {
                "Tersedia untuk eskalasi baru"
            };
            json!({
                "id": u.id,
                "name": u.name,
                "activeCases": my_open.len(),
                "complexityScore": complexity_score,
                "statusHint": status_hint,
            })
        })
        .collect();

    // 4. Communication Effectiveness Intelligence (real Clarity run + category breakdown).
    let mut cat_clarity: HashMap<String, (usize, f64)> = HashMap::new();
    for r in &clarity_results {
        let e = cat_clarity.entry(r.category.clone()).or_insert((0, 0.0));
        e.0 += 1;
        e.1 += (r.readability_score + r.clarity_score + r.naturalness_score + r.actionability_score) as f64 / 4.0;
    }
    let clarity_by_category: Vec<_> = cat_clarity
        .into_iter()
        .map(|(category, (n, sum))| {
            json!({
                "category": category,
                "count": n,
                "avgScore": ((sum / n.max(1) as f64) * 100.0).round() / 100.0,
            })
        })
        .collect();

    let avg_clarity = if !clarity_results.is_empty() {
        let sum: f64 = clarity_results
            .iter()
            .map(|r| r.clarity_score as f64)
            .sum();
        ((sum / clarity_results.len() as f64) * 100.0).round() / 100.0
    } else {
        0.0
    };

    // 5. Recovery Cost Intelligence (actual component counts ONLY — zero fabricated prices!).
    let outbound_messages = messages
        .iter()
        .filter(|m| matches!(m.sender_type.as_str(), "ai" | "agent" | "system"))
        .count();
    let total_handoffs = cases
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

    Ok(inertia::render(
        "Intelligence/Index",
        props! {
            frictionRootCauses => friction_root_causes,
            recoveryMemory => recovery_memory,
            csWorkload => json!({
                "staff": cs_workload,
                "unassignedUrgent": unassigned_urgent,
                "note": "Rekomendasi distribusi saja — tidak melakukan penugasan otomatis tanpa kontrol petugas.",
            }),
            communicationEffectiveness => json!({
                "hasClarityRun": latest_run.is_some(),
                "evaluatedCount": clarity_results.len(),
                "avgClarity": avg_clarity,
                "byCategory": clarity_by_category,
            }),
            costComponents => json!({
                "totalCases": cases.len(),
                "resolvedCases": resolved_cases,
                "outboundMessages": outbound_messages,
                "totalHandoffs": total_handoffs,
                "experimentAssignments": exp_assignments.len(),
                "pricingStatus": "Tarif aktual perusahaan belum tersedia — masukkan asumsi manual.",
            }),
            knowledgeGaps => gaps,
        },
    ))
}

pub async fn approve_gap(
    Authenticated(user): Authenticated<User>,
    mut knowledge_gap: KnowledgeGap,
    Valid(input): Valid<ApproveGapInput>,
) -> laravel::Result<Redirect> {
    if !user.is_admin() {
        return Err(laravel::abort(403));
    }

    let article = create!(KnowledgeArticle {
        title: input.title.trim(),
        category: &knowledge_gap.category,
        content: input.content.trim(),
        verification_status: "approved",
        verified_by: Some(user.id),
    })
    .await?;

    update!(knowledge_gap {
        status: "approved",
        published_article_id: Some(article.id),
    })
    .await?;

    create!(AuditLog {
        actor_id: Some(user.id),
        action: "knowledge_gap.approved_to_kb",
        entity_type: "knowledge_gaps",
        entity_id: Some(knowledge_gap.id),
        metadata: json!({ "article_id": article.id }),
    })
    .await?;

    Ok(Redirect::back().with(
        "success",
        format!("Knowledge gap disetujui dan diterbitkan ke Knowledge Base: '{}'.", article.title),
    ))
}

pub async fn dismiss_gap(
    Authenticated(user): Authenticated<User>,
    mut knowledge_gap: KnowledgeGap,
) -> laravel::Result<Redirect> {
    if !user.is_admin() {
        return Err(laravel::abort(403));
    }

    update!(knowledge_gap {
        status: "dismissed",
    })
    .await?;

    Ok(Redirect::back().with("info", "Pertanyaan ditandai diabaikan."))
}

