use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::{Applicant, User};

#[model]
pub struct RecoveryCase {
    pub id: i64,
    pub applicant_id: i64,
    pub onboarding_event_id: Option<i64>,
    pub issue_category: String,
    pub issue_reason: String,
    #[default]
    pub recovery_status: String,
    #[default]
    pub reminder_count: i32,
    pub last_reminded_at: Option<Timestamp>,
    pub assigned_to: Option<i64>,
    pub handoff_reason: Option<String>,
    pub ai_summary: Option<String>,
    pub resolved_at: Option<Timestamp>,
    pub drop_off_score: Option<f64>,
    #[default]
    pub risk_tier: String,
    pub recommended_action: Option<String>,
    pub strategy_reason: Option<String>,
    #[default]
    pub scoring_source: String,
    pub friction_tag: Option<String>,
    #[default]
    pub failed_attempts: i32,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub applicant: BelongsTo<Applicant>,
    #[belongs_to(foreign_key = "assigned_to")]
    pub assignee: BelongsTo<Option<User>>,
}
