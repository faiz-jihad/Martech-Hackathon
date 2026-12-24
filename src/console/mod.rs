mod inspire;
mod send_reminders;
mod telegram_poll;

use laravel::schedule::{self, Schedule};

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.command("inspire").hourly();
    schedule.command("reminders:send").hourly();
}
