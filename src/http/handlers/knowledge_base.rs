use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use crate::models::{AuditLog, KnowledgeArticle, User};

const ALLOWED_CATEGORIES: &[&str] = &[
    "ekyc",
    "document",
    "risk_profile",
    "npwp",
    "registration",
    "general",
];
const ALLOWED_STATUSES: &[&str] = &["draft", "approved", "archived"];

#[laravel::input]
#[validate(authenticated)]
pub struct StoreArticleInput {
    #[validate(required, max_length(255))]
    pub title: String,
    #[validate(required)]
    pub category: String,
    #[validate(required)]
    pub content: String,
    pub source_url: Option<String>,
    #[validate(required)]
    pub verification_status: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateArticleStatusInput {
    #[validate(required)]
    pub verification_status: String,
}

pub async fn index() -> laravel::Result<Page> {
    let articles = KnowledgeArticle::query()
        .order_by(KnowledgeArticle::id.desc())
        .get()
        .await?;

    Ok(inertia::render(
        "KnowledgeBase/Index",
        props! { articles => articles },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<StoreArticleInput>,
) -> laravel::Result<Redirect> {
    if !user.is_admin() {
        return Err(laravel::abort(403));
    }

    if !ALLOWED_CATEGORIES.contains(&input.category.as_str()) {
        invalid!(category => "Kategori artikel tidak valid.");
    }
    if !ALLOWED_STATUSES.contains(&input.verification_status.as_str()) {
        invalid!(verification_status => "Status verifikasi artikel tidak valid.");
    }

    let verified_by = if input.verification_status == "approved" {
        Some(user.id)
    } else {
        None
    };

    let article = create!(KnowledgeArticle {
        title: input.title.trim(),
        category: &input.category,
        content: input.content.trim(),
        source_url: input.source_url,
        verification_status: &input.verification_status,
        verified_by: verified_by,
    })
    .await?;

    create!(AuditLog {
        actor_id: Some(user.id),
        action: "knowledge_article.created",
        entity_type: "knowledge_articles",
        entity_id: Some(article.id),
        metadata: json!({ "status": input.verification_status }),
    })
    .await?;

    Ok(Redirect::back().with("success", "Artikel knowledge base berhasil ditambahkan."))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut article: KnowledgeArticle,
    Valid(input): Valid<UpdateArticleStatusInput>,
) -> laravel::Result<Redirect> {
    if !user.is_admin() {
        return Err(laravel::abort(403));
    }

    if !ALLOWED_STATUSES.contains(&input.verification_status.as_str()) {
        invalid!(verification_status => "Status verifikasi artikel tidak valid.");
    }

    let verified_by = if input.verification_status == "approved" {
        Some(user.id)
    } else {
        None
    };

    update!(article {
        verification_status: &input.verification_status,
        verified_by: verified_by,
    })
    .await?;

    create!(AuditLog {
        actor_id: Some(user.id),
        action: "knowledge_article.status_updated",
        entity_type: "knowledge_articles",
        entity_id: Some(article.id),
        metadata: json!({ "status": input.verification_status }),
    })
    .await?;

    Ok(Redirect::back().with("success", "Status verifikasi artikel berhasil diperbarui."))
}
