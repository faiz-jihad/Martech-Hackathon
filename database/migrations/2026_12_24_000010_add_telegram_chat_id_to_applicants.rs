use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("applicants", |table| {
            table.string("telegram_chat_id").nullable().unique();
        })
        .await
}

