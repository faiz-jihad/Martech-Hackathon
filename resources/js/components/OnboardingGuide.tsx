import { Link } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    BarChart3,
    Bell,
    Compass,
    Home,
    MessageCircle,
    PanelLeftClose,
    Settings,
    Sparkles,
    Users,
    X,
} from 'lucide-react';
import { type ComponentType, useEffect, useState } from 'react';

interface OnboardingGuideProps {
    storageKey: string;
    open: boolean;
    startMode: 'welcome' | 'tour';
    onOpenChange: (open: boolean) => void;
    onComplete: () => void;
}

interface TourStep {
    title: string;
    badge: string;
    description: string;
    tip: string;
    href?: string;
    hrefLabel?: string;
    icon: ComponentType<{ className?: string }>;
    tint: string;
}

const TOUR_STEPS: TourStep[] = [
    {
        title: 'Ringkasan Eksekutif',
        badge: 'Menu 1 · Ringkasan',
        description:
            'Pantau jumlah pendaftar, penyelesaian onboarding, distribusi prioritas, dan kendala terbanyak dalam satu layar Bento yang ringkas.',
        tip: 'Ketuk salah satu bar di grafik Kendala Terbanyak untuk langsung memfilter daftar kasus.',
        href: '/dashboard',
        hrefLabel: 'Buka Ringkasan',
        icon: Home,
        tint: 'bg-[#ff3b30]/12 text-[#ff3b30]',
    },
    {
        title: 'Kasus Recovery',
        badge: 'Menu 2 · Kasus Recovery',
        description:
            'Kelola seluruh kasus hambatan calon investor dalam tampilan Kanban maupun tabel, lengkap dengan alasan prioritas yang transparan.',
        tip: 'Gunakan tombol segmen Kanban / Tabel di kanan atas untuk menyesuaikan cara kerja tim Anda.',
        href: '/recovery-cases',
        hrefLabel: 'Lihat Kasus',
        icon: Users,
        tint: 'bg-[#007aff]/12 text-[#007aff]',
    },
    {
        title: 'Percakapan WhatsApp',
        badge: 'Menu 3 · Percakapan',
        description:
            'Balas calon investor dari satu inbox terpadu dengan ringkasan Copilot 6-poin, penanda sumber knowledge base, dan kontrol ambil alih CS.',
        tip: 'Balasan otomatis AI berhenti seketika begitu petugas mengambil alih kasus atau pengguna mengirim STOP.',
        href: '/simulator/whatsapp',
        hrefLabel: 'Buka Percakapan',
        icon: MessageCircle,
        tint: 'bg-[#34c759]/14 text-[#1e8e3e]',
    },
    {
        title: 'Laporan & Dampak Bisnis',
        badge: 'Menu 4 · Laporan',
        description:
            'Evaluasi funnel onboarding, tren pemulihan, efektivitas strategi, dan kalkulator skenario bisnis tanpa menampilkan data pribadi terbuka.',
        tip: 'Status Onboarding Selesai selalu dipisahkan tegas dari Akun Aktif agar KPI tidak tertukar.',
        href: '/analytics',
        hrefLabel: 'Lihat Laporan',
        icon: BarChart3,
        tint: 'bg-[#5856d6]/12 text-[#5856d6]',
    },
    {
        title: 'Pengaturan & Integrasi',
        badge: 'Menu 5 · Pengaturan',
        description:
            'Cek progres kesiapan produksi, kelola artikel knowledge base, jalankan pengingat otomatis, dan pantau status jujur setiap provider.',
        tip: 'Alat evaluasi khusus Administrator (simulasi 12 skenario, eksperimen A/B/C, & model) tersedia di sini.',
        href: '/settings',
        hrefLabel: 'Buka Pengaturan',
        icon: Settings,
        tint: 'bg-[#ff9500]/14 text-[#d97706]',
    },
    {
        title: 'Sidebar Ringkas & Dynamic Island',
        badge: 'Tips Navigasi',
        description:
            'Perkecil sidebar lewat tombol di pojok atas menu agar ruang kerja lebih lega. Notifikasi eskalasi baru juga muncul otomatis sebagai Dynamic Island di bagian atas layar.',
        tip: 'Anda dapat memutar ulang panduan ini kapan saja melalui tombol Panduan di sidebar atau header.',
        icon: PanelLeftClose,
        tint: 'bg-[#1c1c1e] text-white',
    },
];

