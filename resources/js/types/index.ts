export interface UserSummary {
    id: number;
    name: string;
    email: string;
    role: string;
}

export interface SharedProps {
    name: string;
    auth?: {
        user: UserSummary | null;
    };
    status?: string | null;
    flash?: {
        success?: string;
        error?: string;
        info?: string;
    };
    [key: string]: unknown;
}

export interface Applicant {
    id: number;
    applicant_code: string;
    full_name: string;
    phone_simulated: string;
    onboarding_status: 'not_started' | 'in_progress' | 'verifying' | 'failed' | 'completed' | 'activated';
    current_stage: 'registration' | 'document_upload' | 'ekyc' | 'risk_profile' | 'npwp' | 'completed' | 'activated';
    blocker_reason: string | null;
    consent_status: 'granted' | 'pending' | 'revoked';
    last_activity_at: string;
    created_at: string;
    updated_at: string;
}

export interface OnboardingEvent {
    id: number;
    applicant_id: number;
    event_type: string;
    stage: string;
    reason_code: string | null;
    metadata: Record<string, unknown>;
    idempotency_key: string;
    occurred_at: string;
    created_at: string;
    applicant?: Applicant;
}

export interface RecoveryCase {
    id: number;
    applicant_id: number;
    onboarding_event_id: number | null;
    issue_category: string;
    issue_reason: string;
    recovery_status:
        | 'monitoring'
        | 'pending_recovery'
        | 'ai_assistance'
        | 'human_handoff'
        | 'assigned'
        | 'in_progress'
        | 'resolved'
        | 'closed';
    reminder_count: number;
    last_reminded_at: string | null;
    assigned_to: number | null;
    handoff_reason: string | null;
    ai_summary: string | null;
    resolved_at: string | null;
    drop_off_score: number | null;
    risk_tier: 'low' | 'medium' | 'high';
    recommended_action: string | null;
    strategy_reason: string | null;
    scoring_source: string;
    friction_tag: string | null;
    failed_attempts: number;
    created_at: string;
    updated_at: string;
    applicant?: Applicant;
    assignee?: UserSummary | null;
}

export interface Conversation {
    id: number;
    applicant_id: number;
    recovery_case_id: number | null;
    channel: string;
    conversation_status: 'active' | 'handoff' | 'stopped' | 'closed';
    started_at: string;
    ended_at: string | null;
    applicant?: Applicant;
    recovery_case?: RecoveryCase | null;
}

export interface Message {
    id: number;
    conversation_id: number;
    sender_type: 'applicant' | 'ai' | 'agent' | 'system';
    message_type: 'text' | 'quick_reply' | 'warning' | 'handoff' | 'reminder';
    message_content: string;
    ai_model: string | null;
    knowledge_reference: string | null;
    wa_message_id: string | null;
    delivery_status: string;
    interactive_payload: {
        type?: string;
        action?: {
            buttons?: Array<{ reply?: { id?: string; title?: string } }>;
            sections?: Array<{ rows?: Array<{ id?: string; title?: string }> }>;
        };
    } | null;
    retry_count: number;
    created_at: string;
}

export interface KnowledgeArticle {
    id: number;
    title: string;
    category: 'ekyc' | 'document' | 'risk_profile' | 'npwp' | 'registration' | 'general';
    content: string;
    source_url: string | null;
    verification_status: 'draft' | 'approved' | 'archived';
    verified_by: number | null;
    created_at: string;
    updated_at: string;
}

export interface ConsentRecord {
    id: number;
    applicant_id: number;
    consent_type: string;
    consent_status: 'granted' | 'revoked';
    source: string;
    recorded_at: string;
    revoked_at: string | null;
}

export interface AuditLog {
    id: number;
    actor_id: number | null;
    action: string;
    entity_type: string;
    entity_id: number | null;
    metadata: Record<string, unknown>;
    created_at: string;
}
