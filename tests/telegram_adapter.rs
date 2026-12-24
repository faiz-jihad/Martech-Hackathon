use app::actions::recovery::{ingest_event, send_reminder};
use app::actions::telegram::{
    ProcessOutcome, TELEGRAM_RATE_LIMIT_PER_MIN, check_rate_limit, process_update,
    send_raw_text, verify_webhook_secret,
};
use app::models::{
    Applicant, Conversation, KnowledgeArticle, KnowledgeGap, Message, RecoveryCase,
    RecoveryIntervention, User, WebhookReceipt,
};
use laravel::model::{create, update};
use laravel::testing::prelude::*;
use serde_json::{Value, json};

fn text_update(update_id: i64, chat_id: i64, text: &str) -> Value {
    json!({
        "update_id": update_id,
        "message": {
            "message_id": update_id,
            "chat": { "id": chat_id, "type": "private" },
            "from": { "id": chat_id, "username": "untrusted_demo_name" },
            "text": text,
        }
    })
}

async fn seed_approved_ekyc_article(admin: &User) -> laravel::Result<KnowledgeArticle> {
    create!(KnowledgeArticle {
        title: "Panduan Selfie e-KYC",
        category: "ekyc",
        content: "Pastikan pencahayaan cukup, lepas kacamata atau topi, dan ulangi selfie langsung di aplikasi resmi SimInvest.",
        verification_status: "approved",
        verified_by: Some(admin.id),
    })
    .await
}

#[laravel::test]
async fn telegram_01_start_links_applicant_and_sends_welcome(
    _app: Application,
) -> laravel::Result<()> {
    let applicant = Applicant::factory().create().await?;
    let outcome = process_update(&text_update(
        10001,
        910001,
        &format!("/start {}", applicant.applicant_code),
    ))
    .await?;

    assert_eq!(
        outcome,
        ProcessOutcome::Processed {
            applicant_id: applicant.id,
            command: "start_linked".to_string(),
        }
    );

    let reloaded = Applicant::find_or_fail(applicant.id).await?;
    assert_eq!(reloaded.telegram_chat_id.as_deref(), Some("910001"));

    let conv = Conversation::query()
        .filter(Conversation::applicant_id.eq(applicant.id))
        .first()
        .await?
        .expect("telegram conversation should exist");
    assert_eq!(conv.channel, "telegram_temporary");
    Ok(())
}

#[laravel::test]
async fn telegram_02_registration_blocker_message_uses_shared_engine(
    _app: Application,
) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    seed_approved_ekyc_article(&admin).await?;

    let mut applicant = Applicant::factory().create().await?;
    update!(applicant {
        current_stage: "ekyc",
        telegram_chat_id: Some("910002".to_string()),
    })
    .await?;

    let outcome = process_update(&text_update(
        10002,
        910002,
        "Kenapa selfie e-KYC saya gagal terus?",
    ))
    .await?;

    assert!(matches!(outcome, ProcessOutcome::Processed { .. }));
    let msgs = Message::query().get().await?;
    assert!(msgs.iter().any(|m| m.sender_type == "ai"
        && m.knowledge_reference.as_deref() == Some("Panduan Selfie e-KYC")));
    Ok(())
}

#[laravel::test]
async fn telegram_03_ai_response_uses_approved_knowledge_base(
    _app: Application,
) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    seed_approved_ekyc_article(&admin).await?;

    create!(KnowledgeArticle {
        title: "Draft Tidak Boleh Dipakai",
        category: "ekyc",
        content: "KONTEN_DRAFT_RAHASI",
        verification_status: "draft",
        verified_by: Some(admin.id),
    })
    .await?;

    let mut applicant = Applicant::factory().create().await?;
    update!(applicant {
        current_stage: "ekyc",
        telegram_chat_id: Some("910003".to_string()),
    })
    .await?;

    process_update(&text_update(
        10003,
        910003,
        "Bagaimana cara selfie e-KYC agar berhasil?",
    ))
    .await?;

    let conv = Conversation::query()
        .filter(Conversation::applicant_id.eq(applicant.id))
        .first()
        .await?
        .expect("conv");
    let msgs = Message::query()
        .filter(Message::conversation_id.eq(conv.id))
        .get()
        .await?;
    assert!(!msgs.iter().any(|m| m.message_content.contains("KONTEN_DRAFT_RAHASI")));
    assert!(msgs.iter().any(|m| m.sender_type == "ai"));
    Ok(())
}

