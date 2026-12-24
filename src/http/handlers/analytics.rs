use std::collections::{HashMap, HashSet};

use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::actions::ml::configured_ml_url;
use crate::actions::recovery::friendly_strategy_label;
use crate::models::{Applicant, RecoveryCase, RecoveryIntervention};

const ATTRIBUTION_WINDOW_SECS: i64 = 7 * 24 * 3600; // 7 days (168 hours)

fn compute_business_funnel_and_attribution(
    applicants: &[Applicant],
    cases: &[RecoveryCase],
    interventions: &[RecoveryIntervention],
) -> (serde_json::Value, serde_json::Value, HashMap<String, usize>) {
    let now_secs = laravel::now().timestamp().as_second();

    let friction_applicants: HashSet<i64> = cases.iter().map(|c| c.applicant_id).collect();
    let eligible_applicants: HashSet<i64> = applicants
        .iter()
        .filter(|a| {
            friction_applicants.contains(&a.id)
                && a.consent_status == "granted"
                && a.onboarding_status != "verifying"
        })
        .map(|a| a.id)
        .collect();

    let sent_applicants: HashSet<i64> = interventions
        .iter()
        .filter(|i| !matches!(i.outcome.as_str(), "blocked_consent" | "monitoring"))
        .map(|i| i.applicant_id)
        .collect();
    let responded_applicants: HashSet<i64> = interventions
        .iter()
        .filter(|i| i.user_responded)
        .map(|i| i.applicant_id)
        .collect();
    let resumed_applicants: HashSet<i64> = interventions
        .iter()
        .filter(|i| i.user_resumed_onboarding)
        .map(|i| i.applicant_id)
        .collect();
    let completed_only_applicants: HashSet<i64> = applicants
        .iter()
        .filter(|a| a.onboarding_status == "completed")
        .map(|a| a.id)
        .collect();
    let completed_or_activated: HashSet<i64> = applicants
        .iter()
        .filter(|a| matches!(a.onboarding_status.as_str(), "completed" | "activated"))
        .map(|a| a.id)
        .collect();
    let activated_applicants: HashSet<i64> = applicants
        .iter()
        .filter(|a| a.onboarding_status == "activated")
        .map(|a| a.id)
        .collect();

    // Last-touch attribution (7-day window, strictly 1 conversion credit per applicant).
    let mut last_touch_by_strategy: HashMap<String, usize> = HashMap::new();
    let mut total_attributed = 0usize;
    let mut unattributed_completions = 0usize;

    for applicant in applicants
        .iter()
        .filter(|a| completed_or_activated.contains(&a.id))
    {
        let resolved_ref = cases
            .iter()
            .filter(|c| c.applicant_id == applicant.id)
            .filter_map(|c| c.resolved_at)
            .map(|t| t.as_second())
            .max()
            .unwrap_or_else(|| applicant.last_activity_at.as_second());

        let latest_touch = interventions
            .iter()
            .filter(|i| i.applicant_id == applicant.id)
            .filter(|i| !matches!(i.outcome.as_str(), "blocked_consent" | "monitoring"))
            .filter(|i| {
                let iv_secs = i.intervened_at.as_second();
                iv_secs <= resolved_ref && (resolved_ref - iv_secs) <= ATTRIBUTION_WINDOW_SECS
            })
            .max_by_key(|i| (i.intervened_at.as_second(), i.id));

        if let Some(iv) = latest_touch {
            *last_touch_by_strategy
                .entry(iv.strategy_code.clone())
                .or_insert(0) += 1;
            total_attributed += 1;
        } else {
            unattributed_completions += 1;
        }
    }

    let mut open_within_window = 0usize;
    let mut expired_no_outcome = 0usize;
    for iv in interventions
        .iter()
        .filter(|i| matches!(i.outcome.as_str(), "pending" | "responded" | "monitoring"))
    {
        let age = (now_secs - iv.intervened_at.as_second()).max(0);
        if age > ATTRIBUTION_WINDOW_SECS {
            expired_no_outcome += 1;
        } else {
            open_within_window += 1;
        }
    }

    let sim_count = applicants
        .iter()
        .filter(|a| a.data_source == "SIMULATION")
        .count();
    let live_count = applicants.len().saturating_sub(sim_count);

    let funnel = json!([
        {
            "key": "registration_started",
            "label": "Pendaftaran Dimulai",
            "count": applicants.len(),
            "note": "Total calon investor unik yang memulai proses"
        },
        {
            "key": "onboarding_friction_detected",
            "label": "Hambatan Terdeteksi",
            "count": friction_applicants.len(),
            "note": "Calon investor unik dengan >=1 kasus kendala"
        },
        {
            "key": "recovery_eligible",
            "label": "Layak Didampingi",
            "count": eligible_applicants.len(),
            "note": "Punya kendala, consent granted, dan tidak sedang diverifikasi"
        },
        {
            "key": "recovery_intervention_sent",
            "label": "Bantuan Dikirim",
            "count": sent_applicants.len(),
            "note": "Menerima minimal 1 intervensi di luar STOP/monitoring"
        },
        {
            "key": "user_responded",
            "label": "Pengguna Merespons",
            "count": responded_applicants.len(),
            "note": "Calon investor unik yang membalas percakapan"
        },
        {
            "key": "user_resumed_onboarding",
            "label": "Lanjut Pendaftaran",
            "count": resumed_applicants.len(),
            "note": "Berpindah ke tahap berikutnya setelah intervensi"
        },
        {
            "key": "onboarding_completed",
            "label": "Onboarding Selesai",
            "count": completed_or_activated.len(),
            "note": format!(
                "Menyelesaikan form/e-KYC ({} belum aktivasi, {} sudah aktif)",
                completed_only_applicants.len(),
                activated_applicants.len()
            )
        },
        {
            "key": "account_activated",
            "label": "Akun Aktif",
            "count": activated_applicants.len(),
            "note": "Berbeda dari onboarding selesai — rekening efek sudah aktif resmi"
        }
    ]);

    let attribution = json!({
        "model": "last_touch",
        "windowHours": ATTRIBUTION_WINDOW_SECS / 3600,
        "windowLabel": "7 hari (168 jam)",
        "deduplicationRule": "1 kredit konversi per calon investor (tidak dihitung ganda pada intervensi berulang)",
        "totalAttributed": total_attributed,
        "unattributedCompletions": unattributed_completions,
        "openWithinWindow": open_within_window,
        "expiredNoOutcome": expired_no_outcome,
        "dataSource": {
            "simulationApplicants": sim_count,
            "liveApplicants": live_count,
        },
        "upliftStatus": "Menunggu pilot terkontrol (Control vs Treatment); tidak diklaim dari korelasi observasional."
    });

    (funnel, attribution, last_touch_by_strategy)
}

