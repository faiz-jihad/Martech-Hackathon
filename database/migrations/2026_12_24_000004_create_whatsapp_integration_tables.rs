use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("messages", |table| {
            table.string("wa_message_id").nullable().unique();
            table.string("delivery_status").default("simulated");
            table.json("interactive_payload").nullable();
            table.integer("retry_count").default(0);
        })
        .await?;

    tx.schema()
        .create("webhook_receipts", |table| {
            table.id();
            table.string("provider");
            table.string("external_id").unique();
            table.string("event_kind");
            table.json("payload").default("{}");
            table.timestamp("processed_at").use_current();
            table.timestamps();

            table.index(["provider", "event_kind"]);
        })
        .await
}

