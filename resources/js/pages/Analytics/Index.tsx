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

const RISK_COLORS: Record<string, string> = { high: '#dc2626', medium: '#d97706', low: '#64748b' };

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
            subtitle="Business Intelligence — visualisasi funnel, efektivitas strategi & skenario biaya"
            actions={
                <div className="flex gap-2">
                    <Link
                        href="/business-impact"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-700"
                    >
                        Business Impact
                    </Link>
                    <Link
                        href="/intelligence"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
                    >
                        Intelligence Center
                    </Link>
                    <button
                        type="button"
                        onClick={exportCsv}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                        <Download className="h-3.5 w-3.5" />
                        Export CSV
                    </button>
                </div>
            }
        >
            <Head title="Laporan — TEMAN DAFTAR" />

            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
                <span>
                    <strong>SIMULATION</strong> · {attribution.dataSource.simulationApplicants} simulasi /{' '}
                    {attribution.dataSource.liveApplicants} live · Data observasional (bukan bukti kausal).
                </span>
                <span className="font-medium">
                    Atribusi: {attribution.model} ({attribution.windowLabel})
                </span>
            </div>

            {/* 4 Key KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                    {
                        label: 'Onboarding Completion Rate',
                        val: `${metrics.completionRate.toFixed(1)}%`,
                        sub: `${completedTotal}/${metrics.totalStarted} dimulai`,
                    },
                    {
                        label: 'Resumption Rate',
                        val: `${metrics.resumeRate.toFixed(1)}%`,
                        sub: `${metrics.ivResumed}/${metrics.totalInterventions} intervensi`,
                    },
                    {
                        label: 'Human Handoff Rate',
                        val: `${metrics.handoffRate.toFixed(1)}%`,
                        sub: `${metrics.totalCases} total kasus`,
                    },
                    { label: 'Recovery Conversion Uplift', val: 'Menunggu Pilot', sub: 'Control vs Treatment' },
                ].map((k) => (
                    <div key={k.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                        <p className="text-xs font-medium text-slate-500">{k.label}</p>
                        <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">{k.val}</p>
                        <p className="mt-1 text-[11px] text-slate-400">{k.sub}</p>
                    </div>
                ))}
            </div>

            {/* Row 2: Funnel & Recovery Trend Line */}
            <div className="mt-5 grid gap-5 lg:grid-cols-12">
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
                    <h2 className="text-sm font-semibold text-slate-900">Funnel 8 Tahap</h2>
                    <div className="mt-3 space-y-2">
                        {businessFunnel.map((s) => {
                            const pct = s.count > 0 ? Math.max(6, Math.round((s.count / maxFunnel) * 100)) : 0;
                            const color =
                                s.key === 'account_activated'
                                    ? 'bg-emerald-600'
                                    : s.key === 'onboarding_completed'
                                      ? 'bg-blue-600'
                                      : 'bg-red-600/85';
                            return (
                                <div
                                    key={s.key}
                                    className="grid grid-cols-12 items-center gap-2 text-xs"
                                    title={s.note}
                                >
                                    <span className="col-span-5 truncate text-slate-700">{s.label}</span>
                                    <div className="col-span-5 h-4 overflow-hidden rounded bg-slate-100">
                                        <div className={`h-full rounded ${color}`} style={{ width: `${pct}%` }} />
                                    </div>
                                    <span className="col-span-2 text-right font-semibold text-slate-900">
                                        {s.count}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
                    <h2 className="text-sm font-semibold text-slate-900">Tren Kasus Dibuka vs Selesai</h2>
                    <div className="mt-3 h-56">
                        {completionTrend.length === 0 ? (
                            <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                Belum ada data tren.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={completionTrend}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                                    <Tooltip />
                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                    <Line
                                        type="monotone"
                                        dataKey="opened"
                                        name="Dibuka"
                                        stroke="#dc2626"
                                        strokeWidth={2}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="resolved"
                                        name="Selesai"
                                        stroke="#16a34a"
                                        strokeWidth={2}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </section>
            </div>

            {/* Row 3: Stacked Bar (Kendala per Tahap) & Grouped Bar (Efektivitas Strategi) */}
            <div className="mt-5 grid gap-5 lg:grid-cols-12">
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
                    <h2 className="text-sm font-semibold text-slate-900">Kendala per Tahap</h2>
                    <div className="mt-3 h-56">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={stackedByStage}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                                <Tooltip />
                                <Legend wrapperStyle={{ fontSize: 10 }} />
                                <Bar dataKey="ekyc" stackId="a" name="e-KYC" fill="#dc2626" />
                                <Bar dataKey="document" stackId="a" name="KTP" fill="#ea580c" />
                                <Bar dataKey="risk_profile" stackId="a" name="Profil Risiko" fill="#d97706" />
                                <Bar dataKey="npwp" stackId="a" name="NPWP" fill="#2563eb" />
                                <Bar dataKey="registration" stackId="a" name="Registrasi" fill="#64748b" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
                    <h2 className="text-sm font-semibold text-slate-900">Efektivitas Strategi (Grouped)</h2>
                    <div className="mt-3 h-56">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={closedLoopStrategies.filter((s) => s.total > 0)}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#64748b' }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                                <Tooltip />
                                <Legend wrapperStyle={{ fontSize: 10 }} />
                                <Bar dataKey="responded" name="Dibalas" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="resumed" name="Lanjut" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="completed" name="Selesai" fill="#16a34a" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </section>
            </div>

            {/* Row 4: Risk Donut, Resolution Time Bar, Control vs Treatment Status */}
            <div className="mt-5 grid gap-5 lg:grid-cols-12">
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
                    <h2 className="text-sm font-semibold text-slate-900">Distribusi Risiko</h2>
                    <div className="mt-2 h-44">
                        {totalRisk === 0 ? (
                            <div className="flex h-full items-center justify-center text-xs text-slate-400">Kosong</div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={byRiskTier}
                                        dataKey="count"
                                        nameKey="label"
                                        innerRadius={40}
                                        outerRadius={62}
                                    >
                                        {byRiskTier.map((r) => (
                                            <Cell key={r.tier} fill={RISK_COLORS[r.tier] ?? '#64748b'} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend wrapperStyle={{ fontSize: 10 }} />
                                </PieChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
                    <h2 className="text-sm font-semibold text-slate-900">Waktu Penyelesaian (Jam)</h2>
                    <div className="mt-2 h-44">
                        {resolutionTimeByCategory.length === 0 ? (
                            <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                Belum cukup kasus selesai.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={resolutionTimeByCategory}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} />
                                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                                    <Tooltip />
                                    <Bar dataKey="avgHours" name="Rata-rata Jam" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </section>

                <section className="flex flex-col justify-between rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-5 lg:col-span-4">
                    <div>
                        <h2 className="text-sm font-semibold text-slate-900">Treatment vs Control</h2>
                        <span className="mt-1 inline-block rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            MENUNGGU DATA PILOT
                        </span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-center text-xs">
                        <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200">
                            <p className="text-slate-500">Kontrol (Standar)</p>
                            <p className="mt-1 text-lg font-semibold text-slate-400">—</p>
                        </div>
                        <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200">
                            <p className="text-slate-500">Treatment (TD)</p>
                            <p className="mt-1 text-lg font-semibold text-slate-400">—</p>
                        </div>
                    </div>
                    <p className="mt-3 text-[10px] text-slate-500">
                        Tidak menampilkan estimasi uplift tanpa eksperimen terkontrol.
                    </p>
                    <Link
                        href="/experiments"
                        className="mt-2 inline-block text-xs font-semibold text-amber-900 underline hover:text-amber-950"
                    >
                        Kelola Eksperimen A/B/C →
                    </Link>
                </section>
            </div>

            {/* Architecture Diagram */}
            <div className="mt-5">
                <IntelligenceFlowDiagram />
            </div>

            {/* Business Case Calculator + Cost Bar Chart */}
            <section className="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <Calculator className="h-4 w-4 text-red-600" />
                        <h2 className="text-sm font-semibold text-slate-900">Skenario Biaya Recovery (Asumsi)</h2>
                    </div>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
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
                            <span className="font-medium text-slate-600">{inp.label}</span>
                            <input
                                type="number"
                                min={0}
                                value={inp.val}
                                onChange={(e) => inp.set(Math.max(0, Number(e.target.value) || 0))}
                                className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs"
                            />
                        </label>
                    ))}
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-12">
                    <div className="grid gap-3 sm:grid-cols-3 lg:col-span-7">
                        {scenarios.map((sc) => (
                            <div key={sc.name} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                                <p className="font-semibold text-slate-500 uppercase">{sc.name}</p>
                                <p className="mt-1 text-xl font-semibold text-slate-900">+{sc.addedCompletions}</p>
                                <p className="text-[11px] text-slate-500">{sc.newCompletionPct.toFixed(1)}% estimasi</p>
                                <p className="mt-2 font-semibold text-red-700">
                                    {formatRupiah(sc.costPerRecovery)} / recovery
                                </p>
                            </div>
                        ))}
                    </div>
                    <div className="h-36 lg:col-span-5">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={scenarios}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
                                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                                <Tooltip formatter={(val) => formatRupiah(Number(val))} />
                                <Bar
                                    dataKey="costPerRecovery"
                                    name="Biaya/Recovery"
                                    fill="#dc2626"
                                    radius={[4, 4, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </section>
        </AppLayout>
    );
}
