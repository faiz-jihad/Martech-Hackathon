use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("clarity_test_runs", |table| {
            table.id();
            table.string("run_label");
            table.string("ai_mode");
            table.integer("total_questions").default(0);
            table.double("avg_readability").default(0.0);
            table.double("avg_clarity").default(0.0);
            table.double("avg_naturalness").default(0.0);
            table.double("avg_actionability").default(0.0);
            table.double("avg_factual").default(0.0);
            table.integer("compliance_pass_count").default(0);
            table.integer("compliance_fail_count").default(0);
            table
                .foreign_id("executed_by")
                .nullable()
                .references("users")
                .null_on_delete();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("clarity_test_results", |table| {
            table.id();
            table
                .foreign_id("clarity_test_run_id")
                .constrained()
                .cascade_on_delete();
            table.string("question_code");
            table.string("category");
            table.text("question");
            table.text("original_response");
            table.text("suggested_simpler_response");
            table.string("knowledge_reference").nullable();
            table.json("detected_jargon").default("[]");
            table.integer("long_sentences").default(0);
            table.boolean("has_next_step").default(false);
            table.boolean("tone_consistent").default(true);
            table.integer("readability_score").default(1);
            table.integer("clarity_score").default(1);
            table.integer("naturalness_score").default(1);
            table.integer("actionability_score").default(1);
            table.integer("factual_score").default(1);
            table.string("compliance_status").default("PASS");
            table.text("compliance_notes").nullable();
            table.string("human_reviewer").nullable();
            table.integer("human_readability").nullable();
            table.integer("human_clarity").nullable();
            table.integer("human_naturalness").nullable();
            table.integer("human_actionability").nullable();
            table.integer("human_factual").nullable();
            table.string("human_compliance").nullable();
            table.text("human_notes").nullable();
            table.timestamps();

            table.index(["clarity_test_run_id", "category"]);
        })
        .await
}

