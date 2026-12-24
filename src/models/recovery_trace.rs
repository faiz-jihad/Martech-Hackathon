use laravel::model::model;
use laravel::time::Timestamp;
use serde_json::Value;

#[model]
pub struct RecoveryTrace {
    pub id: i64,
    pub applicant_id: Option<i64>,
    pub event_type: String,
    pub idempotency_key: Option<String>,
    pub overall_status: String,
    pub stop_reason: Option<String>,
    #[default]
    pub duration_ms: i32,
    #[default]
    pub steps: Value,
    #[default]
    pub data_source: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

