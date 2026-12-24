import { Head, Link, router } from '@inertiajs/react';
import { ChevronRight, LayoutGrid, List, SlidersHorizontal } from 'lucide-react';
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

const KANBAN_META: Record<string, { label: string; dot: string; ring: string }> = {
    New: { label: 'Baru', dot: '#ff9500', ring: 'bg-[#ff9500]/12 text-[#9a5700]' },
    Monitoring: { label: 'Dipantau', dot: '#8e8e93', ring: 'bg-[#8e8e93]/14 text-[#48484a]' },
    Responded: { label: 'Dibalas', dot: '#007aff', ring: 'bg-[#007aff]/12 text-[#0051a8]' },
    Resumed: { label: 'Lanjut', dot: '#5856d6', ring: 'bg-[#5856d6]/12 text-[#423fc4]' },
    Escalated: { label: 'Eskalasi CS', dot: '#ff3b30', ring: 'bg-[#ff3b30]/12 text-[#d70015]' },
    Completed: { label: 'Selesai', dot: '#34c759', ring: 'bg-[#34c759]/14 text-[#1b6e2e]' },
    'Opted Out': { label: 'STOP', dot: '#1c1c1e', ring: 'bg-black/10 text-[#1c1c1e]' },
};

const KANBAN_COLS = Object.keys(KANBAN_META);

const IOS_TOOLTIP_STYLE = {
    borderRadius: 14,
    border: '1px solid rgba(60, 60, 67, 0.1)',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
    fontSize: 12,
};

function priorityBadge(tier: string) {
    if (tier === 'high') return 'bg-[#ff3b30]/10 text-[#d70015]';
    if (tier === 'medium') return 'bg-[#ff9500]/15 text-[#9a5700]';
    return 'bg-[#8e8e93]/14 text-[#48484a]';
}

