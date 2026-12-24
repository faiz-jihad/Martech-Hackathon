use laravel::auth::Authenticated;
use laravel::http::client;
use laravel::inertia::{self, Page, props};
use laravel::time::ToSpan;
use serde_json::{Value, json};

use crate::actions::ml::configured_ml_url;
use crate::models::User;

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    if !user.is_admin() {
        return Err(laravel::abort(403));
    }
    let metrics_path = std::path::Path::new("ml-service/artifacts/metrics.json");
    let metrics: Option<Value> = if metrics_path.exists() {
        std::fs::read_to_string(metrics_path)
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
    } else {
        None
    };

    let ml_url = configured_ml_url();
    let mut service_online = false;
    let mut model_loaded = false;

    if let Some(ref base) = ml_url
        && let Ok(resp) = client::get(format!("{base}/health"))
            .timeout(2.seconds())
            .await
        && resp.successful()
    {
        service_online = true;
        if let Ok(body) = resp.json::<Value>() {
            model_loaded = body["model_loaded"].as_bool().unwrap_or(false);
        }
    }

    Ok(inertia::render(
        "ModelPerformance/Index",
        props! {
            metrics => metrics,
            serviceStatus => json!({
                "configuredUrl": ml_url,
                "online": service_online,
                "modelLoaded": model_loaded,
                "fallbackMode": if service_online && model_loaded { "standby" } else { "active (rule_fallback)" },
            }),
        },
    ))
}

