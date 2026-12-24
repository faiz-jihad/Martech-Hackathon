import { Form, Head, router } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, Play, Sparkles, UserCheck } from 'lucide-react';
import { useState } from 'react';
import AppLayout from '../../layouts/AppLayout';

interface ClarityRun {
    id: number;
    run_label: string;
    ai_mode: string;
    total_questions: number;
    avg_readability: number;
    avg_clarity: number;
    avg_naturalness: number;
    avg_actionability: number;
    avg_factual: number;
    compliance_pass_count: number;
    compliance_fail_count: number;
    created_at: string;
}

interface ClarityResult {
    id: number;
    question_code: string;
    category: string;
    question: string;
    original_response: string;
    suggested_simpler_response: string;
    knowledge_reference: string | null;
    detected_jargon: string[];
    long_sentences: number;
    has_next_step: boolean;
    tone_consistent: boolean;
    readability_score: number;
    clarity_score: number;
    naturalness_score: number;
    actionability_score: number;
    factual_score: number;
    compliance_status: 'PASS' | 'FAIL';
    compliance_notes: string | null;
    human_reviewer: string | null;
    human_readability: number | null;
    human_clarity: number | null;
    human_naturalness: number | null;
    human_actionability: number | null;
    human_factual: number | null;
    human_compliance: string | null;
    human_notes: string | null;
}

interface LanguageClarityProps {
    runs: ClarityRun[];
    selectedRun: ClarityRun | null;
    results: ClarityResult[];
    humanReviewedCount: number;
    filters: { run_id: number | null; category: string };
}

const CATEGORY_LABELS: Record<string, string> = {
    '': 'Semua Kategori (30)',
    ekyc: 'e-KYC',
    risk_profile: 'Profil Risiko',
    npwp: 'NPWP',
    registration_status: 'Status Pendaftaran',
    app_issue: 'Kendala Aplikasi',
    human_handoff: 'Bantuan Petugas',
};

