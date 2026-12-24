import { Form, Head, Link } from '@inertiajs/react';
import { Activity, AlertTriangle, CheckCircle2, FlaskConical, MessageCircle, Play, UserPlus } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import AppLayout from '../../layouts/AppLayout';
import type { Applicant } from '../../types';

interface TraceStep {
    step: string;
    status: string;
    detail: string;
}

interface RecoveryTrace {
    id: number;
    applicant_id: number | null;
    event_type: string;
    idempotency_key: string | null;
    overall_status: string;
    stop_reason: string | null;
    duration_ms: number;
    steps: TraceStep[];
    data_source: string;
    created_at: string;
}

interface ScenarioItem {
    id: string;
    title: string;
    description: string;
}

interface ProviderStatus {
    provider_id: string;
    display_name: string;
    status: string;
    is_production_verified: boolean;
    note: string;
}

interface SimulationCenterProps {
    applicants: Applicant[];
    traces: RecoveryTrace[];
    scenarios: ScenarioItem[];
    providers: ProviderStatus[];
}

export default function SimulationCenterIndex({ applicants, traces, scenarios, providers }: SimulationCenterProps) {
    return (
        <AppLayout
            title="Simulation Center"
            subtitle="Investor Simulator · WhatsApp Simulator · Recovery Flow Monitor · 12-Scenario Backend Runner"
            actions={
                <Link
                    href="/simulator/whatsapp"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                >
                    <MessageCircle className="h-4 w-4" />
                    Buka WhatsApp Simulator
                </Link>
            }
        >
            <Head title="Simulation Center — TEMAN DAFTAR" />

            <div className="mb-5 grid gap-4 md:grid-cols-3">
                {providers.map((p) => (
                    <div
                        key={p.provider_id}
                        className={`rounded-xl border p-4 shadow-xs ${
                            p.provider_id === 'meta_business_agent'
                                ? 'border-amber-300 bg-amber-50/70'
                                : 'border-slate-200 bg-white'
                        }`}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-900">{p.display_name}</p>
                            {p.is_production_verified ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            ) : (
                                <AlertTriangle className="h-4 w-4 text-amber-600" />
                            )}
                        </div>
                        <p className="mt-1 font-mono text-[11px] uppercase text-slate-600">{p.status}</p>
                        <p className="mt-1.5 text-xs text-slate-600">{p.note}</p>
                    </div>
                ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
                    <div className="flex items-center gap-2">
                        <UserPlus className="h-4 w-4 text-red-600" />
                        <h2 className="text-sm font-semibold text-slate-900">A. Investor Simulator (SIMULATION)</h2>
                    </div>
                    <Form action="/simulation-center/investors" method="post" className="mt-4 space-y-3">
                        {({ processing }) => (
                            <>
                                <input
                                    name="full_name"
                                    required
                                    placeholder="Nama sintetis (mis. Andi Simulasi)"
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                />
                                <input
                                    name="phone_simulated"
                                    required
                                    defaultValue="+6281200001234"
                                    placeholder="+62812..."
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                                />
                                <select
                                    name="current_stage"
                                    defaultValue="ekyc"
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                >
                                    <option value="registration">Registrasi</option>
                                    <option value="document_upload">Unggah Dokumen</option>
                                    <option value="ekyc">e-KYC</option>
                                    <option value="risk_profile">Profil Risiko</option>
                                    <option value="npwp">NPWP</option>
                                </select>
                                <select
                                    name="onboarding_status"
                                    defaultValue="failed"
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                >
                                    <option value="in_progress">Berjalan</option>
                                    <option value="failed">Terhenti</option>
                                    <option value="verifying">Verifikasi</option>
                                    <option value="completed">Selesai</option>
                                </select>
                                <select
                                    name="consent_status"
                                    defaultValue="granted"
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                >
                                    <option value="granted">Consent: Granted</option>
                                    <option value="revoked">Consent: Revoked (STOP)</option>
                                </select>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                                >
                                    {processing ? 'Menyimpan...' : 'Buat Investor Sintetis'}
                                </button>
                            </>
                        )}
                    </Form>
                    <p className="mt-3 text-[11px] text-slate-500">
                        Total investor terbaru: {applicants.length} (seluruh data simulasi berlabel{' '}
                        <code>SIMULATION</code>).
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-8">
                    <div className="flex items-center gap-2">
                        <FlaskConical className="h-4 w-4 text-indigo-600" />
                        <h2 className="text-sm font-semibold text-slate-900">
                            D. 12-Scenario Backend Testing (Real Services)
                        </h2>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {scenarios.map((sc) => (
                            <div
                                key={sc.id}
                                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-3"
                            >
                                <div>
                                    <p className="text-xs font-semibold text-slate-900">{sc.title}</p>
                                    <p className="mt-0.5 text-[11px] text-slate-600">{sc.description}</p>
                                </div>
                                <Form action="/simulation-center/scenarios" method="post" className="mt-2.5">
                                    {({ processing }) => (
                                        <>
                                            <input type="hidden" name="scenario_id" value={sc.id} />
                                            <button
                                                type="submit"
                                                disabled={processing}
                                                className="inline-flex items-center gap-1 rounded bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                                            >
                                                <Play className="h-3 w-3" />
                                                Jalankan
                                            </button>
                                        </>
                                    )}
                                </Form>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="mt-6 rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
                    <Activity className="h-4 w-4 text-slate-600" />
                    <h2 className="text-sm font-semibold text-slate-900">
                        C. Recovery Flow Monitor (Trace Aktual Backend)
                    </h2>
                </div>
                <div className="divide-y divide-slate-100">
                    {traces.length === 0 ? (
                        <p className="px-5 py-8 text-center text-sm text-slate-500">
                            Belum ada trace. Jalankan skenario di atas atau kirim event dari Event Simulator.
                        </p>
                    ) : (
                        traces.map((tr) => (
                            <div key={tr.id} className="px-5 py-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono text-xs font-semibold text-slate-900">
                                            #{tr.id} · {tr.event_type}
                                        </span>
                                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-700">
                                            {tr.data_source}
                                        </span>
                                        <StatusBadge status={tr.overall_status.toLowerCase()} />
                                    </div>
                                    <span className="font-mono text-xs text-slate-500">{tr.duration_ms} ms</span>
                                </div>
                                {tr.stop_reason ? (
                                    <p className="mt-1 text-xs text-amber-800">Stop Reason: {tr.stop_reason}</p>
                                ) : null}
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {(tr.steps ?? []).map((st, idx) => (
                                        <div
                                            key={`${tr.id}-${idx}`}
                                            className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${
                                                st.status === 'PASS'
                                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                                                    : st.status === 'STOPPED'
                                                      ? 'border-red-200 bg-red-50 text-red-900'
                                                      : 'border-slate-200 bg-slate-50 text-slate-700'
                                            }`}
                                        >
                                            <span className="font-semibold">
                                                {idx + 1}. {st.step} ({st.status})
                                            </span>
                                            <p className="max-w-xs truncate text-[10px] opacity-80">{st.detail}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
