use laravel::console::{Console, command};

use crate::actions::recovery::run_due_reminders;

/// Send due proactive WhatsApp onboarding reminders respecting STOP, consent, handoff, and 24h limits.
#[command("reminders:send")]
async fn send_due(console: &mut Console) {
    match run_due_reminders(None).await {
        Ok((sent, skipped)) => {
            console.line(format!(
                "Reminder sweep selesai: {sent} terkirim, {skipped} dilewati (STOP/verifying/handoff/batas)."
            ));
        }
        Err(err) => {
            console.line(format!("Reminder sweep gagal: {err}"));
        }
    }
}