export default function LanguageClarityIndex({
    runs,
    selectedRun,
    results,
    humanReviewedCount,
    filters,
}: LanguageClarityProps) {
    const [reviewOpenId, setReviewOpenId] = useState<number | null>(null);

    function applyFilters(nextRunId: number | null, nextCategory: string) {
        router.get(
            '/language-clarity',
            {
                run_id: nextRunId ?? undefined,
                category: nextCategory || undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    return (
        <AppLayout
            title="Language Clarity Testing"
            subtitle="Evaluasi keterbacaan, kesederhanaan bahasa Indonesia, sumber KB, dan kepatuhan respons AI + tinjauan manual manusia"
            actions={
                <div className="flex flex-wrap gap-2">
                    <Form action="/language-clarity/runs" method="post">
                        {({ processing }) => (
                            <>
                                <input type="hidden" name="use_gemini" value="false" />
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                                >
                                    <Play className="h-4 w-4" />
                                    {processing ? 'Menjalankan...' : 'Run 30 Test (RAG KB)'}
                                </button>
                            </>
                        )}
                    </Form>
                    <Form action="/language-clarity/runs" method="post">
                        {({ processing }) => (
                            <>
                                <input type="hidden" name="use_gemini" value="true" />
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                                >
                                    <Sparkles className="h-4 w-4" />
                                    {processing ? 'Menjalankan...' : 'Run 30 Test (Gemini+RAG)'}
                                </button>
                            </>
                        )}
                    </Form>
                </div>
            }
        >
            <Head title="Language Clarity Testing — TEMAN DAFTAR" />

            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                <strong>Aturan Evaluasi:</strong> Skor otomatis tinggi pada <em>Readability</em> <strong>tidak</strong>{' '}
                otomatis membuat sistem lulus. Evaluasi akhir wajib menggabungkan kepatuhan (<em>Compliance</em>),
                akurasi sumber resmi KB, dan <strong>penilaian manual oleh penguji manusia</strong>.
            </div>

            {selectedRun ? (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                            <p className="text-xs font-medium text-slate-500">Readability / Clarity</p>
                            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900">
                                {selectedRun.avg_readability.toFixed(2)} / {selectedRun.avg_clarity.toFixed(2)}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">Skala 1–5 (mode: {selectedRun.ai_mode})</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                            <p className="text-xs font-medium text-slate-500">Natural / Action / Factual</p>
                            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900">
                                {selectedRun.avg_naturalness.toFixed(1)} · {selectedRun.avg_actionability.toFixed(1)} ·{' '}
                                {selectedRun.avg_factual.toFixed(1)}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">Rata-rata otomatis</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                            <p className="text-xs font-medium text-slate-500">Compliance Gate</p>
                            <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700">
                                {selectedRun.compliance_pass_count} / {selectedRun.total_questions} PASS
                            </p>
                            <p className="mt-1 text-xs text-red-600">{selectedRun.compliance_fail_count} FAIL</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                            <p className="text-xs font-medium text-slate-500">Tinjauan Manual Manusia</p>
                            <p className="mt-1.5 font-mono text-2xl font-semibold text-indigo-700">
                                {humanReviewedCount} / {results.length}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">Item telah dinilai penguji</p>
                        </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                        <div>
                            <label className="mr-2 text-xs font-medium text-slate-600">Test History:</label>
                            <select
                                value={selectedRun.id}
                                onChange={(e) => applyFilters(Number(e.target.value), filters.category)}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                            >
                                {runs.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        #{r.id} — {r.run_label} ({r.ai_mode})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="mr-2 text-xs font-medium text-slate-600">Kategori:</label>
                            <select
                                value={filters.category}
                                onChange={(e) => applyFilters(selectedRun.id, e.target.value)}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                            >
                                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                                    <option key={k} value={k}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="mt-5 space-y-4">
                        {results.map((item) => (
                            <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                                                {item.question_code}
                                            </span>
                                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                                {CATEGORY_LABELS[item.category] ?? item.category}
                                            </span>
                                            {item.compliance_status === 'PASS' ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                    Compliance PASS
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                                                    <AlertTriangle className="h-3.5 w-3.5" />
                                                    Compliance FAIL
                                                </span>
                                            )}
                                            {item.human_reviewer ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200">
                                                    <UserCheck className="h-3.5 w-3.5" />
                                                    Reviewed: {item.human_reviewer}
                                                </span>
                                            ) : null}
                                        </div>
                                        <p className="mt-2 text-sm font-semibold text-slate-900">{item.question}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setReviewOpenId(reviewOpenId === item.id ? null : item.id)}
                                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                                    >
                                        {reviewOpenId === item.id ? 'Tutup Evaluasi' : 'Evaluasi Manual'}
                                    </button>
                                </div>

                                <div className="mt-3 grid gap-4 md:grid-cols-2">
                                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                                        <p className="text-[11px] font-semibold uppercase text-slate-500">
                                            Original AI Response
                                        </p>
                                        <p className="mt-1.5 whitespace-pre-line text-sm text-slate-800">
                                            {item.original_response}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5">
                                        <p className="text-[11px] font-semibold uppercase text-emerald-700">
                                            Suggested Simpler Response
                                        </p>
                                        <p className="mt-1.5 whitespace-pre-line text-sm text-slate-800">
                                            {item.suggested_simpler_response}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                                    <span>
                                        Skor Auto: R=<strong>{item.readability_score}</strong> · C=
                                        <strong>{item.clarity_score}</strong> · N=
                                        <strong>{item.naturalness_score}</strong> · A=
                                        <strong>{item.actionability_score}</strong> · F=
                                        <strong>{item.factual_score}</strong>
                                    </span>
                                    <span>Kalimat &gt;22 kata: {item.long_sentences}</span>
                                    <span>Next step: {item.has_next_step ? 'Ya' : 'Tidak'}</span>
                                    <span>
                                        Jargon:{' '}
                                        {item.detected_jargon.length > 0
                                            ? item.detected_jargon.join(', ')
                                            : 'Tidak ada'}
                                    </span>
                                    {item.knowledge_reference ? (
                                        <span className="text-emerald-700">Ref KB: {item.knowledge_reference}</span>
                                    ) : null}
                                </div>

                                {item.compliance_notes ? (
                                    <p className="mt-2 rounded bg-red-50 px-3 py-1.5 text-xs text-red-700">
                                        Catatan Compliance: {item.compliance_notes}
                                    </p>
                                ) : null}

                                {reviewOpenId === item.id ? (
                                    <Form
                                        action={`/language-clarity/results/${item.id}`}
                                        method="patch"
                                        className="mt-4 rounded-lg border border-indigo-200 bg-indigo-50/40 p-4"
                                        onSuccess={() => setReviewOpenId(null)}
                                    >
                                        {({ processing }) => (
                                            <div className="space-y-3">
                                                <p className="text-xs font-semibold text-indigo-900">
                                                    Formulir Evaluasi Manual Penguji Manusia (Skala 1–5)
                                                </p>
                                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                                                    {[
                                                        [
                                                            'human_readability',
                                                            'Readability',
                                                            item.human_readability ?? item.readability_score,
                                                        ],
                                                        [
                                                            'human_clarity',
                                                            'Clarity',
                                                            item.human_clarity ?? item.clarity_score,
                                                        ],
                                                        [
                                                            'human_naturalness',
                                                            'Natural',
                                                            item.human_naturalness ?? item.naturalness_score,
                                                        ],
                                                        [
                                                            'human_actionability',
                                                            'Action',
                                                            item.human_actionability ?? item.actionability_score,
                                                        ],
                                                        [
                                                            'human_factual',
                                                            'Factual',
                                                            item.human_factual ?? item.factual_score,
                                                        ],
                                                    ].map(([name, label, def]) => (
                                                        <label key={String(name)} className="text-xs text-slate-700">
                                                            {label}
                                                            <input
                                                                type="number"
                                                                min={1}
                                                                max={5}
                                                                name={String(name)}
                                                                defaultValue={Number(def)}
                                                                className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                                                            />
                                                        </label>
                                                    ))}
                                                    <label className="text-xs text-slate-700">
                                                        Compliance
                                                        <select
                                                            name="human_compliance"
                                                            defaultValue={
                                                                item.human_compliance ?? item.compliance_status
                                                            }
                                                            className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                                                        >
                                                            <option value="PASS">PASS</option>
                                                            <option value="FAIL">FAIL</option>
                                                        </select>
                                                    </label>
                                                </div>
                                                <textarea
                                                    name="human_notes"
                                                    rows={2}
                                                    defaultValue={item.human_notes ?? ''}
                                                    placeholder="Catatan penguji manusia (mis. apakah mudah dipahami pengguna awam)..."
                                                    className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs"
                                                />
                                                <button
                                                    type="submit"
                                                    disabled={processing}
                                                    className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                                                >
                                                    {processing ? 'Menyimpan...' : 'Simpan Evaluasi Manual'}
                                                </button>
                                            </div>
                                        )}
                                    </Form>
                                ) : null}
                            </div>
                        ))}
                    </div>
                </>
            ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-xs">
                    Belum ada hasil pengujian. Klik <strong>Run 30 Test (RAG KB)</strong> atau{' '}
                    <strong>Run 30 Test (Gemini+RAG)</strong> di kanan atas untuk memulai.
                </div>
            )}
        </AppLayout>
    );
}
