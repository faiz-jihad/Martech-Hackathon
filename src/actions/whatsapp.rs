use hmac::{Hmac, KeyInit, Mac};
use laravel::http::client;
use laravel::model::{create, update};
use laravel::time::ToSpan;
use serde_json::{Value, json};
use sha2::Sha256;
use subtle::ConstantTimeEq;
use uuid::Uuid;

use crate::config::services::WhatsApp;
use crate::models::{Conversation, Message};

type HmacSha256 = Hmac<Sha256>;

pub struct OutboundResult {
    pub wa_message_id: String,
    pub delivery_status: String,
    pub retry_count: i32,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum AdapterMode {
    CloudApi,
    Sandbox,
}

pub fn active_mode() -> AdapterMode {
    let config = laravel::config();
    let wa = config.section::<WhatsApp>();
    let mode = wa.mode.as_deref().unwrap_or("sandbox").trim().to_lowercase();
    let has_creds = wa
        .access_token
        .as_deref()
        .is_some_and(|t| !t.trim().is_empty())
        && wa
            .phone_number_id
            .as_deref()
            .is_some_and(|p| !p.trim().is_empty());

    if mode == "cloud_api" && has_creds {
        AdapterMode::CloudApi
    } else {
        AdapterMode::Sandbox
    }
}

pub fn active_mode_label() -> &'static str {
    match active_mode() {
        AdapterMode::CloudApi => "cloud_api",
        AdapterMode::Sandbox => "sandbox",
    }
}

pub fn verify_token() -> Option<String> {
    let config = laravel::config();
    let wa = config.section::<WhatsApp>();
    wa.verify_token
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
}

pub fn verify_hub_signature(raw_body: &[u8], signature_header: Option<&str>) -> bool {
    let config = laravel::config();
    let wa = config.section::<WhatsApp>();
    let secret = wa
        .app_secret
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());

    let Some(secret) = secret else {
        // In sandbox mode without app secret, allow local mock webhooks; in cloud_api mode fail closed.
        return active_mode() == AdapterMode::Sandbox;
    };

    let Some(header) = signature_header.and_then(|h| h.strip_prefix("sha256=")) else {
        return false;
    };

    let Ok(expected_bytes) = hex::decode(header.trim()) else {
        return false;
    };

    let Ok(mut mac) = HmacSha256::new_from_slice(secret.as_bytes()) else {
        return false;
    };
    mac.update(raw_body);
    let computed = mac.finalize().into_bytes();

    if computed.len() != expected_bytes.len() {
        return false;
    }

    bool::from(computed.ct_eq(&expected_bytes))
}

pub fn initial_recovery_menu() -> (&'static str, Value) {
    let body = "Halo! Kami melihat proses pendaftaran SimInvest Anda belum selesai.\n\nApakah ada kendala yang bisa kami bantu?";
    let payload = json!({
        "type": "button",
        "body": { "text": body },
        "action": {
            "buttons": [
                { "type": "reply", "reply": { "id": "continue_onboarding", "title": "Lanjutkan pendaftaran" } },
                { "type": "reply", "reply": { "id": "need_help", "title": "Butuh bantuan" } },
                { "type": "reply", "reply": { "id": "opt_out_stop", "title": "Stop pengingat" } }
            ]
        }
    });
    (body, payload)
}

pub fn help_category_menu() -> (&'static str, Value) {
    let body = "Baik, kendala apa yang sedang Anda alami?";
    let payload = json!({
        "type": "list",
        "body": { "text": body },
        "action": {
            "button": "Pilih kendala",
            "sections": [{
                "title": "Bantuan Onboarding",
                "rows": [
                    { "id": "help_ekyc", "title": "Verifikasi selfie/e-KYC" },
                    { "id": "help_risk_profile", "title": "Profil risiko" },
                    { "id": "help_npwp", "title": "Persyaratan NPWP" },
                    { "id": "help_technical", "title": "Kendala teknis" },
                    { "id": "help_human_agent", "title": "Hubungi petugas" }
                ]
            }]
        }
    });
    (body, payload)
}

pub fn normalize_phone(phone: &str) -> String {
    let digits: String = phone.chars().filter(|c| c.is_ascii_digit()).collect();
    if let Some(rest) = digits.strip_prefix('0') {
        format!("62{rest}")
    } else {
        digits
    }
}

