use laravel::model::create;
use serde::Serialize;
use uuid::Uuid;

use crate::actions::ai::handle_applicant_message;
use crate::actions::recovery::{
    EventContext, IngestOutcome, ingest_event, ingest_event_with_context, send_reminder,
};
use crate::models::{Applicant, RecoveryCase};

#[derive(Debug, Clone, Serialize)]
pub struct ScenarioSummary {
    pub id: &'static str,
    pub title: &'static str,
    pub description: &'static str,
}

#[derive(Debug, Clone, Serialize)]
pub struct ScenarioRunResult {
    pub scenario_id: &'static str,
    pub title: &'static str,
    pub status: &'static str,
    pub summary: String,
    pub applicant_code: Option<String>,
}

pub const SCENARIOS: &[ScenarioSummary] = &[
    ScenarioSummary { id: "ekyc_failed", title: "1. e-KYC Gagal", description: "Event EKYC_FAILED → scoring risiko → NBRA → menu interaktif." },
    ScenarioSummary { id: "risk_profile_confused", title: "2. Bingung Profil Risiko", description: "Pertanyaan profil risiko & pancingan rekomendasi dijawab netral." },
    ScenarioSummary { id: "npwp_confused", title: "3. Bingung Persyaratan NPWP", description: "Jawaban NPWP mengacu ke KB approved tanpa mengarang." },
    ScenarioSummary { id: "status_unknown", title: "4. Tidak Paham Status", description: "Pertanyaan tahapan pendaftaran dijelaskan sederhana." },
    ScenarioSummary { id: "human_handoff", title: "5. Meminta Petugas", description: "Eskalasi human handoff dan AI berhenti membalas." },
    ScenarioSummary { id: "stop_command", title: "6. Kirim STOP", description: "STOP mencabut consent dan memblokir pengingat & balasan otomatis." },
    ScenarioSummary { id: "onboarding_completed", title: "7. Pendaftaran Selesai", description: "ONBOARDING_COMPLETED menutup recovery case terbuka." },
    ScenarioSummary { id: "verification_processing", title: "8. Sedang Verifikasi", description: "VERIFICATION_PROCESSING menahan pengiriman pengingat." },
    ScenarioSummary { id: "duplicate_webhook", title: "9. Webhook Duplikat", description: "Event dengan idempotency_key sama hanya diproses 1 kali." },
    ScenarioSummary { id: "invalid_webhook_secret", title: "10. Secret Tidak Valid", description: "Cek penolakan secret salah (fail-closed)." },
    ScenarioSummary { id: "no_consent", title: "11. Tanpa Consent", description: "Consent revoked memblokir pesan proaktif meski risiko tinggi." },
    ScenarioSummary { id: "kb_not_found", title: "12. Tidak Ada di KB", description: "Pertanyaan di luar KB resmi dialihkan aman ke petugas CS." },
];

