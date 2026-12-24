use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

use laravel::prelude::*;
use serde_json::json;
use subtle::ConstantTimeEq;
use uuid::Uuid;

use crate::actions::recovery::{
    EventContext, IngestOutcome, ingest_event, ingest_event_with_context,
};
use crate::config::services::Webhook;
use crate::http::handlers::{telegram_webhook, whatsapp_webhook};
use crate::models::Applicant;

#[laravel::input]
#[validate(anyone)]
pub struct ApiEventInput {
    pub applicant_id: i64,
    #[validate(required)]
    pub event_type: String,
    pub reason_code: Option<String>,
    pub idempotency_key: Option<String>,
}

#[laravel::input]
#[validate(anyone)]
pub struct SimInvestWebhookInput {
    pub applicant_id: Option<i64>,
    pub applicant_code: Option<String>,
    #[validate(required)]
    pub event_type: String,
    pub reason_code: Option<String>,
    pub idempotency_key: Option<String>,
    pub failed_attempts: Option<i32>,
    pub time_in_stage_hours: Option<f64>,
    pub previous_stage_delay_hours: Option<f64>,
    pub last_activity_hours: Option<f64>,
}

fn check_rate_limit(bucket: &str, max_per_min: u32) -> laravel::Result<()> {
    static LIMITER: OnceLock<Mutex<HashMap<String, (Instant, u32)>>> = OnceLock::new();
    let store = LIMITER.get_or_init(|| Mutex::new(HashMap::new()));
    let mut map = store.lock().unwrap_or_else(|e| e.into_inner());
    let now = Instant::now();
    let entry = map
        .entry(bucket.to_string())
        .or_insert((now, 0));

    if now.duration_since(entry.0) >= Duration::from_secs(60) {
        *entry = (now, 1);
        return Ok(());
    }

    entry.1 += 1;
    if entry.1 > max_per_min {
        return Err(laravel::abort(429));
    }
    Ok(())
}

fn verify_webhook_secret(request: &Request) -> laravel::Result<()> {
    let config = laravel::config();
    let expected = config
        .section::<Webhook>()
        .secret
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());

    let Some(expected) = expected else {
        tracing::error!("SIMINVEST_WEBHOOK_SECRET is not configured; denying webhook request.");
        return Err(laravel::abort(401));
    };

    let provided = request
        .headers()
        .get("x-webhook-secret")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .unwrap_or_default();

    let is_match = provided.len() == expected.len()
        && bool::from(provided.as_bytes().ct_eq(expected.as_bytes()));
    if !is_match {
        return Err(laravel::abort(401));
    }

    Ok(())
}

pub fn routes(route: &mut Router) {
    route.get("/version", async || {
        Json(json!({
            "laravel": laravel::VERSION,
            "app": "TEMAN DAFTAR — Adaptive Onboarding Recovery Intelligence",
            "positioning": "Intelligence layer behind SiMona (prototype)",
            "whatsapp_mode": crate::actions::whatsapp::active_mode_label(),
            "telegram_status": crate::actions::telegram::status_label(),
            "telegram_mode": crate::actions::telegram::active_mode_label(),
        }))
    });

    route.get("/webhooks/whatsapp", whatsapp_webhook::verify);
    route.post("/webhooks/whatsapp", async |request: Request| {
        check_rate_limit("whatsapp_webhook", 120)?;
        whatsapp_webhook::receive(request).await
    });

    route.post("/webhooks/telegram", async |request: Request| {
        check_rate_limit("telegram_webhook", 120)?;
        telegram_webhook::receive(request).await
    });

    route.post("/events", async |request: Request| {
        check_rate_limit("api_events", 120)?;
        verify_webhook_secret(&request)?;
        let input: ApiEventInput = request.parse()?;
        let key = input
            .idempotency_key
            .as_deref()
            .map(str::trim)
            .filter(|k| !k.is_empty())
            .map(str::to_string)
            .unwrap_or_else(|| format!("api-{}", Uuid::new_v4()));

        match ingest_event(
            input.applicant_id,
            input.event_type.trim(),
            input.reason_code,
            &key,
            None,
        )
        .await?
        {
            IngestOutcome::Duplicate(event) => Ok::<_, laravel::Error>(Json(json!({
                "status": "duplicate",
                "idempotency_key": event.idempotency_key,
                "event_id": event.id,
            }))),
            IngestOutcome::Processed {
                event,
                recovery_case,
                proactive_sent,
            } => Ok(Json(json!({
                "status": "processed",
                "event_id": event.id,
                "recovery_case_id": recovery_case.as_ref().map(|c| c.id),
                "risk_tier": recovery_case.as_ref().map(|c| c.risk_tier.clone()),
                "drop_off_score": recovery_case.as_ref().and_then(|c| c.drop_off_score),
                "recommended_action": recovery_case.as_ref().and_then(|c| c.recommended_action.clone()),
                "scoring_source": recovery_case.as_ref().map(|c| c.scoring_source.clone()),
                "proactive_sent": proactive_sent,
            }))),
        }
    });

    route.post("/webhooks/siminvest", async |request: Request| {
        check_rate_limit("siminvest_webhook", 120)?;
        verify_webhook_secret(&request)?;
        let input: SimInvestWebhookInput = request.parse()?;

        let applicant_id = if let Some(id) = input.applicant_id {
            id
        } else if let Some(ref code) = input.applicant_code {
            Applicant::query()
                .filter(Applicant::applicant_code.eq(code.trim()))
                .first_or_fail()
                .await?
                .id
        } else {
            return Err(laravel::Error::msg(
                "Wajib menyertakan applicant_id atau applicant_code.",
            ));
        };

        let key = input
            .idempotency_key
            .as_deref()
            .map(str::trim)
            .filter(|k| !k.is_empty())
            .map(str::to_string)
            .unwrap_or_else(|| format!("siminvest-{}", Uuid::new_v4()));

        let outcome = ingest_event_with_context(
            applicant_id,
            input.event_type.trim(),
            input.reason_code,
            &key,
            None,
            EventContext {
                failed_attempts: input.failed_attempts,
                time_in_stage_hours: input.time_in_stage_hours,
                previous_stage_delay_hours: input.previous_stage_delay_hours,
                last_activity_hours: input.last_activity_hours,
            },
        )
        .await?;

        match outcome {
            IngestOutcome::Duplicate(event) => Ok::<_, laravel::Error>(Json(json!({
                "status": "duplicate",
                "idempotency_key": event.idempotency_key,
                "event_id": event.id,
            }))),
            IngestOutcome::Processed {
                event,
                recovery_case,
                proactive_sent,
            } => Ok(Json(json!({
                "status": "processed",
                "event_id": event.id,
                "recovery_case_id": recovery_case.as_ref().map(|c| c.id),
                "risk_tier": recovery_case.as_ref().map(|c| c.risk_tier.clone()),
                "drop_off_score": recovery_case.as_ref().and_then(|c| c.drop_off_score),
                "recommended_action": recovery_case.as_ref().and_then(|c| c.recommended_action.clone()),
                "scoring_source": recovery_case.as_ref().map(|c| c.scoring_source.clone()),
                "friction_tag": recovery_case.as_ref().and_then(|c| c.friction_tag.clone()),
                "proactive_sent": proactive_sent,
            }))),
        }
    });
}
