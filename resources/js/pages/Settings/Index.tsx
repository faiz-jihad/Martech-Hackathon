import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Bell,
    BookOpen,
    CheckCircle2,
    Circle,
    FlaskConical,
    MessageCircle,
    ShieldCheck,
    Sparkles,
} from 'lucide-react';
import IntelligenceFlowDiagram from '../../components/IntelligenceFlowDiagram';
import AppLayout from '../../layouts/AppLayout';
import type { SharedProps } from '../../types';

interface ProviderStatus {
    provider_id: string;
    display_name: string;
    status: string;
    is_production_verified: boolean;
    note: string;
}

interface SettingsProps {
    summary: {
        kbTotal: number;
        kbApproved: number;
        maxReminders: number;
        minIntervalHours: number;
        whatsappMode: string;
        adminCount: number;
        csCount: number;
    };
    providers: ProviderStatus[];
}

export default function SettingsIndex({ summary, providers }: SettingsProps) {
    const page = usePage<SharedProps>();
    const isAdmin = page.props.auth?.user?.role === 'admin';
    const metaProvider = providers.find((p) => p.provider_id === 'meta_business_agent');

    const steps = [
        { label: 'Knowledge Base', done: summary.kbApproved > 0 },
        { label: 'WhatsApp Sandbox', done: true },
        { label: 'Meta Business Agent', done: Boolean(metaProvider?.is_production_verified) },
        { label: 'Pilot Terkontrol', done: false },
    ];

    return (
        <AppLayout title="Pengaturan" subtitle="System Configuration — status integrasi, kebijakan & kesiapan pilot">
            <Head title="Pengaturan — TEMAN DAFTAR" />

            {/* Configuration Stepper */}
            <div className="mb-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="mb-3 text-xs font-semibold text-slate-500 uppercase">Progres Kesiapan Produksi</p>
                <div className="grid gap-3 sm:grid-cols-4">
                    {steps.map((st, idx) => (
                        <div
                            key={st.label}
                            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
                        >
                            {st.done ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            ) : (
                                <Circle className="h-4 w-4 shrink-0 text-slate-300" />
                            )}
                            <div className="min-w-0">
                                <p className="text-[10px] text-slate-400">Tahap {idx + 1}</p>
                                <p className="truncate text-xs font-semibold text-slate-800">{st.label}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Integration Status Cards */}
            <div className="grid gap-5 md:grid-cols-2">
                <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <BookOpen className="h-4 w-4 text-red-600" />
                                <h2 className="text-sm font-semibold text-slate-900">Knowledge Base</h2>
                            </div>
                            <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                {summary.kbApproved}/{summary.kbTotal} APPROVED
                            </span>
                        </div>
                    </div>
                    <Link
                        href="/knowledge-base"
                        className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                    >
                        Kelola Knowledge Base
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <MessageCircle className="h-4 w-4 text-emerald-600" />
                            <h2 className="text-sm font-semibold text-slate-900">WhatsApp &amp; Meta</h2>
                        </div>
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            {summary.whatsappMode === 'cloud_api' ? 'PRODUCTION' : 'SANDBOX'}
                        </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                            Saluran: {summary.whatsappMode === 'cloud_api' ? 'Cloud API' : 'Simulasi'}
                        </span>
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-800 ring-1 ring-amber-200">
                            Meta Agent: {metaProvider?.is_production_verified ? 'Terverifikasi' : 'Belum Terhubung'}
                        </span>
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Bell className="h-4 w-4 text-amber-600" />
                            <h2 className="text-sm font-semibold text-slate-900">Batas Pengingat</h2>
                        </div>
                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            STOP AKTIF
                        </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg bg-slate-50 px-3 py-2">
                            <p className="text-[10px] text-slate-400">Maksimal / Kasus</p>
                            <p className="font-semibold text-slate-900">{summary.maxReminders}x</p>
                        </div>
                        <div className="rounded-lg bg-slate-50 px-3 py-2">
                            <p className="text-[10px] text-slate-400">Jeda Minimal</p>
                            <p className="font-semibold text-slate-900">{summary.minIntervalHours} jam</p>
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 text-slate-700" />
                            <h2 className="text-sm font-semibold text-slate-900">Hak Akses Tim</h2>
                        </div>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            RBAC
                        </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg bg-slate-50 px-3 py-2">
                            <p className="text-[10px] text-slate-400">Administrator</p>
                            <p className="font-semibold text-slate-900">{summary.adminCount} akun</p>
                        </div>
                        <div className="rounded-lg bg-slate-50 px-3 py-2">
                            <p className="text-[10px] text-slate-400">Petugas CS</p>
                            <p className="font-semibold text-slate-900">{summary.csCount} akun</p>
                        </div>
                    </div>
                </div>
            </div>

            {isAdmin ? (
                <>
                    <div className="mt-5">
                        <IntelligenceFlowDiagram />
                    </div>

                    <details className="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                        <summary className="cursor-pointer text-sm font-semibold text-slate-900">
                            Alat Teknis &amp; Evaluasi (Khusus Administrator)
                        </summary>
                        <div className="mt-4 flex flex-wrap gap-3">
                            <Link
                                href="/simulation-center"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                                <FlaskConical className="h-3.5 w-3.5" />
                                Pusat Simulasi (12 Skenario)
                            </Link>
                            <Link
                                href="/language-clarity"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                                <Sparkles className="h-3.5 w-3.5" />
                                Evaluasi Kejelasan Bahasa
                            </Link>
                            <Link
                                href="/simulator/events"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                                Simulasi Event
                            </Link>
                            <Link
                                href="/model-performance"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                                Evaluasi Model Prediksi
                            </Link>
                            <Link
                                href="/experiments"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                                Eksperimen Recovery (A/B/C)
                            </Link>
                            <Link
                                href="/intelligence"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                                Recovery Intelligence Center
                            </Link>
                            <Link
                                href="/business-impact"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                                Business Impact Center
                            </Link>
                        </div>
                    </details>
                </>
            ) : null}
        </AppLayout>
    );
}
