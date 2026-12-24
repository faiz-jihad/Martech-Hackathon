import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, CheckCircle2, Clock, Headphones, Users } from 'lucide-react';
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
    if (tier === 'high') return 'bg-red-50 text-red-700 ring-red-200';
    if (tier === 'medium') return 'bg-amber-50 text-amber-800 ring-amber-200';
    return 'bg-slate-100 text-slate-600 ring-slate-200';
}

export default function Dashboard({ kpis, priorityCases, funnel, byIssue, byPriority, trend }: DashboardProps) {
    const maxFunnel = Math.max(...funnel.map((f) => f.count), 1);
    const totalPriority = byPriority.reduce((acc, p) => acc + p.count, 0);

    const cards = [
        {
            label: 'Total Pendaftar',
            value: kpis.totalApplicants,
            sub: 'Simulasi',
            icon: Users,
            tone: 'bg-slate-100 text-slate-700',
        },
        {
            label: 'Perlu Perhatian',
            value: kpis.needHelp,
            sub: 'Kasus aktif',
            icon: Clock,
            tone: 'bg-amber-100 text-amber-700',
        },
        {
            label: 'Perlu Petugas',
            value: kpis.needStaff,
            sub: 'Eskalasi CS',
            icon: Headphones,
            tone: 'bg-orange-100 text-orange-700',
        },
        {
            label: 'Onboarding Selesai',
            value: kpis.completedAfterHelp,
            sub: `${kpis.activatedTotal} akun aktif`,
            icon: CheckCircle2,
            tone: 'bg-emerald-100 text-emerald-700',
        },
    ];

    return (
        <AppLayout
            title="Ringkasan"
            subtitle="Executive Overview — kondisi pendaftaran & prioritas aksi"
            actions={
                <Link
                    href="/recovery-cases"
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                >
                    Lihat Kasus Recovery
                </Link>
            }
        >
            <Head title="Ringkasan — TEMAN DAFTAR" />

            {/* Row 1: 4 KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-xs font-medium text-slate-500">{card.label}</p>
                                    <p className="mt-1.5 text-3xl font-semibold tracking-tight text-slate-900">
                                        {card.value}
                                    </p>
                                    <p className="mt-1 text-[11px] text-slate-400">{card.sub}</p>
                                </div>
                                <div className={`rounded-lg p-2.5 ${card.tone}`}>
                                    <Icon className="h-5 w-5" />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Row 2: Funnel & Recovery Trend */}
            <div className="mt-5 grid gap-5 lg:grid-cols-12">
                <section
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6"
                    aria-label="Funnel Onboarding"
                >
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-slate-900">Funnel Onboarding</h2>
                        <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            SIMULATION
                        </span>
                    </div>
                    <div className="mt-4 space-y-2.5">
                        {funnel.map((step, idx) => {
                            const widthPct =
                                step.count > 0 ? Math.max(8, Math.round((step.count / maxFunnel) * 100)) : 0;
                            const isActivated = idx === funnel.length - 1;
                            const isCompleted = idx === funnel.length - 2;
                            return (
                                <div key={step.label} className="grid grid-cols-12 items-center gap-2 text-xs">
                                    <span className="col-span-5 truncate font-medium text-slate-700">{step.label}</span>
                                    <div className="col-span-5 h-5 overflow-hidden rounded-md bg-slate-100">
                                        <div
                                            className={`h-full rounded-md transition-all ${
                                                isActivated
                                                    ? 'bg-emerald-600'
                                                    : isCompleted
                                                      ? 'bg-blue-600'
                                                      : 'bg-red-600/85'
                                            }`}
                                            style={{ width: `${widthPct}%` }}
                                        />
                                    </div>
                                    <span className="col-span-2 text-right font-semibold text-slate-900">
                                        {step.count}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <section
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6"
                    aria-label="Tren Recovery"
                >
                    <h2 className="text-sm font-semibold text-slate-900">Tren Recovery</h2>
                    <div className="mt-3 h-48">
                        {trend.length === 0 ? (
                            <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                Belum ada data tren harian.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={trend}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                                    <Tooltip />
                                    <Line
                                        type="monotone"
                                        dataKey="opened"
                                        name="Kasus Baru"
                                        stroke="#dc2626"
                                        strokeWidth={2}
                                        dot={{ r: 3 }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="resolved"
                                        name="Selesai"
                                        stroke="#16a34a"
                                        strokeWidth={2}
                                        dot={{ r: 3 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </section>
            </div>

            {/* Row 3: Top Issues Bar (Drill-down) & Priority Donut */}
            <div className="mt-5 grid gap-5 lg:grid-cols-12">
                <section
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7"
                    aria-label="Kendala Paling Sering"
                >
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-slate-900">Kendala Terbanyak</h2>
                        <span className="text-[11px] text-slate-400">Klik bar untuk filter kasus</span>
                    </div>
                    <div className="mt-3 h-48">
                        {byIssue.length === 0 ? (
                            <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                Belum ada data kendala.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={byIssue} layout="vertical" margin={{ left: 16 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis
                                        type="number"
                                        allowDecimals={false}
                                        tick={{ fontSize: 10, fill: '#64748b' }}
                                    />
                                    <YAxis
                                        type="category"
                                        dataKey="label"
                                        width={110}
                                        tick={{ fontSize: 11, fill: '#334155' }}
                                    />
                                    <Tooltip />
                                    <Bar
                                        dataKey="count"
                                        name="Kasus"
                                        fill="#dc2626"
                                        radius={[0, 6, 6, 0]}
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

                <section
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5"
                    aria-label="Distribusi Prioritas"
                >
                    <h2 className="text-sm font-semibold text-slate-900">Distribusi Prioritas</h2>
                    <div className="mt-2 grid grid-cols-12 items-center gap-2">
                        <div className="col-span-7 h-44">
                            {totalPriority === 0 ? (
                                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                    Kosong
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={byPriority}
                                            dataKey="count"
                                            nameKey="label"
                                            innerRadius={42}
                                            outerRadius={66}
                                            paddingAngle={3}
                                        >
                                            {byPriority.map((p) => (
                                                <Cell key={p.label} fill={p.color} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                        <ul className="col-span-5 space-y-2 text-xs">
                            {byPriority.map((p) => (
                                <li key={p.label} className="flex items-center justify-between">
                                    <span className="flex items-center gap-1.5 text-slate-700">
                                        <span
                                            className="h-2.5 w-2.5 rounded-full"
                                            style={{ backgroundColor: p.color }}
                                        />
                                        {p.label}
                                    </span>
                                    <span className="font-semibold text-slate-900">{p.count}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            </div>

            {/* Row 4: Compact Action Queue */}
            <section className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                    <h2 className="text-sm font-semibold text-slate-900">Antrean Prioritas Penanganan</h2>
                    <Link
                        href="/recovery-cases"
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                    >
                        Semua Kasus
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>
                <div className="divide-y divide-slate-100 md:hidden">
                    {priorityCases.map((item) => (
                        <div key={item.id} className="p-4 text-xs">
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-900">{item.masked_id}</span>
                                <span
                                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${priorityStyle(item.risk_tier)}`}
                                >
                                    {item.priority_label}
                                </span>
                            </div>
                            <p className="mt-1 text-slate-600">
                                {item.stage_label} · {item.issue_label}
                            </p>
                            <p className="mt-1 text-slate-500">{item.next_action_label}</p>
                            <Link
                                href={`/recovery-cases/${item.id}`}
                                className="mt-2 inline-block font-medium text-red-600"
                            >
                                Tangani →
                            </Link>
                        </div>
                    ))}
                </div>
                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 font-medium text-slate-500">
                            <tr>
                                <th className="px-5 py-2.5">ID Pengguna</th>
                                <th className="px-5 py-2.5">Tahap</th>
                                <th className="px-5 py-2.5">Kendala</th>
                                <th className="px-5 py-2.5">Prioritas</th>
                                <th className="px-5 py-2.5">Saran Tindakan</th>
                                <th className="px-5 py-2.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {priorityCases.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                                        Tidak ada kasus prioritas saat ini.
                                    </td>
                                </tr>
                            ) : (
                                priorityCases.map((item) => (
                                    <tr key={item.id} className="hover:bg-slate-50/70">
                                        <td className="px-5 py-3 font-medium text-slate-900">{item.masked_id}</td>
                                        <td className="px-5 py-3 text-slate-600">{item.stage_label}</td>
                                        <td className="px-5 py-3 text-slate-600">{item.issue_label}</td>
                                        <td className="px-5 py-3">
                                            <span
                                                className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${priorityStyle(item.risk_tier)}`}
                                            >
                                                {item.priority_label}
                                            </span>
                                            <span className="ml-2 hidden text-[11px] text-slate-400 xl:inline">
                                                {item.priority_reason}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 font-medium text-slate-800">
                                            {item.next_action_label}
                                        </td>
                                        <td className="px-5 py-3 text-right">
                                            <Link
                                                href={`/recovery-cases/${item.id}`}
                                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:border-red-300 hover:text-red-700"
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
        </AppLayout>
    );
}
