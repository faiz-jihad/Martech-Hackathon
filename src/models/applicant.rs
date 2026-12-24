use laravel::model::{Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

#[model]
pub struct Applicant {
    pub id: i64,
    pub applicant_code: String,
    pub full_name: String,
    pub phone_simulated: String,
    #[default]
    pub onboarding_status: String,
    #[default]
    pub current_stage: String,
    pub blocker_reason: Option<String>,
    #[default]
    pub consent_status: String,
    #[default]
    pub data_source: String,
    pub telegram_chat_id: Option<String>,
    pub last_activity_at: Timestamp,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[factory(Applicant)]
pub struct ApplicantFactory;

impl ApplicantFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Applicant> {
        let code = format!("APP-2026-{}", fake.unique().number::<u32>(1000..999_999));
        create!(Applicant {
            applicant_code: code,
            full_name: fake.name(),
            phone_simulated: "+6281200009999",
            onboarding_status: "in_progress",
            current_stage: "registration",
            consent_status: "granted",
            last_activity_at: laravel::now(),
        })
    }

    pub fn consent_revoked(self) -> Self {
        self.state(|a, _| a.consent_status("revoked"))
    }
}

