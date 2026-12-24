use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{
    Applicant, ConsentRecord, Conversation, Message, OnboardingEvent, RecoveryCase,
};

#[laravel::query]
pub struct ApplicantFilters {
    pub search: Option<String>,
    pub status: Option<String>,
    pub stage: Option<String>,
}

pub async fn index(Query(filters): Query<ApplicantFilters>) -> laravel::Result<Page> {
    let mut query = Applicant::query().order_by(Applicant::id.asc());

    if let Some(status) = filters.status.as_deref().filter(|s| !s.is_empty()) {
        query = query.filter(Applicant::onboarding_status.eq(status));
    }
    if let Some(stage) = filters.stage.as_deref().filter(|s| !s.is_empty()) {
        query = query.filter(Applicant::current_stage.eq(stage));
    }

    let mut applicants = query.get().await?;
    if let Some(search) = filters.search.as_deref().filter(|s| !s.trim().is_empty()) {
        let needle = search.trim().to_lowercase();
        applicants.retain(|a| {
            a.full_name.to_lowercase().contains(&needle)
                || a.applicant_code.to_lowercase().contains(&needle)
                || a.phone_simulated.to_lowercase().contains(&needle)
        });
    }

    let cases = RecoveryCase::query()
        .order_by(RecoveryCase::id.desc())
        .get()
        .await?;

    let rows: Vec<_> = applicants
        .into_iter()
        .map(|a| {
            let latest_case = cases.iter().find(|c| c.applicant_id == a.id);
            let simple_status = derive_simple_status(&a, latest_case);
            let issue_label = latest_case
                .map(|c| friendly_issue(&c.issue_category))
                .or_else(|| a.blocker_reason.as_deref().map(friendly_blocker))
                .unwrap_or("Tidak ada kendala");

            json!({
                "id": a.id,
                "applicant_code": a.applicant_code,
                "full_name": a.full_name,
                "masked_phone": mask_phone(&a.phone_simulated),
                "issue_label": issue_label,
                "simple_status": simple_status,
                "recovery_case_id": latest_case.map(|c| c.id),
                "current_stage": a.current_stage,
                "onboarding_status": a.onboarding_status,
                "last_activity_at": a.last_activity_at,
            })
        })
        .collect();

    Ok(inertia::render(
        "Applicants/Index",
        props! {
            applicants => rows,
            filters => json!({
                "search": filters.search.unwrap_or_default(),
                "status": filters.status.unwrap_or_default(),
                "stage": filters.stage.unwrap_or_default(),
            }),
        },
    ))
}

pub async fn show(applicant: Applicant) -> laravel::Result<Page> {
    let events = OnboardingEvent::query()
        .filter(OnboardingEvent::applicant_id.eq(applicant.id))
        .order_by(OnboardingEvent::id.desc())
        .get()
        .await?;

    let recovery_cases = RecoveryCase::query()
        .filter(RecoveryCase::applicant_id.eq(applicant.id))
        .order_by(RecoveryCase::id.desc())
        .get()
        .await?;

    let consents = ConsentRecord::query()
        .filter(ConsentRecord::applicant_id.eq(applicant.id))
        .order_by(ConsentRecord::id.desc())
        .get()
        .await?;

    let latest_case = recovery_cases.first().cloned();
    let simple_status = derive_simple_status(&applicant, latest_case.as_ref());
    let masked_phone = mask_phone(&applicant.phone_simulated);

    let conv = Conversation::query()
        .filter(Conversation::applicant_id.eq(applicant.id))
        .order_by(Conversation::id.desc())
        .first()
        .await?;

    let recent_messages = if let Some(ref c) = conv {
        Message::query()
            .filter(Message::conversation_id.eq(c.id))
            .order_by(Message::id.desc())
            .limit(6)
            .get()
            .await?
    } else {
        vec![]
    };

    Ok(inertia::render(
        "Applicants/Show",
        props! {
            applicant => applicant,
            simpleStatus => simple_status,
            maskedPhone => masked_phone,
            latestCase => latest_case,
            recentMessages => recent_messages,
            events => events,
            recoveryCases => recovery_cases,
            consents => consents,
        },
    ))
}

fn derive_simple_status(applicant: &Applicant, latest_case: Option<&RecoveryCase>) -> &'static str {
    if matches!(
        applicant.onboarding_status.as_str(),
        "completed" | "activated"
    ) {
        return "Selesai";
    }
    if applicant.onboarding_status == "verifying" {
        return "Sedang Diverifikasi";
    }
    if let Some(rc) = latest_case {
        return match rc.recovery_status.as_str() {
            "resolved" | "closed" => "Selesai",
            "human_handoff" | "assigned" | "in_progress" => "Menunggu Petugas",
            "ai_assistance" => "Sedang Dibantu AI",
            _ => "Perlu Bantuan",
        };
    }
    if applicant.onboarding_status == "failed" {
        "Perlu Bantuan"
    } else {
        "Sedang Diverifikasi"
    }
}

fn friendly_issue(category: &str) -> &'static str {
    match category {
        "ekyc" => "Verifikasi wajah / e-KYC",
        "document" => "Foto KTP kurang jelas",
        "risk_profile" => "Bingung profil risiko",
        "npwp" => "Persyaratan NPWP",
        "registration" => "Tahap pendaftaran",
        _ => "Kendala pendaftaran",
    }
}

fn friendly_blocker(reason: &str) -> &'static str {
    let lower = reason.to_lowercase();
    if lower.contains("selfie") || lower.contains("ekyc") || lower.contains("light") {
        "Verifikasi wajah / e-KYC"
    } else if lower.contains("ktp") || lower.contains("blur") {
        "Foto KTP kurang jelas"
    } else if lower.contains("risk") || lower.contains("profil") {
        "Bingung profil risiko"
    } else if lower.contains("npwp") {
        "Persyaratan NPWP"
    } else if lower.contains("consent") || lower.contains("stop") {
        "Pengingat dihentikan pengguna"
    } else {
        "Kendala pendaftaran"
    }
}

fn mask_phone(phone: &str) -> String {
    let len = phone.len();
    if len <= 6 {
        return "***".to_string();
    }
    format!("{}••••{}", &phone[..4], &phone[len - 3..])
}
