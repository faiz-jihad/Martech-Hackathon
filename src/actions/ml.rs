use laravel::http::client;
use laravel::time::ToSpan;
use serde::Deserialize;
use serde_json::json;

use crate::config::services::MlService;

pub struct RiskFeatures<'a> {
    pub onboarding_stage: &'a str,
    pub time_in_stage_hours: f64,
    pub failed_attempts: i32,
    pub help_request_count: i32,
    pub previous_stage_delay_hours: f64,
    pub last_activity_hours: f64,
}

pub struct RiskPrediction {
    pub drop_off_score: f64,
    pub risk_tier: String,
    pub scoring_source: String,
    pub factors: Vec<String>,
}

#[derive(Deserialize)]
struct MlPredictResponse {
    drop_off_probability: f64,
    risk_tier: String,
    top_factors: Vec<String>,
}

pub fn configured_ml_url() -> Option<String> {
    let config = laravel::config();
    let ml = config.section::<MlService>();
    ml.url
        .as_deref()
        .map(str::trim)
        .filter(|u| !u.is_empty())
        .map(|u| u.trim_end_matches('/').to_string())
}

pub fn configured_ml_api_key() -> Option<String> {
    let config = laravel::config();
    let ml = config.section::<MlService>();
    ml.api_key
        .as_deref()
        .map(str::trim)
        .filter(|k| !k.is_empty())
        .map(str::to_string)
}

pub async fn predict_drop_off_risk(features: RiskFeatures<'_>) -> RiskPrediction {
    if let Some(base_url) = configured_ml_url() {
        let url = format!("{base_url}/predict");
        let payload = json!({
            "onboarding_stage": normalize_stage(features.onboarding_stage),
            "time_in_stage": features.time_in_stage_hours.clamp(0.0, 720.0),
            "failed_attempts": features.failed_attempts.clamp(0, 50),
            "help_request_count": features.help_request_count.clamp(0, 200),
            "previous_stage_delay": features.previous_stage_delay_hours.clamp(0.0, 720.0),
            "last_activity_hours": features.last_activity_hours.clamp(0.0, 2160.0),
        });

        let mut req = client::post(&url).timeout(2.seconds());
        if let Some(key) = configured_ml_api_key() {
            req = req.header("x-ml-api-key", key);
        }

        if let Ok(response) = req.json(payload).await
            && response.successful()
            && let Ok(parsed) = response.json::<MlPredictResponse>()
        {
            return RiskPrediction {
                drop_off_score: parsed.drop_off_probability.clamp(0.0, 1.0),
                risk_tier: parsed.risk_tier,
                scoring_source: "xgboost".to_string(),
                factors: parsed.top_factors,
            };
        }
    }

    fallback_risk_score(&features)
}

pub fn fallback_risk_score(features: &RiskFeatures<'_>) -> RiskPrediction {
    let stage_weight = match normalize_stage(features.onboarding_stage) {
        "ekyc" => 0.30,
        "document_upload" => 0.24,
        "npwp" => 0.16,
        "risk_profile" => 0.12,
        _ => 0.08,
    };

    let attempt_weight = (features.failed_attempts.max(0) as f64 * 0.22).min(0.45);
    let time_weight = (features.time_in_stage_hours.max(0.0) * 0.012).min(0.18);
    let inactivity_weight = (features.last_activity_hours.max(0.0) * 0.014).min(0.18);
    let delay_weight = (features.previous_stage_delay_hours.max(0.0) * 0.01).min(0.10);
    let help_mitigation = (features.help_request_count.max(0) as f64 * 0.04).min(0.12);

    let score = (0.12
        + stage_weight
        + attempt_weight
        + time_weight
        + inactivity_weight
        + delay_weight
        - help_mitigation)
        .clamp(0.05, 0.98);
    let rounded = (score * 1000.0).round() / 1000.0;

    let risk_tier = if rounded >= 0.65 {
        "high"
    } else if rounded >= 0.35 {
        "medium"
    } else {
        "low"
    }
    .to_string();

    let mut factors = Vec::new();
    if features.failed_attempts >= 2 {
        factors.push(format!("failed_attempts_high ({})", features.failed_attempts));
    } else if features.failed_attempts == 1 {
        factors.push("failed_attempts_detected (1)".to_string());
    }
    if matches!(
        normalize_stage(features.onboarding_stage),
        "ekyc" | "document_upload"
    ) {
        factors.push(format!("high_friction_stage ({})", features.onboarding_stage));
    }
    if features.last_activity_hours >= 12.0 {
        factors.push(format!("inactivity_gap ({:.1}h)", features.last_activity_hours));
    }
    if features.time_in_stage_hours >= 12.0 {
        factors.push(format!("long_stage_duration ({:.1}h)", features.time_in_stage_hours));
    }
    if factors.is_empty() {
        factors.push("normal_progression".to_string());
    }

    RiskPrediction {
        drop_off_score: rounded,
        risk_tier,
        scoring_source: "rule_fallback".to_string(),
        factors,
    }
}

fn normalize_stage(stage: &str) -> &'static str {
    match stage {
        "document_upload" => "document_upload",
        "ekyc" => "ekyc",
        "risk_profile" => "risk_profile",
        "npwp" => "npwp",
        _ => "registration",
    }
}

