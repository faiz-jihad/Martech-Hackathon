import { Form, Head } from '@inertiajs/react';
import { Radio } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import AppLayout from '../../layouts/AppLayout';
import type { Applicant, OnboardingEvent } from '../../types';

interface EventSimulatorProps {
    applicants: Applicant[];
    recentEvents: OnboardingEvent[];
}

const EVENT_OPTIONS = [
    { value: 'REGISTRATION_STARTED', label: 'REGISTRATION_STARTED — Pengguna memulai pendaftaran' },
    { value: 'DOCUMENT_UPLOAD_FAILED', label: 'DOCUMENT_UPLOAD_FAILED — Pengunggahan dokumen gagal' },
    { value: 'EKYC_FAILED', label: 'EKYC_FAILED — Verifikasi e-KYC gagal' },
    { value: 'RISK_PROFILE_PENDING', label: 'RISK_PROFILE_PENDING — Profil risiko belum selesai' },
    { value: 'NPWP_PENDING', label: 'NPWP_PENDING — Informasi NPWP belum diselesaikan' },
    {
        value: 'VERIFICATION_PROCESSING',
        label: 'VERIFICATION_PROCESSING — Sedang verifikasi internal (tahan reminder)',
    },
    {
        value: 'VERIFICATION_PROCESSING',
        label: 'VERIFICATION_PROCESSING — Sedang verifikasi internal (tahan reminder)',
    },
    { value: 'ONBOARDING_COMPLETED', label: 'ONBOARDING_COMPLETED — Pendaftaran selesai' },
    { value: 'ACCOUNT_ACTIVATED', label: 'ACCOUNT_ACTIVATED — Akun berhasil diaktifkan' },
];

export default function EventSimulator({ applicants, recentEvents }: EventSimulatorProps) {
    return (
        <AppLayout
            title="Event Simulator"
            subtitle="Simulasikan event onboarding untuk menguji validasi, idempotency, dan Recovery Intelligence Engine"
        >
            <Head title="Event Simulator — TEMAN DAFTAR" />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div className="flex items-center gap-2">
                        <Radio className="h-4 w-4 text-red-600" />
                        <h2 className="text-sm font-semibold text-slate-900">Kirim Event Onboarding</h2>
                    </div>

                    <Form action="/simulator/events" method="post" className="mt-4 space-y-4">
                        {({ errors, processing }) => (
                            <>
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-700">
                                        Calon Investor
                                    </label>
                                    <select
                                        name="applicant_id"
                                        required
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-red-600"
                                    >
                                        {applicants.map((a) => (
                                            <option key={a.id} value={a.id}>
                                                {a.applicant_code} — {a.full_name} ({a.consent_status})
                                            </option>
                                        ))}
                                    </select>
                                    {errors.applicant_id ? (
                                        <p className="mt-1 text-xs text-red-600">{errors.applicant_id}</p>
                                    ) : null}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-700">Event Type</label>
                                    <select
                                        name="event_type"
                                        required
                                        defaultValue="EKYC_FAILED"
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-red-600"
                                    >
                                        {EVENT_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-700">
                                        Reason Code (opsional)
                                    </label>
                                    <input
                                        name="reason_code"
                                        type="text"
                                        placeholder="contoh: SELFIE_LOW_LIGHT / KTP_BLUR"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-700">
                                        Idempotency Key (opsional)
                                    </label>
                                    <input
                                        name="idempotency_key"
                                        type="text"
                                        placeholder="Kosongkan untuk auto-generate UUID"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs outline-none focus:border-red-600"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                                >
                                    {processing ? 'Memproses Event...' : 'Kirim & Jalankan Recovery Engine'}
                                </button>
                            </>
                        )}
                    </Form>

                    <div className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                        <p className="font-semibold text-slate-800">Uji Idempotency:</p>
                        <p className="mt-1">
                            Kirim event dua kali dengan <code>idempotency_key</code> yang sama. Sistem akan menolak
                            pemrosesan ganda dan menjaga konsistensi recovery case.
                        </p>
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
                    <div className="border-b border-slate-200 px-5 py-4">
                        <h2 className="text-sm font-semibold text-slate-900">Riwayat Event Terbaru</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-medium text-slate-500 uppercase">
                                <tr>
                                    <th className="px-5 py-3">Event Type</th>
                                    <th className="px-5 py-3">Applicant</th>
                                    <th className="px-5 py-3">Stage</th>
                                    <th className="px-5 py-3">Reason</th>
                                    <th className="px-5 py-3">Idempotency Key</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {recentEvents.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-5 py-8 text-center text-sm text-slate-500">
                                            Belum ada event yang disimulasikan.
                                        </td>
                                    </tr>
                                ) : (
                                    recentEvents.map((ev) => (
                                        <tr key={ev.id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900">
                                                {ev.event_type}
                                            </td>
                                            <td className="px-5 py-3 text-xs text-slate-700">
                                                {ev.applicant?.full_name ?? `#${ev.applicant_id}`}
                                            </td>
                                            <td className="px-5 py-3">
                                                <StatusBadge status={ev.stage} />
                                            </td>
                                            <td className="px-5 py-3 text-xs text-slate-600">
                                                {ev.reason_code ?? '—'}
                                            </td>
                                            <td className="max-w-[160px] truncate px-5 py-3 font-mono text-[11px] text-slate-400">
                                                {ev.idempotency_key}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
