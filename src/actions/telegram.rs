use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

use laravel::http::client;
use laravel::model::{create, update};
use laravel::time::ToSpan;
use serde_json::{Value, json};
use subtle::ConstantTimeEq;
use uuid::Uuid;

use crate::actions::ai::{ReplyChannel, handle_applicant_message_via_channel};
use crate::config::services::Telegram;
use crate::models::{Applicant, AuditLog, Conversation, Message, WebhookReceipt};

pub const MAX_TELEGRAM_MESSAGE_LEN: usize = 1000;
pub const TELEGRAM_RATE_LIMIT_PER_MIN: u32 = 20;

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum TelegramMode {
    Polling,
    Webhook,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ProcessOutcome {
    Processed {
        applicant_id: i64,
        command: String,
    },
    Duplicate,
    Unauthorized,
    RateLimited,
    RejectedPayload,
    Ignored,
}

pub struct OutboundTelegramResult {
    pub message_id: String,
    pub delivery_status: String,
    pub retry_count: i32,
}

fn config_section() -> Telegram {
    laravel::config().section::<Telegram>().clone()
}

pub fn is_enabled() -> bool {
    config_section()
        .enabled
        .as_deref()
        .map(|v| matches!(v.trim().to_lowercase().as_str(), "1" | "true" | "yes" | "on"))
        .unwrap_or(false)
}

pub fn is_token_configured() -> bool {
    config_section()
        .bot_token
        .as_deref()
        .is_some_and(|t| !t.trim().is_empty())
}

pub fn active_mode() -> TelegramMode {
    match config_section()
        .mode
        .as_deref()
        .unwrap_or("polling")
        .trim()
        .to_lowercase()
        .as_str()
    {
        "webhook" => TelegramMode::Webhook,
        _ => TelegramMode::Polling,
    }
}

pub fn active_mode_label() -> &'static str {
    match active_mode() {
        TelegramMode::Polling => "polling",
        TelegramMode::Webhook => "webhook",
    }
}

pub fn status_label() -> &'static str {
    if !is_enabled() {
        "disabled"
    } else if is_token_configured() {
        "enabled_temporary_channel"
    } else {
        "enabled_simulated_no_token"
    }
}

fn api_base() -> String {
    config_section()
        .api_base
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("https://api.telegram.org")
        .trim_end_matches('/')
        .to_string()
}

/// Constant-time check for Telegram's X-Telegram-Bot-Api-Secret-Token header.
/// Fails closed if webhook secret is not configured.
pub fn verify_webhook_secret(header_value: Option<&str>) -> bool {
    let cfg = config_section();
    let expected = cfg
        .webhook_secret
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());

    let Some(expected) = expected else {
        tracing::error!("TELEGRAM_WEBHOOK_SECRET is not configured; denying webhook request.");
        return false;
    };

    let provided = header_value.map(str::trim).unwrap_or_default();
    provided.len() == expected.len() && bool::from(provided.as_bytes().ct_eq(expected.as_bytes()))
}

pub fn check_rate_limit(chat_id: &str, max_per_min: u32) -> bool {
    static LIMITER: OnceLock<Mutex<HashMap<String, (Instant, u32)>>> = OnceLock::new();
    let store = LIMITER.get_or_init(|| Mutex::new(HashMap::new()));
    let mut map = store.lock().unwrap_or_else(|e| e.into_inner());
    let now = Instant::now();
    let entry = map.entry(chat_id.to_string()).or_insert((now, 0));

    if now.duration_since(entry.0) >= Duration::from_secs(60) {
        *entry = (now, 1);
        return true;
    }

    entry.1 += 1;
    entry.1 <= max_per_min
}