#[laravel::test]
async fn telegram_04_out_of_kb_question_escalates_and_records_gap(
    _app: Application,
) -> laravel::Result<()> {
    let mut applicant = Applicant::factory().create().await?;
    update!(applicant {
        telegram_chat_id: Some("910004".to_string()),
    })
    .await?;

    ingest_event(applicant.id, "EKYC_FAILED", None, "tg-out-kb-001", None).await?;
    process_update(&text_update(
        10004,
        910004,
        "Apakah kantor buka saat gerhana matahari di bulan Mars?",
    ))
    .await?;

    let case = RecoveryCase::query()
        .filter(RecoveryCase::applicant_id.eq(applicant.id))
        .first()
        .await?
        .expect("case");
    assert_eq!(case.recovery_status, "human_handoff");

    let gaps = KnowledgeGap::query().get().await?;
    assert!(!gaps.is_empty());
    Ok(())
}

#[laravel::test]
async fn telegram_05_preserves_conversation_history(_app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    seed_approved_ekyc_article(&admin).await?;

    let mut applicant = Applicant::factory().create().await?;
    update!(applicant {
        current_stage: "ekyc",
        telegram_chat_id: Some("910005".to_string()),
    })
    .await?;

    process_update(&text_update(10005, 910005, "/help")).await?;
    process_update(&text_update(10006, 910005, "Selfie e-KYC saya gagal")).await?;

    let conv = Conversation::query()
        .filter(Conversation::applicant_id.eq(applicant.id))
        .first()
        .await?
        .expect("conv");
    let msgs = Message::query()
        .filter(Message::conversation_id.eq(conv.id))
        .get()
        .await?;
    assert!(msgs.len() >= 4);
    Ok(())
}

#[laravel::test]
async fn telegram_06_preserves_adaptive_recovery_strategy(
    _app: Application,
) -> laravel::Result<()> {
    let mut applicant = Applicant::factory().create().await?;
    update!(applicant {
        telegram_chat_id: Some("910006".to_string()),
    })
    .await?;

    ingest_event(applicant.id, "EKYC_FAILED", None, "tg-adapt-001", None).await?;
    let case = RecoveryCase::query()
        .filter(RecoveryCase::applicant_id.eq(applicant.id))
        .first()
        .await?
        .expect("case");
    assert!(case.recommended_action.is_some());
    assert!(case.strategy_reason.is_some());

    process_update(&text_update(10007, 910006, "/help")).await?;
    let iv = RecoveryIntervention::query()
        .filter(RecoveryIntervention::applicant_id.eq(applicant.id))
        .first()
        .await?
        .expect("intervention");
    assert!(iv.user_responded);
    Ok(())
}

#[laravel::test]
async fn telegram_07_repeated_interventions_escalate(_app: Application) -> laravel::Result<()> {
    let mut applicant = Applicant::factory().create().await?;
    update!(applicant {
        telegram_chat_id: Some("910007".to_string()),
    })
    .await?;

    ingest_event(applicant.id, "EKYC_FAILED", None, "tg-rep-1", None).await?;
    ingest_event(applicant.id, "EKYC_FAILED", None, "tg-rep-2", None).await?;
    ingest_event(applicant.id, "EKYC_FAILED", None, "tg-rep-3", None).await?;

    let latest = RecoveryCase::query()
        .filter(RecoveryCase::applicant_id.eq(applicant.id))
        .order_by(RecoveryCase::id.desc())
        .first()
        .await?
        .expect("latest case");
    assert_eq!(latest.recommended_action.as_deref(), Some("proactive_human_handoff"));
    assert_eq!(latest.recovery_status, "human_handoff");
    Ok(())
}

