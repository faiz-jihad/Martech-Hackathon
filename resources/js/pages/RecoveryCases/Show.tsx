import { Form, Head, Link } from '@inertiajs/react';
import { ArrowLeft, Bell, CheckCircle2, Headphones, MessageCircle, Send } from 'lucide-react';
import { useState } from 'react';
import AppLayout from '../../layouts/AppLayout';
import type { Applicant, Message, RecoveryCase } from '../../types';

interface CopilotBrief {
    summary: string;
    stage: string;
    failedAttempts: number;
    interactionCount: number;
    givenGuides: string[];
    escalationReason: string;
    recommendedNextAction: string;
    draftReply: string;
    guardrailReminder: string;
}

interface InterventionItem {
    id: number;
    strategy_step: number;
    strategy_label: string;
    outcome: string;
    user_responded: boolean;
    user_resumed_onboarding: boolean;
    handoff_required: boolean;
    created_at: string;
}

interface RecoveryCaseShowProps {
    recoveryCase: RecoveryCase;
    applicant: Applicant | null;
    messages: Message[];
    interventions: InterventionItem[];
    copilotBrief?: CopilotBrief | null;
    isAdmin: boolean;
}

const STAGE_LABEL: Record<string, string> = {
    registration: 'Pendaftaran Awal',
    document_upload: 'Unggah KTP',
    ekyc: 'Verifikasi Wajah',
    risk_profile: 'Profil Risiko',
    npwp: 'NPWP',
    verification: 'Sedang Diverifikasi',
    completed: 'Selesai',
    activated: 'Akun Aktif',
};

const ISSUE_LABEL: Record<string, string> = {
    ekyc: 'Verifikasi wajah terkendala',
    document: 'Foto KTP kurang jelas',
    risk_profile: 'Bingung profil risiko',
    npwp: 'Persyaratan NPWP',
    registration: 'Tahap awal pendaftaran',
};

const OUTCOME_LABEL: Record<string, string> = {
    pending: 'Menunggu balasan',
    responded: 'Pengguna membalas',
    resumed: 'Lanjut mendaftar',
    completed: 'Pendaftaran selesai',
    escalated_handoff: 'Dialihkan ke petugas',
    opted_out: 'Dihentikan pengguna (STOP)',
    blocked_consent: 'Ditahan (tanpa izin pesan)',
    monitoring: 'Dipantau sementara',
};

function priorityInfo(tier: string) {
    if (tier === 'high') return { label: 'Tinggi', cls: 'bg-red-50 text-red-700 ring-red-200' };
    if (tier === 'medium') return { label: 'Sedang', cls: 'bg-amber-50 text-amber-800 ring-amber-200' };
    return { label: 'Rendah', cls: 'bg-slate-100 text-slate-600 ring-slate-200' };
}

function nextActionSuggestion(action?: string | null) {
    switch (action) {
        case 'proactive_human_handoff':
            return 'Ambil alih percakapan dan hubungi pengguna secara langsung.';
        case 'guided_alternative_recovery':
            return 'Kirim panduan alternatif karena langkah awal belum menuntaskan kendala.';
        case 'guided_step_recovery':
            return 'Kirim panduan sederhana melalui percakapan resmi.';
        case 'light_education':
            return 'Berikan penjelasan singkat yang netral tanpa mengarahkan pilihan pengguna.';
        case 'respect_stop_no_contact':
            return 'Jangan kirim pengingat otomatis karena pengguna meminta berhenti.';
        default:
            return 'Pantau perkembangan pendaftaran atau tinjau riwayat percakapan.';
    }
}

