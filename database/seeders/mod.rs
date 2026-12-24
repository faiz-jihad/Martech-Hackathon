use laravel::db::seeder;
use laravel::model::create;
use serde_json::json;

use crate::models::{
    Applicant, ConsentRecord, Conversation, KnowledgeArticle, Message, OnboardingEvent,
    RecoveryCase, User,
};

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    let admin = if let Some(u) = User::query()
        .filter(User::email.eq("admin@temandaftar.local"))
        .first()
        .await?
    {
        u
    } else {
        create!(User::factory().admin() {
            name: "Admin TEMAN DAFTAR",
            email: "admin@temandaftar.local",
        })
        .await?
    };

    if User::query()
        .filter(User::email.eq("cs@temandaftar.local"))
        .first()
        .await?
        .is_none()
    {
        create!(User::factory() {
            name: "CS SimInvest Prototype",
            email: "cs@temandaftar.local",
            role: "cs",
        })
        .await?;
    }

    if KnowledgeArticle::query().count().await? == 0 {
        let articles = [
            (
                "Panduan Verifikasi Selfie e-KYC",
                "ekyc",
                "Verifikasi selfie dapat gagal apabila wajah kurang terlihat jelas, pencahayaan kurang memadai, atau terhalang aksesori seperti kacamata/masker. Gunakan pencahayaan merata, posisikan wajah utuh di dalam bingkai, dan ikuti petunjuk di halaman verifikasi resmi. Jangan mengirim foto KTP atau selfie melalui WhatsApp.",
                "https://portal-resmi.example/panduan/ekyc-selfie",
                "approved",
            ),
            (
                "Panduan Unggah Dokumen Identitas (KTP)",
                "document",
                "Pastikan foto KTP terbaca jelas, tidak blur, tidak terpotong, dan bebas pantulan cahaya. Seluruh proses unggah dokumen wajib dilakukan langsung pada portal pendaftaran resmi, bukan melalui percakapan WhatsApp.",
                "https://portal-resmi.example/panduan/unggah-ktp",
                "approved",
            ),
            (
                "Memahami Pertanyaan Profil Risiko",
                "risk_profile",
                "Profil risiko bertujuan membantu Anda memahami toleransi risiko dan horizon investasi pribadi. Setiap pertanyaan harus diisi secara mandiri sesuai kondisi finansial Anda sendiri. TEMAN DAFTAR tidak memberikan rekomendasi saham atau memilihkan jawaban profil risiko.",
                "https://portal-resmi.example/panduan/profil-risiko",
                "approved",
            ),
            (
                "Ketentuan Dasar Informasi NPWP",
                "npwp",
                "Calon investor yang memiliki NPWP dapat mengisi nomor NPWP pada tahap administrasi di portal resmi. Jika Anda belum memiliki NPWP atau mengalami kendala khusus terkait status pajak, silakan hubungi customer service resmi untuk pemeriksaan internal.",
                "https://portal-resmi.example/panduan/npwp",
                "approved",
            ),
            (
                "Tahapan Proses Pendaftaran Akun",
                "registration",
                "Tahapan onboarding meliputi: (1) Registrasi akun, (2) Unggah dokumen identitas di portal resmi, (3) Verifikasi e-KYC, (4) Pengisian profil risiko secara mandiri, dan (5) Konfirmasi data administrasi/NPWP. Pendaftaran selesai tidak otomatis berarti akun sudah aktif sebelum proses verifikasi internal selesai.",
                "https://portal-resmi.example/panduan/tahap-pendaftaran",
                "approved",
            ),
            (
                "Bantuan Umum & Keamanan Data",
                "general",
                "Untuk menjaga keamanan data pribadi, jangan pernah membagikan PIN, OTP, kata sandi, foto KTP, NPWP, atau selfie melalui WhatsApp. Balas STOP kapan saja untuk menghentikan pengingat proaktif.",
                "https://portal-resmi.example/panduan/keamanan",
                "approved",
            ),
            (
                "Draft Kebijakan Khusus WNA (Belum Diverifikasi)",
                "npwp",
                "Artikel ini masih berstatus draft dan tidak boleh digunakan AI sebagai referensi jawaban.",
                "https://portal-resmi.example/draft/wna",
                "draft",
            ),
        ];

        for (title, category, content, source_url, status) in articles {
            create!(KnowledgeArticle {
                title,
                category,
                content,
                source_url: Some(source_url.to_string()),
                verification_status: status,
                verified_by: if status == "approved" {
                    Some(admin.id)
                } else {
                    None
                },
            })
            .await?;
        }
    }

    if Applicant::query().count().await? == 0 {
        let now = laravel::now().timestamp();
        let seed_applicants = [
            ("APP-2026-001", "Raka Pratama", "+6281200000001", "failed", "ekyc", Some("SELFIE_LOW_LIGHT"), "granted"),
            ("APP-2026-002", "Nadia Kusuma", "+6281200000002", "in_progress", "risk_profile", Some("RISK_PROFILE_CONFUSED"), "granted"),
            ("APP-2026-003", "Budi Santoso", "+6281200000003", "in_progress", "npwp", Some("NPWP_NOT_READY"), "granted"),
            ("APP-2026-004", "Siti Rahma", "+6281200000004", "failed", "document_upload", Some("KTP_BLUR"), "granted"),
            ("APP-2026-005", "Dimas Wijaya", "+6281200000005", "completed", "completed", None, "granted"),
            ("APP-2026-006", "Ayu Lestari", "+6281200000006", "activated", "activated", None, "granted"),
            ("APP-2026-007", "Fajar Nugroho", "+6281200000007", "in_progress", "ekyc", Some("CONSENT_REVOKED"), "revoked"),
            ("APP-2026-008", "Clara Hartono", "+6281200000008", "completed", "completed", None, "granted"),
        ];

        for (code, name, phone, status, stage, blocker, consent) in seed_applicants {
            let applicant = create!(Applicant {
                applicant_code: code,
                full_name: name,
                phone_simulated: phone,
                onboarding_status: status,
                current_stage: stage,
                blocker_reason: blocker.map(str::to_string),
                consent_status: consent,
                last_activity_at: now,
            })
            .await?;

            create!(ConsentRecord {
                applicant_id: applicant.id,
                consent_type: "whatsapp_proactive",
                consent_status: consent,
                source: "registration_portal",
                recorded_at: now,
                revoked_at: if consent == "revoked" { Some(now) } else { None },
            })
            .await?;

            if code == "APP-2026-001" {
                let ev = create!(OnboardingEvent {
                    applicant_id: applicant.id,
                    event_type: "EKYC_FAILED",
                    stage: "ekyc",
                    reason_code: Some("SELFIE_LOW_LIGHT".to_string()),
                    metadata: json!({ "source": "seed_demo" }),
                    idempotency_key: "seed-ekyc-001",
                    occurred_at: now,
                })
                .await?;

                let rc = create!(RecoveryCase {
                    applicant_id: applicant.id,
                    onboarding_event_id: Some(ev.id),
                    issue_category: "ekyc",
                    issue_reason: "Verifikasi selfie e-KYC gagal karena pencahayaan rendah.",
                    recovery_status: "ai_assistance",
                    reminder_count: 1,
                    last_reminded_at: Some(now),
                    ai_summary: Some("Calon investor mengalami kegagalan selfie pada tahap e-KYC.".to_string()),
                    drop_off_score: Some(0.76),
                    risk_tier: "high",
                    recommended_action: Some("guided_step_recovery".to_string()),
                    strategy_reason: Some("Risiko tinggi pada tahap e-KYC; kirim panduan pencahayaan selfie berbasis KB approved.".to_string()),
                    scoring_source: "rule_fallback",
                    friction_tag: Some("selfie_lighting".to_string()),
                    failed_attempts: 1,
                })
                .await?;

                let conv = create!(Conversation {
                    applicant_id: applicant.id,
                    recovery_case_id: Some(rc.id),
                    channel: "whatsapp_simulator",
                    conversation_status: "active",
                    started_at: now,
                })
                .await?;

                create!(Message {
                    conversation_id: conv.id,
                    sender_type: "ai",
                    message_type: "text",
                    message_content: "Halo Raka, kami mendeteksi verifikasi selfie e-KYC Anda belum berhasil. Silakan coba lagi di portal resmi dengan pencahayaan yang cukup. Jangan mengirim foto KTP atau selfie melalui WhatsApp.",
                    ai_model: Some("fallback-kb".to_string()),
                    knowledge_reference: Some("Panduan Verifikasi Selfie e-KYC".to_string()),
                })
                .await?;
            } else if code == "APP-2026-002" {
                let ev = create!(OnboardingEvent {
                    applicant_id: applicant.id,
                    event_type: "RISK_PROFILE_PENDING",
                    stage: "risk_profile",
                    reason_code: Some("RISK_PROFILE_CONFUSED".to_string()),
                    metadata: json!({ "source": "seed_demo" }),
                    idempotency_key: "seed-risk-002",
                    occurred_at: now,
                })
                .await?;

                create!(RecoveryCase {
                    applicant_id: applicant.id,
                    onboarding_event_id: Some(ev.id),
                    issue_category: "risk_profile",
                    issue_reason: "Pengisian profil risiko belum diselesaikan.",
                    recovery_status: "pending_recovery",
                    reminder_count: 0,
                    drop_off_score: Some(0.42),
                    risk_tier: "medium",
                    recommended_action: Some("light_education".to_string()),
                    strategy_reason: Some("Risiko menengah pada profil risiko; beri penjelasan netral fungsi kuesioner.".to_string()),
                    scoring_source: "rule_fallback",
                    friction_tag: Some("risk_term_confusion".to_string()),
                    failed_attempts: 1,
                })
                .await?;
            } else if code == "APP-2026-003" {
                let ev = create!(OnboardingEvent {
                    applicant_id: applicant.id,
                    event_type: "NPWP_PENDING",
                    stage: "npwp",
                    reason_code: Some("NPWP_NOT_READY".to_string()),
                    metadata: json!({ "source": "seed_demo" }),
                    idempotency_key: "seed-npwp-003",
                    occurred_at: now,
                })
                .await?;

                create!(RecoveryCase {
                    applicant_id: applicant.id,
                    onboarding_event_id: Some(ev.id),
                    issue_category: "npwp",
                    issue_reason: "Calon investor membutuhkan klarifikasi NPWP dan eskalasi CS.",
                    recovery_status: "human_handoff",
                    reminder_count: 1,
                    handoff_reason: Some("Membutuhkan verifikasi status pajak khusus oleh CS.".to_string()),
                    ai_summary: Some("Pengguna menanyakan kasus NPWP belum aktif.".to_string()),
                    drop_off_score: Some(0.81),
                    risk_tier: "high",
                    recommended_action: Some("proactive_human_handoff".to_string()),
                    strategy_reason: Some("Kegagalan berulang (2x) dan risiko tinggi; eskalasi dini ke CS.".to_string()),
                    scoring_source: "rule_fallback",
                    friction_tag: Some("npwp_missing_or_unclear".to_string()),
                    failed_attempts: 2,
                })
                .await?;
            } else if code == "APP-2026-004" {
                let ev = create!(OnboardingEvent {
                    applicant_id: applicant.id,
                    event_type: "DOCUMENT_UPLOAD_FAILED",
                    stage: "document_upload",
                    reason_code: Some("KTP_BLUR".to_string()),
                    metadata: json!({ "source": "seed_demo" }),
                    idempotency_key: "seed-doc-004",
                    occurred_at: now,
                })
                .await?;

                create!(RecoveryCase {
                    applicant_id: applicant.id,
                    onboarding_event_id: Some(ev.id),
                    issue_category: "document",
                    issue_reason: "Foto dokumen KTP kurang jelas saat unggah di portal resmi.",
                    recovery_status: "ai_assistance",
                    reminder_count: 0,
                    drop_off_score: Some(0.58),
                    risk_tier: "medium",
                    recommended_action: Some("light_education".to_string()),
                    strategy_reason: Some("Risiko menengah pada tahap unggah dokumen; kirim panduan foto KTP jelas.".to_string()),
                    scoring_source: "rule_fallback",
                    friction_tag: Some("ktp_blur_or_crop".to_string()),
                    failed_attempts: 1,
                })
                .await?;
            } else if code == "APP-2026-005" {
                let ev = create!(OnboardingEvent {
                    applicant_id: applicant.id,
                    event_type: "ONBOARDING_COMPLETED",
                    stage: "completed",
                    reason_code: None,
                    metadata: json!({ "source": "seed_demo" }),
                    idempotency_key: "seed-done-005",
                    occurred_at: now,
                })
                .await?;

                create!(RecoveryCase {
                    applicant_id: applicant.id,
                    onboarding_event_id: Some(ev.id),
                    issue_category: "ekyc",
                    issue_reason: "Dipulihkan setelah panduan verifikasi selfie e-KYC.",
                    recovery_status: "resolved",
                    reminder_count: 1,
                    resolved_at: Some(now),
                    drop_off_score: Some(0.72),
                    risk_tier: "high",
                    recommended_action: Some("guided_step_recovery".to_string()),
                    strategy_reason: Some("Berhasil dipulihkan setelah panduan selfie e-KYC.".to_string()),
                    scoring_source: "rule_fallback",
                    friction_tag: Some("selfie_lighting".to_string()),
                    failed_attempts: 1,
                })
                .await?;
            }
        }
    }

    Ok(())
}