#[laravel::test]
async fn telegram_08_human_handoff_command_transfers_case(
    _app: Application,
) -> laravel::Result<()> {
    let mut applicant = Applicant::factory().create().await?;
    update!(applicant {
        telegram_chat_id: Some("910008".to_string()),
    })
    .await?;

    ingest_event(applicant.id, "NPWP_PENDING", None, "tg-ho-001", None).await?;
    let outcome = process_update(&text_update(10008, 910008, "/handoff")).await?;
    assert_eq!(
        outcome,
        ProcessOutcome::Processed {
            applicant_id: applicant.id,
            command: "handoff".to_string(),
        }
    );

    let case = RecoveryCase::query()
        .filter(RecoveryCase::applicant_id.eq(applicant.id))
        .first()
        .await?
        .expect("case");
    assert_eq!(case.recovery_status, "human_handoff");
    Ok(())
}

#[laravel::test]
async fn telegram_09_ai_stops_after_human_handoff(_app: Application) -> laravel::Result<()> {
    let mut applicant = Applicant::factory().create().await?;
    update!(applicant {
        telegram_chat_id: Some("910009".to_string()),
    })
    .await?;

    ingest_event(applicant.id, "EKYC_FAILED", None, "tg-stop-ai-001", None).await?;
    process_update(&text_update(10009, 910009, "/handoff")).await?;
    process_update(&text_update(10010, 910009, "Halo apakah ada jawaban?")).await?;

    let conv = Conversation::query()
        .filter(Conversation::applicant_id.eq(applicant.id))
        .first()
        .await?
        .expect("conv");
    let latest_msg = Message::query()
        .filter(Message::conversation_id.eq(conv.id))
        .order_by(Message::id.desc())
        .first()
        .await?
        .expect("latest message");
    assert_eq!(latest_msg.ai_model.as_deref(), Some("handoff-ai-paused"));
    assert_eq!(latest_msg.sender_type, "system");
    Ok(())
}

#[laravel::test]
async fn telegram_10_stop_revokes_consent_and_blocks_proactive_reminders(
    _app: Application,
) -> laravel::Result<()> {
    let mut applicant = Applicant::factory().create().await?;
    update!(applicant {
        telegram_chat_id: Some("910010".to_string()),
    })
    .await?;

    ingest_event(applicant.id, "EKYC_FAILED", None, "tg-stop-001", None).await?;
    process_update(&text_update(10011, 910010, "/stop")).await?;

    let reloaded = Applicant::find_or_fail(applicant.id).await?;
    assert_eq!(reloaded.consent_status, "revoked");

    let case = RecoveryCase::query()
        .filter(RecoveryCase::applicant_id.eq(applicant.id))
        .first()
        .await?
        .expect("case");
    let reminder_result = send_reminder(case, None).await?;
    assert!(reminder_result.is_err());
    Ok(())
}

#[laravel::test]
async fn telegram_11_resume_regrants_consent(_app: Application) -> laravel::Result<()> {
    let mut applicant = Applicant::factory().consent_revoked().create().await?;
    update!(applicant {
        telegram_chat_id: Some("910011".to_string()),
    })
    .await?;

    let outcome = process_update(&text_update(10012, 910011, "/resume")).await?;
    assert_eq!(
        outcome,
        ProcessOutcome::Processed {
            applicant_id: applicant.id,
            command: "resume".to_string(),
        }
    );

    let reloaded = Applicant::find_or_fail(applicant.id).await?;
    assert_eq!(reloaded.consent_status, "granted");
    Ok(())
}

#[laravel::test]
async fn telegram_12_duplicate_update_id_is_ignored(_app: Application) -> laravel::Result<()> {
    let mut applicant = Applicant::factory().create().await?;
    update!(applicant {
        telegram_chat_id: Some("910012".to_string()),
    })
    .await?;

    let first = process_update(&text_update(10013, 910012, "/help")).await?;
    let second = process_update(&text_update(10013, 910012, "/help")).await?;

    assert!(matches!(first, ProcessOutcome::Processed { .. }));
    assert_eq!(second, ProcessOutcome::Duplicate);

    let receipts = WebhookReceipt::query()
        .filter(WebhookReceipt::external_id.eq("tg_update:10013"))
        .get()
        .await?;
    assert_eq!(receipts.len(), 1);
    Ok(())
}

