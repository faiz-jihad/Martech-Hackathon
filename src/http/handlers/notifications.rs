use laravel::auth::Authenticated;
use laravel::prelude::*;
use serde_json::json;

use crate::models::{Applicant, Conversation, KnowledgeGap, Message, RecoveryCase, User};

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Json<serde_json::Value>> {
    let cases = RecoveryCase::query()
        .order_by(RecoveryCase::updated_at.desc())
        .get()
        .await?;
    let applicants = Applicant::query().get().await?;

    let mut items = Vec::new();

    // 1. Urgent human handoff cases (visible to CS and Admin).
    for c in cases
        .iter()
        .filter(|c| c.recovery_status == "human_handoff")
        .take(5)
    {
        let code = applicants
            .iter()
            .find(|a| a.id == c.applicant_id)
            .map(|a| a.applicant_code.as_str())
            .unwrap_or("USER");
        items.push(json!({
            "id": format!("handoff-{}", c.id),
            "title": "Perlu Penanganan Petugas",
            "body": format!("{code} menunggu tindak lanjut ({}).", c.issue_category),
            "severity": "urgent",
            "href": format!("/simulator/whatsapp?applicant_id={}", c.applicant_id),
        }));
    }

    // 2. Recent STOP / opt-out applicants (visible to CS and Admin).
    for a in applicants
        .iter()
        .filter(|a| a.consent_status == "revoked")
        .take(3)
    {
        items.push(json!({
            "id": format!("stop-{}", a.id),
            "title": "Pengingat Dihentikan (STOP)",
            "body": format!("{} mencabut izin pesan proaktif.", a.applicant_code),
            "severity": "warning",
            "href": format!("/simulator/whatsapp?applicant_id={}", a.id),
        }));
    }

    // 3. Pending Knowledge Gaps (visible ONLY to Admin).
    if user.is_admin() {
        let pending_gaps = KnowledgeGap::query()
            .filter(KnowledgeGap::status.eq("pending_review"))
            .order_by(KnowledgeGap::occurrences.desc())
            .limit(3)
            .get()
            .await?;

        for g in pending_gaps {
            items.push(json!({
                "id": format!("gap-{}", g.id),
                "title": "Knowledge Gap Baru",
                "body": format!("Pertanyaan berulang ({}x) menunggu review admin.", g.occurrences),
                "severity": "info",
                "href": "/intelligence",
            }));
        }
    }

    // 4. Recent incoming applicant messages (WhatsApp / Telegram) so CS/Admin see live chat activity in Dynamic Island.
    let recent_msgs = Message::query()
        .filter(Message::sender_type.eq("applicant"))
        .order_by(Message::id.desc())
        .limit(5)
        .get()
        .await?;
    if !recent_msgs.is_empty() {
        let convs = Conversation::query().get().await?;
        for m in recent_msgs {
            if let Some(conv) = convs.iter().find(|c| c.id == m.conversation_id) {
                let code = applicants
                    .iter()
                    .find(|a| a.id == conv.applicant_id)
                    .map(|a| a.applicant_code.as_str())
                    .unwrap_or("USER");
                let preview: String = m.message_content.chars().take(60).collect();
                items.push(json!({
                    "id": format!("msg-{}", m.id),
                    "title": format!("Pesan Baru dari {code}"),
                    "body": preview,
                    "severity": "info",
                    "href": format!("/simulator/whatsapp?applicant_id={}", conv.applicant_id),
                }));
            }
        }
    }

    let unread_count = items.len();
    Ok(Json(json!({
        "unreadCount": unread_count,
        "items": items,
        "generatedAt": laravel::now().timestamp(),
    })))
}

