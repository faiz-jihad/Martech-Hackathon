use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{
    analytics, applicants, auth, business_impact, dashboard, event_simulator, experiments,
    intelligence, knowledge_base, language_clarity, model_performance, notifications, realtime_ws,
    recovery_case_reminders, recovery_case_replies, recovery_cases, settings, simulation_center,
    welcome, whatsapp_simulator,
};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", auth::show_login);
        route.post("/login", auth::login);
    });

    route.middleware(Authenticate).group(|route| {
        route.post("/logout", auth::logout);

        route.get("/dashboard", dashboard::show);

        route.get("/applicants", applicants::index);
        route.get("/applicants/{applicant}", applicants::show);

        route.get("/simulation-center", simulation_center::index);
        route.post(
            "/simulation-center/investors",
            simulation_center::store_investor,
        );
        route.post(
            "/simulation-center/scenarios",
            simulation_center::store_scenario,
        );
        route.get("/simulator/events", event_simulator::index);
        route.post("/simulator/events", event_simulator::store);

        route.get("/simulator/whatsapp", whatsapp_simulator::index);
        route.post("/simulator/whatsapp/messages", whatsapp_simulator::store);

        route.get("/recovery-cases", recovery_cases::index);
        route.get("/recovery-cases/{recovery_case}", recovery_cases::show);
        route.patch("/recovery-cases/{recovery_case}", recovery_cases::update);
        route.post(
            "/recovery-cases/{recovery_case}/reply",
            recovery_case_replies::store,
        );
        route.post(
            "/recovery-cases/{recovery_case}/remind",
            recovery_case_reminders::store,
        );

        route.get("/knowledge-base", knowledge_base::index);
        route.post("/knowledge-base", knowledge_base::store);
        route.patch("/knowledge-base/{knowledge_article}", knowledge_base::update);

        route.get("/analytics", analytics::index);
        route.get("/api/analytics/friction", analytics::friction_json);
        route.get("/api/notifications", notifications::index);
        route.get("/ws/realtime", realtime_ws::connect);
        route.get("/experiments", experiments::index);
        route.post("/experiments", experiments::store);
        route.post("/experiments/{recovery_experiment}/simulate", experiments::simulate);
        route.get("/intelligence", intelligence::index);
        route.get("/business-impact", business_impact::index);
        route.post("/knowledge-gaps/{knowledge_gap}/approve", intelligence::approve_gap);
        route.post("/knowledge-gaps/{knowledge_gap}/dismiss", intelligence::dismiss_gap);
        route.get("/model-performance", model_performance::index);
        route.get("/language-clarity", language_clarity::index);
        route.post("/language-clarity/runs", language_clarity::store);
        route.patch(
            "/language-clarity/results/{clarity_test_result}",
            language_clarity::update,
        );
        route.get("/settings", settings::index);
        route.post("/settings/run-reminders", settings::run_reminders);
    });

    route.fallback(async || laravel::abort(404));
}
