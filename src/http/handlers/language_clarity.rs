use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use crate::actions::clarity::execute_clarity_run;
use crate::models::{ClarityTestResult, ClarityTestRun, User};

#[laravel::query]
pub struct ClarityQuery {
    pub run_id: Option<i64>,
    pub category: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct RunClarityInput {
    pub run_label: Option<String>,
    #[serde(default)]
    pub use_gemini: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct HumanReviewInput {
    #[validate(min_value(1), max_value(5))]
    pub human_readability: i32,
    #[validate(min_value(1), max_value(5))]
    pub human_clarity: i32,
    #[validate(min_value(1), max_value(5))]
    pub human_naturalness: i32,
    #[validate(min_value(1), max_value(5))]
    pub human_actionability: i32,
    #[validate(min_value(1), max_value(5))]
    pub human_factual: i32,
    #[validate(required)]
    pub human_compliance: String,
    pub human_notes: Option<String>,
}

pub async fn index(Query(q): Query<ClarityQuery>) -> laravel::Result<Page> {
    let runs = ClarityTestRun::query()
        .order_by(ClarityTestRun::id.desc())
        .limit(15)
        .get()
        .await?;

    let selected_run = if let Some(id) = q.run_id {
        runs.iter().find(|r| r.id == id).cloned()
    } else {
        runs.first().cloned()
    };

    let results = if let Some(ref run) = selected_run {
        let mut query = ClarityTestResult::query()
            .filter(ClarityTestResult::clarity_test_run_id.eq(run.id))
            .order_by(ClarityTestResult::id.asc());
        if let Some(ref cat) = q.category
            && !cat.is_empty()
        {
            query = query.filter(ClarityTestResult::category.eq(cat.as_str()));
        }
        query.get().await?
    } else {
        vec![]
    };

    let human_reviewed_count = results.iter().filter(|r| r.human_reviewer.is_some()).count();

    Ok(inertia::render(
        "LanguageClarity/Index",
        props! {
            runs => runs,
            selectedRun => selected_run,
            results => results,
            humanReviewedCount => human_reviewed_count,
            filters => json!({
                "run_id": q.run_id,
                "category": q.category.unwrap_or_default(),
            }),
        },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<RunClarityInput>,
) -> laravel::Result<Redirect> {
    let label = input
        .run_label
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
        .unwrap_or_else(|| format!("Clarity Run {}", laravel::now().format("%d %b %H:%M")));

    let run = execute_clarity_run(&label, Some(user.id), input.use_gemini).await?;

    Ok(Redirect::to(format!("/language-clarity?run_id={}", run.id)).with(
        "success",
        format!(
            "Pengujian {} selesai ({} pertanyaan, compliance pass {}/{}).",
            run.run_label, run.total_questions, run.compliance_pass_count, run.total_questions
        ),
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut clarity_test_result: ClarityTestResult,
    Valid(input): Valid<HumanReviewInput>,
) -> laravel::Result<Redirect> {
    let comp = input.human_compliance.trim().to_uppercase();
    if comp != "PASS" && comp != "FAIL" {
        invalid!(human_compliance => "Status compliance manual harus PASS atau FAIL.");
    }

    update!(clarity_test_result {
        human_reviewer: Some(user.name.clone()),
        human_readability: Some(input.human_readability),
        human_clarity: Some(input.human_clarity),
        human_naturalness: Some(input.human_naturalness),
        human_actionability: Some(input.human_actionability),
        human_factual: Some(input.human_factual),
        human_compliance: Some(comp),
        human_notes: input.human_notes.clone(),
    })
    .await?;

    Ok(Redirect::back().with("success", "Evaluasi manual penguji manusia berhasil disimpan."))
}

