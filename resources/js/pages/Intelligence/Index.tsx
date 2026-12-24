import { Form, Head, router } from '@inertiajs/react';
import { Brain, Check, Headphones, Lightbulb, MessageSquareWarning, Wallet, X } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import AppLayout from '../../layouts/AppLayout';

interface RootCause {
    tag: string;
    count: number;
    sharePct: number;
    handoffs: number;
    recommendation: string;
}

interface MemoryRow {
    code: string;
    label: string;
    total: number;
    succeeded: number;
    failed: number;
    successRate: number;
}

interface StaffLoad {
    id: number;
    name: string;
    activeCases: number;
    complexityScore: number;
    statusHint: string;
}

interface KnowledgeGapItem {
    id: number;
    topic_key: string;
    sample_question: string;
    category: string;
    occurrences: number;
    status: string;
}

interface IntelligenceProps {
    frictionRootCauses: RootCause[];
    recoveryMemory: MemoryRow[];
    csWorkload: {
        staff: StaffLoad[];
        unassignedUrgent: number;
        note: string;
    };
    communicationEffectiveness: {
        hasClarityRun: boolean;
        evaluatedCount: number;
        avgClarity: number;
        byCategory: Array<{ category: string; count: number; avgScore: number }>;
    };
    costComponents: {
        totalCases: number;
        resolvedCases: number;
        outboundMessages: number;
        totalHandoffs: number;
        experimentAssignments: number;
        pricingStatus: string;
    };
    knowledgeGaps: KnowledgeGapItem[];
}

function formatRupiah(amount: number) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Math.round(amount));
}

