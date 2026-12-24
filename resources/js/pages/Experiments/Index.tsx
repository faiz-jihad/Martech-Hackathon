import { Form, Head, router } from '@inertiajs/react';
import { FlaskConical, Play } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import AppLayout from '../../layouts/AppLayout';

interface VariantMetric {
    code: string;
    label: string;
    participants: number;
    responseRate: number;
    resumptionRate: number;
    completionRate: number;
    handoffRate: number;
    avgResolutionHours: number;
    estimatedCostPerRecovery: number;
    responded: number;
    resumed: number;
    completed: number;
    handoffs: number;
}

interface ExperimentView {
    id: number;
    name: string;
    stage_filter: string;
    status: string;
    data_source: string;
    totalParticipants: number;
    variants: VariantMetric[];
}

interface ExperimentsIndexProps {
    experiments: ExperimentView[];
}

function formatRupiah(amount: number) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Math.round(amount));
}

export default function ExperimentsIndex({ experiments }: ExperimentsIndexProps) {
    return (
        <AppLayout
            title="Eksperimen Recovery (A/B/C)"
            subtitle="Evaluasi strategi komunikasi secara terkontrol — khusus administrator"
        >
            <Head title="Eksperimen Recovery — TEMAN DAFTAR" />

            <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                <strong>SIMULATION / BELUM TERVALIDASI:</strong> Seluruh hasil eksperimen di halaman ini menggunakan
                data simulasi — bukan bukti dampak kausal produksi. Eksperimen <strong>dilarang</strong> menyentuh
                kuesioner profil risiko atau keputusan e-KYC.
            </div>

            <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center gap-2">
                    <FlaskConical className="h-4 w-4 text-red-600" />
                    <h2 className="text-sm font-semibold text-slate-900">Buat Eksperimen Simulasi Baru</h2>
                </div>
                <Form action="/experiments" method="post" className="mt-4 flex flex-wrap items-end gap-3">
                    {({ processing }) => (
                        <>
                            <label className="min-w-[240px] flex-1 text-xs">
                                <span className="font-medium text-slate-700">Nama Eksperimen</span>
                                <input
                                    type="text"
                                    name="name"
                                    required
                                    placeholder="Contoh: Uji Strategi Recovery e-KYC Batch 1"
                                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                                />
                            </label>
                            <label className="w-48 text-xs">
                                <span className="font-medium text-slate-700">Fokus Tahap</span>
                                <select
                                    name="stage_filter"
                                    defaultValue="ekyc"
                                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-red-600"
                                >
                                    <option value="all">Semua (non-profil risiko)</option>
                                    <option value="ekyc">Verifikasi Wajah (e-KYC)</option>
                                    <option value="document">Unggah Dokumen KTP</option>
                                    <option value="npwp">NPWP</option>
                                </select>
                            </label>
                            <button
                                type="submit"
                                disabled={processing}
                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                            >
                                Buat Eksperimen
                            </button>
                        </>
                    )}
                </Form>
            </div>

            {experiments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                    Belum ada eksperimen tercatat. Buat eksperimen simulasi di atas untuk membandingkan Control vs
                    Strategi A/B/C.
                </div>
            ) : (
                <div className="space-y-6">
                    {experiments.map((exp) => (
                        <section key={exp.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-base font-semibold text-slate-900">{exp.name}</h3>
                                        <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                            {exp.data_source}
                                        </span>
                                    </div>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        Tahap: {exp.stage_filter} · Total peserta: {exp.totalParticipants}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => router.post(`/experiments/${exp.id}/simulate`)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
                                >
                                    <Play className="h-3.5 w-3.5" />
                                    Bagi Peserta Simulasi
                                </button>
                            </div>

                            {exp.totalParticipants > 0 ? (
                                <div className="mt-4 h-56">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={exp.variants}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                            <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#475569' }} />
                                            <YAxis tick={{ fontSize: 10, fill: '#64748b' }} unit="%" />
                                            <Tooltip />
                                            <Legend wrapperStyle={{ fontSize: 11 }} />
                                            <Bar
                                                dataKey="responseRate"
                                                name="Response %"
                                                fill="#3b82f6"
                                                radius={[4, 4, 0, 0]}
                                            />
                                            <Bar
                                                dataKey="resumptionRate"
                                                name="Resumption %"
                                                fill="#0ea5e9"
                                                radius={[4, 4, 0, 0]}
                                            />
                                            <Bar
                                                dataKey="completionRate"
                                                name="Completion %"
                                                fill="#16a34a"
                                                radius={[4, 4, 0, 0]}
                                            />
                                            <Bar
                                                dataKey="handoffRate"
                                                name="Handoff %"
                                                fill="#ea580c"
                                                radius={[4, 4, 0, 0]}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            ) : null}

                            <div className="mt-4 overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-50 font-medium text-slate-500">
                                        <tr>
                                            <th className="px-4 py-2.5">Varian</th>
                                            <th className="px-4 py-2.5 text-right">Peserta</th>
                                            <th className="px-4 py-2.5 text-right">Response</th>
                                            <th className="px-4 py-2.5 text-right">Resumption</th>
                                            <th className="px-4 py-2.5 text-right">Completion</th>
                                            <th className="px-4 py-2.5 text-right">Handoff</th>
                                            <th className="px-4 py-2.5 text-right">Waktu (Jam)</th>
                                            <th className="px-4 py-2.5 text-right">Est. Biaya/Recovery</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {exp.variants.map((v) => (
                                            <tr key={v.code}>
                                                <td className="px-4 py-2.5 font-medium text-slate-900">{v.label}</td>
                                                <td className="px-4 py-2.5 text-right">{v.participants}</td>
                                                <td className="px-4 py-2.5 text-right">{v.responseRate.toFixed(1)}%</td>
                                                <td className="px-4 py-2.5 text-right">
                                                    {v.resumptionRate.toFixed(1)}%
                                                </td>
                                                <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">
                                                    {v.completionRate.toFixed(1)}%
                                                </td>
                                                <td className="px-4 py-2.5 text-right text-orange-700">
                                                    {v.handoffRate.toFixed(1)}%
                                                </td>
                                                <td className="px-4 py-2.5 text-right">
                                                    {v.avgResolutionHours.toFixed(1)}
                                                </td>
                                                <td className="px-4 py-2.5 text-right">
                                                    {v.completed > 0 ? formatRupiah(v.estimatedCostPerRecovery) : '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    ))}
                </div>
            )}
        </AppLayout>
    );
}
