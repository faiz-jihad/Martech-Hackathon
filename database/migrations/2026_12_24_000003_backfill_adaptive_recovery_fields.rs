use laravel::db::{self, Transaction};

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    db::query!(
        tx,
        "UPDATE recovery_cases
         SET drop_off_score = CASE issue_category
                 WHEN 'ekyc' THEN 0.76
                 WHEN 'document' THEN 0.58
                 WHEN 'npwp' THEN 0.72
                 WHEN 'risk_profile' THEN 0.42
                 ELSE 0.35
             END,
             risk_tier = CASE issue_category
                 WHEN 'ekyc' THEN 'high'
                 WHEN 'npwp' THEN 'high'
                 WHEN 'document' THEN 'medium'
                 WHEN 'risk_profile' THEN 'medium'
                 ELSE 'low'
             END,
             recommended_action = CASE
                 WHEN recovery_status = 'human_handoff' THEN 'proactive_human_handoff'
                 WHEN issue_category = 'ekyc' THEN 'guided_step_recovery'
                 WHEN issue_category IN ('document', 'risk_profile', 'npwp') THEN 'light_education'
                 ELSE 'wait_quietly'
             END,
             friction_tag = CASE issue_category
                 WHEN 'ekyc' THEN 'selfie_lighting'
                 WHEN 'document' THEN 'ktp_blur_or_crop'
                 WHEN 'risk_profile' THEN 'risk_term_confusion'
                 WHEN 'npwp' THEN 'npwp_missing_or_unclear'
                 ELSE 'general_onboarding'
             END,
             failed_attempts = CASE
                 WHEN recovery_status = 'human_handoff' THEN 2
                 WHEN failed_attempts = 0 THEN 1
                 ELSE failed_attempts
             END,
             strategy_reason = COALESCE(
                 strategy_reason,
                 'Backfilled deterministically from existing recovery case category and status.'
             )
         WHERE drop_off_score IS NULL
            OR recommended_action IS NULL
            OR friction_tag IS NULL"
    )
    .update()
    .await?;

    Ok(())
}