pub async fn friction_json() -> laravel::Result<Json<serde_json::Value>> {
    let applicants = Applicant::query().get().await?;
    let cases = RecoveryCase::query().get().await?;
    let interventions = RecoveryIntervention::query().get().await?;
    let (business_funnel, attribution, last_touch_map) =
        compute_business_funnel_and_attribution(&applicants, &cases, &interventions);
    let total_cases = cases.len();
    let resolved_cases = cases
        .iter()
        .filter(|c| matches!(c.recovery_status.as_str(), "resolved" | "closed"))
        .count();
    let iv_total = interventions.len();
    let iv_responded = interventions.iter().filter(|i| i.user_responded).count();
    let iv_resumed = interventions
        .iter()
        .filter(|i| i.user_resumed_onboarding)
        .count();
    let iv_completed = interventions
        .iter()
        .filter(|i| i.outcome == "completed")
        .count();
    let iv_handoff = interventions.iter().filter(|i| i.handoff_required).count();
    let iv_handoff_completed = interventions
        .iter()
        .filter(|i| i.handoff_required && i.outcome == "completed")
        .count();

    let friction_tags = [
        ("selfie_lighting", "Pencahayaan / Selfie e-KYC"),
        ("ktp_blur_or_crop", "Foto KTP Buram / Terpotong"),
        ("risk_term_confusion", "Kebingungan Profil Risiko"),
        ("npwp_missing_or_unclear", "NPWP Belum Siap / Kurang Jelas"),
        ("consent_missing", "Consent Tidak Tersedia / STOP"),
        ("general_onboarding", "Umum"),
    ];

    let by_friction_tag: Vec<_> = friction_tags
        .iter()
        .map(|(tag, label)| {
            let count = cases
                .iter()
                .filter(|c| c.friction_tag.as_deref() == Some(*tag))
                .count();
            json!({ "tag": tag, "label": label, "count": count })
        })
        .collect();

    let by_risk_tier: Vec<_> = ["high", "medium", "low"]
        .iter()
        .map(|tier| {
            let count = cases.iter().filter(|c| c.risk_tier == *tier).count();
            json!({ "tier": tier, "count": count })
        })
        .collect();

    let actions = [
        "proactive_human_handoff",
        "guided_alternative_recovery",
        "guided_step_recovery",
        "light_education",
        "wait_quietly",
        "respect_stop_no_contact",
    ];

    let strategy_effectiveness: Vec<_> = actions
        .iter()
        .map(|action| {
            let matching: Vec<_> = cases
                .iter()
                .filter(|c| c.recommended_action.as_deref() == Some(*action))
                .collect();
            let total = matching.len();
            let resolved = matching
                .iter()
                .filter(|c| matches!(c.recovery_status.as_str(), "resolved" | "closed"))
                .count();
            let rate = if total > 0 {
                (resolved as f64 / total as f64) * 100.0
            } else {
                0.0
            };
            json!({
                "action": action,
                "total": total,
                "resolved": resolved,
                "recoveryRate": rate,
            })
        })
        .collect();

    let closed_loop_by_strategy: Vec<_> = actions
        .iter()
        .map(|code| {
            let matching: Vec<_> = interventions
                .iter()
                .filter(|i| i.strategy_code == *code)
                .collect();
            let total = matching.len();
            let responded = matching.iter().filter(|i| i.user_responded).count();
            let resumed = matching
                .iter()
                .filter(|i| i.user_resumed_onboarding)
                .count();
            let completed = matching.iter().filter(|i| i.outcome == "completed").count();
            let handoffs = matching.iter().filter(|i| i.handoff_required).count();
            json!({
                "strategyCode": code,
                "strategyLabel": friendly_strategy_label(code),
                "total": total,
                "responded": responded,
                "resumed": resumed,
                "completed": completed,
                "handoffRequired": handoffs,
                "lastTouchAttributed": last_touch_map.get(*code).copied().unwrap_or(0),
                "completionRate": if total > 0 { (completed as f64 / total as f64) * 100.0 } else { 0.0 },
            })
        })
        .collect();

    Ok(Json(json!({
        "summary": {
            "totalCases": total_cases,
            "resolvedCases": resolved_cases,
            "totalInterventions": iv_total,
            "respondedInterventions": iv_responded,
            "resumedInterventions": iv_resumed,
            "completedInterventions": iv_completed,
            "handoffInterventions": iv_handoff,
            "handoffCompleted": iv_handoff_completed,
        },
        "byFrictionTag": by_friction_tag,
        "byRiskTier": by_risk_tier,
        "strategyEffectiveness": strategy_effectiveness,
        "closedLoopByStrategy": closed_loop_by_strategy,
        "businessFunnel": business_funnel,
        "attribution": attribution,
        "evaluationNotice": "Observational prototype/simulation data only — NOT causal proof without controlled A/B experiments.",
        "dataNotice": "Aggregated zero-PII analytics. Synthetic prototype data only.",
    })))
}

