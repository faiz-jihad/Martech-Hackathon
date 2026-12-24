use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct KnowledgeGap {
    pub id: i64,
    pub topic_key: String,
    pub sample_question: String,
    #[default]
    pub category: String,
    #[default]
    pub occurrences: i32,
    #[default]
    pub status: String,
    pub published_article_id: Option<i64>,
    pub last_seen_at: Timestamp,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

