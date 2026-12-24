use laravel::model::model;
use laravel::time::Timestamp;
use serde_json::Value;

#[model]
pub struct AuditLog {
    pub id: i64,
    pub actor_id: Option<i64>,
    pub action: String,
    pub entity_type: String,
    pub entity_id: Option<i64>,
    #[default]
    pub metadata: Value,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

