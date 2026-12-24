use laravel::auth::Authenticated;
use laravel::prelude::*;

use crate::actions::recovery::send_reminder;
use crate::models::{RecoveryCase, User};

pub async fn store(
    Authenticated(user): Authenticated<User>,
    recovery_case: RecoveryCase,
) -> laravel::Result<Redirect> {
    match send_reminder(recovery_case, Some(user.id)).await? {
        Ok(case) => Ok(Redirect::back().with(
            "success",
            format!(
                "Pengingat simulasi terkirim ({}/2).",
                case.reminder_count
            ),
        )),
        Err(reason) => Ok(Redirect::back().with("error", reason)),
    }
}

