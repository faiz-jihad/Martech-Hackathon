import { Form, Head, Link } from '@inertiajs/react';
import { ArrowLeft, Headphones, MessageCircle } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import type { Applicant, Message, RecoveryCase } from '../../types';

interface ApplicantShowProps {
    applicant: Applicant;
    simpleStatus: string;
    maskedPhone: string;
    latestCase: RecoveryCase | null;
    recentMessages: Message[];
}

const STAGE_LABEL: Record<string, string> = {
    registration: 'Pendaftaran Awal',
    document_upload: 'Unggah Dokumen KTP',
    ekyc: 'Verifikasi Wajah (e-KYC)',
    risk_profile: 'Kuesioner Profil Risiko',
    npwp: 'Informasi NPWP',
    verification: 'Sedang Diverifikasi',
    completed: 'Pendaftaran Selesai',
    activated: 'Akun Aktif',
};

function recommendationLabel(action?: string | null) {
    switch (action) {
        case 'proactive_human_handoff':
            return 'Ambil alih percakapan dan bantu pengguna secara langsung melalui petugas.';
        case 'guided_step_recovery':
            return 'Berikan panduan langkah demi langkah agar pengguna mencoba kembali di aplikasi resmi.';
        case 'light_education':
            return 'Berikan penjelasan singkat yang mudah dipahami mengenai tahap yang sedang dijalani.';
        case 'respect_stop_no_contact':
            return 'Jangan kirim pengingat otomatis karena pengguna telah meminta berhenti menerima pesan.';
        case 'wait_quietly':
            return 'Berikan waktu bagi pengguna untuk melanjutkan pendaftaran secara mandiri.';
        default:
            return 'Pantau perkembangan pendaftaran pengguna secara berkala.';
    }
}

export default function ApplicantShow({
    applicant,
    simpleStatus,
    maskedPhone,
    latestCase,
    recentMessages,
}: ApplicantShowProps) {
    const isTakenOver =
        latestCase !== null && ['human_handoff', 'assigned', 'in_progress'].includes(latestCase.recovery_status);

    return (
        <AppLayout
            title={applicant.full_name}
            subtitle={`${applicant.applicant_code} · ${maskedPhone}`}
            actions={
                <div className="flex flex-wrap gap-2">
                    <Link
                        href="/applicants"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Kembali
                    </Link>
                    <Link
                        href={`/simulator/whatsapp?applicant_id=${applicant.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                    >
                        <MessageCircle className="h-4 w-4" />
                        Buka Percakapan
                    </Link>
                </div>
            }
        >
            <Head title={`${applicant.full_name} — TEMAN DAFTAR`} />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-5 lg:col-span-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <p className="text-xs text-slate-500">Tahap Pendaftaran</p>
                                <p className="mt-1 text-base font-semibold text-slate-900">
                                    {STAGE_LABEL[applicant.current_stage] ?? applicant.current_stage}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Status Saat Ini</p>
                                <p className="mt-1 text-base font-semibold text-slate-900">{simpleStatus}</p>
                            </div>
                        </div>

                        <div className="mt-5 border-t border-slate-100 pt-5">
                            <p className="text-xs text-slate-500">Kendala yang Dialami</p>
                            <p className="mt-1 text-sm text-slate-800">
                                {latestCase?.issue_reason ??
                                    applicant.blocker_reason ??
                                    'Tidak ada kendala yang tercatat saat ini.'}
                            </p>
                        </div>

                        <div className="mt-5 border-t border-slate-100 pt-5">
                            <p className="text-xs text-slate-500">Rekomendasi Tindakan Berikutnya</p>
                            <p className="mt-1 text-sm font-medium text-slate-900">
                                {recommendationLabel(latestCase?.recommended_action)}
                            </p>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
                        <div className="border-b border-slate-200 px-6 py-4">
                            <h2 className="text-sm font-semibold text-slate-900">
                                Ringkasan Percakapan &amp; Bantuan yang Sudah Diberikan
                            </h2>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {recentMessages.length === 0 ? (
                                <p className="px-6 py-8 text-center text-sm text-slate-500">
                                    Belum ada riwayat percakapan dengan calon investor ini.
                                </p>
                            ) : (
                                recentMessages.map((msg) => (
                                    <div key={msg.id} className="px-6 py-3.5 text-sm">
                                        <p className="text-xs font-medium text-slate-500">
                                            {msg.sender_type === 'applicant'
                                                ? 'Calon Investor'
                                                : msg.sender_type === 'agent'
                                                  ? 'Petugas Layanan'
                                                  : 'Asisten TEMAN DAFTAR'}
                                        </p>
                                        <p className="mt-1 whitespace-pre-line text-slate-800">{msg.message_content}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                <div className="space-y-5">
                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                        <h2 className="text-sm font-semibold text-slate-900">Tindak Lanjut Petugas</h2>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                            {isTakenOver
                                ? 'Percakapan ini sedang ditangani petugas. Balasan otomatis dijeda.'
                                : 'Ambil alih percakapan jika pengguna memerlukan bantuan langsung dari petugas.'}
                        </p>

                        {latestCase ? (
                            <Form
                                action={`/recovery-cases/${latestCase.id}`}
                                method="patch"
                                className="mt-4 space-y-2.5"
                            >
                                {({ processing }) => (
                                    <>
                                        <input
                                            type="hidden"
                                            name="recovery_status"
                                            value={isTakenOver ? 'resolved' : 'assigned'}
                                        />
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${
                                                isTakenOver
                                                    ? 'bg-emerald-600 hover:bg-emerald-700'
                                                    : 'bg-red-600 hover:bg-red-700'
                                            }`}
                                        >
                                            <Headphones className="h-4 w-4" />
                                            {isTakenOver ? 'Tandai Kasus Selesai' : 'Ambil Alih Percakapan'}
                                        </button>
                                    </>
                                )}
                            </Form>
                        ) : null}

                        <Link
                            href={`/simulator/whatsapp?applicant_id=${applicant.id}`}
                            className="mt-3 inline-flex w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Lihat Riwayat Lengkap
                        </Link>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs text-xs text-slate-600">
                        <p className="font-semibold text-slate-800">Status Persetujuan Pesan</p>
                        <p className="mt-1">
                            {applicant.consent_status === 'granted'
                                ? 'Pengguna menyetujui menerima bantuan melalui WhatsApp.'
                                : 'Pengguna belum menyetujui atau telah menghentikan pengingat pesan.'}
                        </p>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
