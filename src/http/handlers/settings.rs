use laravel::inertia::{self, Page, props};
use serde_json::json;

use crate::actions::agent_provider::list_agent_providers;
use crate::actions::recovery::{MAX_REMINDERS, MIN_REMINDER_INTERVAL_HOURS};
use crate::actions::whatsapp::active_mode_label;
use crate::models::{KnowledgeArticle, User};

pub async fn index() -> laravel::Result<Page> {
    let articles = KnowledgeArticle::query().get().await?;
    let users = User::query().get().await?;

    let kb_total = articles.len();
    let kb_approved = articles
        .iter()
        .filter(|a| a.verification_status == "approved")
        .count();
    let admin_count = users.iter().filter(|u| u.role == "admin").count();
    let cs_count = users.iter().filter(|u| u.role != "admin").count();

    Ok(inertia::render(
        "Settings/Index",
        props! {
            summary => json!({
                "kbTotal": kb_total,
                "kbApproved": kb_approved,
                "maxReminders": MAX_REMINDERS,
                "minIntervalHours": MIN_REMINDER_INTERVAL_HOURS,
                "whatsappMode": active_mode_label(),
                "adminCount": admin_count,
                "csCount": cs_count,
            }),
            providers => list_agent_providers(),
        },
    ))
}
