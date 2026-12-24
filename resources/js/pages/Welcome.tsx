import { Head, Link } from '@inertiajs/react';
import { ArrowRight, BookOpen, Brain, Headphones, MessageCircle, Radio, ShieldCheck } from 'lucide-react';
import { FlooLandingScroll } from '@/components/ui/floo-landing-scroll';

const MOBILE_INTEGRATIONS = [
    { name: 'WhatsApp Adapter', status: 'SANDBOX', icon: MessageCircle },
    { name: 'SimInvest Webhook', status: 'MOCK', icon: Radio },
    { name: 'Knowledge Base', status: 'APPROVED', icon: BookOpen },
    { name: 'ML Sidecar', status: 'SINTETIS', icon: Brain },
    { name: 'CS Handoff', status: 'COPILOT', icon: Headphones },
    { name: 'Meta Business Agent', status: 'BELUM TERHUBUNG', icon: ShieldCheck },
];

export default function Welcome() {
    return (
        <>
            <Head title="TEMAN DAFTAR — Onboarding Recovery Intelligence" />

            {/* Desktop & Tablet: Floo Landing Scroll Story */}
            <div className="hidden md:block">
                <FlooLandingScroll />
            </div>

            {/* Mobile: Serene Editorial Fallback using generated sky & Nordic backdrop */}
            <div className="min-h-screen bg-[#fdfdfd] text-[#141414] md:hidden">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-black/[0.06] bg-white/90 px-4 backdrop-blur-md">
                    <Link href="/" className="flex items-center">
                        <img
                            src="/images/teman-daftar-logo.png"
                            alt="TEMAN DAFTAR"
                            className="h-8 w-auto object-contain"
                        />
                    </Link>
                    <Link
                        href="/login"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#181818] px-3.5 py-2 text-[12.5px] font-medium text-white"
                    >
                        Masuk
                    </Link>
                </header>

                <main className="space-y-4 p-3">
                    <section className="relative overflow-hidden rounded-[28px] bg-[#a7cbe0] px-5 pt-14 pb-10 text-center">
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-cover bg-center"
                            style={{ backgroundImage: 'url(/images/hero-sky.jpg)' }}
                        />
                        <div className="relative z-10">
                            <span className="inline-flex items-center rounded bg-white px-2.5 py-1 font-mono text-[9.5px] text-[#3d4450]">
                                HACK@THON 2026 · SimInvest × 1ENGAGE
                            </span>
                            <h1 className="mt-5 font-serif text-[36px] leading-[1.08] tracking-[-0.03em] text-[#111]">
                                Pendamping onboarding untuk calon investor &amp; tim CS.
                            </h1>
                            <p className="mx-auto mt-4 max-w-xs text-[13.5px] leading-relaxed text-[#2c333a]">
                                Bantu selesaikan hambatan e-KYC, profil risiko, dan NPWP lewat WhatsApp secara aman dan
                                netral.
                            </p>
                            <div className="mt-6 flex flex-col gap-2.5">
                                <Link
                                    href="/login"
                                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#181818] px-5 py-3 text-[13.5px] font-medium text-white"
                                >
                                    Mulai Demo Prototype
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                                <Link
                                    href="/dashboard"
                                    className="inline-flex items-center justify-center rounded-lg bg-white/90 px-5 py-3 text-[13.5px] font-medium text-[#141414]"
                                >
                                    Lihat Dashboard
                                </Link>
                            </div>
                        </div>
                    </section>

                    <section className="relative overflow-hidden rounded-[28px] p-5">
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-cover bg-center"
                            style={{ backgroundImage: 'url(/images/panel-landscape.jpg)' }}
                        />
                        <div className="relative z-10 grid grid-cols-2 gap-2">
                            {MOBILE_INTEGRATIONS.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <div key={item.name} className="rounded-xl bg-white/92 p-3 backdrop-blur-md">
                                        <Icon className="h-4 w-4 text-[#2f63c7]" />
                                        <p className="mt-2 text-[12px] font-semibold text-[#141414]">{item.name}</p>
                                        <p className="mt-0.5 text-[10px] font-medium text-[#6e6e6e]">{item.status}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    <footer className="px-2 py-4 text-center text-[11px] text-[#8c8c8c]">
                        PT Sinarmas Sekuritas / SimInvest · Prototipe Sandbox (Zero-PII)
                    </footer>
                </main>
            </div>
        </>
    );
}
