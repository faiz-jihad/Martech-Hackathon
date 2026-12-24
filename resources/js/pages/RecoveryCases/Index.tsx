import { Head, Link, router } from '@inertiajs/react';
import { LayoutGrid, List } from 'lucide-react';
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

interface ActionCenterCase {
    id: number;
    applicant_id: number;
    masked_id: string;
    stage_label: string;
    issue_category: string;
    issue_label: string;
    priority_label: string;
    priority_reason: string;
    risk_tier: string;
    recovery_status: string;
    kanban_status: string;
    status_label: string;
    prev_help_summary: string;
    next_action_label: string;
    updated_at: string;
}

interface RecoveryCasesIndexProps {
    cases: ActionCenterCase[];
    statusDistribution: Array<{ status: string; count: number; color: string }>;
    issueDistribution: Array<{ category: string; label: string; count: number }>;
    filters: { status?: string; category?: string };
}

const KANBAN_COLS = ['New', 'Monitoring', 'Responded', 'Resumed', 'Escalated', 'Completed', 'Opted Out'];

function priorityStyle(tier: string) {
    if (tier === 'high') return 'bg-red-50 text-red-700 ring-red-200';
    if (tier === 'medium') return 'bg-amber-50 text-amber-800 ring-amber-200';
    return 'bg-slate-100 text-slate-600 ring-slate-200';
}

