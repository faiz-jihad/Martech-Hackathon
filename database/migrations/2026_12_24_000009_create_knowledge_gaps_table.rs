use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("knowledge_gaps", |table| {
            table.id();
            table.string("topic_key");
            table.string("sample_question");
            table.string("category").default("general");
            table.integer("occurrences").default(1);
            table.string("status").default("pending_review");
            table
                .foreign_id("published_article_id")
                .nullable()
                .references("knowledge_articles")
                .null_on_delete();
            table.timestamp("last_seen_at");
            table.timestamps();

            table.unique(["topic_key"]);
            table.index(["status", "occurrences"]);
        })
        .await
}

