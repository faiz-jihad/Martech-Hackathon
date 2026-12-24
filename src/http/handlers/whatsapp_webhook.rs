use laravel::model::create;
use laravel::prelude::*;
use serde_json::{Value, json};

use crate::actions::ai::handle_applicant_message;
use crate::actions::whatsapp::{
    normalize_phone, update_delivery_status, verify_hub_signature, verify_token,
};
use crate::models::{Applicant, AuditLog, WebhookReceipt};

fn query_param<'a>(request: &'a Request, key: &str) -> Option<&'a str> {
    request.uri().query()?.split('&').find_map(|pair| {
        let (k, v) = pair.split_once('=')?;
        if k == key { Some(v) } else { None }
    })
}

/// Meta WhatsApp Cloud API GET webhook verification handshake.
pub async fn verify(request: Request) -> laravel::Result<String> {
    let Some(expected) = verify_token() else {
        tracing::error!("WHATSAPP_VERIFY_TOKEN is not configured.");
        return Err(laravel::abort(403));
    };

    if query_param(&request, "hub.mode") == Some("subscribe")
        && query_param(&request, "hub.verify_token") == Some(expected.as_str())
    {
        return Ok(query_param(&request, "hub.challenge")
            .unwrap_or_default()
            .to_string());
    }

    Err(laravel::abort(403))
}

/// Meta WhatsApp Cloud API POST webhook receiver (incoming messages, interactive replies, delivery statuses).
pub async fn receive(request: Request) -> laravel::Result<Json<Value>> {
    let raw_bytes = request.content().map(|b| b.to_vec()).unwrap_or_default();
    let sig = request
        .headers()
        .get("x-hub-signature-256")
        .and_then(|v| v.to_str().ok());

    if !verify_hub_signature(&raw_bytes, sig) {
        return Err(laravel::abort(401));
    }

    let payload: Value = serde_json::from_slice(&raw_bytes)
        .map_err(|_| laravel::Error::msg("Invalid WhatsApp webhook JSON payload"))?;

    let mut processed_messages = 0usize;
    let mut processed_statuses = 0usize;
    let mut duplicates = 0usize;

    let Some(entries) = payload["entry"].as_array() else {
        return Ok(Json(json!({ "status": "ignored", "reason": "no_entry" })));
    };

    for entry in entries {
        let Some(changes) = entry["changes"].as_array() else {
            continue;
        };
        for change in changes {
            let value = &change["value"];

            if let Some(statuses) = value["statuses"].as_array() {
                for status_obj in statuses {
                    let Some(wamid) = status_obj["id"].as_str() else {
                        continue;
                    };
                    let Some(status_name) = status_obj["status"].as_str() else {
                        continue;
                    };
                    let ext_id = format!("status:{wamid}:{status_name}");

                    if record_receipt("whatsapp", &ext_id, "status", status_obj).await? {
                        if update_delivery_status(wamid, status_name).await? {
                            processed_statuses += 1;
                        }
                    } else {
                        duplicates += 1;
                    }
                }
            }

            if let Some(messages) = value["messages"].as_array() {
                for msg in messages {
                    let Some(wamid) = msg["id"].as_str() else {
                        continue;
                    };
                    let ext_id = format!("msg:{wamid}");
                    if !record_receipt("whatsapp", &ext_id, "message", msg).await? {
                        duplicates += 1;
                        continue;
                    }

                    let from_raw = msg["from"].as_str().unwrap_or_default();
                    let Some(applicant) = find_applicant_by_phone(from_raw).await? else {
                        create!(AuditLog {
                            action: "whatsapp.unknown_sender_ignored",
                            entity_type: "webhook_receipts",
                            metadata: json!({ "wamid": wamid }),
                        })
                        .await?;
                        continue;
                    };

                    let extracted = extract_message_intent(msg);
                    if let Some(text) = extracted {
                        // handle_applicant_message already sends the interactive menu once for "Butuh bantuan".
                        let normalized_text = if text == "__MENU_HELP__" {
                            "Butuh bantuan"
                        } else {
                            &text
                        };
                        handle_applicant_message(applicant, normalized_text, None).await?;
                        processed_messages += 1;
                    }
                }
            }
        }
    }

    Ok(Json(json!({
        "status": "ok",
        "processed_messages": processed_messages,
        "processed_statuses": processed_statuses,
        "duplicates": duplicates,
    })))
}

async fn record_receipt(
    provider: &str,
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
        provider,
        external_id,
        event_kind,
        payload: payload.clone(),
        processed_at: laravel::now().timestamp(),
    })
    .await?;

    Ok(true)
}

async fn find_applicant_by_phone(from: &str) -> laravel::Result<Option<Applicant>> {
    let target = normalize_phone(from);
    if target.is_empty() {
        return Ok(None);
    }

    let applicants = Applicant::query().get().await?;
    Ok(applicants
        .into_iter()
        .find(|a| normalize_phone(&a.phone_simulated) == target))
}

fn extract_message_intent(msg: &Value) -> Option<String> {
    match msg["type"].as_str().unwrap_or_default() {
        "text" => msg["text"]["body"].as_str().map(str::to_string),
        "interactive" => {
            let interactive = &msg["interactive"];
            let id = interactive["button_reply"]["id"]
                .as_str()
                .or_else(|| interactive["list_reply"]["id"].as_str())
                .unwrap_or_default();
            let title = interactive["button_reply"]["title"]
                .as_str()
                .or_else(|| interactive["list_reply"]["title"].as_str())
                .unwrap_or_default();

            let mapped = match id {
                "need_help" => "__MENU_HELP__".to_string(),
                "opt_out_stop" => "STOP".to_string(),
                "continue_onboarding" => {
                    "Bagaimana tahapan melanjutkan pendaftaran SimInvest?".to_string()
                }
                "help_ekyc" => "Kenapa verifikasi selfie e-KYC saya gagal?".to_string(),
                "help_risk_profile" => "Bagaimana cara mengisi profil risiko?".to_string(),
                "help_npwp" => "Bagaimana persyaratan NPWP untuk pendaftaran?".to_string(),
                "help_technical" => {
                    "Saya mengalami kendala teknis saat unggah dokumen KTP.".to_string()
                }
                "help_human_agent" => "Saya ingin bicara dengan petugas CS".to_string(),
                _ => title.to_string(),
            };

            if mapped.is_empty() {
                None
            } else {
                Some(mapped)
            }
        }
        "button" => msg["button"]["text"].as_str().map(str::to_string),
        _ => None,
    }
}
