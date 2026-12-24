use std::time::Instant;

use laravel::db;
use laravel::model::{create, update};
use laravel::time::{Dates, ToSpan};
use serde_json::json;

use crate::actions::agent_provider::active_prototype_provider_label;
use crate::actions::ml::{RiskFeatures, predict_drop_off_risk};
use crate::actions::whatsapp::{
    initial_recovery_menu, send_and_record_message, send_template_message,
};
use crate::models::{
    Applicant, AuditLog, Conversation, Message, OnboardingEvent, RecoveryCase,
    RecoveryIntervention, RecoveryTrace,
};

pub const MAX_REMINDERS: i32 = 2;
pub const MIN_REMINDER_INTERVAL_HOURS: i64 = 24;

pub struct EventClassification {
    pub stage: &'static str,
    pub onboarding_status: &'static str,
    pub category: Option<&'static str>,
    pub default_reason: &'static str,
    pub initial_message: Option<&'static str>,
    pub kb_reference: Option<&'static str>,
}

#[derive(Default)]
pub struct EventContext {
    pub failed_attempts: Option<i32>,
    pub time_in_stage_hours: Option<f64>,
    pub previous_stage_delay_hours: Option<f64>,
    pub last_activity_hours: Option<f64>,
}

pub struct NbraDecision {
    pub recommended_action: &'static str,
    pub strategy_label: &'static str,
    pub strategy_step: i32,
    pub recovery_status: &'static str,
    pub strategy_reason: String,
    pub should_send_proactive: bool,
}

pub struct PriorityInfo {
    pub rank: u8,
    pub label: &'static str,
    pub reason: &'static str,
    pub tier: &'static str,
}

/// Unified multi-factor priority rule shared by Ringkasan, Kasus Recovery, and CS WhatsApp Hub.
pub fn compute_priority(case: &RecoveryCase) -> PriorityInfo {
    if case.recovery_status == "human_handoff" {
        PriorityInfo {
            rank: 0,
            label: "Tinggi",
            reason: "Menunggu penanganan petugas (eskalasi aktif)",
            tier: "high",
        }
    } else if case.failed_attempts >= 2 {
        PriorityInfo {
            rank: 1,
            label: "Tinggi",
            reason: "Kendala berulang — perlu pendampingan segera",
            tier: "high",
        }
    } else if case.risk_tier == "high"
        || matches!(case.issue_category.as_str(), "ekyc" | "document")
    {
        PriorityInfo {
            rank: 2,
            label: "Tinggi",
            reason: "Tahap verifikasi berdampak besar pada kelanjutan",
            tier: "high",
        }
    } else if case.risk_tier == "medium" {
        PriorityInfo {
            rank: 3,
            label: "Sedang",
            reason: "Perlu klarifikasi agar pengguna tidak berhenti",
            tier: "medium",
        }
    } else {
        PriorityInfo {
            rank: 4,
            label: "Rendah",
            reason: "Pantau perkembangan tanpa mengganggu pengguna",
            tier: "low",
        }
    }
}