export default function RecoveryCasesIndex({
    cases,
    statusDistribution,
    issueDistribution,
    filters,
}: RecoveryCasesIndexProps) {
    const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
    const totalStatus = statusDistribution.reduce((a, s) => a + s.count, 0);

    function applyFilter(status: string, category: string) {
        router.get('/recovery-cases', { status, category }, { preserveState: true, replace: true });
    }

    return (
        <AppLayout
            title="Kasus Recovery"
            subtitle="Operational Intelligence — Kanban status, distribusi kendala & prioritas"
            actions={
                <div className="flex rounded-lg border border-slate-300 bg-white p-0.5">
                    <button
                        type="button"
                        onClick={() => setViewMode('kanban')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                            viewMode === 'kanban' ? 'bg-slate-900 text-white' : 'text-slate-600'
                        }`}
                    >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        Kanban
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('table')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                            viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-600'
                        }`}
                    >
                        <List className="h-3.5 w-3.5" />
                        Tabel
                    </button>
                </div>
            }
        >
            <Head title="Kasus Recovery — TEMAN DAFTAR" />

            {/* Top visual insights: Status Donut & Issue Bar */}
            <div className="mb-5 grid gap-5 lg:grid-cols-12">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">Distribusi Status</h2>
                    <div className="mt-2 grid grid-cols-12 items-center gap-2">
                        <div className="col-span-6 h-40">
                            {totalStatus === 0 ? (
                                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                    Kosong
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={statusDistribution.filter((s) => s.count > 0)}
                                            dataKey="count"
                                            nameKey="status"
                                            innerRadius={38}
                                            outerRadius={60}
                                            paddingAngle={2}
                                        >
                                            {statusDistribution
                                                .filter((s) => s.count > 0)
                                                .map((s) => (
                                                    <Cell key={s.status} fill={s.color} />
                                                ))}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                        <ul className="col-span-6 space-y-1 text-[11px]">
                            {statusDistribution.map((s) => (
                                <li key={s.status} className="flex items-center justify-between">
                                    <span className="flex items-center gap-1.5 text-slate-600">
                                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                                        {s.status}
                                    </span>
                                    <span className="font-semibold text-slate-900">{s.count}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-sm font-semibold text-slate-900">Jenis Kendala</h2>
                        <div className="flex gap-2">
                            <select
                                value={filters.category ?? ''}
                                onChange={(e) => applyFilter(filters.status ?? '', e.target.value)}
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs outline-none"
                            >
                                <option value="">Semua Kendala</option>
                                <option value="ekyc">Verifikasi Wajah</option>
                                <option value="document">Unggah KTP</option>
                                <option value="risk_profile">Profil Risiko</option>
                                <option value="npwp">NPWP</option>
                            </select>
                            <select
                                value={filters.status ?? ''}
                                onChange={(e) => applyFilter(e.target.value, filters.category ?? '')}
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs outline-none"
                            >
                                <option value="">Semua Status</option>
                                <option value="human_handoff">Perlu Petugas</option>
                                <option value="ai_assistance">Sedang Dibantu</option>
                                <option value="resolved">Selesai</option>
                            </select>
                        </div>
                    </div>
                    <div className="mt-2 h-40">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={issueDistribution} layout="vertical" margin={{ left: 10 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                                <YAxis
                                    type="category"
                                    dataKey="label"
                                    width={105}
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
                                        if (cat) applyFilter(filters.status ?? '', cat);
                                    }}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {viewMode === 'kanban' ? (
                <div className="flex gap-3 overflow-x-auto pb-3">
                    {KANBAN_COLS.map((col) => {
                        const colCases = cases.filter((c) => c.kanban_status === col);
                        return (
                            <div
                                key={col}
                                className="w-60 shrink-0 rounded-xl border border-slate-200 bg-slate-100/70 p-3"
                            >
                                <div className="mb-2.5 flex items-center justify-between">
                                    <h3 className="text-xs font-semibold text-slate-800">{col}</h3>
                                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                        {colCases.length}
                                    </span>
                                </div>
                                <div className="space-y-2.5">
                                    {colCases.length === 0 ? (
                                        <p className="rounded-lg border border-dashed border-slate-300 px-2 py-4 text-center text-[11px] text-slate-400">
                                            Kosong
                                        </p>
                                    ) : (
                                        colCases.map((rc) => (
                                            <Link
                                                key={rc.id}
                                                href={`/recovery-cases/${rc.id}`}
                                                className="block rounded-lg border border-slate-200 bg-white p-3 shadow-xs transition-colors hover:border-red-300"
                                            >
                                                <div className="flex items-center justify-between gap-1">
                                                    <span className="truncate text-xs font-semibold text-slate-900">
                                                        {rc.masked_id}
                                                    </span>
                                                    <span
                                                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset ${priorityStyle(rc.risk_tier)}`}
                                                    >
                                                        {rc.priority_label}
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-[11px] font-medium text-slate-700">
                                                    {rc.stage_label} · {rc.issue_label}
                                                </p>
                                                <p className="mt-1 line-clamp-2 text-[10px] text-slate-500">
                                                    {rc.next_action_label}
                                                </p>
                                            </Link>
                                        ))
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 font-medium text-slate-500">
                                <tr>
                                    <th className="px-5 py-3">ID Pengguna</th>
                                    <th className="px-5 py-3">Status</th>
                                    <th className="px-5 py-3">Tahap</th>
                                    <th className="px-5 py-3">Kendala</th>
                                    <th className="px-5 py-3">Prioritas</th>
                                    <th className="px-5 py-3">Saran Tindakan</th>
                                    <th className="px-5 py-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {cases.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                                            Tidak ada kasus sesuai filter.
                                        </td>
                                    </tr>
                                ) : (
                                    cases.map((rc) => (
                                        <tr key={rc.id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-3 font-medium text-slate-900">{rc.masked_id}</td>
                                            <td className="px-5 py-3 text-slate-700">{rc.kanban_status}</td>
                                            <td className="px-5 py-3 text-slate-600">{rc.stage_label}</td>
                                            <td className="px-5 py-3 text-slate-600">{rc.issue_label}</td>
                                            <td className="px-5 py-3">
                                                <span
                                                    className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${priorityStyle(rc.risk_tier)}`}
                                                >
                                                    {rc.priority_label}
                                                </span>
                                                <p className="mt-0.5 text-[10px] text-slate-400">
                                                    {rc.priority_reason}
                                                </p>
                                            </td>
                                            <td className="px-5 py-3 text-slate-700">{rc.next_action_label}</td>
                                            <td className="px-5 py-3 text-right">
                                                <Link
                                                    href={`/recovery-cases/${rc.id}`}
                                                    className="rounded-lg border border-slate-300 px-2.5 py-1 font-medium text-slate-700 hover:border-red-300 hover:text-red-700"
                                                >
                                                    Detail
                                                </Link>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