export default function OnboardingGuide({
    storageKey,
    open,
    startMode,
    onOpenChange,
    onComplete,
}: OnboardingGuideProps) {
    const [mode, setMode] = useState<'welcome' | 'tour'>(startMode);
    const [stepIndex, setStepIndex] = useState(0);

    useEffect(() => {
        if (open) {
            setMode(startMode);
            setStepIndex(0);
        }
    }, [open, startMode]);

    useEffect(() => {
        if (!open) return;
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                onComplete();
                onOpenChange(false);
            } else if (mode === 'tour' && event.key === 'ArrowRight') {
                setStepIndex((idx) => Math.min(idx + 1, TOUR_STEPS.length - 1));
            } else if (mode === 'tour' && event.key === 'ArrowLeft') {
                setStepIndex((idx) => Math.max(idx - 1, 0));
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, mode, onComplete, onOpenChange]);

    if (!open) return null;

    function finishGuide() {
        try {
            window.localStorage.setItem(storageKey, 'done');
        } catch {
            // Ignore storage restrictions.
        }
        onComplete();
        onOpenChange(false);
    }

    const step = TOUR_STEPS[stepIndex];
    const StepIcon = step.icon;
    const isLast = stepIndex === TOUR_STEPS.length - 1;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={mode === 'welcome' ? 'Panduan Awal TEMAN DAFTAR' : step.title}
        >
            <div className="ios-card relative w-full max-w-lg overflow-hidden bg-white p-6 shadow-2xl sm:p-7">
                <button
                    type="button"
                    onClick={finishGuide}
                    aria-label="Tutup panduan"
                    className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#f2f2f7] text-[#636366] transition-colors hover:bg-black/[0.08] hover:text-[#1c1c1e]"
                >
                    <X className="h-4 w-4" />
                </button>

                {mode === 'welcome' ? (
                    <div className="text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] bg-[#f2f2f7] p-2.5">
                            <img
                                src="/images/teman-daftar-mark.png"
                                alt="TEMAN DAFTAR"
                                className="h-full w-full object-contain"
                            />
                        </div>

                        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#007aff]/10 px-3 py-1 text-[11px] font-semibold text-[#007aff]">
                            <Compass className="h-3.5 w-3.5" />
                            Panduan Pengguna Baru
                        </span>

                        <h2 className="mt-3 text-[22px] font-bold tracking-[-0.025em] text-[#1c1c1e]">
                            Selamat datang di TEMAN DAFTAR
                        </h2>
                        <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-[#636366]">
                            Ingin mengikuti tur singkat 1 menit untuk mengenal fitur utama dashboard, atau langsung
                            masuk ke ruang kerja?
                        </p>

                        <div className="mt-5 grid grid-cols-3 gap-2 text-left text-[11px]">
                            <div className="rounded-[12px] bg-[#f9f9fb] p-2.5">
                                <Sparkles className="h-3.5 w-3.5 text-[#ff3b30]" />
                                <p className="mt-1 font-semibold text-[#1c1c1e]">6 Langkah</p>
                                <p className="text-[#8e8e93]">Tur singkat</p>
                            </div>
                            <div className="rounded-[12px] bg-[#f9f9fb] p-2.5">
                                <Bell className="h-3.5 w-3.5 text-[#007aff]" />
                                <p className="mt-1 font-semibold text-[#1c1c1e]">Dynamic Island</p>
                                <p className="text-[#8e8e93]">Notif real-time</p>
                            </div>
                            <div className="rounded-[12px] bg-[#f9f9fb] p-2.5">
                                <PanelLeftClose className="h-3.5 w-3.5 text-[#34c759]" />
                                <p className="mt-1 font-semibold text-[#1c1c1e]">Sidebar Mini</p>
                                <p className="text-[#8e8e93]">Bisa diperkecil</p>
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row">
                            <button
                                type="button"
                                onClick={finishGuide}
                                className="flex-1 rounded-full bg-[#f2f2f7] px-5 py-2.5 text-[13.5px] font-semibold text-[#1c1c1e] transition-colors hover:bg-black/[0.08]"
                            >
                                Langsung Masuk
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setStepIndex(0);
                                    setMode('tour');
                                }}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1c1c1e] px-5 py-2.5 text-[13.5px] font-semibold text-white transition-all hover:bg-black active:scale-[0.98]"
                            >
                                Ikuti Tutorial
                                <ArrowRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                ) : (
                    <div>
                        <div className="flex items-center gap-2 pr-8">
                            <span className="rounded-full bg-[#f2f2f7] px-2.5 py-0.5 text-[11px] font-semibold text-[#636366]">
                                {step.badge}
                            </span>
                            <span className="tabular-nums text-[11px] font-medium text-[#8e8e93]">
                                {stepIndex + 1} / {TOUR_STEPS.length}
                            </span>
                        </div>

                        <div className="mt-5 flex items-start gap-4">
                            <div
                                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] ${step.tint}`}
                            >
                                <StepIcon className="h-6 w-6" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[#1c1c1e]">
                                    {step.title}
                                </h2>
                                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#636366]">
                                    {step.description}
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 rounded-[14px] bg-[#f9f9fb] px-4 py-3 text-[12px] leading-relaxed text-[#3a3a3c]">
                            <span className="font-semibold text-[#1c1c1e]">Tips: </span>
                            {step.tip}
                        </div>

                        {step.href && step.hrefLabel ? (
                            <div className="mt-3">
                                <Link
                                    href={step.href}
                                    onClick={finishGuide}
                                    className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#007aff] hover:opacity-75"
                                >
                                    {step.hrefLabel}
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        ) : null}

                        {/* Progress Pills */}
                        <div className="mt-6 flex items-center justify-center gap-1.5">
                            {TOUR_STEPS.map((s, idx) => (
                                <button
                                    key={s.title}
                                    type="button"
                                    aria-label={`Langkah ${idx + 1}: ${s.title}`}
                                    onClick={() => setStepIndex(idx)}
                                    className={`h-1.5 rounded-full transition-all ${
                                        idx === stepIndex ? 'w-6 bg-[#1c1c1e]' : 'w-1.5 bg-black/15 hover:bg-black/30'
                                    }`}
                                />
                            ))}
                        </div>

                        <div className="mt-6 flex items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={finishGuide}
                                className="text-[12.5px] font-medium text-[#8e8e93] transition-colors hover:text-[#1c1c1e]"
                            >
                                Lewati
                            </button>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setStepIndex((idx) => Math.max(0, idx - 1))}
                                    disabled={stepIndex === 0}
                                    className="inline-flex items-center gap-1 rounded-full bg-[#f2f2f7] px-3.5 py-2 text-[12.5px] font-semibold text-[#1c1c1e] transition-colors hover:bg-black/[0.08] disabled:opacity-40"
                                >
                                    <ArrowLeft className="h-3.5 w-3.5" />
                                    Sebelumnya
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (isLast) {
                                            finishGuide();
                                        } else {
                                            setStepIndex((idx) => Math.min(idx + 1, TOUR_STEPS.length - 1));
                                        }
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1c1c1e] px-4 py-2 text-[12.5px] font-semibold text-white transition-all hover:bg-black active:scale-[0.98]"
                                >
                                    {isLast ? 'Selesai' : 'Berikutnya'}
                                    {isLast ? null : <ArrowRight className="h-3.5 w-3.5" />}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
