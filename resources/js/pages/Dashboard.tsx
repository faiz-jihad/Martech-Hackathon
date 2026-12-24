import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, CheckCircle2, Clock, Headphones, Users } from 'lucide-react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import AppLayout from '../layouts/AppLayout';

interface PriorityCase {
    id: number;
    applicant_id: number;
    masked_id: string;
    stage_label: string;
    issue_label: string;
    priority_label: string;
    priority_reason: string;
    risk_tier: string;
    prev_help_summary: string;
    next_action_label: string;
    status_label: string;
}

interface DashboardProps {
    kpis: {
        totalApplicants: number;
        needHelp: number;
        needStaff: number;
        resolvedCases: number;
        completedTotal: number;
        completedAfterHelp: number;
        activatedTotal: number;
    };
    priorityCases: PriorityCase[];
    funnel: Array<{ label: string; count: number }>;
    byIssue: Array<{ category: string; label: string; count: number }>;
    byPriority: Array<{ label: string; count: number; color: string }>;
    trend: Array<{ date: string; opened: number; resolved: number }>;
}

function priorityStyle(tier: string) {
    if (tier === 'high') return 'bg-[#ff3b30]/10 text-[#d70015]';
    if (tier === 'medium') return 'bg-[#ff9500]/15 text-[#9a5700]';
    return 'bg-[#8e8e93]/15 text-[#48484a]';
}

