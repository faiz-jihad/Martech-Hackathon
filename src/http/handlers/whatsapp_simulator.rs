use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::actions::ai::{active_ai_mode, handle_applicant_message};
use crate::actions::recovery::{build_copilot_brief, compute_priority};
use crate::models::{
    Applicant, Conversation, Message, RecoveryCase, RecoveryIntervention, User,
};

#[laravel::query]
pub struct WhatsAppQuery {
    pub applicant_id: Option<i64>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct SendMessageInput {
    pub applicant_id: i64,
    #[validate(required, max_length(1000))]
    pub message: String,
}

pub async fn index(Query(query): Query<WhatsAppQuery>) -> laravel::Result<Page> {
    let applicants = Applicant::query()
        .order_by(Applicant::id.asc())
        .get()
        .await?;
    let all_cases = RecoveryCase::query()
        .order_by(RecoveryCase::id.desc())
        .get()
        .await?;
    let all_convs = Conversation::query()
        .order_by(Conversation::id.desc())
        .get()
        .await?;

    let selected = if let Some(id) = query.applicant_id {
        applicants.iter().find(|a| a.id == id).cloned()
    } else {
        applicants.first().cloned()
    };

    let applicant_badges: Vec<_> = applicants
        .iter()
        .map(|a| {
            let rc = all_cases.iter().find(|c| c.applicant_id == a.id);
            let conv = all_convs.iter().find(|c| c.applicant_id == a.id);
            let badge = if a.consent_status == "revoked"
                || conv.is_some_and(|c| c.conversation_status == "stopped")
            {
                "STOP"
            } else if conv.is_some_and(|c| c.conversation_status == "handoff")
                || rc.is_some_and(|c| {
                    matches!(
                        c.recovery_status.as_str(),
                        "human_handoff" | "assigned" | "in_progress"
                    )
                })
            {
                "Perlu Petugas"
            } else if rc.is_some_and(|c| c.risk_tier == "high" || c.failed_attempts >= 2) {
                "Prioritas Tinggi"
            } else if matches!(a.onboarding_status.as_str(), "completed" | "activated") {
                "Selesai"
            } else {
                "Aktif"
            };
            json!({
                "applicant_id": a.id,
                "badge": badge,
            })
        })
        .collect();

    let (conversation, latest_case, messages, interventions, priority_info, copilot_brief) =
        if let Some(ref applicant) = selected {
            let conv = all_convs
                .iter()
                .find(|c| c.applicant_id == applicant.id)
                .cloned();
            let latest_case = all_cases
                .iter()
                .find(|c| c.applicant_id == applicant.id)
                .cloned();

            let msgs = if let Some(ref c) = conv {
                Message::query()
                    .filter(Message::conversation_id.eq(c.id))
                    .order_by(Message::id.asc())
                    .get()
                    .await?
            } else {
                vec![]
            };

            let ivs = RecoveryIntervention::query()
                .filter(RecoveryIntervention::applicant_id.eq(applicant.id))
                .order_by(RecoveryIntervention::id.desc())
                .limit(5)
                .get()
                .await?;

            let (prio, brief) = if let Some(ref c) = latest_case {
                let p = compute_priority(c);
                (
                    json!({ "label": p.label, "tier": p.tier, "reason": p.reason }),
                    Some(build_copilot_brief(applicant, c, &ivs, &msgs)),
                )
            } else {
                (json!(null), None)
            };

            (conv, latest_case, msgs, ivs, prio, brief)
        } else {
            (None, None, vec![], vec![], json!(null), None)
        };

    Ok(inertia::render(
        "Simulator/WhatsApp",
        props! {
            applicants => applicants,
            applicantBadges => applicant_badges,
            selectedApplicant => selected,
            conversation => conversation,
            latestCase => latest_case,
            messages => messages,
            interventions => interventions,
            priorityInfo => priority_info,
            copilotBrief => copilot_brief,
            aiMode => active_ai_mode(),
        },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<SendMessageInput>,
) -> laravel::Result<Redirect> {
    let applicant = Applicant::find_or_fail(input.applicant_id).await?;
    handle_applicant_message(applicant, &input.message, Some(user.id)).await?;

    Ok(Redirect::to(format!(
        "/simulator/whatsapp?applicant_id={}",
        input.applicant_id
    )))
}
