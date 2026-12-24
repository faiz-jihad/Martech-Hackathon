use std::collections::HashMap;

use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use serde_json::json;

use crate::actions::recovery::friendly_strategy_label;
use crate::models::{
    Applicant, Message, RecoveryCase, RecoveryExperiment, RecoveryIntervention, User,
};

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    if !user.is_admin() {
        return Err(laravel::abort(403));
    }

    let applicants = Applicant::query().get().await?;
    let cases = RecoveryCase::query().get().await?;
    let interventions = RecoveryIntervention::query().get().await?;
    let messages = Message::query().get().await?;
    let users = User::query().get().await?;
    let experiments = RecoveryExperiment::query().get().await?;

    let total_started = applicants.len();
    let total_completed = applicants
        .iter()
        .filter(|a| matches!(a.onboarding_status.as_str(), "completed" | "activated"))
        .count();
    let total_activated = applicants
        .iter()
        .filter(|a| a.onboarding_status == "activated")
        .count();

    let total_cases = cases.len();
    let resolved_cases = cases
        .iter()
        .filter(|c| matches!(c.recovery_status.as_str(), "resolved" | "closed"))
        .count();
    let handoff_cases = cases
        .iter()
        .filter(|c| {
            matches!(
                c.recovery_status.as_str(),
                "human_handoff" | "assigned" | "in_progress"
            )
        })
        .count();
    let ai_only_resolved = cases
        .iter()
        .filter(|c| {
            matches!(c.recovery_status.as_str(), "resolved" | "closed") && c.assigned_to.is_none()
        })
        .count();

    let resolution_hrs: Vec<f64> = cases
        .iter()
        .filter_map(|c| {
            c.resolved_at.map(|r| {
                (r.as_second() - c.created_at.as_second()).max(0) as f64 / 3600.0
            })
        })
        .collect();
    let avg_resolution_hours = if resolution_hrs.is_empty() {
        None
    } else {
        Some(
            ((resolution_hrs.iter().sum::<f64>() / resolution_hrs.len() as f64) * 10.0).round()
                / 10.0,
        )
    };

    // Funnel (explicitly distinct completed vs activated).
    let funnel = json!([
        { "label": "Pendaftaran Dimulai", "count": total_started },
        { "label": "Hambatan Terdeteksi", "count": cases.iter().map(|c| c.applicant_id).collect::<std::collections::HashSet<_>>().len() },
        { "label": "Intervensi Dikirim", "count": interventions.iter().filter(|i| !matches!(i.outcome.as_str(), "blocked_consent" | "monitoring")).map(|i| i.applicant_id).collect::<std::collections::HashSet<_>>().len() },
        { "label": "Pengguna Merespons", "count": interventions.iter().filter(|i| i.user_responded).map(|i| i.applicant_id).collect::<std::collections::HashSet<_>>().len() },
        { "label": "Onboarding Selesai", "count": total_completed },
        { "label": "Akun Aktif", "count": total_activated },
    ]);

    // Friction root causes.
    let mut rc_counts: HashMap<String, usize> = HashMap::new();
    for c in &cases {
        let key = c
            .friction_tag
            .clone()
            .unwrap_or_else(|| c.issue_category.clone());
        *rc_counts.entry(key).or_insert(0) += 1;
    }
    let mut root_causes: Vec<_> = rc_counts
        .into_iter()
        .map(|(tag, count)| json!({ "label": tag, "count": count }))
        .collect();
    root_causes.sort_by(|a, b| {
        b["count"]
            .as_u64()
            .unwrap_or(0)
            .cmp(&a["count"].as_u64().unwrap_or(0))
    });

    // Strategy performance.
    let mut strat_map: HashMap<String, (usize, usize)> = HashMap::new();
    for iv in &interventions {
        let entry = strat_map.entry(iv.strategy_code.clone()).or_insert((0, 0));
        entry.0 += 1;
        if matches!(iv.outcome.as_str(), "resumed" | "completed") {
            entry.1 += 1;
        }
    }
    let strategy_perf: Vec<_> = strat_map
        .into_iter()
        .map(|(code, (total, resolved))| {
            let rate = if total > 0 {
                (resolved as f64 / total as f64) * 100.0
            } else {
                0.0
            };
            json!({
                "label": friendly_strategy_label(&code),
                "total": total,
                "resolved": resolved,
                "rate": (rate * 10.0).round() / 10.0,
            })
        })
        .collect();

    let ai_messages = messages.iter().filter(|m| m.sender_type == "ai").count();
    let outbound_messages = messages
        .iter()
        .filter(|m| matches!(m.sender_type.as_str(), "ai" | "agent" | "system"))
        .count();
    let cs_staff_count = users.iter().filter(|u| u.role != "admin").count();

    let automation_summary = json!([
        { "process": "Klasifikasi & Prioritas Kasus", "automatedCount": total_cases, "mode": "Otomatis (rule + ML fallback)" },
        { "process": "Ringkasan Kasus (Copilot CS)", "automatedCount": total_cases, "mode": "Deterministik dari DB" },
        { "process": "Respons Berulang Berbasis KB", "automatedCount": ai_messages, "mode": "AI + Approved KB" },
        { "process": "Cek Kelayakan & STOP Gate", "automatedCount": interventions.len(), "mode": "Hard compliance gate" },
        { "process": "Pencatatan Outcome Closed-Loop", "automatedCount": interventions.len(), "mode": "Otomatis 7-hari last-touch" },
    ]);

    Ok(inertia::render(
        "BusinessImpact/Index",
        props! {
            kpis => json!({
                "totalStarted": total_started,
                "totalCases": total_cases,
                "resolvedCases": resolved_cases,
                "handoffCases": handoff_cases,
                "aiOnlyResolved": ai_only_resolved,
                "completionRate": if total_started > 0 { (total_completed as f64 / total_started as f64) * 100.0 } else { 0.0 },
                "selfServiceRate": if resolved_cases > 0 { (ai_only_resolved as f64 / resolved_cases as f64) * 100.0 } else { 0.0 },
                "avgResolutionHours": avg_resolution_hours,
                "avgHandlingTimeMinutes": serde_json::Value::Null, // Requires live CS timer instrumentation.
                "recoveryUpliftStatus": "Menunggu Pilot Terkontrol",
                "experimentsCount": experiments.len(),
            }),
            funnel => funnel,
            rootCauses => root_causes,
            strategyPerf => strategy_perf,
            automationSummary => automation_summary,
            costVolumes => json!({
                "outboundMessages": outbound_messages,
                "handoffCases": handoff_cases,
                "resolvedCases": resolved_cases,
                "csStaffCount": cs_staff_count,
                "dataNotice": "Tarif aktual perusahaan belum tersedia — masukkan asumsi manual.",
            }),
        },
    ))
}

