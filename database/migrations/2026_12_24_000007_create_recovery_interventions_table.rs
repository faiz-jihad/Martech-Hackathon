use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("recovery_interventions", |table| {
            table.id();
            table
                .foreign_id("recovery_case_id")
                .nullable()
                .references("recovery_cases")
                .null_on_delete();
            table
                .foreign_id("applicant_id")
                .references("applicants")
                .cascade_on_delete();
            table.string("issue_category");
            table.string("stage");
            table.string("strategy_code");
            table.string("strategy_label");
            table.integer("strategy_step").default(1);
            table.string("prior_response_status").default("none");
            table.timestamp("intervened_at");
            table.boolean("user_responded").default(false);
            table.timestamp("user_responded_at").nullable();
            table.boolean("user_resumed_onboarding").default(false);
            table.timestamp("resumed_at").nullable();
            table.boolean("handoff_required").default(false);
            table.string("outcome").default("pending");
            table.timestamp("resolved_at").nullable();
            table.string("data_source").default("SIMULATION");
            table.timestamps();

            table.index(["applicant_id", "outcome"]);
            table.index(["issue_category", "strategy_code"]);
        })
        .await
}

