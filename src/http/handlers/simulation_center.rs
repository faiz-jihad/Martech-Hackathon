use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;
use uuid::Uuid;

use crate::actions::agent_provider::list_agent_providers;
use crate::actions::simulation::{SCENARIOS, run_scenario};
use crate::models::{Applicant, RecoveryTrace, User};

#[laravel::input]
#[validate(authenticated)]
pub struct CreateInvestorInput {
    #[validate(required, max_length(120))]
    pub full_name: String,
    #[validate(required, max_length(30))]
    pub phone_simulated: String,
    #[validate(required)]
    pub current_stage: String,
    #[validate(required)]
    pub onboarding_status: String,
    #[validate(required)]
    pub consent_status: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct RunScenarioInput {
    #[validate(required)]
    pub scenario_id: String,
}

pub async fn index() -> laravel::Result<Page> {
    let applicants = Applicant::query()
        .order_by(Applicant::id.desc())
        .limit(20)
        .get()
        .await?;

    let traces = RecoveryTrace::query()
        .order_by(RecoveryTrace::id.desc())
        .limit(20)
        .get()
        .await?;

    Ok(inertia::render(
        "SimulationCenter/Index",
        props! {
            applicants => applicants,
            traces => traces,
            scenarios => SCENARIOS,
            providers => list_agent_providers(),
        },
    ))
}

pub async fn store_investor(
    Valid(input): Valid<CreateInvestorInput>,
) -> laravel::Result<Redirect> {
    let code = format!("SIM-{}", Uuid::new_v4().to_string()[..6].to_uppercase());
    let applicant = create!(Applicant {
        applicant_code: code,
        full_name: input.full_name.trim(),
        phone_simulated: input.phone_simulated.trim(),
        current_stage: input.current_stage.trim(),
        onboarding_status: input.onboarding_status.trim(),
        consent_status: input.consent_status.trim(),
        data_source: "SIMULATION",
        last_activity_at: laravel::now().timestamp(),
    })
    .await?;

    Ok(Redirect::back().with(
        "success",
        format!(
            "Calon investor sintetis [SIMULATION] {} ({}) berhasil dibuat.",
            applicant.full_name, applicant.applicant_code
        ),
    ))
}

pub async fn store_scenario(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<RunScenarioInput>,
) -> laravel::Result<Redirect> {
    let res = run_scenario(input.scenario_id.trim(), Some(user.id)).await?;

    Ok(Redirect::back().with(
        "success",
        format!("[{}] {} — {}", res.status, res.title, res.summary),
    ))
}

