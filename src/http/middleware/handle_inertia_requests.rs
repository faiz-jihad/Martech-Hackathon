use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::User;

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user: Option<User> = request.user().await?;
        let auth_user = user.map(|u| {
            json!({
                "id": u.id,
                "name": u.name,
                "email": u.email,
                "role": u.role,
            })
        });

        let session = request.session().ok();
        let status = session.as_ref().and_then(|s| s.get::<String>("status"));
        let flash_success = session.as_ref().and_then(|s| s.get::<String>("success"));
        let flash_error = session.as_ref().and_then(|s| s.get::<String>("error"));
        let flash_info = session.as_ref().and_then(|s| s.get::<String>("info"));

        Ok(props! {
            name => laravel::config().app.name.clone(),
            auth => json!({ "user": auth_user }),
            status => status,
            flash => json!({
                "success": flash_success,
                "error": flash_error,
                "info": flash_info,
            }),
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