pub async fn process_update(update: &Value) -> laravel::Result<ProcessOutcome> {
    let Some(update_id) = update["update_id"].as_i64() else {
        return Ok(ProcessOutcome::RejectedPayload);
    };

    // Idempotency & replay defense via webhook_receipts unique external_id.
    let ext_id = format!("tg_update:{update_id}");
    if !record_receipt(&ext_id, "update", update).await? {
        return Ok(ProcessOutcome::Duplicate);
    }

    // Handle inline keyboard callback replies identically to WhatsApp interactive IDs.
    if let Some(cb) = update.get("callback_query") {
        let chat_id = cb["message"]["chat"]["id"]
            .as_i64()
            .map(|id| id.to_string())
            .unwrap_or_default();
        let data = cb["data"].as_str().unwrap_or_default();
        if chat_id.is_empty() || data.is_empty() {
            return Ok(ProcessOutcome::Ignored);
        }

        if let Some(cb_id) = cb["id"].as_str() {
            let _ = answer_callback_query(cb_id).await;
        }

        let mapped = map_callback_data(data);
        return process_chat_text(&chat_id, &mapped).await;
    }

    let Some(msg) = update.get("message") else {
        return Ok(ProcessOutcome::Ignored);
    };

    let Some(chat_id_num) = msg["chat"]["id"].as_i64() else {
        return Ok(ProcessOutcome::RejectedPayload);
    };
    let chat_id = chat_id_num.to_string();

    if !check_rate_limit(&chat_id, TELEGRAM_RATE_LIMIT_PER_MIN) {
        let _ = send_raw_text(
            &chat_id,
            "Pesan terlalu cepat. Mohon tunggu sekitar 1 menit sebelum mengirim pesan berikutnya.",
            None,
        )
        .await;
        return Ok(ProcessOutcome::RateLimited);
    }

    // Reject photos, documents, voice notes, etc. to prevent KTP/NPWP/selfie collection on Telegram.
    let has_media = msg.get("photo").is_some()
        || msg.get("document").is_some()
        || msg.get("video").is_some()
        || msg.get("voice").is_some()
        || msg.get("audio").is_some();
    if has_media {
        let _ = send_raw_text(
            &chat_id,
            "Demi keamanan data pribadi Anda, mohon JANGAN mengirim foto KTP, NPWP, selfie, atau dokumen apa pun melalui Telegram. Unggah dokumen hanya melalui aplikasi resmi SimInvest.",
            None,
        )
        .await;
        create!(AuditLog {
            action: "telegram.media_rejected",
            entity_type: "webhook_receipts",
            metadata: json!({ "update_id": update_id }),
        })
        .await?;
        return Ok(ProcessOutcome::RejectedPayload);
    }

    let Some(raw_text) = msg["text"].as_str() else {
        return Ok(ProcessOutcome::Ignored);
    };

    let text = raw_text.trim();
    if text.is_empty() || text.chars().count() > MAX_TELEGRAM_MESSAGE_LEN {
        let _ = send_raw_text(
            &chat_id,
            "Pesan tidak valid atau melebihi batas 1.000 karakter. Mohon kirim pesan teks yang lebih ringkas.",
            None,
        )
        .await;
        return Ok(ProcessOutcome::RejectedPayload);
    }

    process_chat_text(&chat_id, text).await
}