/// Deterministic, zero-hallucination 6-point Copilot Brief for CS agents during human handoff.
pub fn build_copilot_brief(
    applicant: &Applicant,
    case: &RecoveryCase,
    interventions: &[RecoveryIntervention],
    messages: &[Message],
) -> serde_json::Value {
    let given_guides: Vec<String> = interventions
        .iter()
        .map(|i| format!("Tahap {}: {}", i.strategy_step, i.strategy_label))
        .collect();
    let user_msg_count = messages.iter().filter(|m| m.sender_type == "applicant").count();
    let stage_label = match applicant.current_stage.as_str() {
        "registration" => "Pendaftaran Awal",
        "document_upload" => "Unggah Dokumen KTP",
        "ekyc" => "Verifikasi Wajah (e-KYC)",
        "risk_profile" => "Profil Risiko",
        "npwp" => "Informasi NPWP",
        "verification" => "Sedang Diverifikasi",
        "completed" => "Pendaftaran Selesai",
        "activated" => "Akun Aktif",
        other => other,
    };
    let next_action = match case.issue_category.as_str() {
        "ekyc" => "Arahkan pengecekan pencahayaan, lensa bersih, dan ulangi selfie langsung di aplikasi resmi SimInvest.",
        "document" => "Minta pengguna foto ulang KTP di alas gelap tanpa flash lalu unggah melalui aplikasi resmi SimInvest.",
        "risk_profile" => "Jelaskan arti istilah profil risiko secara netral tanpa memilihkan jawaban kuesioner.",
        "npwp" => "Berikan panduan NPWP sesuai SOP resmi atau eskalasi ke tim kepatuhan jika kasus khusus.",
        _ => "Tanyakan bagian terakhir yang membuat pengguna terhenti tanpa mengulang pertanyaan sebelumnya.",
    };
    let draft_reply = match case.issue_category.as_str() {
        "ekyc" => format!(
            "Halo, saya petugas layanan SimInvest. Saya melihat kendala pada tahap {stage_label} (sudah {}x percobaan). Silakan coba di area terang tanpa cahaya dari belakang lalu ulangi di aplikasi resmi SimInvest. Demi keamanan, jangan kirim foto selfie/KTP melalui WhatsApp. Apakah ada pesan error tertentu yang muncul?",
            case.failed_attempts.max(1)
        ),
        "document" => "Halo, saya petugas layanan SimInvest. Untuk unggah KTP yang terkendala, silakan letakkan KTP di latar gelap polos, matikan flash, dan pastikan keempat sudut terlihat utuh saat mengunggah di aplikasi resmi SimInvest. Jangan kirim foto KTP melalui WhatsApp.".to_string(),
        "risk_profile" => "Halo, saya petugas layanan SimInvest. Profil risiko diisi mandiri sesuai kondisi dan tujuan Anda. Bagian istilah mana yang ingin saya jelaskan artinya secara netral?".to_string(),
        "npwp" => "Halo, saya petugas layanan SimInvest. Saya bantu cek kebutuhan informasi NPWP Anda sesuai panduan resmi tanpa meminta Anda mengirim foto dokumen di WhatsApp. Kendala apa yang sedang Anda alami pada kolom NPWP?".to_string(),
        _ => "Halo, saya petugas layanan SimInvest. Saya sudah membaca riwayat sebelumnya agar Anda tidak perlu mengulang. Boleh sampaikan kendala terakhir yang muncul di aplikasi?".to_string(),
    };
    let escalation_reason = case
        .handoff_reason
        .clone()
        .unwrap_or_else(|| compute_priority(case).reason.to_string());

    json!({
        "summary": case.issue_reason,
        "stage": stage_label,
        "failedAttempts": case.failed_attempts,
        "interactionCount": user_msg_count,
        "givenGuides": given_guides,
        "escalationReason": escalation_reason,
        "recommendedNextAction": next_action,
        "draftReply": draft_reply,
        "guardrailReminder": "Jangan meminta KTP/NPWP/selfie/OTP di WhatsApp & jangan memilihkan jawaban profil risiko.",
    })
}

pub fn friendly_strategy_label(code: &str) -> &'static str {
    match code {
        "guided_step_recovery" => "Panduan sederhana langkah awal",
        "guided_alternative_recovery" => "Panduan alternatif (percobaan lanjutan)",
        "light_education" => "Penjelasan netral arti pertanyaan",
        "proactive_human_handoff" => "Eskalasi langsung ke petugas",
        "respect_stop_no_contact" => "Tahan pesan (pengguna meminta berhenti)",
        "wait_quietly" => "Pantau tanpa mengirim pengingat",
        _ => "Pantau perkembangan pendaftaran",
    }
}

pub fn alternative_recovery_message(category: &str) -> &'static str {
    match category {
        "ekyc" => "Kami melihat verifikasi wajah Anda kembali terkendala. Mari coba cara alternatif: (1) pindah ke dekat jendela atau lampu terang tanpa cahaya dari belakang, (2) lepas kacamata/masker/topi dan bersihkan lensa kamera, (3) pastikan koneksi internet stabil lalu ulangi di aplikasi resmi SimInvest. Jika tetap gagal, ketik PETUGAS agar tim kami membantu. Jangan kirim foto selfie/KTP melalui WhatsApp.",
        "document" => "Pengunggahan KTP masih mengalami kendala. Coba cara alternatif: (1) letakkan KTP di atas permukaan gelap/polos, (2) matikan flash agar tidak memantulkan cahaya pada plastik KTP, (3) pastikan keempat sudut kartu masuk layar dan ukuran file tidak terlalu besar, lalu unggah kembali di aplikasi resmi SimInvest. Jika masih gagal, ketik PETUGAS. Jangan kirim foto KTP melalui WhatsApp.",
        "npwp" => "Jika informasi NPWP Anda belum sesuai panduan dasar (misalnya status belum punya NPWP atau perubahan data), kami dapat menghubungkan Anda langsung dengan petugas resmi agar mendapatkan arahan yang akurat.",
        _ => "Kami melihat kendala Anda masih berlanjut. Silakan coba ulangi langkah di aplikasi resmi SimInvest, atau ketik PETUGAS agar tim layanan resmi dapat mendampingi Anda secara langsung.",
    }
}

