use laravel::auth::Authenticated;
use laravel::model::{create, update};
use laravel::prelude::*;
use serde_json::json;

use crate::actions::recovery::ensure_conversation;
use crate::actions::telegram;
use crate::models::{Applicant, AuditLog, Message, RecoveryCase, RecoveryIntervention, User};

#[laravel::input]
#[validate(authenticated)]
pub struct AgentReplyInput {
    #[validate(required, max_length(1000))]
    pub message: String,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    mut recovery_case: RecoveryCase,
    Valid(input): Valid<AgentReplyInput>,
) -> laravel::Result<Redirect> {
    let conv = ensure_conversation(recovery_case.applicant_id, Some(recovery_case.id)).await?;
    let trimmed = input.message.trim();

    if conv.channel == "telegram_temporary" {
        let applicant = Applicant::find_or_fail(recovery_case.applicant_id).await?;
        telegram::send_and_record_message(
            &conv,
            applicant.telegram_chat_id.as_deref().unwrap_or_default(),
            "agent",
            "text",
            trimmed,
            Some("human-agent-telegram".to_string()),
            None,
            None,
        )
        .await?;
    } else {
        create!(Message {
            conversation_id: conv.id,
            sender_type: "agent",
            message_type: "text",
            message_content: trimmed,
        })
        .await?;
    }

    update!(recovery_case {
        recovery_status: "in_progress",
        assigned_to: Some(user.id),
    })
    .await?;

    if let Some(mut latest_iv) = RecoveryIntervention::query()
        .filter(RecoveryIntervention::recovery_case_id.eq(recovery_case.id))
        .order_by(RecoveryIntervention::id.desc())
        .first()
        .await?
        && latest_iv.outcome != "completed"
    {
        update!(latest_iv {
            handoff_required: true,
            outcome: "escalated_handoff",
        })
        .await?;
    }

    create!(AuditLog {
        actor_id: Some(user.id),
        action: "recovery_case.agent_replied",
        entity_type: "recovery_cases",
        entity_id: Some(recovery_case.id),
        metadata: json!({ "conversation_id": conv.id }),
    })
    .await?;

    Ok(Redirect::back().with("success", "Balasan customer service terkirim ke Simulator WA."))
}