async fn process_chat_text(chat_id: &str, text: &str) -> laravel::Result<ProcessOutcome> {
    let trimmed = text.trim();
    let lower = trimmed.to_lowercase();

    // Handle /start <APPLICANT_CODE> safe account linking (never trusts Telegram @username).
    if let Some(code) = parse_start_code(trimmed) {
        match link_chat_to_applicant(chat_id, code).await? {
            Ok(applicant) => {
                handle_applicant_message_via_channel(
                    applicant.clone(),
                    "halo",
                    None,
                    ReplyChannel::Telegram,
                )
                .await?;
                return Ok(ProcessOutcome::Processed {
                    applicant_id: applicant.id,
                    command: "start_linked".to_string(),
                });
            }
            Err(reason) => {
                let _ = send_raw_text(chat_id, reason, None).await;
                create!(AuditLog {
                    action: "telegram.link_rejected",
                    entity_type: "applicants",
                    metadata: json!({ "reason": reason }),
                })
                .await?;
                return Ok(ProcessOutcome::Unauthorized);
            }
        }
    }

    // Lookup existing verified link by numeric telegram_chat_id (never username).
    let Some(applicant) = find_applicant_by_chat_id(chat_id).await? else {
        create!(AuditLog {
            action: "telegram.unknown_sender_rejected",
            entity_type: "applicants",
            metadata: json!({ "chat_id_present": true }),
        })
        .await?;
        let _ = send_raw_text(
            chat_id,
            "Akun Telegram ini belum terhubung ke data pendaftaran SimInvest. Untuk pengujian, kirim /start <KODE_PENDAFTARAN> Anda (contoh: /start APP-2026-0001). Jangan kirim NIK, KTP, NPWP, atau OTP di Telegram.",
            None,
        )
        .await;
        return Ok(ProcessOutcome::Unauthorized);
    };

    // Route slash commands cleanly into the single shared AI / recovery handler.
    let (normalized_input, command_label) = if lower == "/start" || lower.starts_with("/start@") {
        ("halo", "start")
    } else if lower == "/help" || lower.starts_with("/help@") {
        ("Butuh bantuan", "help")
    } else if lower == "/stop" || lower.starts_with("/stop@") {
        ("STOP", "stop")
    } else if lower == "/resume" || lower.starts_with("/resume@") {
        ("START", "resume")
    } else if lower == "/handoff" || lower.starts_with("/handoff@") {
        ("Saya ingin bicara dengan petugas CS", "handoff")
    } else {
        (trimmed, "text")
    };

    handle_applicant_message_via_channel(
        applicant.clone(),
        normalized_input,
        None,
        ReplyChannel::Telegram,
    )
    .await?;

    Ok(ProcessOutcome::Processed {
        applicant_id: applicant.id,
        command: command_label.to_string(),
    })
}

fn parse_start_code(text: &str) -> Option<&str> {
    let mut parts = text.split_whitespace();
    let cmd = parts.next()?.to_lowercase();
    if cmd != "/start" && !cmd.starts_with("/start@") {
        return None;
    }
    let code = parts.next()?.trim();
    if code.is_empty() {
        return None;
    }
    Some(code)
}

pub async fn find_applicant_by_chat_id(chat_id: &str) -> laravel::Result<Option<Applicant>> {
    let clean = chat_id.trim();
    if clean.is_empty() {
        return Ok(None);
    }

    Applicant::query()
        .filter(Applicant::telegram_chat_id.eq(clean))
        .first()
        .await
}

pub async fn link_chat_to_applicant(
    chat_id: &str,
    applicant_code: &str,
) -> laravel::Result<Result<Applicant, &'static str>> {
    let clean_chat = chat_id.trim();
    let clean_code = applicant_code.trim();
    if clean_chat.is_empty() || clean_code.is_empty() {
        return Ok(Err("Kode pendaftaran tidak valid."));
    }

    // Prevent one chat from hijacking/switching into a different applicant record.
    if let Some(existing_chat_owner) = find_applicant_by_chat_id(clean_chat).await? {
        if existing_chat_owner.applicant_code.eq_ignore_ascii_case(clean_code) {
            return Ok(Ok(existing_chat_owner));
        }
        return Ok(Err(
            "Akun Telegram ini sudah terhubung ke pendaftaran lain dan tidak dapat berpindah akun.",
        ));
    }

    let Some(mut applicant) = Applicant::query()
        .filter(Applicant::applicant_code.eq(clean_code))
        .first()
        .await?
    else {
        return Ok(Err(
            "Kode pendaftaran tidak ditemukan. Pastikan kode Anda benar atau hubungi petugas resmi.",
        ));
    };

    if let Some(existing_id) = applicant.telegram_chat_id.as_deref()
        && existing_id != clean_chat
    {
        return Ok(Err(
            "Kode pendaftaran ini sudah terhubung ke akun Telegram lain.",
        ));
    }

    update!(applicant {
        telegram_chat_id: Some(clean_chat.to_string()),
    })
    .await?;

    create!(AuditLog {
        action: "telegram.account_linked",
        entity_type: "applicants",
        entity_id: Some(applicant.id),
        metadata: json!({ "applicant_code": applicant.applicant_code }),
    })
    .await?;

    Ok(Ok(applicant))
}

