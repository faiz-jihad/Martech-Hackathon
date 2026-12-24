import { Head, Link } from '@inertiajs/react';
import { ArrowRight, Bot, CheckCircle2, Clock, TrendingUp, Wallet } from 'lucide-react';
import { useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import AppLayout from '../../layouts/AppLayout';

interface BusinessImpactProps {
    kpis: {
        totalStarted: number;
        totalCases: number;
        resolvedCases: number;
        handoffCases: number;
        aiOnlyResolved: number;
        completionRate: number;
        selfServiceRate: number;
        avgResolutionHours: number | null;
        avgHandlingTimeMinutes: number | null;
        recoveryUpliftStatus: string;
        experimentsCount: number;
    };
    funnel: Array<{ label: string; count: number }>;
    rootCauses: Array<{ label: string; count: number }>;
    strategyPerf: Array<{ label: string; total: number; resolved: number; rate: number }>;
    automationSummary: Array<{ process: string; automatedCount: number; mode: string }>;
    costVolumes: {
        outboundMessages: number;
        handoffCases: number;
        resolvedCases: number;
        csStaffCount: number;
        dataNotice: string;
    };
}

function formatRupiah(amount: number) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Math.round(amount));
}

export default function BusinessImpactIndex({
    kpis,
    funnel,
    rootCauses,
    strategyPerf,
    automationSummary,
    costVolumes,
}: BusinessImpactProps) {
    const [waTariff, setWaTariff] = useState(0);
    const [csTariff, setCsTariff] = useState(0);
    const [infraMonthly, setInfraMonthly] = useState(0);
    const [incrementalRecovered, setIncrementalRecovered] = useState(0);

    const waCost = costVolumes.outboundMessages * waTariff;
    const csCost = costVolumes.handoffCases * csTariff;
    const totalCost = waCost + csCost + infraMonthly;
    const hasTariff = totalCost > 0;
    const costPerCase = costVolumes.resolvedCases > 0 ? totalCost / costVolumes.resolvedCases : 0;
    const costPerIncremental = incrementalRecovered > 0 ? totalCost / incrementalRecovered : 0;
    const maxFunnel = Math.max(...funnel.map((f) => f.count), 1);

    const costBreakdown = [
        { name: 'Komunikasi WA', value: waCost, color: '#2563eb' },
        { name: 'Operasional CS', value: csCost, color: '#ea580c' },
        { name: 'Infrastruktur', value: infraMonthly, color: '#64748b' },
    ].filter((c) => c.value > 0);

    return (
        <AppLayout
            title="Business Impact Center"
            subtitle="Efisiensi operasional, otomatisasi aman & model biaya berbasis data aktual/simulasi"
            actions={
                <Link
                    href="/experiments"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
                >
                    Eksperimen Pilot
                    <ArrowRight className="h-3.5 w-3.5" />
                </Link>
            }
        >
            <Head title="Business Impact Center — TEMAN DAFTAR" />

            <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
                <strong>SIMULATION:</strong> Angka volume berasal dari database lokal. Metrik tanpa sumber resmi
                ditampilkan eksplisit sebagai <strong>belum tersedia</strong> — bukan angka rekaan.
            </div>

            {/* Executive Business KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                    {
                        label: 'Recovery Conversion Uplift',
                        val: kpis.recoveryUpliftStatus,
                        sub: `${kpis.experimentsCount} eksperimen terdaftar`,
                        icon: TrendingUp,
                        tone: 'bg-amber-100 text-amber-700',
                    },
                    {
                        label: 'Resolusi Tanpa CS',
                        val: `${kpis.selfServiceRate.toFixed(1)}%`,
                        sub: `${kpis.aiOnlyResolved}/${kpis.resolvedCases} kasus selesai`,
                        icon: Bot,
                        tone: 'bg-emerald-100 text-emerald-700',
                    },
                    {
                        label: 'Rata-rata Resolusi',
                        val: kpis.avgResolutionHours !== null ? `${kpis.avgResolutionHours} jam` : 'Belum cukup data',
                        sub: 'Dari kasus selesai',
                        icon: CheckCircle2,
                        tone: 'bg-blue-100 text-blue-700',
                    },
                    {
                        label: 'Average Handling Time (CS)',
                        val:
                            kpis.avgHandlingTimeMinutes !== null
                                ? `${kpis.avgHandlingTimeMinutes} mnt`
                                : 'Belum tersedia',
                        sub: 'Butuh timer agen CS aktif',
                        icon: Clock,
                        tone: 'bg-slate-100 text-slate-600',
                    },
                ].map((card) => {
                    const Icon = card.icon;
                    return (
                        <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="text-xs font-medium text-slate-500">{card.label}</p>
                                    <p className="mt-1.5 truncate text-xl font-semibold text-slate-900">{card.val}</p>
                                    <p className="mt-1 text-[11px] text-slate-400">{card.sub}</p>
                                </div>
                                <div className={`rounded-lg p-2 ${card.tone}`}>
                                    <Icon className="h-4 w-4" />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Row 2: Onboarding Funnel & Friction Root Cause */}
            <div className="mt-5 grid gap-5 lg:grid-cols-12">
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
                    <h2 className="text-sm font-semibold text-slate-900">Onboarding Funnel</h2>
                    <div className="mt-4 space-y-2.5">
                        {funnel.map((s) => {
                            const pct = s.count > 0 ? Math.max(6, Math.round((s.count / maxFunnel) * 100)) : 0;
                            const isActivated = s.label === 'Akun Aktif';
                            const isCompleted = s.label === 'Onboarding Selesai';
                            return (
                                <div key={s.label} className="grid grid-cols-12 items-center gap-2 text-xs">
                                    <span className="col-span-5 truncate text-slate-700">{s.label}</span>
                                    <div className="col-span-5 h-4 overflow-hidden rounded bg-slate-100">
                                        <div
                                            className={`h-full rounded ${
                                                isActivated
                                                    ? 'bg-emerald-600'
                                                    : isCompleted
                                                      ? 'bg-blue-600'
                                                      : 'bg-red-600/85'
                                            }`}
                                            style={{ width: `${pct}%` }}
                                        />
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
                    <h2 className="text-sm font-semibold text-slate-900">Friction Root Cause</h2>
                    <div className="mt-3 h-48">
                        {rootCauses.length === 0 ? (
                            <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                Belum ada data hambatan.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={rootCauses} layout="vertical" margin={{ left: 16 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis
                                        type="number"
                                        allowDecimals={false}
                                        tick={{ fontSize: 10, fill: '#64748b' }}
                                    />
                                    <YAxis
                                        type="category"
                                        dataKey="label"
                                        width={125}
                                        tick={{ fontSize: 10, fill: '#334155' }}
                                    />
                                    <Tooltip />
                                    <Bar dataKey="count" name="Kasus" fill="#dc2626" radius={[0, 5, 5, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </section>
            </div>

            {/* Row 3: Strategy Performance & Automation Scorecard */}
            <div className="mt-5 grid gap-5 lg:grid-cols-12">
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
                    <h2 className="text-sm font-semibold text-slate-900">Performa Strategi (%)</h2>
                    <div className="mt-3 h-52">
                        {strategyPerf.length === 0 ? (
                            <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                Belum ada data intervensi.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={strategyPerf}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#64748b' }} />
                                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} unit="%" />
                                    <Tooltip />
                                    <Bar
                                        dataKey="rate"
                                        name="Tingkat Lanjut/Selesai %"
                                        fill="#16a34a"
                                        radius={[4, 4, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
                    <h2 className="text-sm font-semibold text-slate-900">Otomatisasi Operasional Aman</h2>
                    <div className="mt-3 divide-y divide-slate-100 text-xs">
                        {automationSummary.map((item) => (
                            <div key={item.process} className="flex items-center justify-between gap-2 py-2.5">
                                <div>
                                    <p className="font-medium text-slate-900">{item.process}</p>
                                    <p className="text-[11px] text-slate-500">{item.mode}</p>
                                </div>
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-800">
                                    {item.automatedCount}x
                                </span>
                            </div>
                        ))}
                    </div>
                </section>
            </div>

            {/* Row 4: Operational Cost Breakdown (Input Manual — Zero Fabricated Numbers) */}
            <section className="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <Wallet className="h-4 w-4 text-emerald-600" />
                        <h2 className="text-sm font-semibold text-slate-900">
                            Operational Cost Breakdown &amp; Cost per Incremental Recovery
                        </h2>
                    </div>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        INPUT TARIF MANUAL
                    </span>
                </div>

                <div className="mt-4 grid gap-5 lg:grid-cols-12">
                    <div className="space-y-3 lg:col-span-7">
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-[11px]">
                            <label>
                                <span className="text-slate-600">Tarif/Pesan WA (Rp)</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={waTariff}
                                    onChange={(e) => setWaTariff(Math.max(0, Number(e.target.value) || 0))}
                                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                            </label>
                            <label>
                                <span className="text-slate-600">Biaya CS/Handoff (Rp)</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={csTariff}
                                    onChange={(e) => setCsTariff(Math.max(0, Number(e.target.value) || 0))}
                                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                            </label>
                            <label>
                                <span className="text-slate-600">Infra/bulan (Rp)</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={infraMonthly}
                                    onChange={(e) => setInfraMonthly(Math.max(0, Number(e.target.value) || 0))}
                                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                            </label>
                            <label>
                                <span className="text-slate-600">Tambahan Selesai</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={incrementalRecovered}
                                    onChange={(e) => setIncrementalRecovered(Math.max(0, Number(e.target.value) || 0))}
                                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                            </label>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3 text-xs">
                            <div className="rounded-lg bg-slate-50 p-3">
                                <p className="text-[10px] text-slate-500">Total Biaya Estimasi</p>
                                <p className="mt-1 font-semibold text-slate-900">
                                    {hasTariff ? formatRupiah(totalCost) : 'Belum tersedia'}
                                </p>
                            </div>
                            <div className="rounded-lg bg-slate-50 p-3">
                                <p className="text-[10px] text-slate-500">Cost per Case</p>
                                <p className="mt-1 font-semibold text-slate-900">
                                    {hasTariff && costVolumes.resolvedCases > 0
                                        ? formatRupiah(costPerCase)
                                        : 'Belum tersedia'}
                                </p>
                            </div>
                            <div className="rounded-lg bg-slate-50 p-3">
                                <p className="text-[10px] text-slate-500">Cost / Incremental Recovery</p>
                                <p className="mt-1 font-semibold text-red-700">
                                    {hasTariff && incrementalRecovered > 0
                                        ? formatRupiah(costPerIncremental)
                                        : 'Menunggu pilot'}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="h-40 lg:col-span-5">
                        {costBreakdown.length === 0 ? (
                            <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-400">
                                Masukkan tarif aktual untuk menampilkan grafik biaya.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={costBreakdown}
                                        dataKey="value"
                                        nameKey="name"
                                        innerRadius={36}
                                        outerRadius={58}
                                    >
                                        {costBreakdown.map((c) => (
                                            <Cell key={c.name} fill={c.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(val) => formatRupiah(Number(val))} />
                                </PieChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </div>
            </section>
        </AppLayout>
    );
}