pub async fn index() -> laravel::Result<Page> {
    let applicants = Applicant::query().get().await?;
    let cases = RecoveryCase::query().get().await?;
    let interventions = RecoveryIntervention::query().get().await?;
    let (business_funnel, attribution, last_touch_map) =
        compute_business_funnel_and_attribution(&applicants, &cases, &interventions);

    let total_started = applicants.len();
    let total_completed = applicants
        .iter()
        .filter(|a| a.onboarding_status == "completed")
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
        .filter(|c| c.recovery_status == "human_handoff")
        .count();
    let ai_resolved = cases
        .iter()
        .filter(|c| {
            matches!(c.recovery_status.as_str(), "resolved" | "closed")
                && c.assigned_to.is_none()
                && matches!(
                    c.recommended_action.as_deref(),
                    Some("guided_step_recovery" | "light_education")
                )
        })
        .count();

    let completion_rate = if total_started > 0 {
        ((total_completed + total_activated) as f64 / total_started as f64) * 100.0
    } else {
        0.0
    };
    let activation_rate = if total_started > 0 {
        (total_activated as f64 / total_started as f64) * 100.0
    } else {
        0.0
    };
    let recovery_rate = if total_cases > 0 {
        (resolved_cases as f64 / total_cases as f64) * 100.0
    } else {
        0.0
    };
    let ai_resolution_rate = if total_cases > 0 {
        (ai_resolved as f64 / total_cases as f64) * 100.0
    } else {
        0.0
    };
    let handoff_rate = if total_cases > 0 {
        (handoff_cases as f64 / total_cases as f64) * 100.0
    } else {
        0.0
    };

    let resolution_hours: Vec<f64> = cases
        .iter()
        .filter_map(|c| {
            c.resolved_at.map(|resolved| {
                let secs = (resolved.as_second() - c.created_at.as_second()).max(0);
                secs as f64 / 3600.0
            })
        })
        .collect();
    let avg_time_to_recovery_hours = if !resolution_hours.is_empty() {
        resolution_hours.iter().sum::<f64>() / resolution_hours.len() as f64
    } else {
        0.0
    };

    let categories = [
        ("ekyc", "e-KYC"),
        ("document", "Dokumen"),
        ("risk_profile", "Profil Risiko"),
        ("npwp", "NPWP"),
        ("registration", "Registrasi"),
        ("general", "Umum"),
    ];
    let by_category: Vec<_> = categories
        .iter()
        .map(|(k, label)| {
            let count = cases.iter().filter(|c| c.issue_category == *k).count();
            json!({ "category": k, "label": label, "count": count })
        })
        .collect();

    let stages = [
        ("registration", "Registrasi"),
        ("document_upload", "Dokumen"),
        ("ekyc", "e-KYC"),
        ("risk_profile", "Profil Risiko"),
        ("npwp", "NPWP"),
    ];
    let by_stage: Vec<_> = stages
        .iter()
        .map(|(k, label)| {
            let count = applicants.iter().filter(|a| a.current_stage == *k).count();
            json!({ "stage": k, "label": label, "count": count })
        })
        .collect();

    let friction_tags = [
        ("selfie_lighting", "Selfie / Cahaya e-KYC"),
        ("ktp_blur_or_crop", "Foto KTP Buram"),
        ("risk_term_confusion", "Istilah Profil Risiko"),
        ("npwp_missing_or_unclear", "NPWP Belum Jelas"),
        ("consent_missing", "Consent / STOP"),
    ];
    let by_friction_tag: Vec<_> = friction_tags
        .iter()
        .map(|(tag, label)| {
            let count = cases
                .iter()
                .filter(|c| c.friction_tag.as_deref() == Some(*tag))
                .count();
            json!({ "tag": tag, "label": label, "count": count })
        })
        .collect();

    let by_risk_tier: Vec<_> = [
        ("high", "High Risk"),
        ("medium", "Medium Risk"),
        ("low", "Low Risk"),
    ]
    .iter()
    .map(|(tier, label)| {
        let count = cases.iter().filter(|c| c.risk_tier == *tier).count();
        json!({ "tier": tier, "label": label, "count": count })
    })
    .collect();

    let nbra_actions = [
        ("proactive_human_handoff", "Eskalasi ke Petugas"),
        ("guided_alternative_recovery", "Panduan Alternatif"),
        ("guided_step_recovery", "Panduan Sederhana"),
        ("light_education", "Penjelasan Netral"),
        ("wait_quietly", "Pantau Sementara"),
        ("respect_stop_no_contact", "Tahan Pesan (STOP)"),
    ];
    let strategy_effectiveness: Vec<_> = nbra_actions
        .iter()
        .map(|(action, label)| {
            let matching: Vec<_> = cases
                .iter()
                .filter(|c| c.recommended_action.as_deref() == Some(*action))
                .collect();
            let total = matching.len();
            let resolved = matching
                .iter()
                .filter(|c| matches!(c.recovery_status.as_str(), "resolved" | "closed"))
                .count();
            let rate = if total > 0 {
                (resolved as f64 / total as f64) * 100.0
            } else {
                0.0
            };
            json!({
                "action": action,
                "label": label,
                "total": total,
                "resolved": resolved,
                "recoveryRate": rate,
            })
        })
        .collect();

    let closed_loop_strategies: Vec<_> = nbra_actions
        .iter()
        .map(|(code, label)| {
            let matching: Vec<_> = interventions
                .iter()
                .filter(|i| i.strategy_code == *code)
                .collect();
            let total = matching.len();
            let responded = matching.iter().filter(|i| i.user_responded).count();
            let resumed = matching
                .iter()
                .filter(|i| i.user_resumed_onboarding)
                .count();
            let completed = matching.iter().filter(|i| i.outcome == "completed").count();
            let handoffs = matching.iter().filter(|i| i.handoff_required).count();
            json!({
                "code": code,
                "label": label,
                "total": total,
                "responded": responded,
                "resumed": resumed,
                "completed": completed,
                "handoffRequired": handoffs,
                "lastTouchAttributed": last_touch_map.get(*code).copied().unwrap_or(0),
                "completionRate": if total > 0 { (completed as f64 / total as f64) * 100.0 } else { 0.0 },
            })
        })
        .collect();

    let iv_total = interventions.len();
    let iv_responded = interventions.iter().filter(|i| i.user_responded).count();
    let iv_resumed = interventions
        .iter()
        .filter(|i| i.user_resumed_onboarding)
        .count();
    let iv_completed = interventions
        .iter()
        .filter(|i| i.outcome == "completed")
        .count();
    let iv_handoff = interventions.iter().filter(|i| i.handoff_required).count();
    let iv_handoff_completed = interventions
        .iter()
        .filter(|i| i.handoff_required && i.outcome == "completed")
        .count();
    let adaptive_step_2_plus = interventions.iter().filter(|i| i.strategy_step >= 2).count();
    let adaptive_step_2_resolved = interventions
        .iter()
        .filter(|i| i.strategy_step >= 2 && matches!(i.outcome.as_str(), "resumed" | "completed"))
        .count();

    let hardest_issues: Vec<_> = categories
        .iter()
        .map(|(cat, label)| {
            let matching_cases: Vec<_> = cases.iter().filter(|c| c.issue_category == *cat).collect();
            let total = matching_cases.len();
            let handoffs = matching_cases
                .iter()
                .filter(|c| {
                    matches!(
                        c.recovery_status.as_str(),
                        "human_handoff" | "assigned" | "in_progress"
                    )
                })
                .count();
            let completed = matching_cases
                .iter()
                .filter(|c| matches!(c.recovery_status.as_str(), "resolved" | "closed"))
                .count();
            json!({
                "category": cat,
                "label": label,
                "total": total,
                "handoffs": handoffs,
                "completed": completed,
                "handoffRate": if total > 0 { (handoffs as f64 / total as f64) * 100.0 } else { 0.0 },
            })
        })
        .filter(|row| row["total"].as_u64().unwrap_or(0) > 0)
        .collect();

    let mut trend_map: std::collections::BTreeMap<String, (usize, usize)> =
        std::collections::BTreeMap::new();
    for c in &cases {
        let day = c.created_at.to_string().chars().take(10).collect::<String>();
        let entry = trend_map.entry(day).or_insert((0, 0));
        entry.0 += 1;
        if let Some(resolved_at) = c.resolved_at {
            let rday = resolved_at
                .to_string()
                .chars()
                .take(10)
                .collect::<String>();
            trend_map.entry(rday).or_insert((0, 0)).1 += 1;
        }
    }
    let completion_trend: Vec<_> = trend_map
        .into_iter()
        .map(|(date, (opened, resolved))| json!({ "date": date, "opened": opened, "resolved": resolved }))
        .collect();

    let stacked_by_stage: Vec<_> = stages
        .iter()
        .map(|(st_key, st_label)| {
            let ekyc = cases
                .iter()
                .filter(|c| c.issue_category == "ekyc" && *st_key == "ekyc")
                .count();
            let document = cases
                .iter()
                .filter(|c| c.issue_category == "document" && *st_key == "document_upload")
                .count();
            let risk_profile = cases
                .iter()
                .filter(|c| c.issue_category == "risk_profile" && *st_key == "risk_profile")
                .count();
            let npwp = cases
                .iter()
                .filter(|c| c.issue_category == "npwp" && *st_key == "npwp")
                .count();
            let registration = cases
                .iter()
                .filter(|c| c.issue_category == "registration" && *st_key == "registration")
                .count();
            json!({
                "label": st_label,
                "ekyc": ekyc,
                "document": document,
                "risk_profile": risk_profile,
                "npwp": npwp,
                "registration": registration,
            })
        })
        .collect();

    let resolution_time_by_category: Vec<_> = categories
        .iter()
        .map(|(cat, label)| {
            let hrs: Vec<f64> = cases
                .iter()
                .filter(|c| c.issue_category == *cat)
                .filter_map(|c| {
                    c.resolved_at.map(|r| {
                        let s = (r.as_second() - c.created_at.as_second()).max(0);
                        s as f64 / 3600.0
                    })
                })
                .collect();
            let avg = if hrs.is_empty() {
                0.0
            } else {
                hrs.iter().sum::<f64>() / hrs.len() as f64
            };
            json!({ "label": label, "avgHours": (avg * 10.0).round() / 10.0, "samples": hrs.len() })
        })
        .filter(|r| r["samples"].as_u64().unwrap_or(0) > 0)
        .collect();

    Ok(inertia::render(
        "Analytics/Index",
        props! {
            metrics => json!({
                "completionRate": completion_rate,
                "activationRate": activation_rate,
                "recoveryRate": recovery_rate,
                "aiResolutionRate": ai_resolution_rate,
                "handoffRate": handoff_rate,
                "avgTimeToRecoveryHours": avg_time_to_recovery_hours,
                "totalStarted": total_started,
                "totalCompleted": total_completed,
                "totalActivated": total_activated,
                "totalCases": total_cases,
                "resolvedCases": resolved_cases,
                "handoffCases": handoff_cases,
                "totalInterventions": iv_total,
                "responseRate": if iv_total > 0 { (iv_responded as f64 / iv_total as f64) * 100.0 } else { 0.0 },
                "resumeRate": if iv_total > 0 { (iv_resumed as f64 / iv_total as f64) * 100.0 } else { 0.0 },
                "interventionCompletionRate": if iv_total > 0 { (iv_completed as f64 / iv_total as f64) * 100.0 } else { 0.0 },
                "handoffEffectivenessRate": if iv_handoff > 0 { (iv_handoff_completed as f64 / iv_handoff as f64) * 100.0 } else { 0.0 },
                "ivResponded": iv_responded,
                "ivResumed": iv_resumed,
                "ivCompleted": iv_completed,
                "ivHandoff": iv_handoff,
                "ivHandoffCompleted": iv_handoff_completed,
                "adaptiveStep2Total": adaptive_step_2_plus,
                "adaptiveStep2Resolved": adaptive_step_2_resolved,
            }),
            byCategory => by_category,
            byStage => by_stage,
            byFrictionTag => by_friction_tag,
            byRiskTier => by_risk_tier,
            strategyEffectiveness => strategy_effectiveness,
            closedLoopStrategies => closed_loop_strategies,
            hardestIssues => hardest_issues,
            businessFunnel => business_funnel,
            attribution => attribution,
            completionTrend => completion_trend,
            stackedByStage => stacked_by_stage,
            resolutionTimeByCategory => resolution_time_by_category,
            mlConfigured => configured_ml_url().is_some(),
        },
    ))
}
