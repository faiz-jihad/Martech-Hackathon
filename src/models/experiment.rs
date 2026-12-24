use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct RecoveryExperiment {
    pub id: i64,
    pub name: String,
    #[default]
    pub stage_filter: String,
    #[default]
    pub status: String,
    #[default]
    pub data_source: String,
    pub started_at: Option<Timestamp>,
    pub ended_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct ExperimentAssignment {
    pub id: i64,
    pub experiment_id: i64,
    pub applicant_id: i64,
    pub variant: String,
    pub assigned_at: Timestamp,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

