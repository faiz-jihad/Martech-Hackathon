use laravel::console::{Console, command};

use crate::actions::telegram::{TelegramMode, active_mode, is_enabled, is_token_configured, poll_once};

/// Run Telegram long-polling loop for local development (TELEGRAM_MODE=polling).
#[command("telegram:poll")]
async fn poll(console: &mut Console) {
    if !is_enabled() {
        console.line("Telegram nonaktif. Set TELEGRAM_ENABLED=true di .env untuk menjalankan polling.");
        return;
    }

    if active_mode() != TelegramMode::Polling {
        console.line("TELEGRAM_MODE saat ini bukan 'polling'. Ubah ke TELEGRAM_MODE=polling untuk mode lokal.");
        return;
    }

    if !is_token_configured() {
        console.line("TELEGRAM_BOT_TOKEN belum diisi di .env.");
        return;
    }

    console.line("Memulai Telegram long-polling (channel sementara pengujian). Tekan Ctrl+C untuk berhenti.");
    let mut offset = 0i64;

    loop {
        match poll_once(&mut offset).await {
            Ok(count) if count > 0 => {
                console.line(format!("Telegram update diproses: {count} (offset berikutnya: {offset})"));
            }
            Ok(_) => {}
            Err(err) => {
                console.line(format!("Telegram polling error: {err}"));
                tokio::time::sleep(std::time::Duration::from_secs(3)).await;
            }
        }
    }
}

