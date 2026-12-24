use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::{Applicant, RecoveryCase};

#[model]
pub struct RecoveryIntervention {
    pub id: i64,
    pub recovery_case_id: Option<i64>,
    pub applicant_id: i64,
    pub issue_category: String,
    pub stage: String,
    pub strategy_code: String,
    pub strategy_label: String,
    #[default]
    pub strategy_step: i32,
    #[default]
    pub prior_response_status: String,
    pub intervened_at: Timestamp,
    #[default]
    pub user_responded: bool,
    pub user_responded_at: Option<Timestamp>,
    #[default]
    pub user_resumed_onboarding: bool,
    pub resumed_at: Option<Timestamp>,
    #[default]
    pub handoff_required: bool,
    #[default]
    pub outcome: String,
    pub resolved_at: Option<Timestamp>,
    #[default]
    pub data_source: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub applicant: BelongsTo<Applicant>,
    #[belongs_to(foreign_key = "recovery_case_id")]
    pub recovery_case: BelongsTo<Option<RecoveryCase>>,
}