export default function Dashboard({ kpis, priorityCases, funnel, byIssue, byPriority, trend }: DashboardProps) {
    const maxFunnel = Math.max(...funnel.map((f) => f.count), 1);
    const totalPriority = byPriority.reduce((acc, p) => acc + p.count, 0);
    const completedDisplay = kpis.completedTotal ?? kpis.completedAfterHelp;
    const completionPct = kpis.totalApplicants > 0 ? Math.round((completedDisplay / kpis.totalApplicants) * 100) : 0;

    return (
        <AppLayout
            title="Ringkasan"
            subtitle="Kondisi pendaftaran & prioritas aksi"
            actions={
                <Link
                    href="/recovery-cases"
                    className="inline-flex min-h-[38px] items-center rounded-full bg-[#ff3b30] px-4 py-1.5 text-[13px] font-semibold text-white shadow-xs transition-all hover:bg-[#d70015] active:scale-[0.97]"
                >
                    Kasus Recovery
                </Link>
            }
        >
            <Head title="Ringkasan — TEMAN DAFTAR" />

            {/* iOS Bento Grid */}
            <div className="grid gap-4 lg:grid-cols-12">
                {/* Hero Tile: Onboarding Selesai */}
                <section className="flex flex-col justify-between rounded-[22px] bg-[#1c1c1e] p-5 text-white shadow-sm lg:col-span-5">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-medium text-white/85">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#30d158]" />
                                Onboarding Selesai
                            </span>
                            <p className="tabular-nums mt-3 text-[40px] leading-none font-bold tracking-[-0.03em]">
                                {completedDisplay}
                            </p>
                        </div>
                        <Link
                            href="/analytics"
                            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/12 text-white/85 transition-all hover:bg-white/20 active:scale-95"
                            aria-label="Buka Laporan"
                        >
                            <ArrowUpRight className="h-4 w-4" />
                        </Link>
                    </div>
                    <div className="mt-5">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-white/70">
                            <span className="tabular-nums">
                                {completionPct}% dari pendaftar · {kpis.completedAfterHelp} pasca bantuan
                            </span>
                            <span className="tabular-nums rounded-full bg-[#30d158]/20 px-2.5 py-0.5 font-semibold text-[#30d158]">
                                {kpis.activatedTotal} akun aktif
                            </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                            <div
                                className="h-full rounded-full bg-[#30d158] transition-[width] duration-300"
                                style={{ width: `${completionPct}%` }}
                            />
                        </div>
                    </div>
                </section>

                {/* 3 Grouped iOS KPI Tiles */}
                <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
                    <div className="ios-card flex flex-col justify-between p-5">
                        <div className="flex items-center justify-between">
                            <p className="text-[12px] font-medium text-[#636366]">Total Pendaftar</p>
                            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#007aff]/10 text-[#007aff]">
                                <Users className="h-4 w-4" strokeWidth={2} />
                            </div>
                        </div>
                        <div className="mt-4">
                            <p className="tabular-nums text-[32px] leading-none font-bold tracking-[-0.025em] text-[#1c1c1e]">
                                {kpis.totalApplicants}
                            </p>
                            <p className="mt-1.5 text-[11px] text-[#8e8e93]">Simulasi lokal</p>
                        </div>
                    </div>

                    <div className="ios-card flex flex-col justify-between p-5">
                        <div className="flex items-center justify-between">
                            <p className="text-[12px] font-medium text-[#636366]">Perlu Perhatian</p>
                            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#ff9500]/12 text-[#ff9500]">
                                <Clock className="h-4 w-4" strokeWidth={2} />
                            </div>
                        </div>
                        <div className="mt-4">
                            <p className="tabular-nums text-[32px] leading-none font-bold tracking-[-0.025em] text-[#1c1c1e]">
                                {kpis.needHelp}
                            </p>
                            <p className="mt-1.5 text-[11px] text-[#9a5700]">Kasus aktif</p>
                        </div>
                    </div>

                    <div className="ios-card flex flex-col justify-between p-5">
                        <div className="flex items-center justify-between">
                            <p className="text-[12px] font-medium text-[#636366]">Perlu Petugas</p>
                            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#ff3b30]/10 text-[#ff3b30]">
                                <Headphones className="h-4 w-4" strokeWidth={2} />
                            </div>
                        </div>
                        <div className="mt-4">
                            <p className="tabular-nums text-[32px] leading-none font-bold tracking-[-0.025em] text-[#1c1c1e]">
                                {kpis.needStaff}
                            </p>
                            <p className="mt-1.5 text-[11px] text-[#d70015]">Eskalasi CS</p>
                        </div>
                    </div>
                </div>

                {/* Funnel Onboarding */}
                <section className="ios-card p-5 lg:col-span-5" aria-label="Funnel Onboarding">
                    <div className="flex items-center justify-between">
                        <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">
                            Funnel Onboarding
                        </h2>
                        <span className="rounded-full bg-[#ff9500]/12 px-2.5 py-0.5 text-[10px] font-semibold text-[#9a5700]">
                            SIMULATION
                        </span>
                    </div>
                    <div className="mt-4 space-y-3">
                        {funnel.map((step, idx) => {
                            const pct = Math.round((step.count / maxFunnel) * 100);
                            const widthPct = step.count > 0 ? Math.max(8, pct) : 0;
                            const isActivated = idx === funnel.length - 1;
                            const isCompleted = idx === funnel.length - 2;
                            return (
                                <div key={step.label} className="grid grid-cols-12 items-center gap-2 text-[12px]">
                                    <span className="col-span-4 truncate font-medium text-[#3a3a3c]">{step.label}</span>
                                    <div className="col-span-5 h-4 overflow-hidden rounded-full bg-[#f2f2f7]">
                                        <div
                                            className={`h-full rounded-full transition-[width] duration-300 ${
                                                isActivated
                                                    ? 'bg-[#34c759]'
                                                    : isCompleted
                                                      ? 'bg-[#007aff]'
                                                      : 'bg-[#ff3b30]/85'
                                            }`}
                                            style={{ width: `${widthPct}%` }}
                                        />
                                    </div>
                                    <span className="tabular-nums col-span-3 text-right font-semibold text-[#1c1c1e]">
                                        {step.count}
                                        <span className="ml-1.5 text-[10.5px] font-normal text-[#8e8e93]">{pct}%</span>
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Tren Recovery */}
                <section className="ios-card p-5 lg:col-span-7" aria-label="Tren Recovery">
                    <div className="flex items-center justify-between">
                        <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">Tren Recovery</h2>
                        <div className="flex items-center gap-3 text-[11px] font-medium text-[#636366]">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-[#ff3b30]" />
                                Baru
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-[#34c759]" />
                                Selesai
                            </span>
                        </div>
                    </div>
                    <div className="mt-3 h-52">
                        {trend.length === 0 ? (
                            <div className="flex h-full items-center justify-center rounded-[14px] bg-[#f2f2f7] text-[12px] text-[#8e8e93]">
                                Belum ada data tren harian.
                            </div>
                        ) : trend.length < 2 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={trend} barGap={14}>
                                    <CartesianGrid
                                        vertical={false}
                                        strokeDasharray="3 3"
                                        stroke="rgba(60,60,67,0.08)"
                                    />
                                    <XAxis
                                        dataKey="date"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 11, fill: '#636366' }}
                                    />
                                    <YAxis
                                        allowDecimals={false}
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 10, fill: '#8e8e93' }}
                                    />
                                    <Tooltip
                                        cursor={{ fill: 'rgba(60,60,67,0.04)' }}
                                        contentStyle={{
                                            borderRadius: 14,
                                            border: '1px solid rgba(60,60,67,0.1)',
                                            fontSize: 12,
                                        }}
                                    />
                                    <Bar
                                        dataKey="opened"
                                        name="Kasus Baru"
                                        fill="#ff3b30"
                                        barSize={44}
                                        radius={[10, 10, 0, 0]}
                                    />
                                    <Bar
                                        dataKey="resolved"
                                        name="Selesai"
                                        fill="#34c759"
                                        barSize={44}
                                        radius={[10, 10, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={trend}>
                                    <CartesianGrid
                                        vertical={false}
                                        strokeDasharray="3 3"
                                        stroke="rgba(60,60,67,0.08)"
                                    />
                                    <XAxis
                                        dataKey="date"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 10, fill: '#8e8e93' }}
                                    />
                                    <YAxis
                                        allowDecimals={false}
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 10, fill: '#8e8e93' }}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            borderRadius: 14,
                                            border: '1px solid rgba(60,60,67,0.1)',
                                            fontSize: 12,
                                        }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="opened"
                                        name="Kasus Baru"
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

                {/* Distribusi Prioritas */}
                <section className="ios-card p-5 lg:col-span-4" aria-label="Distribusi Prioritas">
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">
                        Distribusi Prioritas
                    </h2>
                    <div className="mt-2 grid grid-cols-12 items-center gap-2">
                        <div className="relative col-span-7 h-44">
                            {totalPriority === 0 ? (
                                <div className="flex h-full items-center justify-center text-[12px] text-[#8e8e93]">
                                    Kosong
                                </div>
                            ) : (
                                <>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={byPriority}
                                                dataKey="count"
                                                nameKey="label"
                                                innerRadius={48}
                                                outerRadius={68}
                                                paddingAngle={4}
                                                strokeWidth={0}
                                            >
                                                {byPriority.map((p) => (
                                                    <Cell
                                                        key={p.label}
                                                        fill={
                                                            p.label === 'Tinggi'
                                                                ? '#ff3b30'
                                                                : p.label === 'Sedang'
                                                                  ? '#ff9500'
                                                                  : '#8e8e93'
                                                        }
                                                    />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                contentStyle={{
                                                    borderRadius: 14,
                                                    border: '1px solid rgba(60,60,67,0.1)',
                                                    fontSize: 12,
                                                }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                                        <span className="tabular-nums text-[22px] leading-none font-bold text-[#1c1c1e]">
                                            {totalPriority}
                                        </span>
                                        <span className="mt-0.5 text-[10px] font-medium text-[#8e8e93]">kasus</span>
                                    </div>
                                </>
                            )}
                        </div>
                        <ul className="col-span-5 space-y-2.5 text-[12px]">
                            {byPriority.map((p) => {
                                const dotColor =
                                    p.label === 'Tinggi' ? '#ff3b30' : p.label === 'Sedang' ? '#ff9500' : '#8e8e93';
                                return (
                                    <li key={p.label} className="flex items-center justify-between">
                                        <span className="flex items-center gap-1.5 text-[#3a3a3c]">
                                            <span
                                                className="h-2.5 w-2.5 rounded-full"
                                                style={{ backgroundColor: dotColor }}
                                            />
                                            {p.label}
                                        </span>
                                        <span className="tabular-nums font-semibold text-[#1c1c1e]">{p.count}</span>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </section>

                {/* Kendala Terbanyak Drill-down */}
                <section className="ios-card p-5 lg:col-span-8" aria-label="Kendala Paling Sering">
                    <div className="flex items-center justify-between">
                        <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">
                            Kendala Terbanyak
                        </h2>
                        <span className="text-[11px] text-[#8e8e93]">Ketuk bar untuk filter kasus</span>
                    </div>
                    <div className="mt-3 h-44">
                        {byIssue.length === 0 ? (
                            <div className="flex h-full items-center justify-center rounded-[14px] bg-[#f2f2f7] text-[12px] text-[#8e8e93]">
                                Belum ada data kendala.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={byIssue} layout="vertical" margin={{ left: 4, right: 16 }}>
                                    <CartesianGrid
                                        horizontal={false}
                                        strokeDasharray="3 3"
                                        stroke="rgba(60,60,67,0.08)"
                                    />
                                    <XAxis
                                        type="number"
                                        allowDecimals={false}
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 10, fill: '#8e8e93' }}
                                    />
                                    <YAxis
                                        type="category"
                                        dataKey="label"
                                        width={126}
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 12, fill: '#3a3a3c' }}
                                    />
                                    <Tooltip
                                        cursor={{ fill: 'rgba(60,60,67,0.04)' }}
                                        contentStyle={{
                                            borderRadius: 14,
                                            border: '1px solid rgba(60,60,67,0.1)',
                                            fontSize: 12,
                                        }}
                                    />
                                    <Bar
                                        dataKey="count"
                                        name="Kasus"
                                        fill="#ff3b30"
                                        barSize={22}
                                        radius={[0, 8, 8, 0]}
                                        cursor="pointer"
                                        onClick={(entry) => {
                                            const cat = (entry?.payload as { category?: string } | undefined)?.category;
                                            if (cat) {
                                                router.get('/recovery-cases', { category: cat });
                                            }
                                        }}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </section>

                {/* iOS Grouped List / Action Queue */}
                <section className="ios-card overflow-hidden lg:col-span-12">
                    <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4">
                        <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">
                            Antrean Prioritas
                        </h2>
                        <Link
                            href="/recovery-cases"
                            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#007aff] hover:opacity-75"
                        >
                            Lihat Semua
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                    <div className="divide-y divide-black/[0.06] md:hidden">
                        {priorityCases.map((item) => (
                            <div key={item.id} className="px-5 py-3.5 text-[13px]">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-[#1c1c1e]">{item.masked_id}</span>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${priorityStyle(item.risk_tier)}`}
                                    >
                                        {item.priority_label}
                                    </span>
                                </div>
                                <p className="mt-1 text-[12px] text-[#636366]">
                                    {item.stage_label} · {item.issue_label}
                                </p>
                                <p className="mt-1 text-[12px] text-[#8e8e93]">{item.next_action_label}</p>
                                <Link
                                    href={`/recovery-cases/${item.id}`}
                                    className="mt-2 inline-block text-[13px] font-medium text-[#007aff]"
                                >
                                    Tangani →
                                </Link>
                            </div>
                        ))}
                    </div>
                    <div className="hidden overflow-x-auto md:block">
                        <table className="w-full text-left text-[13px]">
                            <thead className="bg-[#f9f9fb] text-[11px] font-semibold text-[#8e8e93] uppercase">
                                <tr>
                                    <th className="px-5 py-2.5">Pengguna</th>
                                    <th className="px-5 py-2.5">Tahap</th>
                                    <th className="px-5 py-2.5">Kendala</th>
                                    <th className="px-5 py-2.5">Prioritas</th>
                                    <th className="px-5 py-2.5">Saran Tindakan</th>
                                    <th className="px-5 py-2.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-black/[0.05]">
                                {priorityCases.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-5 py-8 text-center text-[#8e8e93]">
                                            Tidak ada kasus prioritas saat ini.
                                        </td>
                                    </tr>
                                ) : (
                                    priorityCases.map((item) => (
                                        <tr key={item.id} className="transition-colors hover:bg-[#f2f2f7]/60">
                                            <td className="px-5 py-3.5 font-semibold text-[#1c1c1e]">
                                                {item.masked_id}
                                            </td>
                                            <td className="px-5 py-3.5 text-[#3a3a3c]">{item.stage_label}</td>
                                            <td className="px-5 py-3.5 text-[#3a3a3c]">{item.issue_label}</td>
                                            <td className="px-5 py-3.5">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${priorityStyle(item.risk_tier)}`}
                                                >
                                                    {item.priority_label}
                                                </span>
                                                <span className="ml-2 hidden text-[11px] text-[#8e8e93] xl:inline">
                                                    {item.priority_reason}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 font-medium text-[#1c1c1e]">
                                                {item.next_action_label}
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <Link
                                                    href={`/recovery-cases/${item.id}`}
                                                    className="inline-flex min-h-[32px] items-center rounded-full bg-[#007aff]/10 px-3.5 py-1 text-[12px] font-semibold text-[#007aff] transition-all hover:bg-[#007aff]/20 active:scale-95"
                                                >
                                                    Tangani
                                                </Link>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