export default function RecoveryCaseShow({
    recoveryCase,
    applicant,
    messages,
    interventions,
    copilotBrief = null,
    isAdmin,
}: RecoveryCaseShowProps) {
    const [csReply, setCsReply] = useState('');
    const prio = priorityInfo(recoveryCase.risk_tier);
    const isTakenOver = ['human_handoff', 'assigned', 'in_progress'].includes(recoveryCase.recovery_status);

    return (
        <AppLayout
            title={`Kasus #${recoveryCase.id}`}
            subtitle={applicant ? `${applicant.applicant_code}` : `Pengguna #${recoveryCase.applicant_id}`}
            actions={
                <div className="flex flex-wrap gap-2">
                    <Link
                        href="/recovery-cases"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Kembali
                    </Link>
                    {applicant ? (
                        <Link
                            href={`/simulator/whatsapp?applicant_id=${applicant.id}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                        >
                            <MessageCircle className="h-4 w-4" />
                            Buka Percakapan
                        </Link>
                    ) : null}
                </div>
            }
        >
            <Head title={`Kasus #${recoveryCase.id} — TEMAN DAFTAR`} />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-5 lg:col-span-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div>
                                <p className="text-xs text-slate-500">Tahap Pendaftaran</p>
                                <p className="mt-1 text-sm font-semibold text-slate-900">
                                    {STAGE_LABEL[applicant?.current_stage ?? ''] ?? recoveryCase.issue_category}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Kendala</p>
                                <p className="mt-1 text-sm font-semibold text-slate-900">
                                    {ISSUE_LABEL[recoveryCase.issue_category] ?? 'Kendala pendaftaran'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Tingkat Prioritas</p>
                                <span
                                    className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${prio.cls}`}
                                >
                                    {prio.label}
                                </span>
                            </div>
                        </div>

                        <div className="mt-5 border-t border-slate-100 pt-4">
                            <p className="text-xs text-slate-500">Saran Tindakan Berikutnya</p>
                            <p className="mt-1 text-sm font-medium text-slate-900">
                                {nextActionSuggestion(recoveryCase.recommended_action)}
                            </p>
                        </div>

                        {recoveryCase.handoff_reason ? (
                            <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs text-orange-900">
                                <strong>Catatan Eskalasi:</strong> Perlu perhatian langsung dari petugas layanan.
                            </div>
                        ) : null}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
                        <div className="border-b border-slate-200 px-6 py-3.5">
                            <h2 className="text-sm font-semibold text-slate-900">Riwayat Bantuan &amp; Hasilnya</h2>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {interventions.length === 0 ? (
                                <p className="px-6 py-6 text-sm text-slate-500">
                                    Belum ada bantuan yang tercatat untuk kasus ini.
                                </p>
                            ) : (
                                interventions.map((iv) => (
                                    <div
                                        key={iv.id}
                                        className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 text-sm"
                                    >
                                        <div>
                                            <p className="font-medium text-slate-900">
                                                Langkah {iv.strategy_step}: {iv.strategy_label}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {iv.user_responded ? 'Pengguna sudah membalas' : 'Belum dibalas'}
                                                {iv.user_resumed_onboarding ? ' • Kembali melanjutkan pendaftaran' : ''}
                                            </p>
                                        </div>
                                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                            {OUTCOME_LABEL[iv.outcome] ?? iv.outcome}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
                        <div className="border-b border-slate-200 px-6 py-3.5">
                            <h2 className="text-sm font-semibold text-slate-900">Riwayat Percakapan</h2>
                        </div>
                        <div className="max-h-[380px] space-y-3 overflow-y-auto p-5">
                            {messages.length === 0 ? (
                                <p className="text-center text-sm text-slate-500">Belum ada pesan percakapan.</p>
                            ) : (
                                messages.map((msg) => (
                                    <div
                                        key={msg.id}
                                        className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm"
                                    >
                                        <p className="mb-1 text-[11px] font-semibold text-slate-500">
                                            {msg.sender_type === 'applicant'
                                                ? 'Calon Investor'
                                                : msg.sender_type === 'agent'
                                                  ? 'Petugas Layanan'
                                                  : 'Asisten TEMAN DAFTAR'}
                                        </p>
                                        <p className="whitespace-pre-line text-slate-800">{msg.message_content}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {isAdmin ? (
                        <details className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
                            <summary className="cursor-pointer font-semibold text-slate-800">
                                Informasi Teknis (Khusus Administrator)
                            </summary>
                            <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                                <div>
                                    <dt className="text-slate-500">Sumber Penilaian</dt>
                                    <dd className="font-mono">{recoveryCase.scoring_source}</dd>
                                </div>
                                <div>
                                    <dt className="text-slate-500">Skor Probabilitas Berhenti</dt>
                                    <dd className="font-mono">
                                        {recoveryCase.drop_off_score !== null
                                            ? `${(recoveryCase.drop_off_score * 100).toFixed(1)}%`
                                            : '—'}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-slate-500">Kode Strategi</dt>
                                    <dd className="font-mono">{recoveryCase.recommended_action ?? '—'}</dd>
                                </div>
                                <div>
                                    <dt className="text-slate-500">Jumlah Percobaan Gagal</dt>
                                    <dd className="font-mono">{recoveryCase.failed_attempts}x</dd>
                                </div>
                            </dl>
                            {recoveryCase.strategy_reason ? (
                                <p className="mt-3 rounded bg-white p-2.5 text-[11px] ring-1 ring-slate-200">
                                    {recoveryCase.strategy_reason}
                                </p>
                            ) : null}
                        </details>
                    ) : null}
                </div>

                <div className="space-y-5">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                        <h2 className="text-sm font-semibold text-slate-900">Tindakan Petugas</h2>
                        <div className="mt-4 space-y-2">
                            <Form action={`/recovery-cases/${recoveryCase.id}/remind`} method="post">
                                {({ processing }) => (
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
                                    >
                                        <Bell className="h-3.5 w-3.5" />
                                        Kirim Pengingat WA ({recoveryCase.reminder_count}/2)
                                    </button>
                                )}
                            </Form>
                            {!isTakenOver ? (
                                <Form action={`/recovery-cases/${recoveryCase.id}`} method="patch">
                                    {({ processing }) => (
                                        <>
                                            <input type="hidden" name="recovery_status" value="assigned" />
                                            <button
                                                type="submit"
                                                disabled={processing}
                                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                                            >
                                                <Headphones className="h-4 w-4" />
                                                Ambil Alih Percakapan
                                            </button>
                                        </>
                                    )}
                                </Form>
                            ) : null}
                            <Form action={`/recovery-cases/${recoveryCase.id}`} method="patch">
                                {({ processing }) => (
                                    <>
                                        <input type="hidden" name="recovery_status" value="resolved" />
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                                        >
                                            <CheckCircle2 className="h-4 w-4" />
                                            Tandai Kasus Selesai
                                        </button>
                                    </>
                                )}
                            </Form>
                        </div>

                        <Form
                            action={`/recovery-cases/${recoveryCase.id}/reply`}
                            method="post"
                            className="mt-5 space-y-2.5 border-t border-slate-100 pt-4"
                        >
                            {({ processing }) => (
                                <>
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-medium text-slate-700">
                                            Balas Sebagai Petugas
                                        </label>
                                        {copilotBrief ? (
                                            <button
                                                type="button"
                                                onClick={() => setCsReply(copilotBrief.draftReply)}
                                                className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-100"
                                            >
                                                Pakai Draf Copilot
                                            </button>
                                        ) : null}
                                    </div>
                                    <textarea
                                        name="message"
                                        rows={3}
                                        required
                                        value={csReply}
                                        onChange={(e) => setCsReply(e.target.value)}
                                        placeholder="Tulis pesan bantuan langsung..."
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-red-600"
                                    />
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                                    >
                                        <Send className="h-3.5 w-3.5" />
                                        Kirim Balasan
                                    </button>
                                </>
                            )}
                        </Form>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs text-xs text-slate-600">
                        <p className="font-semibold text-slate-800">Persetujuan &amp; Batas Pengingat</p>
                        <p className="mt-1">
                            Pengingat sudah dikirim: <strong>{recoveryCase.reminder_count}/2</strong>
                        </p>
                        <p className="mt-1">
                            Status izin pesan:{' '}
                            <strong>
                                {applicant?.consent_status === 'granted' ? 'Diizinkan' : 'Tidak aktif / STOP'}
                            </strong>
                        </p>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
