import { Head, Link } from '@inertiajs/react';
import { Calculator, Download } from 'lucide-react';
import { useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import IntelligenceFlowDiagram from '../../components/IntelligenceFlowDiagram';
import AppLayout from '../../layouts/AppLayout';

interface ClosedLoopStrategy {
    code: string;
    label: string;
    total: number;
    responded: number;
    resumed: number;
    completed: number;
    handoffRequired: number;
    lastTouchAttributed: number;
    completionRate: number;
}

interface AnalyticsProps {
    metrics: {
        totalStarted: number;
        totalCases: number;
        resolvedCases: number;
        totalCompleted: number;
        totalActivated: number;
        completionRate: number;
        activationRate: number;
        recoveryRate: number;
        handoffRate: number;
        avgTimeToRecoveryHours: number;
        totalInterventions: number;
        responseRate: number;
        resumeRate: number;
        interventionCompletionRate: number;
        handoffEffectivenessRate: number;
        ivResponded: number;
        ivResumed: number;
        ivCompleted: number;
    };
    byRiskTier: Array<{ tier: string; label: string; count: number }>;
    closedLoopStrategies: ClosedLoopStrategy[];
    businessFunnel: Array<{ key: string; label: string; count: number; note: string }>;
    completionTrend: Array<{ date: string; opened: number; resolved: number }>;
    stackedByStage: Array<{
        label: string;
        ekyc: number;
        document: number;
        risk_profile: number;
        npwp: number;
        registration: number;
    }>;
    resolutionTimeByCategory: Array<{ label: string; avgHours: number; samples: number }>;
    attribution: {
        model: string;
        windowLabel: string;
        deduplicationRule: string;
        totalAttributed: number;
        unattributedCompletions: number;
        openWithinWindow: number;
        expiredNoOutcome: number;
        dataSource: { simulationApplicants: number; liveApplicants: number };
    };
}

const IOS_RISK_COLORS: Record<string, string> = {
    high: '#ff3b30',
    medium: '#ff9500',
    low: '#8e8e93',
};

const IOS_TOOLTIP_STYLE = {
    borderRadius: 14,
    border: '1px solid rgba(60, 60, 67, 0.1)',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
    fontSize: 12,
};

function formatRupiah(amount: number) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Math.round(amount));
}

