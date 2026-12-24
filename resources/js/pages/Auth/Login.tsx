import { Form, Head } from '@inertiajs/react';
import { Lock, Mail, ShieldCheck } from 'lucide-react';

interface LoginProps {
    status?: string | null;
}

export default function Login({ status }: LoginProps) {
    return (
        <div className="flex min-h-screen bg-slate-950">
            <Head title="Login — TEMAN DAFTAR" />

            <div className="hidden flex-1 flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-950 to-red-950/60 p-12 text-white lg:flex">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 shadow-lg shadow-red-900/40">
                        <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-base font-semibold tracking-tight">TEMAN DAFTAR</p>
                        <p className="text-xs text-slate-400">Onboarding Recovery Intelligence</p>
                    </div>
                </div>

                <div className="max-w-lg">
                    <span className="inline-flex items-center rounded-full border border-red-400/30 bg-red-500/10 px-3 py-1 text-xs font-medium text-red-200">
                        MARTECH HACK@THON 2026 · Sinar Mas Sekuritas × 1ENGAGE | Meta
                    </span>
                    <h1 className="mt-5 text-4xl font-semibold tracking-tight text-white">
                        Pulihkan onboarding calon investor secara kontekstual dan patuh regulasi.
                    </h1>
                    <p className="mt-4 text-sm leading-relaxed text-slate-300">
                        Hubungkan event onboarding, klasifikasi hambatan deterministik, consent management, AI
                        assistance berbasis knowledge base terverifikasi, dan human handoff dalam satu ruang kerja.
                    </p>
                </div>

                <div className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-4 text-xs text-amber-200">
                    Prototype demonstrasi menggunakan data sintetis. Tidak terhubung ke sistem produksi SimInvest atau
                    WhatsApp Business Platform.
                </div>
            </div>

            <div className="flex w-full items-center justify-center bg-slate-50 px-6 py-12 lg:w-[480px]">
                <div className="w-full max-w-sm">
                    <div className="mb-8">
                        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Masuk ke Dashboard</h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Gunakan akun administrator atau customer service prototype.
                        </p>
                    </div>

                    {status ? (
                        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                            {status}
                        </div>
                    ) : null}

                    <Form action="/login" method="post" className="space-y-4">
                        {({ errors, processing }) => (
                            <>
                                <div>
                                    <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                                        Email
                                    </label>
                                    <div className="relative">
                                        <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                        <input
                                            id="email"
                                            name="email"
                                            type="email"
                                            required
                                            autoFocus
                                            defaultValue="admin@temandaftar.local"
                                            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 shadow-xs outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
                                            placeholder="admin@temandaftar.local"
                                        />
                                    </div>
                                    {errors.email ? <p className="mt-1 text-xs text-red-600">{errors.email}</p> : null}
                                </div>

                                <div>
                                    <label
                                        htmlFor="password"
                                        className="mb-1.5 block text-sm font-medium text-slate-700"
                                    >
                                        Password
                                    </label>
                                    <div className="relative">
                                        <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                        <input
                                            id="password"
                                            name="password"
                                            type="password"
                                            required
                                            defaultValue="password"
                                            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 shadow-xs outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
                                            placeholder="••••••••"
                                        />
                                    </div>
                                    {errors.password ? (
                                        <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                                    ) : null}
                                </div>

                                <label className="flex items-center gap-2 text-sm text-slate-600">
                                    <input
                                        type="checkbox"
                                        name="remember"
                                        className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-600"
                                    />
                                    Ingat sesi saya
                                </label>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-red-700 disabled:opacity-60"
                                >
                                    {processing ? 'Memproses...' : 'Masuk'}
                                </button>
                            </>
                        )}
                    </Form>

                    <div className="mt-6 rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-600">
                        <p className="font-semibold text-slate-800">Akun Demo Prototype</p>
                        <div className="mt-2 space-y-1 font-mono text-[11px]">
                            <p>Admin: admin@temandaftar.local / password</p>
                            <p>CS: cs@temandaftar.local / password</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
