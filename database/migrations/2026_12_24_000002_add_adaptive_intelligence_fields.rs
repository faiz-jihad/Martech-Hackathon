use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("recovery_cases", |table| {
            table.double("drop_off_score").nullable();
            table.string("risk_tier").default("medium");
            table.string("recommended_action").nullable();
            table.text("strategy_reason").nullable();
            table.string("scoring_source").default("rule_fallback");
            table.string("friction_tag").nullable();
            table.integer("failed_attempts").default(0);
        })
        .await
}

