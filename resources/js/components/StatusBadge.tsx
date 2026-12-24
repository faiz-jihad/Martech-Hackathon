interface StatusBadgeProps {
    status: string;
    size?: 'sm' | 'md';
}

const LABELS: Record<string, string> = {
    not_started: 'Belum Mulai',
    in_progress: 'Berjalan',
    verifying: 'Verifikasi',
    failed: 'Terhenti',
    completed: 'Selesai',
    activated: 'Aktif',
    monitoring: 'Monitoring',
    pending_recovery: 'Pending Recovery',
    ai_assistance: 'AI Assistance',
    human_handoff: 'Human Handoff',
    assigned: 'Assigned',
    resolved: 'Resolved',
    closed: 'Closed',
    granted: 'Disetujui',
    pending: 'Menunggu',
    revoked: 'Dicabut',
    approved: 'Approved',
    draft: 'Draft',
    archived: 'Archived',
    active: 'Aktif',
    handoff: 'Handoff',
    stopped: 'STOP',
    registration: 'Registrasi',
    document_upload: 'Unggah Dokumen',
    ekyc: 'e-KYC',
    document: 'Dokumen',
    risk_profile: 'Profil Risiko',
    npwp: 'NPWP',
    general: 'Umum',
    high: 'High Risk',
    medium: 'Medium Risk',
    low: 'Low Risk',
    proactive_human_handoff: 'Proactive Handoff CS',
    guided_step_recovery: 'Guided Recovery',
    light_education: 'Light Education',
    wait_quietly: 'Wait Quietly',
    respect_stop_no_contact: 'STOP (No Contact)',
    sent: 'Sent',
    delivered: 'Delivered',
    read: 'Read',
    simulated: 'Simulated',
    queued: 'Queued',
};

const STYLES: Record<string, string> = {
    completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    activated: 'bg-teal-50 text-teal-700 ring-teal-200',
    resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    closed: 'bg-slate-100 text-slate-600 ring-slate-200',
    granted: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    in_progress: 'bg-blue-50 text-blue-700 ring-blue-200',
    verifying: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
    sent: 'bg-sky-50 text-sky-700 ring-sky-200',
    delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    read: 'bg-teal-50 text-teal-700 ring-teal-200',
    simulated: 'bg-slate-100 text-slate-600 ring-slate-200',
    queued: 'bg-amber-50 text-amber-700 ring-amber-200',
    monitoring: 'bg-sky-50 text-sky-700 ring-sky-200',
    ai_assistance: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    assigned: 'bg-blue-50 text-blue-700 ring-blue-200',
    pending_recovery: 'bg-amber-50 text-amber-800 ring-amber-200',
    human_handoff: 'bg-orange-50 text-orange-800 ring-orange-200',
    handoff: 'bg-orange-50 text-orange-800 ring-orange-200',
    pending: 'bg-amber-50 text-amber-800 ring-amber-200',
    draft: 'bg-amber-50 text-amber-800 ring-amber-200',
    failed: 'bg-red-50 text-red-700 ring-red-200',
    revoked: 'bg-red-50 text-red-700 ring-red-200',
    stopped: 'bg-red-50 text-red-700 ring-red-200',
    not_started: 'bg-slate-100 text-slate-600 ring-slate-200',
    archived: 'bg-slate-100 text-slate-500 ring-slate-200',
    high: 'bg-red-50 text-red-700 ring-red-200',
    medium: 'bg-amber-50 text-amber-800 ring-amber-200',
    low: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    proactive_human_handoff: 'bg-orange-50 text-orange-800 ring-orange-200',
    guided_step_recovery: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    light_education: 'bg-sky-50 text-sky-700 ring-sky-200',
    wait_quietly: 'bg-slate-100 text-slate-600 ring-slate-200',
    respect_stop_no_contact: 'bg-red-50 text-red-700 ring-red-200',
};

export default function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
    const label = LABELS[status] ?? status.replace(/_/g, ' ');
    const style = STYLES[status] ?? 'bg-slate-100 text-slate-700 ring-slate-200';
    const padding = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

    return (
        <span className={`inline-flex items-center rounded-full font-medium ring-1 ring-inset ${padding} ${style}`}>
            {label}
        </span>
    );
}