export default function IntelligenceIndex({
    frictionRootCauses,
    recoveryMemory,
    csWorkload,
    communicationEffectiveness,
    costComponents,
    knowledgeGaps,
}: IntelligenceProps) {
    // Explicit user-entered unit prices — zero fabricated company pricing!
    const [unitMsgCost, setUnitMsgCost] = useState(0);
    const [unitHandoffCost, setUnitHandoffCost] = useState(0);
    const [reviewingGapId, setReviewingGapId] = useState<number | null>(null);

    const hasPricingInput = unitMsgCost > 0 || unitHandoffCost > 0;
    const estTotalCost = costComponents.outboundMessages * unitMsgCost + costComponents.totalHandoffs * unitHandoffCost;
    const estPerCase = costComponents.totalCases > 0 ? estTotalCost / costComponents.totalCases : 0;

    return (
        <AppLayout
            title="Recovery Intelligence Center"
            subtitle="6 modul intelijen operasional berbasis data aktual & simulasi — khusus administrator"
        >
            <Head title="Intelligence Center — TEMAN DAFTAR" />

            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
                <span>
                    <strong>SIMULATION:</strong> Data analitik berasal dari database lokal. Korelasi observasional{' '}
                    <strong>bukan</strong> akar penyebab yang terbukti kausal.
                </span>
            </div>

            {/* Row 1: Friction Root Cause & Recovery Memory */}
            <div className="grid gap-5 lg:grid-cols-12">
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
                    <div className="flex items-center gap-2">
                        <Brain className="h-4 w-4 text-red-600" />
                        <h2 className="text-sm font-semibold text-slate-900">1. Friction Root Cause</h2>
                    </div>
                    <div className="mt-3 h-52">
                        {frictionRootCauses.length === 0 ? (
                            <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                Belum ada data hambatan.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={frictionRootCauses} layout="vertical" margin={{ left: 16 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis
                                        type="number"
                                        allowDecimals={false}
                                        tick={{ fontSize: 10, fill: '#64748b' }}
                                    />
                                    <YAxis
                                        type="category"
                                        dataKey="tag"
                                        width={125}
                                        tick={{ fontSize: 10, fill: '#334155' }}
                                    />
                                    <Tooltip />
                                    <Bar dataKey="count" name="Kasus" fill="#dc2626" radius={[0, 5, 5, 0]} />
                                    <Bar dataKey="handoffs" name="Eskalasi CS" fill="#ea580c" radius={[0, 5, 5, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                    {frictionRootCauses[0] ? (
                        <p className="mt-2 rounded-lg bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600">
                            <strong>Rekomendasi teratas ({frictionRootCauses[0].tag}):</strong>{' '}
                            {frictionRootCauses[0].recommendation}
                        </p>
                    ) : null}
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
                    <div className="flex items-center gap-2">
                        <Lightbulb className="h-4 w-4 text-amber-600" />
                        <h2 className="text-sm font-semibold text-slate-900">2. Recovery Memory (Anti-Ulang)</h2>
                    </div>
                    <div className="mt-3 h-52">
                        {recoveryMemory.length === 0 ? (
                            <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                Belum ada riwayat intervensi.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={recoveryMemory}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#64748b' }} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                                    <Tooltip />
                                    <Legend wrapperStyle={{ fontSize: 10 }} />
                                    <Bar dataKey="succeeded" name="Berhasil" fill="#16a34a" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="failed" name="Eskalasi/STOP" fill="#dc2626" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </section>
            </div>

            {/* Row 2: CS Workload, Communication Effectiveness & Recovery Cost */}
            <div className="mt-5 grid gap-5 lg:grid-cols-12">
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Headphones className="h-4 w-4 text-orange-600" />
                            <h2 className="text-sm font-semibold text-slate-900">3. Beban Kerja CS</h2>
                        </div>
                        <span className="rounded bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-800">
                            {csWorkload.unassignedUrgent} menunggu
                        </span>
                    </div>
                    <ul className="mt-3 space-y-2 text-xs">
                        {csWorkload.staff.length === 0 ? (
                            <li className="text-slate-400">Belum ada akun CS.</li>
                        ) : (
                            csWorkload.staff.map((s) => (
                                <li key={s.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                                    <div className="flex justify-between font-medium text-slate-900">
                                        <span>{s.name}</span>
                                        <span>{s.activeCases} kasus aktif</span>
                                    </div>
                                    <p className="mt-0.5 text-[10px] text-slate-500">
                                        Skor kompleksitas: {s.complexityScore} · {s.statusHint}
                                    </p>
                                </li>
                            ))
                        )}
                    </ul>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <MessageSquareWarning className="h-4 w-4 text-blue-600" />
                            <h2 className="text-sm font-semibold text-slate-900">4. Efektivitas Komunikasi</h2>
                        </div>
                        <span className="text-xs font-semibold text-blue-700">
                            {communicationEffectiveness.hasClarityRun
                                ? `${communicationEffectiveness.avgClarity}/5`
                                : '—'}
                        </span>
                    </div>
                    <div className="mt-3 h-40">
                        {communicationEffectiveness.byCategory.length === 0 ? (
                            <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                Jalankan evaluasi di /language-clarity.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={communicationEffectiveness.byCategory}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="category" tick={{ fontSize: 10, fill: '#64748b' }} />
                                    <YAxis domain={[0, 5]} tick={{ fontSize: 10, fill: '#64748b' }} />
                                    <Tooltip />
                                    <Bar dataKey="avgScore" name="Skor 1-5" fill="#2563eb" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
                    <div className="flex items-center gap-2">
                        <Wallet className="h-4 w-4 text-emerald-600" />
                        <h2 className="text-sm font-semibold text-slate-900">5. Biaya Recovery (Input Manual)</h2>
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg bg-slate-50 p-2">
                            <p className="text-[10px] text-slate-400">Pesan Keluar</p>
                            <p className="font-semibold text-slate-900">{costComponents.outboundMessages}</p>
                        </div>
                        <div className="rounded-lg bg-slate-50 p-2">
                            <p className="text-[10px] text-slate-400">Eskalasi CS</p>
                            <p className="font-semibold text-slate-900">{costComponents.totalHandoffs}</p>
                        </div>
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
                        <label>
                            <span className="text-slate-500">Tarif/Pesan (Rp)</span>
                            <input
                                type="number"
                                min={0}
                                value={unitMsgCost}
                                onChange={(e) => setUnitMsgCost(Math.max(0, Number(e.target.value) || 0))}
                                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs"
                            />
                        </label>
                        <label>
                            <span className="text-slate-500">Tarif/CS (Rp)</span>
                            <input
                                type="number"
                                min={0}
                                value={unitHandoffCost}
                                onChange={(e) => setUnitHandoffCost(Math.max(0, Number(e.target.value) || 0))}
                                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs"
                            />
                        </label>
                    </div>
                    <p className="mt-2.5 text-xs font-medium text-slate-700">
                        {hasPricingInput
                            ? `Estimasi: ${formatRupiah(estTotalCost)} (${formatRupiah(estPerCase)}/kasus)`
                            : 'Menunggu input tarif aktual (tidak dikarang).'}
                    </p>
                </section>
            </div>

            {/* Row 3: Knowledge Gap Detection & Approval Queue */}
            <section className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                    <div>
                        <h2 className="text-sm font-semibold text-slate-900">
                            6. Knowledge Gap Detection (Wajib Review Admin)
                        </h2>
                        <p className="text-[11px] text-slate-500">
                            Pertanyaan tanpa jawaban di KB resmi dikelompokkan otomatis (nomor sensitif sudah
                            diredaksi).
                        </p>
                    </div>
                </div>
                <div className="divide-y divide-slate-100">
                    {knowledgeGaps.length === 0 ? (
                        <p className="px-5 py-8 text-center text-xs text-slate-400">
                            Belum ada pertanyaan yang belum terjawab tercatat.
                        </p>
                    ) : (
                        knowledgeGaps.map((gap) => (
                            <div key={gap.id} className="p-4 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <span className="font-semibold text-slate-900">{gap.sample_question}</span>
                                        <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                                            {gap.category} · {gap.occurrences}x muncul
                                        </span>
                                    </div>
                                    {gap.status === 'pending_review' ? (
                                        <div className="flex gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setReviewingGapId(reviewingGapId === gap.id ? null : gap.id)
                                                }
                                                className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                                            >
                                                <Check className="h-3 w-3" />
                                                Review &amp; Setujui
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => router.post(`/knowledge-gaps/${gap.id}/dismiss`)}
                                                className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50"
                                            >
                                                <X className="h-3 w-3" />
                                                Abaikan
                                            </button>
                                        </div>
                                    ) : (
                                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                            {gap.status}
                                        </span>
                                    )}
                                </div>

                                {reviewingGapId === gap.id ? (
                                    <Form
                                        action={`/knowledge-gaps/${gap.id}/approve`}
                                        method="post"
                                        onSuccess={() => setReviewingGapId(null)}
                                        className="mt-3 space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3"
                                    >
                                        {({ processing }) => (
                                            <>
                                                <input
                                                    type="text"
                                                    name="title"
                                                    required
                                                    placeholder="Judul artikel KB resmi..."
                                                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                                                />
                                                <textarea
                                                    name="content"
                                                    rows={3}
                                                    required
                                                    placeholder="Isi panduan resmi yang sudah diverifikasi..."
                                                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                                                />
                                                <button
                                                    type="submit"
                                                    disabled={processing}
                                                    className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                                >
                                                    Terbitkan ke Knowledge Base Approved
                                                </button>
                                            </>
                                        )}
                                    </Form>
                                ) : null}
                            </div>
                        ))
                    )}
                </div>
            </section>
        </AppLayout>
    );
}