fn map_callback_data(data: &str) -> String {
    match data {
        "continue_onboarding" => {
            "Bagaimana tahapan melanjutkan pendaftaran SimInvest?".to_string()
        }
        "need_help" => "Butuh bantuan".to_string(),
        "opt_out_stop" => "STOP".to_string(),
        "help_ekyc" => "Kenapa verifikasi selfie e-KYC saya gagal?".to_string(),
        "help_risk_profile" => "Bagaimana cara mengisi profil risiko?".to_string(),
        "help_npwp" => "Bagaimana persyaratan NPWP untuk pendaftaran?".to_string(),
        "help_technical" => "Saya mengalami kendala teknis saat unggah dokumen KTP.".to_string(),
        "help_human_agent" => "Saya ingin bicara dengan petugas CS".to_string(),
        other => other.to_string(),
    }
}

fn build_inline_markup(interactive_payload: &Value) -> Option<Value> {
    if let Some(buttons) = interactive_payload["action"]["buttons"].as_array() {
        let rows: Vec<Value> = buttons
            .iter()
            .filter_map(|b| {
                let id = b["reply"]["id"].as_str()?;
                let title = b["reply"]["title"].as_str()?;
                Some(json!([{ "text": title, "callback_data": id }]))
            })
            .collect();
        if !rows.is_empty() {
            return Some(json!({ "inline_keyboard": rows }));
        }
    }

    if let Some(sections) = interactive_payload["action"]["sections"].as_array() {
        let mut rows: Vec<Value> = Vec::new();
        for section in sections {
            if let Some(items) = section["rows"].as_array() {
                for item in items {
                    if let (Some(id), Some(title)) = (item["id"].as_str(), item["title"].as_str()) {
                        rows.push(json!([{ "text": title, "callback_data": id }]));
                    }
                }
            }
        }
        if !rows.is_empty() {
            return Some(json!({ "inline_keyboard": rows }));
        }
    }

    None
}

#[allow(clippy::too_many_arguments)]
pub async fn send_and_record_message(
    conv: &Conversation,
    chat_id: &str,
    sender_type: &str,
    message_type: &str,
    content: &str,
    ai_model: Option<String>,
    knowledge_reference: Option<String>,
    interactive_payload: Option<Value>,
) -> laravel::Result<Message> {
    let markup = interactive_payload.as_ref().and_then(build_inline_markup);
    let result = send_raw_text(chat_id, content, markup).await;

    let msg = create!(Message {
        conversation_id: conv.id,
        sender_type,
        message_type,
        message_content: content,
        ai_model,
        knowledge_reference,
        wa_message_id: Some(result.message_id),
        delivery_status: result.delivery_status,
        interactive_payload,
        retry_count: result.retry_count,
    })
    .await?;

    crate::actions::realtime::publish("message_created", conv.applicant_id);
    Ok(msg)
}

