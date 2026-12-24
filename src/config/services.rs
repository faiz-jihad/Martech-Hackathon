use laravel::config::Section;

#[derive(Debug, Clone, Section)]
pub struct Sentry {
    #[env("SENTRY_DSN")]
    pub dsn: Option<String>,
}

#[derive(Debug, Clone, Section)]
pub struct Gemini {
    #[env("GEMINI_API_KEY")]
    pub api_key: Option<String>,
    #[env("GEMINI_MODEL")]
    pub model: Option<String>,
}

#[derive(Debug, Clone, Section)]
pub struct MlService {
    #[env("ML_SERVICE_URL")]
    pub url: Option<String>,
    #[env("ML_SERVICE_API_KEY")]
    pub api_key: Option<String>,
}

#[derive(Debug, Clone, Section)]
pub struct Webhook {
    #[env("SIMINVEST_WEBHOOK_SECRET")]
    pub secret: Option<String>,
}

#[derive(Debug, Clone, Section)]
pub struct WhatsApp {
    #[env("WHATSAPP_MODE")]
    pub mode: Option<String>,
    #[env("WHATSAPP_VERIFY_TOKEN")]
    pub verify_token: Option<String>,
    #[env("WHATSAPP_APP_SECRET")]
    pub app_secret: Option<String>,
    #[env("WHATSAPP_ACCESS_TOKEN")]
    pub access_token: Option<String>,
    #[env("WHATSAPP_PHONE_NUMBER_ID")]
    pub phone_number_id: Option<String>,
    #[env("WHATSAPP_API_VERSION")]
    pub api_version: Option<String>,
}

#[derive(Debug, Clone, Section)]
pub struct Telegram {
    #[env("TELEGRAM_ENABLED")]
    pub enabled: Option<String>,
    #[env("TELEGRAM_BOT_TOKEN")]
    pub bot_token: Option<String>,
    #[env("TELEGRAM_MODE")]
    pub mode: Option<String>,
    #[env("TELEGRAM_WEBHOOK_SECRET")]
    pub webhook_secret: Option<String>,
    #[env("TELEGRAM_API_BASE")]
    pub api_base: Option<String>,
}
