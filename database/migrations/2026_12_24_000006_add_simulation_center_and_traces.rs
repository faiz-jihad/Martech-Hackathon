use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("applicants", |table| {
            table.string("data_source").default("SIMULATION");
        })
        .await?;

    tx.schema()
        .alter("onboarding_events", |table| {
            table.string("data_source").default("SIMULATION");
        })
        .await?;

    tx.schema()
        .create("recovery_traces", |table| {
            table.id();
            table
                .foreign_id("applicant_id")
                .nullable()
                .references("applicants")
                .null_on_delete();
            table.string("event_type");
            table.string("idempotency_key").nullable();
            table.string("overall_status");
            table.text("stop_reason").nullable();
            table.integer("duration_ms").default(0);
            table.json("steps").default("[]");
            table.string("data_source").default("SIMULATION");
            table.timestamps();

            table.index(["overall_status", "data_source"]);
        })
        .await
}