#[laravel::test]
async fn telegram_13_unauthorized_user_and_hijack_attempt_rejected(
    _app: Application,
) -> laravel::Result<()> {
    let mut owned = Applicant::factory().create().await?;
    update!(owned {
        telegram_chat_id: Some("910013".to_string()),
    })
    .await?;

    // Unlinked user sending plain text -> rejected.
    let unlinked = process_update(&text_update(10014, 999888, "Halo saya mau tanya")).await?;
    assert_eq!(unlinked, ProcessOutcome::Unauthorized);

    // Another chat trying to claim an already-linked applicant_code -> rejected.
    let hijack = process_update(&text_update(
        10015,
        999777,
        &format!("/start {}", owned.applicant_code),
    ))
    .await?;
    assert_eq!(hijack, ProcessOutcome::Unauthorized);

    let reloaded = Applicant::find_or_fail(owned.id).await?;
    assert_eq!(reloaded.telegram_chat_id.as_deref(), Some("910013"));
    Ok(())
}

#[laravel::test]
async fn telegram_14_rate_limit_blocks_excess_messages(_app: Application) -> laravel::Result<()> {
    let chat = "910014-rate-test";
    for _ in 0..TELEGRAM_RATE_LIMIT_PER_MIN {
        assert!(check_rate_limit(chat, TELEGRAM_RATE_LIMIT_PER_MIN));
    }
    assert!(!check_rate_limit(chat, TELEGRAM_RATE_LIMIT_PER_MIN));
    Ok(())
}

#[laravel::test]
async fn telegram_15_media_rejected_webhook_secret_fail_closed_and_safe_fallback(
    _app: Application,
) -> laravel::Result<()> {
    // Webhook secret must fail closed when unset.
    assert!(!verify_webhook_secret(Some("wrong-secret")));

    // Outbound without token gracefully returns simulated (never panics or leaks token).
    let res = send_raw_text("910015", "Uji pesan aman", None).await;
    assert_eq!(res.delivery_status, "simulated");

    // Media attachments (e.g. KTP photo) must be rejected before AI processing.
    let media_update = json!({
        "update_id": 10016,
        "message": {
            "message_id": 10016,
            "chat": { "id": 910015, "type": "private" },
            "photo": [{ "file_id": "fake_photo_id" }]
        }
    });
    let outcome = process_update(&media_update).await?;
    assert_eq!(outcome, ProcessOutcome::RejectedPayload);
    Ok(())
}

#[laravel::test]
async fn telegram_16_recovery_outcome_tracking_updates_intervention(
    _app: Application,
) -> laravel::Result<()> {
    let mut applicant = Applicant::factory().create().await?;
    update!(applicant {
        telegram_chat_id: Some("910016".to_string()),
    })
    .await?;

    ingest_event(applicant.id, "EKYC_FAILED", None, "tg-out-001", None).await?;
    process_update(&text_update(10017, 910016, "/help")).await?;

    let iv_after_reply = RecoveryIntervention::query()
        .filter(RecoveryIntervention::applicant_id.eq(applicant.id))
        .first()
        .await?
        .expect("iv");
    assert!(iv_after_reply.user_responded);
    assert_eq!(iv_after_reply.outcome, "responded");

    ingest_event(applicant.id, "ONBOARDING_COMPLETED", None, "tg-done-001", None).await?;
    let iv_final = RecoveryIntervention::query()
        .filter(RecoveryIntervention::applicant_id.eq(applicant.id))
        .order_by(RecoveryIntervention::id.desc())
        .first()
        .await?
        .expect("iv final");
    assert_eq!(iv_final.outcome, "completed");
    Ok(())
}

