use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct ConsentRecord {
    pub id: i64,
    pub applicant_id: i64,
    #[default]
    pub consent_type: String,
    pub consent_status: String,
    #[default]
    pub source: String,
    pub recorded_at: Timestamp,
    pub revoked_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

