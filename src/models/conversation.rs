use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;
use serde_json::Value;

use crate::models::{Applicant, RecoveryCase};

#[model]
pub struct Conversation {
    pub id: i64,
    pub applicant_id: i64,
    pub recovery_case_id: Option<i64>,
    #[default]
    pub channel: String,
    #[default]
    pub conversation_status: String,
    pub started_at: Timestamp,
    pub ended_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub applicant: BelongsTo<Applicant>,
    #[belongs_to]
    pub recovery_case: BelongsTo<Option<RecoveryCase>>,
}

#[model]
pub struct Message {
    pub id: i64,
    pub conversation_id: i64,
    pub sender_type: String,
    #[default]
    pub message_type: String,
    pub message_content: String,
    pub ai_model: Option<String>,
    pub knowledge_reference: Option<String>,
    pub wa_message_id: Option<String>,
    #[default]
    pub delivery_status: String,
    pub interactive_payload: Option<Value>,
    #[default]
    pub retry_count: i32,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct WebhookReceipt {
    pub id: i64,
    pub provider: String,
    pub external_id: String,
    pub event_kind: String,
    #[default]
    pub payload: Value,
    pub processed_at: Timestamp,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