pub fn classify_event(event_type: &str) -> Option<EventClassification> {
    match event_type {
        "REGISTRATION_STARTED" => Some(EventClassification {
            stage: "registration",
            onboarding_status: "in_progress",
            category: None,
            default_reason: "Calon investor memulai pendaftaran.",
            initial_message: None,
            kb_reference: None,
        }),
        "DOCUMENT_UPLOAD_FAILED" => Some(EventClassification {
            stage: "document_upload",
            onboarding_status: "failed",
            category: Some("document"),
            default_reason: "Pengunggahan dokumen identitas gagal di portal resmi.",
            initial_message: Some(
                "Halo, kami melihat pengunggahan dokumen Anda belum berhasil. Pastikan foto KTP jelas, tidak blur, dan tidak terpotong, lalu unggah kembali melalui aplikasi resmi SimInvest. Jangan mengirim foto dokumen melalui WhatsApp.",
            ),
            kb_reference: Some("Panduan Unggah Dokumen Identitas (KTP)"),
        }),
        "EKYC_FAILED" => Some(EventClassification {
            stage: "ekyc",
            onboarding_status: "failed",
            category: Some("ekyc"),
            default_reason: "Verifikasi selfie e-KYC belum berhasil.",
            initial_message: Some(
                "Halo, kami mendeteksi verifikasi selfie e-KYC Anda belum berhasil. Coba ulangi di halaman verifikasi resmi SimInvest dengan pencahayaan yang cukup dan pastikan wajah terlihat utuh. Jangan mengirim foto identitas atau selfie melalui WhatsApp.",
            ),
            kb_reference: Some("Panduan Verifikasi Selfie e-KYC"),
        }),
        "RISK_PROFILE_PENDING" => Some(EventClassification {
            stage: "risk_profile",
            onboarding_status: "in_progress",
            category: Some("risk_profile"),
            default_reason: "Pertanyaan profil risiko belum diselesaikan.",
            initial_message: Some(
                "Halo, tahap profil risiko Anda masih menunggu penyelesaian. Profil risiko membantu Anda memahami toleransi risiko pribadi dan wajib diisi secara mandiri di aplikasi resmi SimInvest. Ada bagian pertanyaan yang ingin Anda pahami pengertiannya?",
            ),
            kb_reference: Some("Memahami Pertanyaan Profil Risiko"),
        }),
        "NPWP_PENDING" => Some(EventClassification {
            stage: "npwp",
            onboarding_status: "in_progress",
            category: Some("npwp"),
            default_reason: "Informasi administrasi NPWP belum diselesaikan.",
            initial_message: Some(
                "Halo, informasi NPWP pada pendaftaran Anda masih belum lengkap. Jika Anda sudah memiliki NPWP, silakan lengkapi di portal resmi. Jika memiliki kendala khusus, kami dapat membantu menghubungkan Anda dengan customer service.",
            ),
            kb_reference: Some("Ketentuan Dasar Informasi NPWP"),
        }),
        "VERIFICATION_PROCESSING" => Some(EventClassification {
            stage: "verification",
            onboarding_status: "verifying",
            category: None,
            default_reason: "Pendaftaran sedang dalam proses verifikasi normal oleh tim internal.",
            initial_message: None,
            kb_reference: None,
        }),
        "ONBOARDING_COMPLETED" => Some(EventClassification {
            stage: "completed",
            onboarding_status: "completed",
            category: None,
            default_reason: "Pendaftaran onboarding selesai.",
            initial_message: None,
            kb_reference: None,
        }),
        "ACCOUNT_ACTIVATED" => Some(EventClassification {
            stage: "activated",
            onboarding_status: "activated",
            category: None,
            default_reason: "Akun investasi berhasil diaktifkan.",
            initial_message: None,
            kb_reference: None,
        }),
        _ => None,
    }
}

pub fn classify_friction_tag(category: &str, reason_code: Option<&str>) -> &'static str {
    let lower = reason_code.unwrap_or_default().to_lowercase();
    if lower.contains("light") || lower.contains("dark") || lower.contains("selfie") {
        "selfie_lighting"
    } else if lower.contains("blur") || lower.contains("crop") || lower.contains("ktp") {
        "ktp_blur_or_crop"
    } else if lower.contains("risk") || lower.contains("profil") || lower.contains("confus") {
        "risk_term_confusion"
    } else if lower.contains("npwp") || lower.contains("tax") || lower.contains("pajak") {
        "npwp_missing_or_unclear"
    } else if lower.contains("consent") || lower.contains("stop") {
        "consent_missing"
    } else {
        match category {
            "ekyc" => "selfie_lighting",
            "document" => "ktp_blur_or_crop",
            "risk_profile" => "risk_term_confusion",
            "npwp" => "npwp_missing_or_unclear",
            _ => "general_onboarding",
        }
    }
}

pub fn decide_next_best_action(
    consent_status: &str,
    risk_tier: &str,
    failed_attempts: i32,
    scoring_source: &str,
    factors: &[String],
) -> NbraDecision {
    decide_adaptive_action(
        "ekyc",
        consent_status,
        risk_tier,
        failed_attempts,
        0,
        "none",
        scoring_source,
        factors,
    )
}

