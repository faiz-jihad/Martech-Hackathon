import { Form, Head, Link, usePage } from '@inertiajs/react';
import {
    Activity,
    ArrowRight,
    ArrowUpRight,
    Bell,
    BookOpen,
    Brain,
    CheckCircle2,
    FlaskConical,
    GitBranch,
    MessageCircle,
    Radio,
    ShieldCheck,
    Sparkles,
    TrendingUp,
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

const ADMIN_TOOLS = [
    {
        href: '/simulation-center',
        title: 'Pusat Simulasi',
        desc: '12 skenario end-to-end',
        icon: FlaskConical,
        tint: 'bg-[#5856d6]/12 text-[#5856d6]',
    },
    {
        href: '/language-clarity',
        title: 'Kejelasan Bahasa',
        desc: 'Audit keterbacaan respons',
        icon: Sparkles,
        tint: 'bg-[#ff9500]/14 text-[#d97706]',
    },
    {
        href: '/simulator/events',
        title: 'Simulasi Event',
        desc: 'Uji webhook onboarding',
        icon: Radio,
        tint: 'bg-[#007aff]/12 text-[#007aff]',
    },
    {
        href: '/model-performance',
        title: 'Evaluasi Model',
        desc: 'Metrik & perbandingan baseline',
        icon: Brain,
        tint: 'bg-[#ff3b30]/12 text-[#ff3b30]',
    },
    {
        href: '/experiments',
        title: 'Eksperimen A/B/C',
        desc: 'Uji strategi terkontrol',
        icon: GitBranch,
        tint: 'bg-[#34c759]/14 text-[#1e8e3e]',
    },
    {
        href: '/intelligence',
        title: 'Intelligence Center',
        desc: 'Akar kendala & knowledge gap',
        icon: Activity,
        tint: 'bg-[#5856d6]/12 text-[#5856d6]',
    },
    {
        href: '/business-impact',
        title: 'Business Impact',
        desc: 'Biaya & efisiensi operasional',
        icon: TrendingUp,
        tint: 'bg-[#007aff]/12 text-[#007aff]',
    },
];

function providerBadge(provider: ProviderStatus) {
    if (provider.is_production_verified) {
        return { label: 'TERVERIFIKASI', cls: 'bg-[#34c759]/14 text-[#1e8e3e]' };
    }
    const lower = provider.status.toLowerCase();
    if (lower.includes('sandbox') || lower.includes('mock') || lower.includes('sim')) {
        return { label: provider.status.toUpperCase().replace(/_/g, ' '), cls: 'bg-[#ff9500]/14 text-[#9a5700]' };
    }
    return { label: provider.status.toUpperCase().replace(/_/g, ' '), cls: 'bg-[#8e8e93]/14 text-[#48484a]' };
}

export default function SettingsIndex({ summary, providers }: SettingsProps) {
    const page = usePage<SharedProps>();
    const isAdmin = page.props.auth?.user?.role === 'admin';
    const metaProvider = providers.find((p) => p.provider_id === 'meta_business_agent');

    const steps = [
        { label: 'Knowledge Base', sub: `${summary.kbApproved} disetujui`, done: summary.kbApproved > 0 },
        { label: 'WhatsApp Sandbox', sub: 'Simulasi aktif', done: true },
        {
            label: 'Meta Agent',
            sub: metaProvider?.is_production_verified ? 'Terhubung' : 'Menunggu akses',
            done: Boolean(metaProvider?.is_production_verified),
        },
        { label: 'Pilot Terkontrol', sub: 'Belum berjalan', done: false },
    ];
    const doneCount = steps.filter((s) => s.done).length;
    const progressPct = Math.round((doneCount / steps.length) * 100);
    const kbPct = summary.kbTotal > 0 ? Math.round((summary.kbApproved / summary.kbTotal) * 100) : 0;

    return (
        <AppLayout
            title="Pengaturan"
            subtitle="Konfigurasi sistem, status integrasi, & kesiapan operasional"
            actions={
                <Link
                    href="/knowledge-base"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#1c1c1e] px-4 py-1.5 text-[13px] font-semibold text-white shadow-xs transition-all hover:bg-black active:scale-[0.97]"
                >
                    <BookOpen className="h-3.5 w-3.5" />
                    Knowledge Base
                </Link>
            }
        >
            <Head title="Pengaturan — TEMAN DAFTAR" />

            <div className="grid gap-4 lg:grid-cols-12">
                {/* Dark Hero Tile — Kesiapan Produksi */}
                <section className="flex flex-col justify-between rounded-[22px] bg-[#1c1c1e] p-6 text-white shadow-sm lg:col-span-4">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-medium text-white/85">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#30d158]" />
                                Kesiapan Sistem
                            </span>
                            <p className="tabular-nums mt-3 text-[40px] leading-none font-bold tracking-[-0.03em]">
                                {doneCount}/{steps.length}
                            </p>
                        </div>
                        <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.03em] ${
                                summary.whatsappMode === 'cloud_api'
                                    ? 'bg-[#30d158]/20 text-[#30d158]'
                                    : 'bg-[#ffd60a]/20 text-[#ffd60a]'
                            }`}
                        >
                            {summary.whatsappMode === 'cloud_api' ? 'PRODUCTION' : 'SANDBOX'}
                        </span>
                    </div>
                    <div className="mt-6">
                        <div className="mb-2 flex items-center justify-between text-[12px] text-white/70">
                            <span>Progres menuju pilot</span>
                            <span className="tabular-nums font-semibold text-white">{progressPct}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                            <div
                                className="h-full rounded-full bg-[#30d158] transition-[width] duration-300"
                                style={{ width: `${progressPct}%` }}
                            />
                        </div>
                    </div>
                </section>

                {/* Horizontal Connected iOS Stepper */}
                <section className="ios-card flex flex-col justify-center p-6 lg:col-span-8">
                    <div className="mb-5 flex items-center justify-between gap-2">
                        <div>
                            <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">
                                Tahap Kesiapan Produksi
                            </h2>
                            <p className="text-[11px] text-[#8e8e93]">
                                Verifikasi bertahap sebelum diaktifkan ke calon investor nyata
                            </p>
                        </div>
                    </div>

                    <div className="overflow-x-auto pb-1">
                        <ol className="relative grid min-w-[480px] grid-cols-4 gap-3">
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute top-[18px] right-[12%] left-[12%] h-[2px] rounded-full bg-black/[0.07]"
                            />
                            {steps.map((st, idx) => (
                                <li key={st.label} className="relative flex flex-col items-center text-center">
                                    <div
                                        className={`flex h-9 w-9 items-center justify-center rounded-full ring-4 ring-white ${
                                            st.done ? 'bg-[#34c759] text-white' : 'bg-[#f2f2f7] text-[#8e8e93]'
                                        }`}
                                    >
                                        {st.done ? (
                                            <CheckCircle2 className="h-4 w-4" />
                                        ) : (
                                            <span className="tabular-nums text-[12px] font-bold">{idx + 1}</span>
                                        )}
                                    </div>
                                    <p className="mt-2.5 text-[12.5px] font-semibold text-[#1c1c1e]">{st.label}</p>
                                    <p className="mt-0.5 text-[11px] text-[#8e8e93]">{st.sub}</p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                {/* 4 Bento Configuration Cards */}
                <section className="ios-card flex flex-col justify-between p-5 sm:col-span-6 lg:col-span-3">
                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#ff3b30]/10 text-[#ff3b30]">
                                <BookOpen className="h-4 w-4" />
                            </span>
                            <span className="tabular-nums rounded-full bg-[#34c759]/12 px-2.5 py-0.5 text-[10px] font-bold text-[#1e8e3e]">
                                {kbPct}% APPROVED
                            </span>
                        </div>
                        <h2 className="mt-4 text-[14px] font-semibold text-[#1c1c1e]">Knowledge Base</h2>
                        <p className="tabular-nums mt-1 text-[28px] leading-none font-bold tracking-[-0.025em] text-[#1c1c1e]">
                            {summary.kbApproved}
                            <span className="text-[16px] font-medium text-[#8e8e93]">/{summary.kbTotal}</span>
                        </p>
                        <p className="mt-1 text-[11.5px] text-[#8e8e93]">Artikel resmi siap dipakai AI</p>
                    </div>
                    <Link
                        href="/knowledge-base"
                        className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#007aff] hover:opacity-75"
                    >
                        Kelola artikel
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </section>

                <section className="ios-card flex flex-col justify-between p-5 sm:col-span-6 lg:col-span-3">
                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#34c759]/12 text-[#1e8e3e]">
                                <MessageCircle className="h-4 w-4" />
                            </span>
                            <span className="rounded-full bg-[#ff9500]/14 px-2.5 py-0.5 text-[10px] font-bold text-[#9a5700]">
                                {summary.whatsappMode === 'cloud_api' ? 'PRODUCTION' : 'SANDBOX'}
                            </span>
                        </div>
                        <h2 className="mt-4 text-[14px] font-semibold text-[#1c1c1e]">WhatsApp &amp; Meta</h2>
                        <div className="mt-2.5 space-y-1.5 text-[12px]">
                            <div className="flex items-center justify-between rounded-[10px] bg-[#f9f9fb] px-3 py-1.5">
                                <span className="text-[#636366]">Saluran</span>
                                <span className="font-semibold text-[#1c1c1e]">
                                    {summary.whatsappMode === 'cloud_api' ? 'Cloud API' : 'Simulasi'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between rounded-[10px] bg-[#f9f9fb] px-3 py-1.5">
                                <span className="text-[#636366]">Meta Agent</span>
                                <span className="font-semibold text-[#9a5700]">
                                    {metaProvider?.is_production_verified ? 'Aktif' : 'Belum'}
                                </span>
                            </div>
                        </div>
                    </div>
                    <Link
                        href="/simulator/whatsapp"
                        className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#007aff] hover:opacity-75"
                    >
                        Buka percakapan
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </section>

                <section className="ios-card flex flex-col justify-between p-5 sm:col-span-6 lg:col-span-3">
                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#ff9500]/14 text-[#d97706]">
                                <Bell className="h-4 w-4" />
                            </span>
                            <span className="rounded-full bg-[#34c759]/12 px-2.5 py-0.5 text-[10px] font-bold text-[#1e8e3e]">
                                STOP AKTIF
                            </span>
                        </div>
                        <h2 className="mt-4 text-[14px] font-semibold text-[#1c1c1e]">Batas Pengingat</h2>
                        <div className="mt-2.5 grid grid-cols-2 gap-2">
                            <div className="rounded-[12px] bg-[#f9f9fb] px-3 py-2">
                                <p className="text-[10px] text-[#8e8e93]">Maksimal</p>
                                <p className="tabular-nums text-[16px] font-bold text-[#1c1c1e]">
                                    {summary.maxReminders}×
                                </p>
                            </div>
                            <div className="rounded-[12px] bg-[#f9f9fb] px-3 py-2">
                                <p className="text-[10px] text-[#8e8e93]">Jeda Min</p>
                                <p className="tabular-nums text-[16px] font-bold text-[#1c1c1e]">
                                    {summary.minIntervalHours}j
                                </p>
                            </div>
                        </div>
                    </div>
                    {isAdmin ? (
                        <Form action="/settings/run-reminders" method="post" className="mt-4">
                            {({ processing }) => (
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#ff9500] px-3 py-2 text-[12px] font-semibold text-white transition-all hover:bg-[#e68600] active:scale-[0.98] disabled:opacity-60"
                                >
                                    <Bell className="h-3.5 w-3.5" />
                                    {processing ? 'Menjalankan...' : 'Jalankan Pengingat'}
                                </button>
                            )}
                        </Form>
                    ) : (
                        <p className="mt-4 text-[11px] text-[#8e8e93]">Eksekusi otomatis khusus Administrator</p>
                    )}
                </section>

                <section className="ios-card flex flex-col justify-between p-5 sm:col-span-6 lg:col-span-3">
                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#5856d6]/12 text-[#5856d6]">
                                <ShieldCheck className="h-4 w-4" />
                            </span>
                            <span className="rounded-full bg-[#8e8e93]/12 px-2.5 py-0.5 text-[10px] font-bold text-[#48484a]">
                                RBAC
                            </span>
                        </div>
                        <h2 className="mt-4 text-[14px] font-semibold text-[#1c1c1e]">Hak Akses Tim</h2>
                        <div className="mt-2.5 grid grid-cols-2 gap-2">
                            <div className="rounded-[12px] bg-[#f9f9fb] px-3 py-2">
                                <p className="text-[10px] text-[#8e8e93]">Admin</p>
                                <p className="tabular-nums text-[16px] font-bold text-[#1c1c1e]">
                                    {summary.adminCount}
                                </p>
                            </div>
                            <div className="rounded-[12px] bg-[#f9f9fb] px-3 py-2">
                                <p className="text-[10px] text-[#8e8e93]">Petugas CS</p>
                                <p className="tabular-nums text-[16px] font-bold text-[#1c1c1e]">{summary.csCount}</p>
                            </div>
                        </div>
                    </div>
                    <p className="mt-4 text-[11.5px] text-[#8e8e93]">Otorisasi ditegakkan di backend</p>
                </section>

                {/* Status Provider Integrasi (Honest Register) */}
                {providers.length > 0 ? (
                    <section className="ios-card overflow-hidden lg:col-span-12">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] px-5 py-4">
                            <div>
                                <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">
                                    Status Koneksi Provider
                                </h2>
                                <p className="text-[11px] text-[#8e8e93]">
                                    Nilai secret dan access token tidak pernah ditampilkan secara terbuka
                                </p>
                            </div>
                        </div>
                        <div className="divide-y divide-black/[0.05]">
                            {providers.map((provider) => {
                                const badge = providerBadge(provider);
                                return (
                                    <div
                                        key={provider.provider_id}
                                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                                    >
                                        <div className="min-w-0">
                                            <p className="text-[13.5px] font-semibold text-[#1c1c1e]">
                                                {provider.display_name}
                                            </p>
                                            <p className="mt-0.5 text-[12px] text-[#636366]">{provider.note}</p>
                                        </div>
                                        <span
                                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-[0.02em] ${badge.cls}`}
                                        >
                                            {badge.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                ) : null}

                {isAdmin ? (
                    <>
                        <div className="lg:col-span-12">
                            <IntelligenceFlowDiagram />
                        </div>

                        <section className="ios-card p-5 sm:p-6 lg:col-span-12">
                            <div className="mb-4 flex items-center justify-between gap-2">
                                <div>
                                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">
                                        Alat Evaluasi &amp; Simulasi
                                    </h2>
                                    <p className="text-[11px] text-[#8e8e93]">Khusus Administrator</p>
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                {ADMIN_TOOLS.map((tool) => {
                                    const Icon = tool.icon;
                                    return (
                                        <Link
                                            key={tool.href}
                                            href={tool.href}
                                            className="group flex items-start justify-between gap-3 rounded-[16px] border border-black/[0.06] bg-[#f9f9fb] p-4 transition-all hover:border-black/[0.12] hover:bg-white active:scale-[0.99]"
                                        >
                                            <div className="min-w-0">
                                                <span
                                                    className={`inline-flex h-9 w-9 items-center justify-center rounded-[11px] ${tool.tint}`}
                                                >
                                                    <Icon className="h-4 w-4" />
                                                </span>
                                                <p className="mt-3 text-[13.5px] font-semibold text-[#1c1c1e]">
                                                    {tool.title}
                                                </p>
                                                <p className="mt-0.5 text-[11.5px] text-[#8e8e93]">{tool.desc}</p>
                                            </div>
                                            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#8e8e93] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#1c1c1e]" />
                                        </Link>
                                    );
                                })}
                            </div>
                        </section>
                    </>
                ) : null}
            </div>
        </AppLayout>
    );
}
