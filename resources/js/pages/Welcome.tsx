import { Head, Link } from '@inertiajs/react';
import { ArrowRight, BarChart3, MessageCircle, Radio, ShieldCheck } from 'lucide-react';

export default function Welcome() {
    return (
        <div className="min-h-screen bg-slate-950 text-white">
            <Head title="TEMAN DAFTAR — Onboarding Recovery Intelligence" />

            <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-white">
                        <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-sm font-semibold tracking-tight">TEMAN DAFTAR</p>
                        <p className="text-[11px] text-slate-400">Onboarding Recovery Intelligence</p>
                    </div>
                </div>
                <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-200"
                >
                    Masuk Dashboard
                    <ArrowRight className="h-4 w-4" />
                </Link>
            </header>

            <main className="mx-auto max-w-6xl px-6 pt-16 pb-24">
                <div className="max-w-3xl">
                    <span className="inline-flex items-center rounded-full border border-red-400/30 bg-red-500/10 px-3 py-1 text-xs font-medium text-red-200">
                        MARTECH HACK@THON 2026 · Sinar Mas Sekuritas × 1ENGAGE | Meta
                    </span>
                    <h1 className="mt-6 text-5xl font-semibold tracking-tight text-white">
                        Ubah drop-off onboarding menjadi akun investor yang selesai.
                    </h1>
                    <p className="mt-5 text-lg leading-relaxed text-slate-300">
                        TEMAN DAFTAR menghubungkan event onboarding, mesin aturan deterministik, consent management,
                        simulasi WhatsApp kontekstual berbasis AI &amp; knowledge base terverifikasi, serta eskalasi ke
                        customer service.
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <Link
                            href="/login"
                            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-700"
                        >
                            Mulai Demo Prototype
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                        <Link
                            href="/dashboard"
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-800"
                        >
                            Lihat Dashboard
                        </Link>
                    </div>
                </div>

                <div className="mt-16 grid gap-5 md:grid-cols-3">
                    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
                        <Radio className="h-6 w-6 text-red-400" />
                        <h3 className="mt-4 text-base font-semibold">Event-Driven Recovery Engine</h3>
                        <p className="mt-2 text-sm text-slate-400">
                            Terima event EKYC_FAILED, RISK_PROFILE_PENDING, atau NPWP_PENDING secara idempotent dan
                            klasifikasikan hambatan dengan aturan deterministik.
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
                        <MessageCircle className="h-6 w-6 text-emerald-400" />
                        <h3 className="mt-4 text-base font-semibold">WhatsApp Simulator &amp; AI Guardrails</h3>
                        <p className="mt-2 text-sm text-slate-400">
                            Bantuan kontekstual berbasis knowledge base approved, perintah STOP untuk penghentian
                            pengingat, dan perlindungan data sensitif.
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
                        <BarChart3 className="h-6 w-6 text-sky-400" />
                        <h3 className="mt-4 text-base font-semibold">Human Handoff &amp; Analitik</h3>
                        <p className="mt-2 text-sm text-slate-400">
                            Eskalasi terstruktur ke customer service lengkap dengan ringkasan percakapan serta KPI
                            completion rate dan recovery rate yang transparan.
                        </p>
                    </div>
                </div>

                <p className="mt-12 text-xs text-slate-500">
                    Catatan: Prototype ini menggunakan data sintetis dan tidak mengklaim integrasi produksi dengan
                    SimInvest, Sinar Mas Sekuritas, atau WhatsApp Business Platform.
                </p>
            </main>
        </div>
    );
}