#[allow(clippy::too_many_arguments)]
pub async fn send_and_record_message(
    conv: &Conversation,
    recipient_phone: &str,
    sender_type: &str,
    message_type: &str,
    content: &str,
    ai_model: Option<String>,
    knowledge_reference: Option<String>,
    interactive_payload: Option<Value>,
) -> laravel::Result<Message> {
    let normalized_to = normalize_phone(recipient_phone);
    let graph_payload = if let Some(ref interactive) = interactive_payload {
        json!({
            "messaging_product": "whatsapp",
            "to": normalized_to,
            "type": "interactive",
            "interactive": interactive,
        })
    } else {
        json!({
            "messaging_product": "whatsapp",
            "to": normalized_to,
            "type": "text",
            "text": { "body": content },
        })
    };

    let result = dispatch_outbound(graph_payload).await;

    let msg = create!(Message {
        conversation_id: conv.id,
        sender_type,
        message_type,
        message_content: content,
        ai_model,
        knowledge_reference,
        wa_message_id: Some(result.wa_message_id),
        delivery_status: result.delivery_status,
        interactive_payload,
        retry_count: result.retry_count,
    })
    .await?;

    crate::actions::realtime::publish("message_created", conv.applicant_id);
    Ok(msg)
}

pub async fn send_template_message(
    conv: &Conversation,
    recipient_phone: &str,
    template_name: &str,
    language_code: &str,
    fallback_text: &str,
) -> laravel::Result<Message> {
    let normalized_to = normalize_phone(recipient_phone);
    let graph_payload = json!({
        "messaging_product": "whatsapp",
        "to": normalized_to,
        "type": "template",
        "template": {
            "name": template_name,
            "language": { "code": language_code }
        }
    });

    let result = dispatch_outbound(graph_payload).await;

    create!(Message {
        conversation_id: conv.id,
        sender_type: "ai",
        message_type: "reminder",
        message_content: fallback_text,
        ai_model: Some(format!("wa-template:{template_name}")),
        wa_message_id: Some(result.wa_message_id),
        delivery_status: result.delivery_status,
        retry_count: result.retry_count,
    })
    .await
}

pub async fn update_delivery_status(wa_message_id: &str, new_status: &str) -> laravel::Result<bool> {
    let Some(mut msg) = Message::query()
        .filter(Message::wa_message_id.eq(wa_message_id))
        .first()
        .await?
    else {
        return Ok(false);
    };

    let allowed = ["queued", "sent", "delivered", "read", "failed", "simulated"];
    if !allowed.contains(&new_status) {
        return Ok(false);
    }

    // Do not downgrade read -> delivered/sent on out-of-order status webhooks.
    let rank = |s: &str| match s {
        "queued" | "simulated" => 0,
        "sent" => 1,
        "delivered" => 2,
        "read" => 3,
        "failed" => 4,
        _ => 0,
    };

    if rank(new_status) < rank(&msg.delivery_status) && msg.delivery_status != "failed" {
        return Ok(true);
    }

    update!(msg {
        delivery_status: new_status,
    })
    .await?;

    Ok(true)
}

async fn dispatch_outbound(graph_payload: Value) -> OutboundResult {
    if active_mode() == AdapterMode::Sandbox {
        return OutboundResult {
            wa_message_id: format!("wamid.sandbox-{}", Uuid::new_v4()),
            delivery_status: "simulated".to_string(),
            retry_count: 0,
        };
    }

    let (url, token) = {
        let config = laravel::config();
        let wa = config.section::<WhatsApp>();
        let version = wa
            .api_version
            .as_deref()
            .filter(|v| !v.trim().is_empty())
            .unwrap_or("v21.0");
        let phone_id = wa.phone_number_id.as_deref().unwrap_or_default().trim();
        let token = wa
            .access_token
            .as_deref()
            .unwrap_or_default()
            .trim()
            .to_string();
        (
            format!("https://graph.facebook.com/{version}/{phone_id}/messages"),
            token,
        )
    };

    // Exponential backoff retry (up to 3 attempts on transient errors).
    let max_attempts = 3i32;
    let mut attempt = 0i32;

    while attempt < max_attempts {
        attempt += 1;
        match client::post(&url)
            .header("authorization", format!("Bearer {token}"))
            .timeout(8.seconds())
            .json(graph_payload.clone())
            .await
        {
            Ok(resp) if resp.successful() => {
                let parsed: Value = resp.json().unwrap_or_default();
                let wa_id = parsed["messages"][0]["id"]
                    .as_str()
                    .map(str::to_string)
                    .unwrap_or_else(|| format!("wamid.cloud-{}", Uuid::new_v4()));
                return OutboundResult {
                    wa_message_id: wa_id,
                    delivery_status: "sent".to_string(),
                    retry_count: attempt - 1,
                };
            }
            Ok(resp) => {
                let code = resp.status().as_u16();
                tracing::warn!(status = code, attempt = attempt, "WhatsApp Cloud API returned non-2xx.");
                if code < 500 && code != 429 {
                    break;
                }
            }
            Err(err) => {
                tracing::warn!(error = %err, attempt = attempt, "WhatsApp Cloud API request error.");
            }
        }

        if attempt < max_attempts {
            let backoff_ms = 250u64 * (1u64 << (attempt - 1));
            tokio::time::sleep(std::time::Duration::from_millis(backoff_ms)).await;
        }
    }

    OutboundResult {
        wa_message_id: format!("wamid.failed-{}", Uuid::new_v4()),
        delivery_status: "failed".to_string(),
        retry_count: attempt,
    }
}