export default function AnalyticsIndex({
    metrics,
    byRiskTier,
    closedLoopStrategies,
    businessFunnel,
    completionTrend,
    stackedByStage,
    resolutionTimeByCategory,
    attribution,
}: AnalyticsProps) {
    const completedTotal = metrics.totalCompleted + metrics.totalActivated;
    const maxFunnel = Math.max(...businessFunnel.map((f) => f.count), 1);

    const [eligibleMonthly, setEligibleMonthly] = useState(1000);
    const [baselinePct, setBaselinePct] = useState(35);
    const [targetUpliftPct, setTargetUpliftPct] = useState(5);
    const [waCostPerCase, setWaCostPerCase] = useState(1200);
    const [csCostPerHandoff, setCsCostPerHandoff] = useState(15000);
    const [handoffSharePct, setHandoffSharePct] = useState(25);
    const [infraMonthly, setInfraMonthly] = useState(2500000);

    const calcScenario = (upliftPoints: number) => {
        const added = Math.max(0, Math.round(eligibleMonthly * (upliftPoints / 100)));
        const handoffs = Math.round(eligibleMonthly * (handoffSharePct / 100));
        const totalCost = eligibleMonthly * waCostPerCase + handoffs * csCostPerHandoff + infraMonthly;
        return {
            upliftPoints,
            addedCompletions: added,
            newCompletionPct: Math.min(100, baselinePct + upliftPoints),
            totalCost,
            costPerRecovery: added > 0 ? totalCost / added : 0,
        };
    };

    const scenarios = [
        { name: 'Konservatif', ...calcScenario(Math.max(1, targetUpliftPct * 0.5)) },
        { name: 'Moderat', ...calcScenario(targetUpliftPct) },
        { name: 'Optimistis', ...calcScenario(targetUpliftPct * 1.5) },
    ];

    function exportCsv() {
        const rows = [
            ['Strategi', 'Total', 'Dibalas', 'Lanjut Daftar', 'Perlu Petugas', 'Last-Touch', 'Selesai'],
            ...closedLoopStrategies.map((s) => [
                s.label,
                s.total,
                s.responded,
                s.resumed,
                s.handoffRequired,
                s.lastTouchAttributed,
                s.completed,
            ]),
        ];
        const csv = rows.map((r) => r.map((v) => `"${String(v)}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'laporan-teman-daftar-simulasi.csv';
        link.click();
        URL.revokeObjectURL(url);
    }

    const totalRisk = byRiskTier.reduce((a, r) => a + r.count, 0);

    return (
        <AppLayout
            title="Laporan"
            subtitle="Funnel, efektivitas strategi & skenario biaya"
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href="/business-impact"
                        className="inline-flex min-h-[36px] items-center rounded-full bg-[#ff3b30] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-all hover:bg-[#d70015] active:scale-95"
                    >
                        Business Impact
                    </Link>
                    <Link
                        href="/intelligence"
                        className="inline-flex min-h-[36px] items-center rounded-full bg-[#1c1c1e] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-all hover:opacity-90 active:scale-95"
                    >
                        Intelligence
                    </Link>
                    <button
                        type="button"
                        onClick={exportCsv}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#1c1c1e] transition-all hover:bg-[#f2f2f7] active:scale-95"
                    >
                        <Download className="h-3.5 w-3.5" />
                        CSV
                    </button>
                </div>
            }
        >
            <Head title="Laporan — TEMAN DAFTAR" />

            {/* Subtle iOS Notice Pill */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#ff9500]/20 bg-[#ff9500]/10 px-4 py-2.5 text-[12px] text-[#7c4a00]">
                <span>
                    <strong>SIMULATION</strong> · {attribution.dataSource.simulationApplicants} simulasi /{' '}
                    {attribution.dataSource.liveApplicants} live · Data observasional (bukan bukti kausal)
                </span>
                <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-semibold text-[#7c4a00]">
                    Atribusi: {attribution.model} · {attribution.windowLabel}
                </span>
            </div>

            {/* iOS Bento Grid */}
            <div className="grid gap-4 lg:grid-cols-12">
                {/* Hero KPI Tile: Completion Rate */}
                <div className="flex flex-col justify-between rounded-[22px] bg-[#1c1c1e] p-6 text-white shadow-sm lg:col-span-4">
                    <span className="w-fit rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-medium text-white/85">
                        Onboarding Completion Rate
                    </span>
                    <div className="mt-3">
                        <p className="tabular-nums text-[40px] leading-none font-bold tracking-[-0.03em]">
                            {metrics.completionRate.toFixed(1)}%
                        </p>
                        <p className="tabular-nums mt-2 text-[12px] text-white/65">
                            {completedTotal} dari {metrics.totalStarted} pendaftaran dimulai
                        </p>
                    </div>
                </div>

                {/* 3 Secondary KPI Bento Tiles */}
                <div className="grid gap-4 sm:grid-cols-3 lg:col-span-8">
                    <div className="ios-card flex flex-col justify-between p-5">
                        <p className="text-[12px] font-medium text-[#636366]">Resumption Rate</p>
                        <div className="mt-3">
                            <p className="tabular-nums text-[30px] leading-none font-bold tracking-[-0.025em] text-[#007aff]">
                                {metrics.resumeRate.toFixed(1)}%
                            </p>
                            <p className="tabular-nums mt-1.5 text-[11px] text-[#8e8e93]">
                                {metrics.ivResumed}/{metrics.totalInterventions} intervensi
                            </p>
                        </div>
                    </div>

                    <div className="ios-card flex flex-col justify-between p-5">
                        <p className="text-[12px] font-medium text-[#636366]">Human Handoff Rate</p>
                        <div className="mt-3">
                            <p className="tabular-nums text-[30px] leading-none font-bold tracking-[-0.025em] text-[#ff9500]">
                                {metrics.handoffRate.toFixed(1)}%
                            </p>
                            <p className="tabular-nums mt-1.5 text-[11px] text-[#8e8e93]">
                                {metrics.totalCases} total kasus
                            </p>
                        </div>
                    </div>

                    <div className="ios-card flex flex-col justify-between p-5">
                        <p className="text-[12px] font-medium text-[#636366]">Conversion Uplift</p>
                        <div className="mt-3">
                            <span className="inline-block rounded-full bg-[#ff9500]/12 px-2.5 py-1 text-[12px] font-semibold text-[#9a5700]">
                                Menunggu Pilot
                            </span>
                            <p className="mt-2 text-[11px] text-[#8e8e93]">Control vs Treatment</p>
                        </div>
                    </div>
                </div>

                {/* Funnel 8 Tahap */}
                <section className="ios-card p-5 lg:col-span-6">
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">Funnel 8 Tahap</h2>
                    <div className="mt-4 space-y-2.5">
                        {businessFunnel.map((s) => {
                            const pct = s.count > 0 ? Math.max(8, Math.round((s.count / maxFunnel) * 100)) : 0;
                            const color =
                                s.key === 'account_activated'
                                    ? 'bg-[#34c759]'
                                    : s.key === 'onboarding_completed'
                                      ? 'bg-[#007aff]'
                                      : 'bg-[#ff3b30]/85';
                            return (
                                <div
                                    key={s.key}
                                    className="grid grid-cols-12 items-center gap-2 text-[12px]"
                                    title={s.note}
                                >
                                    <span className="col-span-5 truncate font-medium text-[#3a3a3c]">{s.label}</span>
                                    <div className="col-span-5 h-4 overflow-hidden rounded-full bg-[#f2f2f7]">
                                        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
                                    </div>
                                    <span className="tabular-nums col-span-2 text-right font-semibold text-[#1c1c1e]">
                                        {s.count}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Tren Kasus Dibuka vs Selesai */}
                <section className="ios-card p-5 lg:col-span-6">
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">
                        Tren Kasus Dibuka vs Selesai
                    </h2>
                    <div className="mt-3 h-56">
                        {completionTrend.length === 0 ? (
                            <div className="flex h-full items-center justify-center rounded-[14px] bg-[#f2f2f7] text-[12px] text-[#8e8e93]">
                                Belum ada data tren.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={completionTrend}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(60,60,67,0.08)" />
                                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#8e8e93' }} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#8e8e93' }} />
                                    <Tooltip contentStyle={IOS_TOOLTIP_STYLE} />
                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                    <Line
                                        type="monotone"
                                        dataKey="opened"
                                        name="Dibuka"
                                        stroke="#ff3b30"
                                        strokeWidth={2.5}
                                        dot={{ r: 3 }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="resolved"
                                        name="Selesai"
                                        stroke="#34c759"
                                        strokeWidth={2.5}
                                        dot={{ r: 3 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </section>

                {/* Kendala per Tahap (Stacked Bar) */}
                <section className="ios-card p-5 lg:col-span-6">
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">Kendala per Tahap</h2>
                    <div className="mt-3 h-56">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={stackedByStage}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(60,60,67,0.08)" />
                                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#8e8e93' }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#8e8e93' }} />
                                <Tooltip contentStyle={IOS_TOOLTIP_STYLE} />
                                <Legend wrapperStyle={{ fontSize: 10 }} />
                                <Bar dataKey="ekyc" stackId="a" name="e-KYC" fill="#ff3b30" />
                                <Bar dataKey="document" stackId="a" name="KTP" fill="#ff9500" />
                                <Bar dataKey="risk_profile" stackId="a" name="Profil Risiko" fill="#5856d6" />
                                <Bar dataKey="npwp" stackId="a" name="NPWP" fill="#007aff" />
                                <Bar
                                    dataKey="registration"
                                    stackId="a"
                                    name="Registrasi"
                                    fill="#8e8e93"
                                    radius={[6, 6, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </section>

                {/* Efektivitas Strategi (Grouped Bar) */}
                <section className="ios-card p-5 lg:col-span-6">
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">
                        Efektivitas Strategi
                    </h2>
                    <div className="mt-3 h-56">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={closedLoopStrategies.filter((s) => s.total > 0)}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(60,60,67,0.08)" />
                                <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#8e8e93' }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#8e8e93' }} />
                                <Tooltip contentStyle={IOS_TOOLTIP_STYLE} />
                                <Legend wrapperStyle={{ fontSize: 10 }} />
                                <Bar dataKey="responded" name="Dibalas" fill="#007aff" radius={[6, 6, 0, 0]} />
                                <Bar dataKey="resumed" name="Lanjut" fill="#5856d6" radius={[6, 6, 0, 0]} />
                                <Bar dataKey="completed" name="Selesai" fill="#34c759" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </section>

                {/* Risk Donut */}
                <section className="ios-card p-5 lg:col-span-4">
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">Distribusi Risiko</h2>
                    <div className="mt-2 h-44">
                        {totalRisk === 0 ? (
                            <div className="flex h-full items-center justify-center text-[12px] text-[#8e8e93]">
                                Kosong
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={byRiskTier}
                                        dataKey="count"
                                        nameKey="label"
                                        innerRadius={42}
                                        outerRadius={64}
                                        paddingAngle={4}
                                    >
                                        {byRiskTier.map((r) => (
                                            <Cell key={r.tier} fill={IOS_RISK_COLORS[r.tier] ?? '#8e8e93'} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={IOS_TOOLTIP_STYLE} />
                                    <Legend wrapperStyle={{ fontSize: 10 }} />
                                </PieChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </section>

                {/* Waktu Penyelesaian */}
                <section className="ios-card p-5 lg:col-span-4">
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">
                        Waktu Penyelesaian (Jam)
                    </h2>
                    <div className="mt-2 h-44">
                        {resolutionTimeByCategory.length === 0 ? (
                            <div className="flex h-full items-center justify-center rounded-[14px] bg-[#f2f2f7] text-[12px] text-[#8e8e93]">
                                Belum cukup kasus selesai.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={resolutionTimeByCategory}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(60,60,67,0.08)" />
                                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#8e8e93' }} />
                                    <YAxis tick={{ fontSize: 10, fill: '#8e8e93' }} />
                                    <Tooltip contentStyle={IOS_TOOLTIP_STYLE} />
                                    <Bar dataKey="avgHours" name="Rata-rata Jam" fill="#007aff" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </section>

                {/* Treatment vs Control */}
                <section className="ios-card flex flex-col justify-between p-5 lg:col-span-4">
                    <div>
                        <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">
                            Treatment vs Control
                        </h2>
                        <span className="mt-1.5 inline-block rounded-full bg-[#ff9500]/12 px-2.5 py-0.5 text-[10px] font-semibold text-[#9a5700]">
                            MENUNGGU DATA PILOT
                        </span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-center text-[12px]">
                        <div className="rounded-[14px] bg-[#f2f2f7] p-3">
                            <p className="text-[#636366]">Kontrol</p>
                            <p className="mt-1 text-lg font-bold text-[#8e8e93]">—</p>
                        </div>
                        <div className="rounded-[14px] bg-[#f2f2f7] p-3">
                            <p className="text-[#636366]">Treatment</p>
                            <p className="mt-1 text-lg font-bold text-[#8e8e93]">—</p>
                        </div>
                    </div>
                    <Link
                        href="/experiments"
                        className="mt-3 inline-flex w-fit items-center rounded-full bg-[#007aff]/10 px-3 py-1 text-[12px] font-semibold text-[#007aff] hover:bg-[#007aff]/20"
                    >
                        Kelola Eksperimen A/B/C →
                    </Link>
                </section>

                {/* Architecture Flow Diagram */}
                <div className="lg:col-span-12">
                    <IntelligenceFlowDiagram />
                </div>

                {/* Business Case Calculator */}
                <section className="ios-card p-6 lg:col-span-12">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#ff3b30]/10 text-[#ff3b30]">
                                <Calculator className="h-4 w-4" />
                            </div>
                            <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">
                                Skenario Biaya Recovery (Asumsi)
                            </h2>
                        </div>
                        <span className="rounded-full bg-[#f2f2f7] px-2.5 py-0.5 text-[10px] font-semibold text-[#636366]">
                            BUKAN DATA AKTUAL
                        </span>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-7">
                        {[
                            { label: 'Eligible/bln', val: eligibleMonthly, set: setEligibleMonthly },
                            { label: 'Baseline %', val: baselinePct, set: setBaselinePct },
                            { label: 'Uplift poin %', val: targetUpliftPct, set: setTargetUpliftPct },
                            { label: 'Porsi CS %', val: handoffSharePct, set: setHandoffSharePct },
                            { label: 'Biaya WA (Rp)', val: waCostPerCase, set: setWaCostPerCase },
                            { label: 'Biaya CS (Rp)', val: csCostPerHandoff, set: setCsCostPerHandoff },
                            { label: 'Infra/bln (Rp)', val: infraMonthly, set: setInfraMonthly },
                        ].map((inp) => (
                            <label key={inp.label} className="block text-[11px]">
                                <span className="font-medium text-[#636366]">{inp.label}</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={inp.val}
                                    onChange={(e) => inp.set(Math.max(0, Number(e.target.value) || 0))}
                                    className="tabular-nums mt-1 w-full rounded-[10px] border border-black/[0.08] bg-[#f2f2f7] px-2.5 py-1.5 text-[12px] text-[#1c1c1e] outline-none focus:border-[#007aff] focus:bg-white"
                                />
                            </label>
                        ))}
                    </div>

                    <div className="mt-5 grid gap-4 lg:grid-cols-12">
                        <div className="grid gap-3 sm:grid-cols-3 lg:col-span-7">
                            {scenarios.map((sc) => (
                                <div key={sc.name} className="rounded-[16px] bg-[#f2f2f7] p-4 text-[12px]">
                                    <p className="text-[11px] font-semibold tracking-wide text-[#8e8e93] uppercase">
                                        {sc.name}
                                    </p>
                                    <p className="tabular-nums mt-1.5 text-[24px] font-bold tracking-[-0.02em] text-[#1c1c1e]">
                                        +{sc.addedCompletions}
                                    </p>
                                    <p className="tabular-nums text-[11px] text-[#636366]">
                                        {sc.newCompletionPct.toFixed(1)}% estimasi
                                    </p>
                                    <p className="tabular-nums mt-2.5 text-[12px] font-semibold text-[#d70015]">
                                        {formatRupiah(sc.costPerRecovery)} / recovery
                                    </p>
                                </div>
                            ))}
                        </div>
                        <div className="h-36 lg:col-span-5">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={scenarios}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(60,60,67,0.08)" />
                                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#8e8e93' }} />
                                    <YAxis tick={{ fontSize: 10, fill: '#8e8e93' }} />
                                    <Tooltip
                                        contentStyle={IOS_TOOLTIP_STYLE}
                                        formatter={(val) => formatRupiah(Number(val))}
                                    />
                                    <Bar
                                        dataKey="costPerRecovery"
                                        name="Biaya/Recovery"
                                        fill="#ff3b30"
                                        radius={[8, 8, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