export default function RecoveryCasesIndex({
    cases,
    statusDistribution,
    issueDistribution,
    filters,
}: RecoveryCasesIndexProps) {
    const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
    const totalCases = cases.length;
    const escalatedCount = cases.filter((c) => c.kanban_status === 'Escalated').length;
    const completedCount = cases.filter((c) => c.kanban_status === 'Completed').length;
    const activeCount = totalCases - completedCount;

    const totalStatus = statusDistribution.reduce((a, s) => a + s.count, 0);
    const activePct = totalCases > 0 ? Math.round((activeCount / totalCases) * 100) : 0;
    const escalatedPct = totalCases > 0 ? Math.round((escalatedCount / totalCases) * 100) : 0;
    const completedPct = totalCases > 0 ? Math.round((completedCount / totalCases) * 100) : 0;

    function applyFilter(status: string, category: string) {
        router.get('/recovery-cases', { status, category }, { preserveState: true, replace: true });
    }

    const mappedStatus = statusDistribution.map((s) => ({
        ...s,
        displayColor: KANBAN_META[s.status]?.dot ?? s.color,
        displayLabel: KANBAN_META[s.status]?.label ?? s.status,
    }));

    return (
        <AppLayout
            title="Kasus Recovery"
            subtitle="Papan operasional & distribusi kendala"
            actions={
                <div className="flex rounded-full bg-black/[0.06] p-1" role="group" aria-label="Mode tampilan">
                    <button
                        type="button"
                        onClick={() => setViewMode('kanban')}
                        className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3.5 py-1 text-[12px] font-semibold transition-all ${
                            viewMode === 'kanban'
                                ? 'bg-white text-[#1c1c1e] shadow-xs'
                                : 'text-[#636366] hover:text-[#1c1c1e]'
                        }`}
                    >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        Kanban
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('table')}
                        className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3.5 py-1 text-[12px] font-semibold transition-all ${
                            viewMode === 'table'
                                ? 'bg-white text-[#1c1c1e] shadow-xs'
                                : 'text-[#636366] hover:text-[#1c1c1e]'
                        }`}
                    >
                        <List className="h-3.5 w-3.5" />
                        Tabel
                    </button>
                </div>
            }
        >
            <Head title="Kasus Recovery — TEMAN DAFTAR" />

            {/* Top iOS Bento Summary Row */}
            <div className="mb-5 grid gap-4 lg:grid-cols-12">
                {/* Dark Hero Tile */}
                <section className="flex flex-col justify-between rounded-[22px] bg-[#1c1c1e] p-5 text-white shadow-sm lg:col-span-3">
                    <div>
                        <p className="text-[11px] font-medium text-white/65">Total Kasus Aktif</p>
                        <p className="tabular-nums mt-2 text-[40px] leading-none font-bold tracking-[-0.03em]">
                            {activeCount}
                        </p>
                        <p className="tabular-nums mt-1.5 text-[11px] text-white/60">
                            dari {totalCases} total kasus tercatat
                        </p>
                    </div>
                    <div className="mt-5">
                        <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/15">
                            <div className="bg-[#ff3b30]" style={{ width: `${escalatedPct}%` }} />
                            <div
                                className="bg-[#007aff]"
                                style={{ width: `${Math.max(0, activePct - escalatedPct)}%` }}
                            />
                            <div className="bg-[#30d158]" style={{ width: `${completedPct}%` }} />
                        </div>
                        <div className="mt-2.5 flex justify-between text-[10px] font-medium text-white/70">
                            <span className="tabular-nums text-[#ff6961]">{escalatedCount} Eskalasi</span>
                            <span className="tabular-nums text-[#30d158]">{completedCount} Selesai</span>
                        </div>
                    </div>
                </section>

                {/* Status Donut Bento Tile */}
                <section className="ios-card p-5 lg:col-span-4">
                    <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">Distribusi Status</h2>
                    <div className="mt-2 grid grid-cols-12 items-center gap-2">
                        <div className="col-span-6 h-36">
                            {totalStatus === 0 ? (
                                <div className="flex h-full items-center justify-center text-[12px] text-[#8e8e93]">
                                    Kosong
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={mappedStatus.filter((s) => s.count > 0)}
                                            dataKey="count"
                                            nameKey="displayLabel"
                                            innerRadius={36}
                                            outerRadius={56}
                                            paddingAngle={3}
                                        >
                                            {mappedStatus
                                                .filter((s) => s.count > 0)
                                                .map((s) => (
                                                    <Cell key={s.status} fill={s.displayColor} />
                                                ))}
                                        </Pie>
                                        <Tooltip contentStyle={IOS_TOOLTIP_STYLE} />
                                    </PieChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                        <ul className="col-span-6 space-y-1 text-[11px]">
                            {mappedStatus.map((s) => (
                                <li key={s.status} className="flex items-center justify-between">
                                    <span className="flex items-center gap-1.5 text-[#3a3a3c]">
                                        <span
                                            className="h-2 w-2 rounded-full"
                                            style={{ backgroundColor: s.displayColor }}
                                        />
                                        {s.displayLabel}
                                    </span>
                                    <span className="tabular-nums font-semibold text-[#1c1c1e]">{s.count}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                {/* Issue Horizontal Bar Drill-Down */}
                <section className="ios-card p-5 lg:col-span-5">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">Jenis Kendala</h2>
                        <span className="text-[10px] text-[#8e8e93]">Ketuk bar untuk filter</span>
                    </div>
                    <div className="mt-2 h-36">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={issueDistribution} layout="vertical" margin={{ left: 6 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(60,60,67,0.08)" />
                                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#8e8e93' }} />
                                <YAxis
                                    type="category"
                                    dataKey="label"
                                    width={100}
                                    tick={{ fontSize: 11, fill: '#3a3a3c' }}
                                />
                                <Tooltip contentStyle={IOS_TOOLTIP_STYLE} />
                                <Bar
                                    dataKey="count"
                                    name="Kasus"
                                    fill="#ff3b30"
                                    radius={[0, 8, 8, 0]}
                                    cursor="pointer"
                                    onClick={(entry) => {
                                        const cat = (entry?.payload as { category?: string } | undefined)?.category;
                                        if (cat) applyFilter(filters.status ?? '', cat);
                                    }}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </section>
            </div>

            {/* Sleek iOS Filter Bar */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                    {[
                        { val: '', label: 'Semua' },
                        { val: 'human_handoff', label: 'Perlu Petugas' },
                        { val: 'ai_assistance', label: 'Sedang Dibantu' },
                        { val: 'resolved', label: 'Selesai' },
                    ].map((chip) => {
                        const active = (filters.status ?? '') === chip.val;
                        return (
                            <button
                                key={chip.val || 'all'}
                                type="button"
                                onClick={() => applyFilter(chip.val, filters.category ?? '')}
                                className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all active:scale-95 ${
                                    active
                                        ? 'bg-[#1c1c1e] text-white shadow-xs'
                                        : 'bg-white text-[#3a3a3c] ring-1 ring-black/[0.06] hover:bg-[#f9f9fb]'
                                }`}
                            >
                                {chip.label}
                            </button>
                        );
                    })}
                </div>

                <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#8e8e93]" />
                    <select
                        value={filters.category ?? ''}
                        onChange={(e) => applyFilter(filters.status ?? '', e.target.value)}
                        className="rounded-full border border-black/[0.08] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#1c1c1e] outline-none focus:border-[#007aff]"
                        aria-label="Filter jenis kendala"
                    >
                        <option value="">Semua Kendala</option>
                        <option value="ekyc">Verifikasi Wajah</option>
                        <option value="document">Unggah KTP</option>
                        <option value="risk_profile">Profil Risiko</option>
                        <option value="npwp">NPWP</option>
                        <option value="registration">Registrasi</option>
                    </select>
                    {filters.status || filters.category ? (
                        <button
                            type="button"
                            onClick={() => applyFilter('', '')}
                            className="text-[12px] font-medium text-[#007aff] hover:opacity-75"
                        >
                            Reset
                        </button>
                    ) : null}
                </div>
            </div>

            {viewMode === 'kanban' ? (
                <div className="flex gap-3.5 overflow-x-auto pb-4">
                    {KANBAN_COLS.map((col) => {
                        const meta = KANBAN_META[col];
                        const colCases = cases.filter((c) => c.kanban_status === col);
                        return (
                            <div
                                key={col}
                                className="w-[264px] shrink-0 rounded-[20px] bg-black/[0.035] p-3 ring-1 ring-black/[0.04]"
                            >
                                <div className="mb-3 flex items-center justify-between px-1">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="h-2.5 w-2.5 rounded-full"
                                            style={{ backgroundColor: meta.dot }}
                                        />
                                        <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-[#1c1c1e]">
                                            {meta.label}
                                        </h3>
                                    </div>
                                    <span className="tabular-nums rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#3a3a3c] shadow-xs">
                                        {colCases.length}
                                    </span>
                                </div>

                                <div className="space-y-2.5">
                                    {colCases.length === 0 ? (
                                        <div className="rounded-[14px] border border-dashed border-black/[0.1] px-3 py-6 text-center text-[11px] text-[#8e8e93]">
                                            Belum ada kasus
                                        </div>
                                    ) : (
                                        colCases.map((rc) => (
                                            <Link
                                                key={rc.id}
                                                href={`/recovery-cases/${rc.id}`}
                                                className="group block rounded-[16px] border border-black/[0.06] bg-white p-3.5 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="truncate text-[13px] font-semibold text-[#1c1c1e]">
                                                        {rc.masked_id}
                                                    </span>
                                                    <span
                                                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${priorityBadge(rc.risk_tier)}`}
                                                    >
                                                        {rc.priority_label}
                                                    </span>
                                                </div>
                                                <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-medium">
                                                    <span className="rounded-full bg-[#f2f2f7] px-2 py-0.5 text-[#3a3a3c]">
                                                        {rc.stage_label}
                                                    </span>
                                                    <span className="rounded-full bg-[#007aff]/8 px-2 py-0.5 text-[#0051a8]">
                                                        {rc.issue_label}
                                                    </span>
                                                </div>
                                                <p className="mt-2.5 line-clamp-2 text-[11px] leading-relaxed text-[#636366]">
                                                    {rc.next_action_label}
                                                </p>
                                                <div className="mt-2.5 flex items-center justify-between border-t border-black/[0.05] pt-2 text-[10px] text-[#8e8e93]">
                                                    <span className="truncate">{rc.prev_help_summary}</span>
                                                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#c7c7cc] transition-transform group-hover:translate-x-0.5 group-hover:text-[#007aff]" />
                                                </div>
                                            </Link>
                                        ))
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="ios-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-[13px]">
                            <thead className="bg-[#f9f9fb] text-[11px] font-semibold text-[#8e8e93] uppercase">
                                <tr>
                                    <th className="px-5 py-3">Pengguna</th>
                                    <th className="px-5 py-3">Status</th>
                                    <th className="px-5 py-3">Tahap</th>
                                    <th className="px-5 py-3">Kendala</th>
                                    <th className="px-5 py-3">Prioritas</th>
                                    <th className="px-5 py-3">Saran Tindakan</th>
                                    <th className="px-5 py-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-black/[0.05]">
                                {cases.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-5 py-10 text-center text-[#8e8e93]">
                                            Tidak ada kasus sesuai filter.
                                        </td>
                                    </tr>
                                ) : (
                                    cases.map((rc) => {
                                        const meta = KANBAN_META[rc.kanban_status] ?? KANBAN_META.New;
                                        return (
                                            <tr key={rc.id} className="transition-colors hover:bg-[#f2f2f7]/60">
                                                <td className="px-5 py-3.5 font-semibold text-[#1c1c1e]">
                                                    {rc.masked_id}
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.ring}`}
                                                    >
                                                        <span
                                                            className="h-1.5 w-1.5 rounded-full"
                                                            style={{ backgroundColor: meta.dot }}
                                                        />
                                                        {meta.label}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 text-[#3a3a3c]">{rc.stage_label}</td>
                                                <td className="px-5 py-3.5 text-[#3a3a3c]">{rc.issue_label}</td>
                                                <td className="px-5 py-3.5">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${priorityBadge(rc.risk_tier)}`}
                                                    >
                                                        {rc.priority_label}
                                                    </span>
                                                    <p className="mt-0.5 text-[10px] text-[#8e8e93]">
                                                        {rc.priority_reason}
                                                    </p>
                                                </td>
                                                <td className="px-5 py-3.5 font-medium text-[#1c1c1e]">
                                                    {rc.next_action_label}
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <Link
                                                        href={`/recovery-cases/${rc.id}`}
                                                        className="inline-flex min-h-[32px] items-center rounded-full bg-[#007aff]/10 px-3.5 py-1 text-[12px] font-semibold text-[#007aff] hover:bg-[#007aff]/20"
                                                    >
                                                        Detail
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