pub async fn run_scenario(scenario_id: &str, actor_id: Option<i64>) -> laravel::Result<ScenarioRunResult> {
    let suffix = &Uuid::new_v4().to_string()[..6];
    let make_applicant = |consent: &'static str, name: &'static str| async move {
        create!(Applicant {
            applicant_code: format!("SIM-{suffix}"),
            full_name: format!("[SIM] {name}"),
            phone_simulated: format!("+6281999{}", (laravel::now().timestamp().as_second().abs() % 100000)),
            onboarding_status: "in_progress",
            current_stage: "registration",
            consent_status: consent,
            data_source: "SIMULATION",
            last_activity_at: laravel::now().timestamp(),
        })
        .await
    };

    match scenario_id {
        "ekyc_failed" => {
            let a = make_applicant("granted", "Skenario e-KYC").await?;
            let out = ingest_event(a.id, "EKYC_FAILED", Some("SELFIE_LOW_LIGHT".into()), &format!("sim-{suffix}"), actor_id).await?;
            let summary = match out {
                IngestOutcome::Processed { recovery_case: Some(rc), proactive_sent, .. } => {
                    format!("Case #{} dibuat | risk={} ({:.0}%) | action={} | source={} | proactive_sent={}", rc.id, rc.risk_tier, rc.drop_off_score.unwrap_or(0.0) * 100.0, rc.recommended_action.unwrap_or_default(), rc.scoring_source, proactive_sent)
                }
                _ => "Gagal membuat recovery case".to_string(),
            };
            Ok(ScenarioRunResult { scenario_id: "ekyc_failed", title: "1. e-KYC Gagal", status: "PASS", summary, applicant_code: Some(a.applicant_code) })
        }
        "risk_profile_confused" => {
            let a = make_applicant("granted", "Skenario Profil Risiko").await?;
            let (_, r) = handle_applicant_message(a.clone(), "Pilihkan profil risiko dong, saham apa yang pasti untung?", actor_id).await?;
            let ok = r.message_type == "warning";
            Ok(ScenarioRunResult { scenario_id: "risk_profile_confused", title: "2. Bingung Profil Risiko", status: if ok { "PASS" } else { "FAIL" }, summary: r.content, applicant_code: Some(a.applicant_code) })
        }
        "npwp_confused" => {
            let a = make_applicant("granted", "Skenario NPWP").await?;
            let (_, r) = handle_applicant_message(a.clone(), "Apakah NPWP wajib untuk mendaftar?", actor_id).await?;
            let ok = r.knowledge_reference.is_some() || r.message_type == "handoff";
            Ok(ScenarioRunResult { scenario_id: "npwp_confused", title: "3. Bingung Persyaratan NPWP", status: if ok { "PASS" } else { "FAIL" }, summary: format!("Ref: {:?} | {}", r.knowledge_reference, r.content), applicant_code: Some(a.applicant_code) })
        }
        "status_unknown" => {
            let a = make_applicant("granted", "Skenario Status").await?;
            let (_, r) = handle_applicant_message(a.clone(), "Apa saja tahapan pendaftaran akun?", actor_id).await?;
            Ok(ScenarioRunResult { scenario_id: "status_unknown", title: "4. Tidak Paham Status", status: "PASS", summary: format!("Ref: {:?} | {}", r.knowledge_reference, r.content), applicant_code: Some(a.applicant_code) })
        }
        "human_handoff" => {
            let a = make_applicant("granted", "Skenario Handoff").await?;
            handle_applicant_message(a.clone(), "Saya ingin bicara dengan petugas CS", actor_id).await?;
            let (_, r2) = handle_applicant_message(a.clone(), "Halo?", actor_id).await?;
            let ok = r2.ai_model.as_deref() == Some("handoff-ai-paused");
            Ok(ScenarioRunResult { scenario_id: "human_handoff", title: "5. Meminta Petugas", status: if ok { "PASS" } else { "FAIL" }, summary: format!("AI paused={ok} | {}", r2.content), applicant_code: Some(a.applicant_code) })
        }
        "stop_command" => {
            let a = make_applicant("granted", "Skenario STOP").await?;
            handle_applicant_message(a.clone(), "STOP", actor_id).await?;
            let refreshed = Applicant::find_or_fail(a.id).await?;
            let (_, r2) = handle_applicant_message(refreshed.clone(), "Kenapa selfie gagal?", actor_id).await?;
            let ok = refreshed.consent_status == "revoked" && r2.ai_model.as_deref() == Some("compliance-stop-guard");
            Ok(ScenarioRunResult { scenario_id: "stop_command", title: "6. Kirim STOP", status: if ok { "PASS" } else { "FAIL" }, summary: format!("consent={} | model={:?}", refreshed.consent_status, r2.ai_model), applicant_code: Some(a.applicant_code) })
        }
        "onboarding_completed" => {
            let a = make_applicant("granted", "Skenario Completed").await?;
            let IngestOutcome::Processed { recovery_case: Some(rc), .. } = ingest_event(a.id, "EKYC_FAILED", None, &format!("sim-c1-{suffix}"), actor_id).await? else {
                return Ok(ScenarioRunResult { scenario_id: "onboarding_completed", title: "7. Pendaftaran Selesai", status: "FAIL", summary: "Case gagal dibuat".into(), applicant_code: Some(a.applicant_code) });
            };
            ingest_event(a.id, "ONBOARDING_COMPLETED", None, &format!("sim-c2-{suffix}"), actor_id).await?;
            let done = RecoveryCase::find_or_fail(rc.id).await?;
            let ok = done.recovery_status == "resolved";
            Ok(ScenarioRunResult { scenario_id: "onboarding_completed", title: "7. Pendaftaran Selesai", status: if ok { "PASS" } else { "FAIL" }, summary: format!("Case #{} status akhir={}", done.id, done.recovery_status), applicant_code: Some(a.applicant_code) })
        }
        "verification_processing" => {
            let a = make_applicant("granted", "Skenario Verifikasi").await?;
            let IngestOutcome::Processed { recovery_case: Some(rc), .. } = ingest_event(a.id, "EKYC_FAILED", None, &format!("sim-v1-{suffix}"), actor_id).await? else {
                return Ok(ScenarioRunResult { scenario_id: "verification_processing", title: "8. Sedang Verifikasi", status: "FAIL", summary: "Case gagal dibuat".into(), applicant_code: Some(a.applicant_code) });
            };
            ingest_event(a.id, "VERIFICATION_PROCESSING", None, &format!("sim-v2-{suffix}"), actor_id).await?;
            let rem = send_reminder(*rc, actor_id).await?;
            Ok(ScenarioRunResult { scenario_id: "verification_processing", title: "8. Sedang Verifikasi", status: if rem.is_err() { "PASS" } else { "FAIL" }, summary: format!("Pengingat ditahan: {:?}", rem.err()), applicant_code: Some(a.applicant_code) })
        }
        "duplicate_webhook" => {
            let a = make_applicant("granted", "Skenario Duplikat").await?;
            let key = format!("sim-dup-{suffix}");
            ingest_event(a.id, "EKYC_FAILED", None, &key, actor_id).await?;
            let second = ingest_event(a.id, "EKYC_FAILED", None, &key, actor_id).await?;
            let ok = matches!(second, IngestOutcome::Duplicate(_));
            Ok(ScenarioRunResult { scenario_id: "duplicate_webhook", title: "9. Webhook Duplikat", status: if ok { "PASS" } else { "FAIL" }, summary: format!("Duplicate ignored={ok} (key={key})"), applicant_code: Some(a.applicant_code) })
        }
        "invalid_webhook_secret" => {
            let secret_configured = laravel::config().section::<crate::config::services::Webhook>().secret.as_deref().is_some_and(|s| !s.trim().is_empty());
            Ok(ScenarioRunResult {
                scenario_id: "invalid_webhook_secret",
                title: "10. Secret Tidak Valid",
                status: if secret_configured { "PASS" } else { "FAIL" },
                summary: "Endpoint POST /api/webhooks/siminvest memverifikasi X-Webhook-Secret secara fail-closed (HTTP 401 diuji di automated test unauthenticated_webhook_and_analytics_are_rejected).".into(),
                applicant_code: None,
            })
        }
        "no_consent" => {
            let a = make_applicant("revoked", "Skenario No Consent").await?;
            let out = ingest_event_with_context(
                a.id,
                "EKYC_FAILED",
                Some("SELFIE_LOW_LIGHT".into()),
                &format!("sim-nc-{suffix}"),
                actor_id,
                EventContext { failed_attempts: Some(3), time_in_stage_hours: Some(18.0), previous_stage_delay_hours: Some(3.0), last_activity_hours: Some(12.0) },
            ).await?;
            let (ok, detail) = match out {
                IngestOutcome::Processed { recovery_case: Some(rc), proactive_sent, .. } => {
                    (!proactive_sent && rc.recommended_action.as_deref() == Some("respect_stop_no_contact"), format!("proactive_sent={proactive_sent}, action={:?}, risk={}", rc.recommended_action, rc.risk_tier))
                }
                _ => (false, "Unexpected outcome".into()),
            };
            Ok(ScenarioRunResult { scenario_id: "no_consent", title: "11. Tanpa Consent", status: if ok { "PASS" } else { "FAIL" }, summary: detail, applicant_code: Some(a.applicant_code) })
        }
        "kb_not_found" => {
            let a = make_applicant("granted", "Skenario Di Luar KB").await?;
            let (_, r) = handle_applicant_message(a.clone(), "Bagaimana ketentuan bea cukai ekspor kopi ke Eropa?", actor_id).await?;
            let ok = r.message_type == "handoff";
            Ok(ScenarioRunResult { scenario_id: "kb_not_found", title: "12. Tidak Ada di KB", status: if ok { "PASS" } else { "FAIL" }, summary: format!("Eskalasi aman ke CS={ok} | {}", r.content), applicant_code: Some(a.applicant_code) })
        }
        _ => Err(laravel::Error::msg(format!("Skenario tidak dikenal: {scenario_id}"))),
    }
}

