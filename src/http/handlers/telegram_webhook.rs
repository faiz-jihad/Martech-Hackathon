use laravel::prelude::*;
use serde_json::{Value, json};

use crate::actions::telegram::{
    ProcessOutcome, TelegramMode, active_mode, is_enabled, process_update, verify_webhook_secret,
};

/// Telegram Bot API webhook receiver (only active when TELEGRAM_ENABLED=true and TELEGRAM_MODE=webhook).
pub async fn receive(request: Request) -> laravel::Result<Json<Value>> {
    if !is_enabled() || active_mode() != TelegramMode::Webhook {
        return Err(laravel::abort(404));
    }

    let secret_header = request
        .headers()
        .get("x-telegram-bot-api-secret-token")
        .and_then(|v| v.to_str().ok());

    if !verify_webhook_secret(secret_header) {
        return Err(laravel::abort(401));
    }

    let raw_bytes = request.content().map(|b| b.to_vec()).unwrap_or_default();
    if raw_bytes.len() > 64 * 1024 {
        return Err(laravel::abort(413));
    }

    let update: Value = serde_json::from_slice(&raw_bytes)
        .map_err(|_| laravel::Error::msg("Invalid Telegram webhook JSON payload"))?;

    let outcome = process_update(&update).await?;
    let status = match outcome {
        ProcessOutcome::Processed { .. } => "processed",
        ProcessOutcome::Duplicate => "duplicate",
        ProcessOutcome::Unauthorized => "unauthorized",
        ProcessOutcome::RateLimited => "rate_limited",
        ProcessOutcome::RejectedPayload => "rejected",
        ProcessOutcome::Ignored => "ignored",
    };

    Ok(Json(json!({ "ok": true, "status": status })))
}

