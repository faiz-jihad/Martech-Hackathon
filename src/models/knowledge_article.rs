use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct KnowledgeArticle {
    pub id: i64,
    pub title: String,
    pub category: String,
    pub content: String,
    pub source_url: Option<String>,
    #[default]
    pub verification_status: String,
    pub verified_by: Option<i64>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

