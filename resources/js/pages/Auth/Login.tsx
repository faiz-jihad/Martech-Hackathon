import { Form, Head, Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useState } from 'react';

interface LoginProps {
    status?: string | null;
}

const DEMO_ACCOUNTS = [
    {
        role: 'Administrator',
        desc: 'Akses penuh laporan, eksperimen, & pengaturan',
        email: 'admin@temandaftar.local',
        password: 'password',
    },
    {
        role: 'Customer Service',
        desc: 'Penanganan kasus recovery & percakapan WhatsApp',
        email: 'cs@temandaftar.local',
        password: 'password',
    },
];

const WORKSPACE_HIGHLIGHTS = [
    { code: '01', label: 'Ringkasan & Prioritas', detail: 'Antrean kasus berdasarkan risiko dan urgensi' },
    { code: '02', label: 'Percakapan WhatsApp', detail: 'Inbox terpadu, Copilot 6-poin, & handoff CS' },
    { code: '03', label: 'Tata Kelola & Laporan', detail: 'Analitik zero-PII, eksperimen, & status integrasi' },
];

export default function Login({ status }: LoginProps) {
    const [email, setEmail] = useState('admin@temandaftar.local');
    const [password, setPassword] = useState('password');
    const [showPassword, setShowPassword] = useState(false);

    function applyDemoAccount(account: (typeof DEMO_ACCOUNTS)[number]) {
        setEmail(account.email);
        setPassword(account.password);
    }

    return (
        <div className="grid min-h-screen bg-[#F7F6F2] text-[#141413] lg:grid-cols-12">
            <Head title="Masuk — TEMAN DAFTAR" />

            {/* Left Editorial Charcoal Panel */}
            <aside className="hidden flex-col justify-between bg-[#141413] px-12 py-10 text-white lg:col-span-7 lg:flex xl:px-16">
                <div className="flex items-center justify-between">
                    <Link href="/" className="inline-flex items-center">
                        <img
                            src="/images/teman-daftar-logo-light.png"
                            alt="TEMAN DAFTAR"
                            className="h-10 w-auto object-contain"
                        />
                    </Link>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white/60 transition-colors hover:text-white"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Beranda
                    </Link>
                </div>

                <div className="max-w-xl py-12">
                    <p className="text-[11px] font-medium tracking-[0.14em] text-[#E05252] uppercase">
                        Martech Hack@thon 2026 · SimInvest × 1ENGAGE | Meta
                    </p>
                    <h1 className="mt-5 font-serif text-[46px] leading-[1.06] font-normal tracking-[-0.02em] text-white xl:text-[54px]">
                        Ruang kerja pendampingan onboarding yang <em className="text-[#E05252] italic">terukur.</em>
                    </h1>
                    <p className="mt-5 max-w-lg text-[14.5px] leading-[1.7] text-white/65">
                        Pantau titik hambatan calon investor, kelola percakapan WhatsApp berbasis knowledge base resmi,
                        dan tindak lanjuti eskalasi customer service dalam satu portal terpadu.
                    </p>

                    <div className="mt-10 divide-y divide-white/10 border-y border-white/10">
                        {WORKSPACE_HIGHLIGHTS.map((item) => (
                            <div key={item.code} className="grid grid-cols-12 items-baseline gap-4 py-4">
                                <span className="tabular-nums col-span-1 text-[11px] font-medium text-[#E05252]">
                                    {item.code}
                                </span>
                                <span className="col-span-5 text-[13px] font-medium text-white">{item.label}</span>
                                <span className="col-span-6 text-[12px] text-white/55">{item.detail}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-5 text-[11.5px] text-white/50">
                    <span>Lingkungan sandbox · Data sintetis</span>
                    <span className="inline-flex items-center gap-1.5 tracking-[0.06em] uppercase">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#E05252]" />
                        Non-Produksi
                    </span>
                </div>
            </aside>

            {/* Right Alabaster Authentication Column */}
            <main className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:col-span-5 lg:px-12 lg:py-10">
                {/* Mobile Header */}
                <div className="flex items-center justify-between lg:hidden">
                    <Link href="/" className="inline-flex items-center">
                        <img
                            src="/images/teman-daftar-logo.png"
                            alt="TEMAN DAFTAR"
                            className="h-8 w-auto object-contain"
                        />
                    </Link>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[#575652] hover:text-[#141413]"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Beranda
                    </Link>
                </div>

                <div className="mx-auto my-auto w-full max-w-md py-10 lg:py-0">
                    <div className="border border-[#E3E1DB] bg-white p-7 sm:p-9">
                        <p className="text-[11px] font-medium tracking-[0.14em] text-[#8A8882] uppercase">
                            Portal Internal
                        </p>
                        <h2 className="mt-2 font-serif text-[34px] leading-[1.1] font-normal text-[#141413]">
                            Masuk ke Dashboard
                        </h2>
                        <p className="mt-2 text-[13px] leading-relaxed text-[#575652]">
                            Gunakan akun administrator atau customer service untuk mengakses simulasi.
                        </p>

                        {status ? (
                            <div className="mt-5 border border-[#15803D]/25 bg-[#F0FDF4] px-4 py-3 text-[12.5px] text-[#166534]">
                                {status}
                            </div>
                        ) : null}

                        <Form action="/login" method="post" className="mt-7 space-y-5">
                            {({ errors, processing }) => (
                                <>
                                    <div>
                                        <label
                                            htmlFor="email"
                                            className="mb-1.5 block text-[11.5px] font-medium tracking-[0.06em] text-[#575652] uppercase"
                                        >
                                            Email
                                        </label>
                                        <div className="relative">
                                            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8882]" />
                                            <input
                                                id="email"
                                                name="email"
                                                type="email"
                                                required
                                                autoFocus
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                className="w-full rounded-[2px] border border-[#D6D3CB] bg-[#FAFAF8] py-2.5 pr-3.5 pl-10 text-[13.5px] text-[#141413] transition-colors outline-none placeholder:text-[#A3A19B] focus:border-[#141413] focus:bg-white"
                                                placeholder="nama@temandaftar.local"
                                            />
                                        </div>
                                        {errors.email ? (
                                            <p className="mt-1.5 text-[12px] text-[#9E1B1B]">{errors.email}</p>
                                        ) : null}
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="password"
                                            className="mb-1.5 block text-[11.5px] font-medium tracking-[0.06em] text-[#575652] uppercase"
                                        >
                                            Kata Sandi
                                        </label>
                                        <div className="relative">
                                            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8882]" />
                                            <input
                                                id="password"
                                                name="password"
                                                type={showPassword ? 'text' : 'password'}
                                                required
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                className="w-full rounded-[2px] border border-[#D6D3CB] bg-[#FAFAF8] py-2.5 pr-10 pl-10 text-[13.5px] text-[#141413] transition-colors outline-none placeholder:text-[#A3A19B] focus:border-[#141413] focus:bg-white"
                                                placeholder="••••••••"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((prev) => !prev)}
                                                aria-label={
                                                    showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'
                                                }
                                                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#8A8882] transition-colors hover:text-[#141413]"
                                            >
                                                {showPassword ? (
                                                    <EyeOff className="h-4 w-4" />
                                                ) : (
                                                    <Eye className="h-4 w-4" />
                                                )}
                                            </button>
                                        </div>
                                        {errors.password ? (
                                            <p className="mt-1.5 text-[12px] text-[#9E1B1B]">{errors.password}</p>
                                        ) : null}
                                    </div>

                                    <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#575652]">
                                        <input
                                            type="checkbox"
                                            name="remember"
                                            className="h-3.5 w-3.5 rounded-[2px] border-[#CFCCC4] accent-[#141413]"
                                        />
                                        Ingat sesi saya
                                    </label>

                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-[2px] bg-[#141413] px-5 py-3 text-[13px] font-medium text-white transition-colors hover:bg-[#2C2C2A] disabled:opacity-60"
                                    >
                                        {processing ? 'Memproses...' : 'Masuk'}
                                        {processing ? null : <ArrowRight className="h-4 w-4" />}
                                    </button>
                                </>
                            )}
                        </Form>
                    </div>

                    {/* Quick-Select Prototype Demo Accounts */}
                    <div className="mt-4 border border-[#E3E1DB] bg-[#FAFAF8]">
                        <div className="flex items-center justify-between border-b border-[#E3E1DB] px-4 py-2.5">
                            <span className="text-[10.5px] font-medium tracking-[0.12em] text-[#8A8882] uppercase">
                                Akun Demo Prototipe
                            </span>
                            <span className="text-[10.5px] text-[#8A8882]">Klik untuk mengisi</span>
                        </div>
                        <div className="divide-y divide-[#EFECE6]">
                            {DEMO_ACCOUNTS.map((account) => {
                                const selected = email === account.email;
                                return (
                                    <button
                                        key={account.email}
                                        type="button"
                                        onClick={() => applyDemoAccount(account)}
                                        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
                                            selected ? 'bg-white' : 'hover:bg-white/70'
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <p className="flex items-center gap-2 text-[12.5px] font-semibold text-[#141413]">
                                                {account.role}
                                                {selected ? (
                                                    <span className="h-1.5 w-1.5 rounded-full bg-[#9E1B1B]" />
                                                ) : null}
                                            </p>
                                            <p className="truncate font-mono text-[11px] text-[#575652]">
                                                {account.email}
                                            </p>
                                        </div>
                                        <span className="shrink-0 text-[10.5px] font-medium tracking-[0.06em] text-[#8A8882] uppercase">
                                            {selected ? 'Dipilih' : 'Pilih'}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-between text-[11.5px] text-[#8A8882]">
                    <span className="hidden lg:inline">PT Sinarmas Sekuritas / SimInvest</span>
                    <span className="lg:hidden">Sandbox · Data sintetis</span>
                    <Link href="/" className="transition-colors hover:text-[#141413]">
                        Kembali ke halaman utama
                    </Link>
                </div>
            </main>
        </div>
    );
}
