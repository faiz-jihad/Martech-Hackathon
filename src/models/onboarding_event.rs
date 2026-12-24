use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;
use serde_json::Value;

use crate::models::Applicant;

#[model]
pub struct OnboardingEvent {
    pub id: i64,
    pub applicant_id: i64,
    pub event_type: String,
    pub stage: String,
    pub reason_code: Option<String>,
    #[default]
    pub metadata: Value,
    pub idempotency_key: String,
    #[default]
    pub data_source: String,
    pub occurred_at: Timestamp,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub applicant: BelongsTo<Applicant>,
}