/// Sends a message via Telegram Bot API without ever logging the bot token.
/// Falls back cleanly to `simulated` status when disabled or token is empty.
pub async fn send_raw_text(
    chat_id: &str,
    text: &str,
    reply_markup: Option<Value>,
) -> OutboundTelegramResult {
    if chat_id.trim().is_empty() || !is_enabled() || !is_token_configured() {
        return OutboundTelegramResult {
            message_id: format!("tg.sandbox-{}", Uuid::new_v4()),
            delivery_status: "simulated".to_string(),
            retry_count: 0,
        };
    }

    let token = config_section()
        .bot_token
        .as_deref()
        .unwrap_or_default()
        .trim()
        .to_string();
    let url = format!("{}/bot{token}/sendMessage", api_base());

    let mut payload = json!({
        "chat_id": chat_id.trim(),
        "text": text,
    });
    if let Some(markup) = reply_markup {
        payload["reply_markup"] = markup;
    }

    let mut attempts = 0i32;
    while attempts < 2 {
        attempts += 1;
        match client::post(&url)
            .timeout(8.seconds())
            .json(payload.clone())
            .await
        {
            Ok(resp) if resp.successful() => {
                let parsed: Value = resp.json().unwrap_or_default();
                let msg_id = parsed["result"]["message_id"]
                    .as_i64()
                    .map(|id| format!("tg.{id}"))
                    .unwrap_or_else(|| format!("tg.sent-{}", Uuid::new_v4()));
                return OutboundTelegramResult {
                    message_id: msg_id,
                    delivery_status: "sent".to_string(),
                    retry_count: attempts - 1,
                };
            }
            Ok(resp) => {
                let status = resp.status().as_u16();
                // Never include URL/token in logs.
                tracing::warn!(status = status, attempt = attempts, "Telegram sendMessage returned non-2xx.");
                if status < 500 && status != 429 {
                    break;
                }
            }
            Err(_) => {
                // Deliberately omit raw error text because reqwest errors can include the full URL containing the token.
                tracing::warn!(attempt = attempts, "Telegram sendMessage transport error (token redacted).");
            }
        }
    }

    OutboundTelegramResult {
        message_id: format!("tg.failed-{}", Uuid::new_v4()),
        delivery_status: "failed".to_string(),
        retry_count: attempts,
    }
}

async fn answer_callback_query(callback_query_id: &str) {
    if !is_enabled() || !is_token_configured() {
        return;
    }
    let token = config_section()
        .bot_token
        .as_deref()
        .unwrap_or_default()
        .trim()
        .to_string();
    let url = format!("{}/bot{token}/answerCallbackQuery", api_base());
    let _ = client::post(&url)
        .timeout(5.seconds())
        .json(json!({ "callback_query_id": callback_query_id }))
        .await;
}

/// Long-polling helper for local development (`TELEGRAM_MODE=polling`).
pub async fn poll_once(offset: &mut i64) -> laravel::Result<usize> {
    if !is_enabled() || !is_token_configured() {
        return Err(laravel::Error::msg(
            "TELEGRAM_ENABLED=true dan TELEGRAM_BOT_TOKEN wajib diisi untuk polling.",
        ));
    }

    let token = config_section()
        .bot_token
        .as_deref()
        .unwrap_or_default()
        .trim()
        .to_string();
    let url = format!(
        "{}/bot{token}/getUpdates?offset={offset}&timeout=20",
        api_base()
    );

    let resp = client::get(&url)
        .timeout(25.seconds())
        .await
        .map_err(|_| laravel::Error::msg("Gagal menghubungi Telegram getUpdates (token disembunyikan)."))?;

    if !resp.successful() {
        return Err(laravel::Error::msg(format!(
            "Telegram getUpdates gagal dengan status HTTP {}.",
            resp.status().as_u16()
        )));
    }

    let parsed: Value = resp
        .json()
        .map_err(|_| laravel::Error::msg("Respons JSON Telegram tidak valid."))?;

    let mut count = 0usize;
    if let Some(updates) = parsed["result"].as_array() {
        for upd in updates {
            if let Some(id) = upd["update_id"].as_i64()
                && id >= *offset
            {
                *offset = id + 1;
            }
            let _ = process_update(upd).await?;
            count += 1;
        }
    }

    Ok(count)
}

async fn record_receipt(
    external_id: &str,
    event_kind: &str,
    payload: &Value,
) -> laravel::Result<bool> {
    if WebhookReceipt::query()
        .filter(WebhookReceipt::external_id.eq(external_id))
        .first()
        .await?
        .is_some()
    {
        return Ok(false);
    }

    create!(WebhookReceipt {
        provider: "telegram",
        external_id,
        event_kind,
        payload: payload.clone(),
        processed_at: laravel::now().timestamp(),
    })
    .await?;

    Ok(true)
}