#[allow(clippy::too_many_arguments)]
pub fn decide_adaptive_action(
    category: &str,
    consent_status: &str,
    risk_tier: &str,
    failed_attempts: i32,
    prior_interventions_count: i32,
    prior_response_status: &str,
    scoring_source: &str,
    factors: &[String],
) -> NbraDecision {
    let factor_summary = factors.join(", ");
    let step = (prior_interventions_count + 1).max(failed_attempts.max(1));

    if consent_status != "granted" {
        return NbraDecision {
            recommended_action: "respect_stop_no_contact",
            strategy_label: friendly_strategy_label("respect_stop_no_contact"),
            strategy_step: step,
            recovery_status: "pending_recovery",
            strategy_reason: format!(
                "Hard rule kepatuhan: consent='{consent_status}'. Komunikasi proaktif diblokir meskipun risk_tier='{risk_tier}'."
            ),
            should_send_proactive: false,
        };
    }

    // Hard escalation rule: 3+ attempts, or 2+ failures with high drop-off risk, or NPWP repeat failure.
    let should_escalate = step >= 3
        || (failed_attempts >= 2 && risk_tier == "high")
        || (category == "npwp" && prior_interventions_count >= 1);

    if should_escalate {
        return NbraDecision {
            recommended_action: "proactive_human_handoff",
            strategy_label: friendly_strategy_label("proactive_human_handoff"),
            strategy_step: step.min(3),
            recovery_status: "human_handoff",
            strategy_reason: format!(
                "Kendala berulang ({failed_attempts}x gagal, intervensi ke-{step}, respons sebelumnya='{prior_response_status}', risiko='{risk_tier}' via {scoring_source}: {factor_summary}); eskalasi ke petugas resmi."
            ),
            should_send_proactive: true,
        };
    }

    // Second attempt on e-KYC / KTP adapts to an alternative guide instead of repeating step 1.
    if (failed_attempts >= 2 || prior_interventions_count >= 1)
        && matches!(category, "ekyc" | "document")
    {
        return NbraDecision {
            recommended_action: "guided_alternative_recovery",
            strategy_label: friendly_strategy_label("guided_alternative_recovery"),
            strategy_step: 2,
            recovery_status: "ai_assistance",
            strategy_reason: format!(
                "Strategi adaptif tahap 2 ({category}): bantuan awal belum menuntaskan kendala (respons sebelumnya='{prior_response_status}'); kirim panduan alternatif ({scoring_source}: {factor_summary})."
            ),
            should_send_proactive: true,
        };
    }

    if category == "risk_profile" {
        return NbraDecision {
            recommended_action: "light_education",
            strategy_label: friendly_strategy_label("light_education"),
            strategy_step: step,
            recovery_status: "ai_assistance",
            strategy_reason: format!(
                "Tahap profil risiko: berikan penjelasan netral arti pertanyaan tanpa mengarahkan jawaban ({scoring_source}: {factor_summary})."
            ),
            should_send_proactive: true,
        };
    }

    match risk_tier {
        "high" => NbraDecision {
            recommended_action: "guided_step_recovery",
            strategy_label: friendly_strategy_label("guided_step_recovery"),
            strategy_step: 1,
            recovery_status: "ai_assistance",
            strategy_reason: format!(
                "Risiko drop-off tinggi ({scoring_source}: {factor_summary}); kirim panduan langkah sederhana via KB resmi."
            ),
            should_send_proactive: true,
        },
        "medium" => NbraDecision {
            recommended_action: "light_education",
            strategy_label: friendly_strategy_label("light_education"),
            strategy_step: 1,
            recovery_status: "ai_assistance",
            strategy_reason: format!(
                "Risiko menengah ({scoring_source}: {factor_summary}); beri penjelasan singkat sesuai tahap."
            ),
            should_send_proactive: true,
        },
        _ => NbraDecision {
            recommended_action: "wait_quietly",
            strategy_label: friendly_strategy_label("wait_quietly"),
            strategy_step: 1,
            recovery_status: "monitoring",
            strategy_reason: format!(
                "Risiko rendah ({scoring_source}: {factor_summary}); tahan pesan proaktif untuk mencegah message fatigue."
            ),
            should_send_proactive: false,
        },
    }
}

pub enum IngestOutcome {
    Duplicate(OnboardingEvent),
    Processed {
        event: OnboardingEvent,
        recovery_case: Option<Box<RecoveryCase>>,
        proactive_sent: bool,
    },
}

pub async fn ingest_event(
    applicant_id: i64,
    event_type: &str,
    reason_code: Option<String>,
    idempotency_key: &str,
    actor_id: Option<i64>,
) -> laravel::Result<IngestOutcome> {
    ingest_event_with_context(
        applicant_id,
        event_type,
        reason_code,
        idempotency_key,
        actor_id,
        EventContext::default(),
    )
    .await
}

