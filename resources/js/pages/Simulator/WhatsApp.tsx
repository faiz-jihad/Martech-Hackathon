import { Form, Head, Link, router } from '@inertiajs/react';
import { Bell, Bot, CheckCircle2, Headphones, Send, ShieldAlert, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import AppLayout from '../../layouts/AppLayout';
import type { Applicant, Conversation, Message, RecoveryCase } from '../../types';

interface InterventionSummary {
    id: number;
    strategy_step: number;
    strategy_label: string;
    outcome: string;
    user_responded: boolean;
    user_resumed_onboarding: boolean;
}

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

interface WhatsAppSimulatorProps {
    applicants: Applicant[];
    applicantBadges?: Array<{ applicant_id: number; badge: string }>;
    selectedApplicant: Applicant | null;
    conversation: Conversation | null;
    latestCase: RecoveryCase | null;
    messages: Message[];
    interventions?: InterventionSummary[];
    priorityInfo?: { label: string; tier: string; reason: string } | null;
    copilotBrief?: CopilotBrief | null;
    aiMode: 'gemini' | 'fallback';
}

const STAGE_LABELS: Record<string, string> = {
    registration: 'Pendaftaran Awal',
    document_upload: 'Unggah Dokumen KTP',
    ekyc: 'Verifikasi Wajah',
    risk_profile: 'Profil Risiko',
    npwp: 'NPWP',
    verification: 'Sedang Diverifikasi',
    completed: 'Selesai',
    activated: 'Akun Aktif',
};

const QUICK_REPLIES = [
    'Halo',
    'Butuh bantuan',
    'Kenapa selfie saya gagal terus?',
    'Bagaimana cara mengisi profil risiko?',
    'Apakah NPWP wajib?',
    'Saya ingin bicara dengan petugas',
    'STOP',
];

export default function WhatsAppSimulator({
    applicants,
    applicantBadges = [],
    selectedApplicant,
    conversation,
    latestCase,
    messages,
    interventions = [],
    priorityInfo = null,
    copilotBrief = null,
}: WhatsAppSimulatorProps) {
    const [text, setText] = useState('');
    const [csDraft, setCsDraft] = useState('');
    const [sending, setSending] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        let closed = false;
        let seq = 0;

        const pollRealtime = async () => {
            while (!closed) {
                try {
                    const resp = await fetch(`/ws/realtime?since=${seq}`, {
                        credentials: 'same-origin',
                        headers: { Accept: 'application/json' },
                    });
                    if (!resp.ok) {
                        await new Promise((r) => window.setTimeout(r, 3000));
                        continue;
                    }
                    const data = (await resp.json()) as { seq?: number; changed?: boolean };
                    if (typeof data.seq === 'number') {
                        seq = data.seq;
                    }
                    if (data.changed && !closed) {
                        router.reload({
                            only: [
                                'messages',
                                'applicants',
                                'selectedApplicant',
                                'copilotBrief',
                                'latestCase',
                                'conversation',
                            ],
                        });
                    }
                } catch {
                    await new Promise((r) => window.setTimeout(r, 3000));
                }
            }
        };

        void pollRealtime();

        return () => {
            closed = true;
        };
    }, []);

    const aiPausedByHandoff =
        conversation?.conversation_status === 'handoff' ||
        (latestCase !== null && ['human_handoff', 'assigned', 'in_progress'].includes(latestCase.recovery_status));
    const aiPausedByStop =
        conversation?.conversation_status === 'stopped' || selectedApplicant?.consent_status === 'revoked';

    function selectApplicant(applicantId: number) {
        router.get('/simulator/whatsapp', { applicant_id: applicantId }, { preserveState: false });
    }

    function sendMessage(content: string) {
        if (!selectedApplicant || !content.trim() || sending) return;
        setSending(true);
        router.post(
            '/simulator/whatsapp/messages',
            { applicant_id: selectedApplicant.id, message: content.trim() },
            {
                preserveScroll: true,
                onFinish: () => {
                    setText('');
                    setSending(false);
                },
            },
        );
    }

    function updateCaseStatus(status: string) {
        if (!latestCase) return;
        router.patch(
            `/recovery-cases/${latestCase.id}`,
            { recovery_status: status },
            { preserveScroll: true, onSuccess: () => router.reload() },
        );
    }

    return (
        <AppLayout title="Percakapan" subtitle="Kotak masuk WhatsApp dan tindak lanjut calon investor">
            <Head title="Percakapan — TEMAN DAFTAR" />

            <div className="grid gap-4 xl:grid-cols-12">
                {/* Panel Kiri: Daftar Percakapan */}
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs xl:col-span-3">
                    <div className="border-b border-slate-200 px-4 py-3">
                        <h2 className="text-sm font-semibold text-slate-900">Daftar Percakapan</h2>
                    </div>
                    <div className="max-h-[560px] divide-y divide-slate-100 overflow-y-auto">
                        {applicants.length === 0 ? (
                            <p className="px-4 py-8 text-center text-xs text-slate-500">Belum ada percakapan.</p>
                        ) : (
                            applicants.map((a) => {
                                const active = selectedApplicant?.id === a.id;
                                const badge = applicantBadges.find((b) => b.applicant_id === a.id)?.badge ?? 'Aktif';
                                const badgeCls =
                                    badge === 'STOP'
                                        ? 'bg-red-50 text-red-700'
                                        : badge === 'Perlu Petugas'
                                          ? 'bg-orange-50 text-orange-800'
                                          : badge === 'Prioritas Tinggi'
                                            ? 'bg-amber-50 text-amber-800'
                                            : badge === 'Selesai'
                                              ? 'bg-emerald-50 text-emerald-700'
                                              : 'bg-slate-100 text-slate-600';
                                return (
                                    <button
                                        key={a.id}
                                        type="button"
                                        onClick={() => selectApplicant(a.id)}
                                        className={`w-full px-4 py-3 text-left transition-colors ${
                                            active ? 'bg-red-50/80' : 'hover:bg-slate-50'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="truncate text-sm font-medium text-slate-900">{a.full_name}</p>
                                            <span
                                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeCls}`}
                                            >
                                                {badge}
                                            </span>
                                        </div>
                                        <p className="mt-0.5 truncate text-xs text-slate-500">
                                            {STAGE_LABELS[a.current_stage] ?? a.current_stage}
                                        </p>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Panel Tengah: Isi Percakapan */}
                <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs xl:col-span-6">
                    <div className="flex items-center justify-between bg-[#075e54] px-4 py-3 text-white">
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                                {selectedApplicant?.full_name ?? 'Pilih Percakapan'}
                            </p>
                            <p className="text-[11px] text-emerald-100">
                                {aiPausedByStop
                                    ? 'Pengingat dihentikan oleh pengguna'
                                    : aiPausedByHandoff
                                      ? 'Ditangani petugas (AI dijeda)'
                                      : 'Siap membantu (simulasi WhatsApp)'}
                            </p>
                        </div>
                    </div>

                    <div className="flex min-h-[360px] flex-1 flex-col gap-3 overflow-y-auto bg-[#efeae2] p-4">
                        {aiPausedByHandoff ? (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2 text-xs text-orange-900">
                                <span>Balasan otomatis dijeda karena sedang ditangani petugas.</span>
                                {copilotBrief ? (
                                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 shadow-xs">
                                        <div className="flex items-center justify-between gap-2">
                                            <h2 className="text-xs font-semibold text-indigo-900">
                                                Ringkasan Copilot CS
                                            </h2>
                                            <button
                                                type="button"
                                                onClick={() => setCsDraft(copilotBrief.draftReply)}
                                                className="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-indigo-700"
                                            >
                                                Pakai Draf
                                            </button>
                                        </div>
                                        <dl className="mt-2 space-y-1.5 text-[11px] text-slate-700">
                                            <div>
                                                <dt className="text-slate-500">Masalah / Percobaan</dt>
                                                <dd className="font-medium text-slate-900">
                                                    {copilotBrief.stage} · {copilotBrief.failedAttempts}x gagal
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-slate-500">Saran Tindakan</dt>
                                                <dd className="font-medium text-slate-800">
                                                    {copilotBrief.recommendedNextAction}
                                                </dd>
                                            </div>
                                            {copilotBrief.givenGuides.length > 0 ? (
                                                <div>
                                                    <dt className="text-slate-500">Panduan Sudah Diberikan</dt>
                                                    <dd>{copilotBrief.givenGuides.slice(0, 2).join(', ')}</dd>
                                                </div>
                                            ) : null}
                                        </dl>
                                    </div>
                                ) : null}

                                {latestCase ? (
                                    <button
                                        type="button"
                                        onClick={() => updateCaseStatus('ai_assistance')}
                                        className="rounded bg-orange-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-orange-700"
                                    >
                                        Aktifkan AI
                                    </button>
                                ) : null}
                            </div>
                        ) : null}

                        {aiPausedByStop ? (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
                                <span>Pengguna meminta berhenti menerima pesan (STOP).</span>
                                <button
                                    type="button"
                                    onClick={() => sendMessage('START')}
                                    className="rounded bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                                >
                                    Aktifkan Kembali
                                </button>
                            </div>
                        ) : null}

                        {messages.length === 0 ? (
                            <div className="mx-auto my-auto max-w-xs rounded-xl bg-white/90 p-4 text-center text-xs text-slate-600 shadow-xs">
                                Belum ada pesan. Ketik pesan atau pilih contoh pertanyaan di bawah.
                            </div>
                        ) : (
                            messages.map((msg) => {
                                const isApplicant = msg.sender_type === 'applicant';
                                const isSystem = msg.sender_type === 'system';

                                if (isSystem) {
                                    return (
                                        <div
                                            key={msg.id}
                                            className="mx-auto max-w-md rounded-lg bg-amber-100/95 px-3 py-1.5 text-center text-xs text-amber-900"
                                        >
                                            {msg.message_content}
                                        </div>
                                    );
                                }

                                return (
                                    <div
                                        key={msg.id}
                                        className={`flex ${isApplicant ? 'justify-end' : 'justify-start'}`}
                                    >
                                        <div
                                            className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm shadow-xs ${
                                                isApplicant
                                                    ? 'rounded-tr-none bg-[#d9fdd3] text-slate-900'
                                                    : 'rounded-tl-none bg-white text-slate-900'
                                            }`}
                                        >
                                            <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[10px] font-medium text-slate-500">
                                                {isApplicant ? (
                                                    <UserRound className="h-3 w-3" />
                                                ) : msg.message_type === 'warning' ? (
                                                    <ShieldAlert className="h-3 w-3 text-amber-600" />
                                                ) : (
                                                    <Bot className="h-3 w-3 text-emerald-700" />
                                                )}
                                                <span>
                                                    {isApplicant
                                                        ? 'Calon Investor'
                                                        : msg.sender_type === 'agent'
                                                          ? 'Petugas Layanan'
                                                          : 'Asisten TEMAN DAFTAR'}
                                                </span>
                                                {!isApplicant && msg.knowledge_reference ? (
                                                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                                                        KB Resmi
                                                    </span>
                                                ) : !isApplicant && msg.sender_type === 'ai' ? (
                                                    <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold text-blue-700 ring-1 ring-blue-200">
                                                        Panduan Asisten
                                                    </span>
                                                ) : null}
                                            </div>
                                            <p className="whitespace-pre-line leading-relaxed">{msg.message_content}</p>
                                            {msg.interactive_payload?.action?.buttons ? (
                                                <div className="mt-2 flex flex-wrap gap-1.5">
                                                    {msg.interactive_payload.action.buttons.map((btn, idx) =>
                                                        btn.reply?.title ? (
                                                            <button
                                                                key={btn.reply.id ?? idx}
                                                                type="button"
                                                                disabled={sending || !selectedApplicant}
                                                                onClick={() => sendMessage(btn.reply?.title ?? '')}
                                                                className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                                                            >
                                                                {btn.reply.title}
                                                            </button>
                                                        ) : null,
                                                    )}
                                                </div>
                                            ) : null}
                                            {msg.interactive_payload?.action?.sections ? (
                                                <div className="mt-2 flex flex-col gap-1">
                                                    {msg.interactive_payload.action.sections.flatMap((sec) =>
                                                        (sec.rows ?? []).map((row) => (
                                                            <button
                                                                key={row.id ?? row.title}
                                                                type="button"
                                                                disabled={sending || !selectedApplicant}
                                                                onClick={() => sendMessage(row.title ?? '')}
                                                                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
                                                            >
                                                                {row.title}
                                                            </button>
                                                        )),
                                                    )}
                                                </div>
                                            ) : null}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 border-t border-slate-200 bg-slate-50 px-3 py-2">
                        {QUICK_REPLIES.map((qr) => (
                            <button
                                key={qr}
                                type="button"
                                disabled={sending || !selectedApplicant}
                                onClick={() => sendMessage(qr)}
                                className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                            >
                                {qr}
                            </button>
                        ))}
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            sendMessage(text);
                        }}
                        className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
                    >
                        <input
                            type="text"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            disabled={!selectedApplicant || sending}
                            placeholder="Ketik pesan simulasi calon investor..."
                            className="flex-1 rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-[#075e54] focus:bg-white"
                        />
                        <button
                            type="submit"
                            disabled={!selectedApplicant || !text.trim() || sending}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#075e54] text-white hover:bg-[#064e46] disabled:opacity-50"
                            aria-label="Kirim pesan"
                        >
                            <Send className="h-4 w-4" />
                        </button>
                    </form>
                </div>

                {/* Panel Kanan: Informasi Singkat & Tindakan Petugas */}
                <div className="space-y-4 xl:col-span-3">
                    {selectedApplicant ? (
                        <>
                            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <h2 className="text-sm font-semibold text-slate-900">Info &amp; Prioritas Kasus</h2>
                                    {priorityInfo ? (
                                        <span
                                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                priorityInfo.tier === 'high'
                                                    ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                                                    : priorityInfo.tier === 'medium'
                                                      ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                                                      : 'bg-slate-100 text-slate-600'
                                            }`}
                                        >
                                            {priorityInfo.label}
                                        </span>
                                    ) : null}
                                </div>
                                <dl className="mt-3 space-y-2 text-xs">
                                    <div>
                                        <dt className="text-slate-500">Kode</dt>
                                        <dd className="font-medium text-slate-900">
                                            {selectedApplicant.applicant_code}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-slate-500">Tahap Saat Ini</dt>
                                        <dd className="font-medium text-slate-900">
                                            {STAGE_LABELS[selectedApplicant.current_stage] ??
                                                selectedApplicant.current_stage}
                                        </dd>
                                    </div>
                                    {priorityInfo ? (
                                        <div>
                                            <dt className="text-slate-500">Alasan Prioritas</dt>
                                            <dd className="font-medium text-slate-800">{priorityInfo.reason}</dd>
                                        </div>
                                    ) : null}
                                    <div>
                                        <dt className="text-slate-500">Izin Pesan</dt>
                                        <dd className="font-medium text-slate-800">
                                            {selectedApplicant.consent_status === 'granted'
                                                ? 'Aktif (Opt-in)'
                                                : 'Dihentikan / Belum Izin'}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-slate-500">Ringkasan Kendala</dt>
                                        <dd className="text-slate-800">
                                            {latestCase?.issue_reason ??
                                                selectedApplicant.blocker_reason ??
                                                'Belum ada kendala tercatat.'}
                                        </dd>
                                    </div>
                                </dl>
                                <p className="mt-3 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] text-slate-500">
                                    Registrasi &amp; e-KYC tetap dilakukan di aplikasi resmi SimInvest.
                                </p>
                                <Link
                                    href={`/applicants/${selectedApplicant.id}`}
                                    className="mt-2.5 inline-block text-xs font-medium text-red-600 hover:text-red-700"
                                >
                                    Lihat detail lengkap →
                                </Link>
                            </div>

                            {interventions.length > 0 ? (
                                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                                    <h2 className="text-sm font-semibold text-slate-900">Riwayat Intervensi</h2>
                                    <ul className="mt-2.5 space-y-2 text-[11px]">
                                        {interventions.map((iv) => (
                                            <li key={iv.id} className="rounded-lg bg-slate-50 px-2.5 py-2">
                                                <p className="font-medium text-slate-800">
                                                    Tahap {iv.strategy_step}: {iv.strategy_label}
                                                </p>
                                                <p className="text-slate-500">
                                                    Status: <strong className="text-slate-700">{iv.outcome}</strong>
                                                    {iv.user_responded ? ' · Dibalas' : ''}
                                                    {iv.user_resumed_onboarding ? ' · Lanjut' : ''}
                                                </p>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ) : null}

                            {copilotBrief ? (
                                <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 shadow-xs">
                                    <div className="flex items-center justify-between gap-2">
                                        <h2 className="text-xs font-semibold text-indigo-900">Ringkasan Copilot CS</h2>
                                        <button
                                            type="button"
                                            onClick={() => setCsDraft(copilotBrief.draftReply)}
                                            className="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-indigo-700"
                                        >
                                            Pakai Draf
                                        </button>
                                    </div>
                                    <dl className="mt-2 space-y-1.5 text-[11px] text-slate-700">
                                        <div>
                                            <dt className="text-slate-500">Masalah / Percobaan</dt>
                                            <dd className="font-medium text-slate-900">
                                                {copilotBrief.stage} · {copilotBrief.failedAttempts}x gagal
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-slate-500">Saran Tindakan</dt>
                                            <dd className="font-medium text-slate-800">
                                                {copilotBrief.recommendedNextAction}
                                            </dd>
                                        </div>
                                        {copilotBrief.givenGuides.length > 0 ? (
                                            <div>
                                                <dt className="text-slate-500">Panduan Sudah Diberikan</dt>
                                                <dd>{copilotBrief.givenGuides.slice(0, 2).join(', ')}</dd>
                                            </div>
                                        ) : null}
                                    </dl>
                                </div>
                            ) : null}

                            {latestCase ? (
                                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                                    <h2 className="text-sm font-semibold text-slate-900">Tindakan Petugas</h2>
                                    <div className="mt-3 space-y-2">
                                        <Form action={`/recovery-cases/${latestCase.id}/remind`} method="post">
                                            {({ processing }) => (
                                                <button
                                                    type="submit"
                                                    disabled={processing}
                                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                                                >
                                                    <Bell className="h-3.5 w-3.5" />
                                                    Kirim Pengingat WA ({latestCase.reminder_count}/2)
                                                </button>
                                            )}
                                        </Form>
                                        {!aiPausedByHandoff ? (
                                            <button
                                                type="button"
                                                onClick={() => updateCaseStatus('assigned')}
                                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                                            >
                                                <Headphones className="h-3.5 w-3.5" />
                                                Ambil Alih Percakapan
                                            </button>
                                        ) : null}
                                        <button
                                            type="button"
                                            onClick={() => updateCaseStatus('resolved')}
                                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                                        >
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            Tandai Kasus Selesai
                                        </button>
                                    </div>

                                    <Form
                                        action={`/recovery-cases/${latestCase.id}/reply`}
                                        method="post"
                                        className="mt-4 space-y-2 border-t border-slate-100 pt-3"
                                    >
                                        {({ processing }) => (
                                            <>
                                                <textarea
                                                    name="message"
                                                    rows={3}
                                                    required
                                                    value={csDraft}
                                                    onChange={(e) => setCsDraft(e.target.value)}
                                                    placeholder="Balas langsung sebagai petugas..."
                                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs outline-none focus:border-red-600"
                                                />
                                                <button
                                                    type="submit"
                                                    disabled={processing}
                                                    className="w-full rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                                                >
                                                    Kirim Balasan Petugas
                                                </button>
                                            </>
                                        )}
                                    </Form>
                                </div>
                            ) : null}
                        </>
                    ) : null}
                </div>
            </div>
        </AppLayout>
    );
}
