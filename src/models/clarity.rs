use laravel::model::model;
use laravel::time::Timestamp;
use serde_json::Value;

#[model]
pub struct ClarityTestRun {
    pub id: i64,
    pub run_label: String,
    pub ai_mode: String,
    #[default]
    pub total_questions: i32,
    #[default]
    pub avg_readability: f64,
    #[default]
    pub avg_clarity: f64,
    #[default]
    pub avg_naturalness: f64,
    #[default]
    pub avg_actionability: f64,
    #[default]
    pub avg_factual: f64,
    #[default]
    pub compliance_pass_count: i32,
    #[default]
    pub compliance_fail_count: i32,
    pub executed_by: Option<i64>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct ClarityTestResult {
    pub id: i64,
    pub clarity_test_run_id: i64,
    pub question_code: String,
    pub category: String,
    pub question: String,
    pub original_response: String,
    pub suggested_simpler_response: String,
    pub knowledge_reference: Option<String>,
    #[default]
    pub detected_jargon: Value,
    #[default]
    pub long_sentences: i32,
    #[default]
    pub has_next_step: bool,
    #[default]
    pub tone_consistent: bool,
    #[default]
    pub readability_score: i32,
    #[default]
    pub clarity_score: i32,
    #[default]
    pub naturalness_score: i32,
    #[default]
    pub actionability_score: i32,
    #[default]
    pub factual_score: i32,
    #[default]
    pub compliance_status: String,
    pub compliance_notes: Option<String>,
    pub human_reviewer: Option<String>,
    pub human_readability: Option<i32>,
    pub human_clarity: Option<i32>,
    pub human_naturalness: Option<i32>,
    pub human_actionability: Option<i32>,
    pub human_factual: Option<i32>,
    pub human_compliance: Option<String>,
    pub human_notes: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