pub async fn ingest_event_with_context(
    applicant_id: i64,
    event_type: &str,
    reason_code: Option<String>,
    idempotency_key: &str,
    actor_id: Option<i64>,
    context: EventContext,
) -> laravel::Result<IngestOutcome> {
    let started = Instant::now();
    let mut steps = Vec::new();
    steps.push(json!({
        "step": "Webhook diterima",
        "status": "PASS",
        "detail": format!("event_type={event_type}, key={idempotency_key}")
    }));

    if let Some(existing) = OnboardingEvent::query()
        .filter(OnboardingEvent::idempotency_key.eq(idempotency_key))
        .first()
        .await?
    {
        steps.push(json!({
            "step": "Validasi",
            "status": "STOPPED",
            "detail": format!("Duplikat idempotency_key={idempotency_key}; diabaikan idempotent.")
        }));
        let _ = create!(RecoveryTrace {
            applicant_id: Some(existing.applicant_id),
            event_type,
            idempotency_key: Some(idempotency_key.to_string()),
            overall_status: "DUPLICATE_STOPPED",
            stop_reason: Some("Duplicate idempotency_key detected.".to_string()),
            duration_ms: started.elapsed().as_millis() as i32,
            steps: json!(steps),
            data_source: "SIMULATION",
        })
        .await;
        return Ok(IngestOutcome::Duplicate(existing));
    }

    let classification = classify_event(event_type).ok_or_else(|| {
        laravel::Error::msg(format!("Tipe event tidak dikenal: {event_type}"))
    })?;
    steps.push(json!({
        "step": "Validasi",
        "status": "PASS",
        "detail": format!("Event valid → stage={}", classification.stage)
    }));

    let applicant = Applicant::find_or_fail(applicant_id).await?;
    let now = laravel::now().timestamp();

    let prior_stage_failures = OnboardingEvent::query()
        .filter(OnboardingEvent::applicant_id.eq(applicant.id))
        .filter(OnboardingEvent::event_type.eq(event_type))
        .count()
        .await? as i32;

    let failed_attempts = if classification.category.is_some() {
        context
            .failed_attempts
            .unwrap_or_else(|| prior_stage_failures + 1)
    } else {
        0
    };

    let help_request_count = if let Some(conv) = Conversation::query()
        .filter(Conversation::applicant_id.eq(applicant.id))
        .order_by(Conversation::id.desc())
        .first()
        .await?
    {
        Message::query()
            .filter(Message::conversation_id.eq(conv.id))
            .filter(Message::sender_type.eq("applicant"))
            .count()
            .await? as i32
    } else {
        0
    };

    let prior_interventions = RecoveryIntervention::query()
        .filter(RecoveryIntervention::applicant_id.eq(applicant.id))
        .order_by(RecoveryIntervention::id.desc())
        .get()
        .await?;

    let prior_same_category_count = if let Some(cat) = classification.category {
        prior_interventions
            .iter()
            .filter(|i| i.issue_category == cat)
            .count() as i32
    } else {
        0
    };
    let prior_response_status = prior_interventions
        .first()
        .map(|i| {
            if i.user_responded {
                "responded"
            } else {
                "no_response"
            }
        })
        .unwrap_or("none");

    steps.push(json!({
        "step": "Context Analysis",
        "status": "PASS",
        "detail": format!(
            "source={}, prev_status={}, consent={}, failed_attempts={}, help_requests={}, prior_interventions={}",
            applicant.data_source, applicant.onboarding_status, applicant.consent_status, failed_attempts, help_request_count, prior_same_category_count
        )
    }));

    let prediction = if classification.category.is_some() {
        Some(
            predict_drop_off_risk(RiskFeatures {
                onboarding_stage: classification.stage,
                time_in_stage_hours: context.time_in_stage_hours.unwrap_or(6.0),
                failed_attempts,
                help_request_count,
                previous_stage_delay_hours: context.previous_stage_delay_hours.unwrap_or(1.5),
                last_activity_hours: context.last_activity_hours.unwrap_or(4.0),
            })
            .await,
        )
    } else {
        None
    };

    let (event, recovery_case, proactive_sent) = db::transaction(async |_| {
        let event = create!(OnboardingEvent {
            applicant_id: applicant.id,
            event_type,
            stage: classification.stage,
            reason_code: reason_code.clone(),
            metadata: json!({
                "source": "adaptive_recovery_engine",
                "failed_attempts": failed_attempts,
            }),
            idempotency_key,
            occurred_at: now,
        })
        .await?;

        let blocker = if classification.category.is_some() {
            reason_code
                .clone()
                .or_else(|| Some(classification.default_reason.to_string()))
        } else {
            None
        };

        let mut applicant_tx = applicant.clone();
        update!(applicant_tx {
            current_stage: classification.stage,
            onboarding_status: classification.onboarding_status,
            blocker_reason: blocker,
            last_activity_at: now,
        })
        .await?;

        let mut recovery_case: Option<Box<RecoveryCase>> = None;
        let mut proactive_sent = false;

        // Close-loop tracking: if applicant moved to a new stage, mark prior open interventions as resumed.
        for mut iv in prior_interventions.iter().cloned() {
            if iv.stage != classification.stage
                && !iv.user_resumed_onboarding
                && matches!(iv.outcome.as_str(), "pending" | "responded" | "escalated_handoff")
            {
                let next_outcome = if matches!(event_type, "ONBOARDING_COMPLETED" | "ACCOUNT_ACTIVATED") {
                    "completed"
                } else {
                    "resumed"
                };
                update!(iv {
                    user_resumed_onboarding: true,
                    resumed_at: Some(now),
                    outcome: next_outcome,
                    resolved_at: if next_outcome == "completed" { Some(now) } else { iv.resolved_at },
                })
                .await?;
            }
        }

        if matches!(event_type, "ONBOARDING_COMPLETED" | "ACCOUNT_ACTIVATED") {
            let open_cases = RecoveryCase::query()
                .filter(RecoveryCase::applicant_id.eq(applicant.id))
                .filter(RecoveryCase::recovery_status.ne("resolved"))
                .filter(RecoveryCase::recovery_status.ne("closed"))
                .get()
                .await?;

            let next_status = if event_type == "ONBOARDING_COMPLETED" {
                "resolved"
            } else {
                "closed"
            };

            let cancelled_count = open_cases.len();
            for mut case in open_cases {
                update!(case {
                    recovery_status: next_status,
                    resolved_at: Some(now),
                })
                .await?;
                recovery_case = Some(Box::new(case));
            }

            // Ensure any same-stage open interventions are also marked completed.
            for mut iv in prior_interventions.iter().cloned() {
                if iv.outcome != "completed" && iv.outcome != "opted_out" {
                    update!(iv {
                        user_resumed_onboarding: true,
                        resumed_at: iv.resumed_at.or(Some(now)),
                        outcome: "completed",
                        resolved_at: Some(now),
                    })
                    .await?;
                }
            }

            if cancelled_count > 0 {
                create!(AuditLog {
                    actor_id,
                    action: "reminders.cancelled_on_completion",
                    entity_type: "applicants",
                    entity_id: Some(applicant.id),
                    metadata: json!({
                        "event_type": event_type,
                        "cancelled_cases": cancelled_count,
                    }),
                })
                .await?;
            }
        } else if let (Some(category), Some(prediction)) = (classification.category, &prediction) {
            let friction_tag = classify_friction_tag(category, reason_code.as_deref());
            let decision = decide_adaptive_action(
                category,
                &applicant.consent_status,
                &prediction.risk_tier,
                failed_attempts,
                prior_same_category_count,
                prior_response_status,
                &prediction.scoring_source,
                &prediction.factors,
            );

            let issue_reason = reason_code
                .as_deref()
                .filter(|r| !r.trim().is_empty())
                .map(|r| format!("{} ({r})", classification.default_reason))
                .unwrap_or_else(|| classification.default_reason.to_string());

            let handoff_reason = if decision.recommended_action == "proactive_human_handoff" {
                Some(decision.strategy_reason.clone())
            } else {
                None
            };

            let case = create!(RecoveryCase {
                applicant_id: applicant.id,
                onboarding_event_id: Some(event.id),
                issue_category: category,
                issue_reason,
                recovery_status: decision.recovery_status,
                reminder_count: 0,
                handoff_reason,
                ai_summary: Some(format!(
                    "Tahap {}: {} | Risiko: {}",
                    decision.strategy_step, decision.strategy_label, prediction.risk_tier
                )),
                drop_off_score: Some(prediction.drop_off_score),
                risk_tier: &prediction.risk_tier,
                recommended_action: Some(decision.recommended_action.to_string()),
                strategy_reason: Some(decision.strategy_reason.clone()),
                scoring_source: &prediction.scoring_source,
                friction_tag: Some(friction_tag.to_string()),
                failed_attempts,
            })
            .await?;

            let iv_outcome = if decision.recommended_action == "proactive_human_handoff" {
                "escalated_handoff"
            } else if applicant.consent_status != "granted" {
                "blocked_consent"
            } else if !decision.should_send_proactive {
                "monitoring"
            } else {
                "pending"
            };

            create!(RecoveryIntervention {
                recovery_case_id: Some(case.id),
                applicant_id: applicant.id,
                issue_category: category,
                stage: classification.stage,
                strategy_code: decision.recommended_action,
                strategy_label: decision.strategy_label,
                strategy_step: decision.strategy_step,
                prior_response_status,
                intervened_at: now,
                handoff_required: decision.recommended_action == "proactive_human_handoff",
                outcome: iv_outcome,
                data_source: &applicant.data_source,
            })
            .await?;

            let conv = ensure_conversation(applicant.id, Some(case.id)).await?;

            if decision.should_send_proactive {
                if decision.recommended_action == "proactive_human_handoff" {
                    let outbound = "Kami melihat Anda sudah beberapa kali mengalami kendala pada tahap ini. Untuk mempercepat penyelesaian tanpa mengulang dari awal, percakapan Anda kami teruskan ke petugas customer service resmi. Jangan mengirim foto KTP/NPWP/selfie melalui WhatsApp.";
                    send_and_record_message(
                        &conv,
                        &applicant.phone_simulated,
                        "system",
                        "handoff",
                        outbound,
                        Some(format!("nbra:{}", decision.recommended_action)),
                        classification.kb_reference.map(str::to_string),
                        None,
                    )
                    .await?;
                } else if decision.recommended_action == "guided_alternative_recovery" {
                    let alt_msg = alternative_recovery_message(category);
                    send_and_record_message(
                        &conv,
                        &applicant.phone_simulated,
                        "ai",
                        "text",
                        alt_msg,
                        Some(format!("nbra:{}", decision.recommended_action)),
                        classification.kb_reference.map(str::to_string),
                        None,
                    )
                    .await?;
                } else {
                    let (_, menu_payload) = initial_recovery_menu();
                    let contextual_body = classification
                        .initial_message
                        .map(|intro| {
                            format!(
                                "{intro}\n\nAnda dapat memilih opsi di bawah, melanjutkan sendiri di aplikasi resmi SimInvest, atau ketik STOP untuk berhenti menerima pengingat."
                            )
                        })
                        .unwrap_or_else(|| initial_recovery_menu().0.to_string());
                    send_and_record_message(
                        &conv,
                        &applicant.phone_simulated,
                        "ai",
                        "quick_reply",
                        &contextual_body,
                        Some(format!("nbra:{}", decision.recommended_action)),
                        classification.kb_reference.map(str::to_string),
                        Some(menu_payload),
                    )
                    .await?;
                }
                proactive_sent = true;
            } else if applicant.consent_status != "granted" {
                create!(Message {
                    conversation_id: conv.id,
                    sender_type: "system",
                    message_type: "warning",
                    message_content: "Pengiriman proaktif diblokir karena status consent pengguna bukan 'granted'.",
                })
                .await?;
            }

            recovery_case = Some(Box::new(case));
        }

        create!(AuditLog {
            actor_id,
            action: "onboarding_event.ingested",
            entity_type: "onboarding_events",
            entity_id: Some(event.id),
            metadata: json!({
                "event_type": event_type,
                "applicant_id": applicant.id,
                "proactive_sent": proactive_sent,
                "failed_attempts": failed_attempts,
            }),
        })
        .await?;

        Ok::<_, laravel::Error>((event, recovery_case, proactive_sent))
    })
    .await?;

    let mut overall_status = "COMPLETED";
    let mut stop_reason: Option<String> = None;

    if matches!(event_type, "ONBOARDING_COMPLETED" | "ACCOUNT_ACTIVATED") {
        steps.push(json!({ "step": "Eligibility Check", "status": "STOPPED", "detail": "Pendaftaran sudah selesai/aktif; pengingat dibatalkan." }));
        steps.push(json!({ "step": "Status Tracking", "status": "PASS", "detail": format!("Kasus terbuka diperbarui ke {}", if event_type == "ONBOARDING_COMPLETED" { "resolved" } else { "closed" }) }));
        overall_status = "RESOLVED_NO_CONTACT";
        stop_reason = Some("Onboarding completed/activated — recovery cancelled.".to_string());
    } else if event_type == "VERIFICATION_PROCESSING" {
        steps.push(json!({ "step": "Eligibility Check", "status": "STOPPED", "detail": "Sedang dalam proses verifikasi normal; pengingat ditahan." }));
        overall_status = "PAUSED_VERIFYING";
        stop_reason = Some("Verification in progress — no reminder sent.".to_string());
    } else if let Some(ref rc) = recovery_case {
        let eligible = applicant.consent_status == "granted";
        steps.push(json!({
            "step": "Eligibility Check",
            "status": if eligible { "PASS" } else { "STOPPED" },
            "detail": if eligible {
                "consent=granted, belum selesai, belum verifikasi."
            } else {
                "Diblokir: consent pengguna bukan 'granted' (STOP/opt-out)."
            }
        }));
        steps.push(json!({
            "step": "Recovery Intelligence",
            "status": "PASS",
            "detail": format!(
                "source={}, risk={} ({:.0}%), action={}",
                rc.scoring_source,
                rc.risk_tier,
                rc.drop_off_score.unwrap_or(0.0) * 100.0,
                rc.recommended_action.as_deref().unwrap_or("none")
            )
        }));
        steps.push(json!({
            "step": "Conversational Agent",
            "status": if proactive_sent { "PASS" } else { "SKIPPED" },
            "detail": active_prototype_provider_label()
        }));
        steps.push(json!({
            "step": "Response",
            "status": if proactive_sent { "PASS" } else { "STOPPED" },
            "detail": if proactive_sent { "Pesan terkirim melalui adapter WhatsApp (sandbox/cloud)." } else { "Pengiriman proaktif ditahan." }
        }));
        steps.push(json!({
            "step": "Status Tracking",
            "status": "PASS",
            "detail": format!("Recovery case #{} status={}", rc.id, rc.recovery_status)
        }));
        if !proactive_sent {
            overall_status = "BLOCKED_OR_HELD";
            stop_reason = rc.strategy_reason.clone();
        }
    } else {
        steps.push(json!({ "step": "Eligibility Check", "status": "SKIPPED", "detail": "Event non-hambatan (monitoring)." }));
        overall_status = "MONITORED";
    }

    let _ = create!(RecoveryTrace {
        applicant_id: Some(event.applicant_id),
        event_type,
        idempotency_key: Some(idempotency_key.to_string()),
        overall_status,
        stop_reason,
        duration_ms: started.elapsed().as_millis() as i32,
        steps: json!(steps),
        data_source: "SIMULATION",
    })
    .await;

    Ok(IngestOutcome::Processed {
        event,
        recovery_case,
        proactive_sent,
    })
}

