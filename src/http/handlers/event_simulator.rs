use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use uuid::Uuid;

use crate::actions::recovery::{IngestOutcome, ingest_event};
use crate::models::{Applicant, OnboardingEvent, User};

#[laravel::input]
#[validate(authenticated)]
pub struct SimulateEventInput {
    pub applicant_id: i64,
    #[validate(required)]
    pub event_type: String,
    pub reason_code: Option<String>,
    pub idempotency_key: Option<String>,
}

pub async fn index() -> laravel::Result<Page> {
    let applicants = Applicant::query()
        .order_by(Applicant::id.asc())
        .get()
        .await?;

    let recent_events = OnboardingEvent::query()
        .with(OnboardingEvent::applicant)
        .order_by(OnboardingEvent::id.desc())
        .limit(25)
        .get()
        .await?;

    Ok(inertia::render(
        "Simulator/Events",
        props! {
            applicants => applicants,
            recentEvents => recent_events,
        },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<SimulateEventInput>,
) -> laravel::Result<Redirect> {
    let key = input
        .idempotency_key
        .as_deref()
        .map(str::trim)
        .filter(|k| !k.is_empty())
        .map(str::to_string)
        .unwrap_or_else(|| format!("sim-{}", Uuid::new_v4()));

    let outcome = ingest_event(
        input.applicant_id,
        input.event_type.trim(),
        input.reason_code,
        &key,
        Some(user.id),
    )
    .await?;

    let msg = match outcome {
        IngestOutcome::Duplicate(ev) => format!(
            "Event duplikat diabaikan secara idempotent (idempotency_key: {}).",
            ev.idempotency_key
        ),
        IngestOutcome::Processed {
            event,
            recovery_case,
            proactive_sent,
        } => match (recovery_case, proactive_sent) {
            (Some(rc), true) => format!(
                "Event {} diproses. Recovery case #{} dibuat dan pesan proaktif dikirim ke Simulator WA.",
                event.event_type, rc.id
            ),
            (Some(rc), false) => format!(
                "Event {} diproses. Recovery case #{} dibuat/diperbarui (tanpa pesan proaktif).",
                event.event_type, rc.id
            ),
            (None, _) => format!("Event {} berhasil dicatat.", event.event_type),
        },
    };

    Ok(Redirect::back().with("success", msg))
}

