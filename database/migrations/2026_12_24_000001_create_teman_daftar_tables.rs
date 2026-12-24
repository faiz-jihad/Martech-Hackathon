use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.string("role").default("cs");
        })
        .await?;

    tx.schema()
        .create("applicants", |table| {
            table.id();
            table.string("applicant_code").unique();
            table.string("full_name");
            table.string("phone_simulated");
            table.string("onboarding_status").default("not_started");
            table.string("current_stage").default("registration");
            table.string("blocker_reason").nullable();
            table.string("consent_status").default("pending");
            table.timestamp("last_activity_at").use_current();
            table.timestamps();

            table.index(["onboarding_status", "current_stage"]);
        })
        .await?;

    tx.schema()
        .create("onboarding_events", |table| {
            table.id();
            table.foreign_id("applicant_id").constrained().cascade_on_delete();
            table.string("event_type");
            table.string("stage");
            table.string("reason_code").nullable();
            table.json("metadata").default("{}");
            table.string("idempotency_key").unique();
            table.timestamp("occurred_at").use_current();
            table.timestamps();

            table.index(["applicant_id", "occurred_at"]);
            table.index(["event_type"]);
        })
        .await?;

    tx.schema()
        .create("recovery_cases", |table| {
            table.id();
            table.foreign_id("applicant_id").constrained().cascade_on_delete();
            table
                .foreign_id("onboarding_event_id")
                .nullable()
                .constrained()
                .null_on_delete();
            table.string("issue_category");
            table.string("issue_reason");
            table.string("recovery_status").default("pending_recovery");
            table.integer("reminder_count").default(0);
            table.timestamp("last_reminded_at").nullable();
            table
                .foreign_id("assigned_to")
                .nullable()
                .references("users")
                .null_on_delete();
            table.text("handoff_reason").nullable();
            table.text("ai_summary").nullable();
            table.timestamp("resolved_at").nullable();
            table.timestamps();

            table.index(["recovery_status", "issue_category"]);
        })
        .await?;

    tx.schema()
        .create("conversations", |table| {
            table.id();
            table.foreign_id("applicant_id").constrained().cascade_on_delete();
            table
                .foreign_id("recovery_case_id")
                .nullable()
                .constrained()
                .null_on_delete();
            table.string("channel").default("whatsapp_simulator");
            table.string("conversation_status").default("active");
            table.timestamp("started_at").use_current();
            table.timestamp("ended_at").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("messages", |table| {
            table.id();
            table
                .foreign_id("conversation_id")
                .constrained()
                .cascade_on_delete();
            table.string("sender_type");
            table.string("message_type").default("text");
            table.text("message_content");
            table.string("ai_model").nullable();
            table.string("knowledge_reference").nullable();
            table.timestamps();

            table.index(["conversation_id", "created_at"]);
        })
        .await?;

    tx.schema()
        .create("knowledge_articles", |table| {
            table.id();
            table.string("title");
            table.string("category");
            table.text("content");
            table.string("source_url").nullable();
            table.string("verification_status").default("draft");
            table
                .foreign_id("verified_by")
                .nullable()
                .references("users")
                .null_on_delete();
            table.timestamps();

            table.index(["category", "verification_status"]);
        })
        .await?;

    tx.schema()
        .create("consent_records", |table| {
            table.id();
            table.foreign_id("applicant_id").constrained().cascade_on_delete();
            table.string("consent_type").default("whatsapp_proactive");
            table.string("consent_status");
            table.string("source").default("registration_portal");
            table.timestamp("recorded_at").use_current();
            table.timestamp("revoked_at").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("audit_logs", |table| {
            table.id();
            table
                .foreign_id("actor_id")
                .nullable()
                .references("users")
                .null_on_delete();
            table.string("action");
            table.string("entity_type");
            table.big_integer("entity_id").nullable();
            table.json("metadata").default("{}");
            table.timestamps();

            table.index(["entity_type", "entity_id"]);
        })
        .await
}
