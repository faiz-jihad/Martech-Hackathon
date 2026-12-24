use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use crate::models::{
    Applicant, AuditLog, ExperimentAssignment, RecoveryCase, RecoveryExperiment,
    RecoveryIntervention, User,
};

const VARIANTS: &[(&str, &str)] = &[
    ("control", "Kontrol (Layanan Standar)"),
    ("A", "Strategi A: Panduan Langsung"),
    ("B", "Strategi B: Klarifikasi Kendala Dulu"),
    ("C", "Strategi C: Tawarkan CS Lebih Awal"),
];

const ALLOWED_STAGE_FILTERS: &[&str] = &["all", "ekyc", "document", "npwp"];

#[laravel::input]
#[validate(authenticated)]
pub struct CreateExperimentInput {
    #[validate(required, max_length(160))]
    pub name: String,
    #[validate(required)]
    pub stage_filter: String,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    if !user.is_admin() {
        return Err(laravel::abort(403));
    }

    let experiments = RecoveryExperiment::query()
        .order_by(RecoveryExperiment::id.desc())
        .get()
        .await?;
    let assignments = ExperimentAssignment::query().get().await?;
    let applicants = Applicant::query().get().await?;
    let cases = RecoveryCase::query().get().await?;
    let interventions = RecoveryIntervention::query().get().await?;

    let experiment_views: Vec<_> = experiments
        .into_iter()
        .map(|exp| {
            let exp_assignments: Vec<_> = assignments
                .iter()
                .filter(|a| a.experiment_id == exp.id)
                .collect();

            let variant_metrics: Vec<_> = VARIANTS
                .iter()
                .map(|(code, label)| {
                    let member_ids: Vec<i64> = exp_assignments
                        .iter()
                        .filter(|a| a.variant == *code)
                        .map(|a| a.applicant_id)
                        .collect();
                    let count = member_ids.len();
                    let member_ivs: Vec<_> = interventions
                        .iter()
                        .filter(|i| member_ids.contains(&i.applicant_id))
                        .collect();
                    let member_cases: Vec<_> = cases
                        .iter()
                        .filter(|c| member_ids.contains(&c.applicant_id))
                        .collect();

                    let responded = member_ids
                        .iter()
                        .filter(|id| {
                            member_ivs
                                .iter()
                                .any(|i| i.applicant_id == **id && i.user_responded)
                        })
                        .count();
                    let resumed = member_ids
                        .iter()
                        .filter(|id| {
                            member_ivs
                                .iter()
                                .any(|i| i.applicant_id == **id && i.user_resumed_onboarding)
                        })
                        .count();
                    let completed = applicants
                        .iter()
                        .filter(|a| {
                            member_ids.contains(&a.id)
                                && matches!(a.onboarding_status.as_str(), "completed" | "activated")
                        })
                        .count();
                    let handoffs = member_cases
                        .iter()
                        .filter(|c| {
                            matches!(
                                c.recovery_status.as_str(),
                                "human_handoff" | "assigned" | "in_progress"
                            )
                        })
                        .count();
                    let resolution_hrs: Vec<f64> = member_cases
                        .iter()
                        .filter_map(|c| {
                            c.resolved_at.map(|r| {
                                (r.as_second() - c.created_at.as_second()).max(0) as f64 / 3600.0
                            })
                        })
                        .collect();
                    let avg_resolution = if resolution_hrs.is_empty() {
                        0.0
                    } else {
                        resolution_hrs.iter().sum::<f64>() / resolution_hrs.len() as f64
                    };

                    // Illustrative cost estimate only (WA Rp1.200 + CS Rp15.000/handoff) — clearly labeled.
                    let est_cost = (count as f64 * 1200.0) + (handoffs as f64 * 15000.0);
                    let cost_per_completion = if completed > 0 {
                        est_cost / completed as f64
                    } else {
                        0.0
                    };

                    let pct = |n: usize| {
                        if count > 0 {
                            (n as f64 / count as f64) * 100.0
                        } else {
                            0.0
                        }
                    };

                    json!({
                        "code": code,
                        "label": label,
                        "participants": count,
                        "responseRate": pct(responded),
                        "resumptionRate": pct(resumed),
                        "completionRate": pct(completed),
                        "handoffRate": if !member_cases.is_empty() { (handoffs as f64 / member_cases.len() as f64) * 100.0 } else { 0.0 },
                        "avgResolutionHours": (avg_resolution * 10.0).round() / 10.0,
                        "estimatedCostPerRecovery": cost_per_completion.round(),
                        "responded": responded,
                        "resumed": resumed,
                        "completed": completed,
                        "handoffs": handoffs,
                    })
                })
                .collect();

            json!({
                "id": exp.id,
                "name": exp.name,
                "stage_filter": exp.stage_filter,
                "status": exp.status,
                "data_source": exp.data_source,
                "totalParticipants": exp_assignments.len(),
                "variants": variant_metrics,
                "created_at": exp.created_at,
            })
        })
        .collect();

    Ok(inertia::render(
        "Experiments/Index",
        props! {
            experiments => experiment_views,
        },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<CreateExperimentInput>,
) -> laravel::Result<Redirect> {
    if !user.is_admin() {
        return Err(laravel::abort(403));
    }
    if !ALLOWED_STAGE_FILTERS.contains(&input.stage_filter.as_str()) {
        invalid!(stage_filter => "Eksperimen hanya diizinkan untuk all, ekyc, document, atau npwp (dilarang menyentuh profil risiko).");
    }

    let exp = create!(RecoveryExperiment {
        name: input.name.trim(),
        stage_filter: input.stage_filter.as_str(),
        status: "simulation",
        data_source: "SIMULATION",
        started_at: Some(laravel::now().timestamp()),
    })
    .await?;

    create!(AuditLog {
        actor_id: Some(user.id),
        action: "experiment.created",
        entity_type: "recovery_experiments",
        entity_id: Some(exp.id),
        metadata: json!({ "stage_filter": exp.stage_filter, "data_source": "SIMULATION" }),
    })
    .await?;

    Ok(Redirect::back().with(
        "success",
        format!("Eksperimen simulasi '{}' berhasil dibuat.", exp.name),
    ))
}

pub async fn simulate(
    Authenticated(user): Authenticated<User>,
    experiment: RecoveryExperiment,
) -> laravel::Result<Redirect> {
    if !user.is_admin() {
        return Err(laravel::abort(403));
    }

    let applicants = Applicant::query()
        .filter(Applicant::data_source.eq("SIMULATION"))
        .order_by(Applicant::id.asc())
        .get()
        .await?;

    let existing = ExperimentAssignment::query()
        .filter(ExperimentAssignment::experiment_id.eq(experiment.id))
        .get()
        .await?;

    let mut assigned = 0usize;
    let now = laravel::now().timestamp();
    for (idx, applicant) in applicants.iter().enumerate() {
        if existing.iter().any(|e| e.applicant_id == applicant.id) {
            continue;
        }
        let variant = VARIANTS[idx % VARIANTS.len()].0;
        create!(ExperimentAssignment {
            experiment_id: experiment.id,
            applicant_id: applicant.id,
            variant,
            assigned_at: now,
        })
        .await?;
        assigned += 1;
    }

    create!(AuditLog {
        actor_id: Some(user.id),
        action: "experiment.simulated_assignments",
        entity_type: "recovery_experiments",
        entity_id: Some(experiment.id),
        metadata: json!({ "newly_assigned": assigned }),
    })
    .await?;

    Ok(Redirect::back().with(
        "success",
        format!("Simulasi assignment selesai: {assigned} calon investor simulasi dibagi rata ke Control/A/B/C."),
    ))
}

