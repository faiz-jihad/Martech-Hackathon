use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("recovery_experiments", |table| {
            table.id();
            table.string("name");
            table.string("stage_filter").default("all");
            table.string("status").default("simulation");
            table.string("data_source").default("SIMULATION");
            table.timestamp("started_at").nullable();
            table.timestamp("ended_at").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("experiment_assignments", |table| {
            table.id();
            table
                .foreign_id("experiment_id")
                .references("recovery_experiments")
                .cascade_on_delete();
            table
                .foreign_id("applicant_id")
                .references("applicants")
                .cascade_on_delete();
            table.string("variant");
            table.timestamp("assigned_at");
            table.timestamps();

            table.unique(["experiment_id", "applicant_id"]);
            table.index(["experiment_id", "variant"]);
        })
        .await
}