pub async fn ensure_conversation(
    applicant_id: i64,
    recovery_case_id: Option<i64>,
) -> laravel::Result<Conversation> {
    ensure_conversation_for_channel(applicant_id, recovery_case_id, "simona_whatsapp_simulator")
        .await
}

pub async fn ensure_conversation_for_channel(
    applicant_id: i64,
    recovery_case_id: Option<i64>,
    channel: &str,
) -> laravel::Result<Conversation> {
    if let Some(existing) = Conversation::query()
        .filter(Conversation::applicant_id.eq(applicant_id))
        .order_by(Conversation::id.desc())
        .first()
        .await?
    {
        return Ok(existing);
    }

    create!(Conversation {
        applicant_id,
        recovery_case_id,
        channel,
        conversation_status: "active",
        started_at: laravel::now().timestamp(),
    })
    .await
}

pub async fn send_reminder(
    mut case: RecoveryCase,
    actor_id: Option<i64>,
) -> laravel::Result<Result<RecoveryCase, &'static str>> {
    let applicant = Applicant::find_or_fail(case.applicant_id).await?;

    if matches!(
        applicant.onboarding_status.as_str(),
        "completed" | "activated"
    ) {
        return Ok(Err("Onboarding sudah selesai; pengingat tidak dikirim."));
    }

    if applicant.onboarding_status == "verifying" {
        return Ok(Err(
            "Pendaftaran sedang dalam proses verifikasi normal; pengingat ditahan.",
        ));
    }

    if applicant.consent_status != "granted" {
        return Ok(Err(
            "Consent pengguna tidak tersedia atau sudah dicabut (STOP).",
        ));
    }

    if case.reminder_count >= MAX_REMINDERS {
        return Ok(Err("Batas maksimal 2 pengingat per kasus sudah tercapai."));
    }

    if matches!(
        case.recovery_status.as_str(),
        "human_handoff" | "assigned" | "in_progress"
    ) {
        return Ok(Err(
            "Kasus sedang ditangani petugas CS; pengingat otomatis dijeda.",
        ));
    }

    let now = laravel::now().timestamp();
    if let Some(last) = case.last_reminded_at
        && last.plus(MIN_REMINDER_INTERVAL_HOURS.hours()).is_future()
    {
        return Ok(Err("Jeda minimal antar pengingat adalah 24 jam."));
    }

    let conv = ensure_conversation(applicant.id, Some(case.id)).await?;
    let reminder_text = "Pengingat ramah melalui SiMona: proses pendaftaran SimInvest Anda masih menunggu dilanjutkan di aplikasi resmi. Balas STOP kapan saja untuk berhenti menerima pengingat.";
    if conv.channel == "telegram_temporary" {
        crate::actions::telegram::send_and_record_message(
            &conv,
            applicant.telegram_chat_id.as_deref().unwrap_or_default(),
            "ai",
            "reminder",
            reminder_text,
            Some("telegram-reminder".to_string()),
            None,
            None,
        )
        .await?;
    } else {
        send_template_message(
            &conv,
            &applicant.phone_simulated,
            "siminvest_onboarding_reminder",
            "id",
            reminder_text,
        )
        .await?;
    }

    let next_count = case.reminder_count + 1;
    update!(case {
        reminder_count: next_count,
        last_reminded_at: Some(now),
    })
    .await?;

    create!(AuditLog {
        actor_id,
        action: "recovery_case.reminded",
        entity_type: "recovery_cases",
        entity_id: Some(case.id),
        metadata: json!({ "reminder_count": next_count }),
    })
    .await?;

    Ok(Ok(case))
}

/// Automated sweep for proactive WhatsApp reminders respecting STOP, verifying hold, handoff pause, max 2, and 24h interval.
pub async fn run_due_reminders(actor_id: Option<i64>) -> laravel::Result<(usize, usize)> {
    let open_cases = RecoveryCase::query()
        .filter(RecoveryCase::recovery_status.ne("resolved"))
        .filter(RecoveryCase::recovery_status.ne("closed"))
        .get()
        .await?;

    let mut sent = 0usize;
    let mut skipped = 0usize;

    for case in open_cases {
        match send_reminder(case, actor_id).await? {
            Ok(_) => sent += 1,
            Err(_) => skipped += 1,
        }
    }

    create!(AuditLog {
        actor_id,
        action: "reminders.batch_sweep_executed",
        entity_type: "recovery_cases",
        metadata: json!({ "sent": sent, "skipped": skipped }),
    })
    .await?;

    Ok((sent, skipped))
}
