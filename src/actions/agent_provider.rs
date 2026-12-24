use serde::Serialize;

use crate::actions::ai::active_ai_mode;
use crate::actions::whatsapp::active_mode_label;

/// Explicit separation of conversational agent provider from fallback/prototype LLM.
/// Meta Business Agent must NEVER be silently substituted or claimed active without real API credentials.
#[derive(Debug, Clone, Serialize)]
pub struct AgentProviderStatus {
    pub provider_id: &'static str,
    pub display_name: &'static str,
    pub status: &'static str,
    pub is_production_verified: bool,
    pub note: &'static str,
}

pub fn list_agent_providers() -> Vec<AgentProviderStatus> {
    let gemini_ready = active_ai_mode() == "gemini";
    let wa_cloud = active_mode_label() == "cloud_api";

    vec![
        AgentProviderStatus {
            provider_id: "meta_business_agent",
            display_name: "Meta Business Agent",
            status: "unverified_not_connected",
            is_production_verified: false,
            note: if wa_cloud {
                "WhatsApp Cloud API aktif, namun Meta Business Agent API belum diverifikasi."
            } else {
                "Belum terhubung — membutuhkan izin WABA/Meta Business Agent resmi PT Sinarmas Sekuritas (SiMona)."
            },
        },
        AgentProviderStatus {
            provider_id: "gemini_rag_prototype",
            display_name: "Gemini + Approved-KB RAG (Prototype)",
            status: if gemini_ready {
                "connected_prototype"
            } else {
                "not_configured"
            },
            is_production_verified: false,
            note: "Digunakan khusus sebagai adapter prototipe untuk pengujian percakapan lokal; bukan Meta Business Agent.",
        },
        AgentProviderStatus {
            provider_id: "approved_kb_fallback",
            display_name: "Approved Knowledge Base Deterministic Fallback",
            status: "active_fallback",
            is_production_verified: false,
            note: "Fallback aman ketika provider eksternal tidak tersedia atau melanggar guardrail.",
        },
        AgentProviderStatus {
            provider_id: "telegram_temporary_channel",
            display_name: "Telegram Bot (Temporary Testing Channel)",
            status: crate::actions::telegram::status_label(),
            is_production_verified: false,
            note: "Adapter pengujian sementara (polling/webhook) menuju engine AI & recovery yang sama; bukan kanal produksi.",
        },
    ]
}

pub fn active_prototype_provider_label() -> &'static str {
    if active_ai_mode() == "gemini" {
        "gemini_rag_prototype (Meta Business Agent: belum terverifikasi)"
    } else {
        "approved_kb_fallback (Meta Business Agent: belum terverifikasi)"
    }
}

