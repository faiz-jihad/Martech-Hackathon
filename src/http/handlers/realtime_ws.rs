use std::time::Duration;

use laravel::prelude::*;
use serde_json::{Value, json};

use crate::actions::realtime;
use crate::models::Message;

fn query_since(request: &Request) -> u64 {
    request
        .uri()
        .query()
        .and_then(|q| {
            q.split('&').find_map(|pair| {
                let (k, v) = pair.split_once('=')?;
                if k == "since" { v.parse::<u64>().ok() } else { None }
            })
        })
        .unwrap_or(0)
}

async fn latest_message_id() -> u64 {
    Message::query()
        .order_by(Message::id.desc())
        .first()
        .await
        .ok()
        .flatten()
        .map(|m| m.id.max(0) as u64)
        .unwrap_or(0)
}

/// Long-poll endpoint backed by in-memory broadcast + cross-process SQLite message ID check
/// so updates from `telegram:poll` or `queue:work` also trigger Dynamic Island immediately.
pub async fn connect(request: Request) -> laravel::Result<Json<Value>> {
    let since = query_since(&request);
    let current = realtime::current_seq().saturating_add(latest_message_id().await);
    if current > since {
        return Ok(Json(json!({ "seq": current, "changed": true })));
    }

    let mut rx = realtime::subscribe();
    let deadline = tokio::time::Instant::now() + Duration::from_secs(20);
    let mut changed = false;

    loop {
        let now = tokio::time::Instant::now();
        if now >= deadline {
            break;
        }
        let step = (deadline - now).min(Duration::from_millis(1500));

        tokio::select! {
            res = rx.recv() => {
                if res.is_ok() {
                    changed = true;
                    break;
                }
            }
            _ = tokio::time::sleep(step) => {
                let latest = realtime::current_seq().saturating_add(latest_message_id().await);
                if latest > since {
                    changed = true;
                    break;
                }
            }
        }
    }

    let final_seq = realtime::current_seq().saturating_add(latest_message_id().await);
    Ok(Json(json!({
        "seq": final_seq,
        "changed": changed,
    })))
}
