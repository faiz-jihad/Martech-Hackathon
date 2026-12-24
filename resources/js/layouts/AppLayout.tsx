import { Link, usePage } from '@inertiajs/react';
import {
    BarChart3,
    HelpCircle,
    Home,
    LogOut,
    Menu,
    MessageCircle,
    PanelLeftClose,
    PanelLeftOpen,
    Settings,
    Users,
    X,
} from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import NotificationBell from '../components/NotificationBell';
import OnboardingGuide from '../components/OnboardingGuide';
import type { SharedProps } from '../types';

interface AppLayoutProps {
    title: string;
    subtitle?: string;
    actions?: ReactNode;
    children: ReactNode;
}

const SIDEBAR_STORAGE_KEY = 'td_sidebar_collapsed_v1';

const NAV_ITEMS = [
    { label: 'Ringkasan', href: '/dashboard', icon: Home, match: ['/dashboard'] },
    { label: 'Kasus Recovery', href: '/recovery-cases', icon: Users, match: ['/recovery-cases', '/applicants'] },
    { label: 'Percakapan', href: '/simulator/whatsapp', icon: MessageCircle, match: ['/simulator/whatsapp'] },
    {
        label: 'Laporan',
        href: '/analytics',
        icon: BarChart3,
        match: ['/analytics', '/experiments', '/intelligence', '/business-impact'],
    },
    {
        label: 'Pengaturan',
        href: '/settings',
        icon: Settings,
        match: [
            '/settings',
            '/knowledge-base',
            '/simulation-center',
            '/simulator/events',
            '/language-clarity',
            '/model-performance',
        ],
    },
];

export default function AppLayout({ title, subtitle, actions, children }: AppLayoutProps) {
    const page = usePage<SharedProps>();
    const currentUrl = page.url;
    const user = page.props.auth?.user;
    const flashMessage = page.props.flash?.success || page.props.flash?.info || page.props.status;
    const flashError = page.props.flash?.error;
    const [mobileOpen, setMobileOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [guideOpen, setGuideOpen] = useState(false);
    const [guideStartMode, setGuideStartMode] = useState<'welcome' | 'tour'>('welcome');

    const guideStorageKey = `td_guide_seen_v1:${user?.email ?? 'guest'}`;

    // Restore sidebar collapsed preference on client mount.
    useEffect(() => {
        try {
            if (window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1') {
                setCollapsed(true);
            }
        } catch {
            // Ignore storage restrictions.
        }
    }, []);

    // Auto-open welcome guide modal once for first-time users.
    useEffect(() => {
        try {
            if (!window.localStorage.getItem(guideStorageKey)) {
                setGuideStartMode('welcome');
                setGuideOpen(true);
            }
        } catch {
            // Ignore storage restrictions.
        }
    }, [guideStorageKey]);

    function toggleCollapsed() {
        setCollapsed((prev) => {
            const next = !prev;
            try {
                window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0');
            } catch {
                // Ignore storage restrictions.
            }
            return next;
        });
    }

    function openGuideTour() {
        setGuideStartMode('tour');
        setGuideOpen(true);
        setMobileOpen(false);
    }

    function isActive(item: (typeof NAV_ITEMS)[number]) {
        return item.match.some(
            (prefix) =>
                currentUrl === prefix || currentUrl.startsWith(`${prefix}/`) || currentUrl.startsWith(`${prefix}?`),
        );
    }

    function renderSidebar(isCompact: boolean) {
        return (
            <>
                <div
                    className={`flex items-center border-b border-black/[0.06] py-4 ${
                        isCompact ? 'flex-col gap-2 px-2' : 'justify-between px-4'
                    }`}
                >
                    <Link
                        href="/dashboard"
                        className="flex items-center justify-center"
                        title={isCompact ? 'TEMAN DAFTAR' : undefined}
                    >
                        {isCompact ? (
                            <img
                                src="/images/teman-daftar-mark.png"
                                alt="TEMAN DAFTAR"
                                className="h-9 w-9 object-contain"
                            />
                        ) : (
                            <img
                                src="/images/teman-daftar-logo.png"
                                alt="TEMAN DAFTAR"
                                className="h-9 w-auto object-contain"
                            />
                        )}
                    </Link>

                    <button
                        type="button"
                        onClick={toggleCollapsed}
                        className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#636366] transition-colors hover:bg-black/[0.05] hover:text-[#1c1c1e] lg:flex"
                        aria-label={isCompact ? 'Perluas sidebar' : 'Perkecil sidebar'}
                        title={isCompact ? 'Perluas sidebar' : 'Perkecil sidebar'}
                    >
                        {isCompact ? (
                            <PanelLeftOpen className="h-[17px] w-[17px]" />
                        ) : (
                            <PanelLeftClose className="h-[17px] w-[17px]" />
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-full p-1.5 text-[#636366] hover:bg-black/[0.05] lg:hidden"
                        aria-label="Tutup menu"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <nav className={`flex-1 space-y-1 py-4 ${isCompact ? 'px-2.5' : 'px-3'}`} aria-label="Navigasi utama">
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const active = isActive(item);

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setMobileOpen(false)}
                                title={isCompact ? item.label : undefined}
                                aria-label={item.label}
                                className={`flex min-h-[42px] items-center rounded-[12px] py-2 text-[14px] font-medium transition-all active:scale-[0.98] ${
                                    isCompact ? 'justify-center px-0' : 'gap-3 px-3.5'
                                } ${
                                    active
                                        ? 'bg-[#ff3b30]/10 font-semibold text-[#d70015]'
                                        : 'text-[#3a3a3c] hover:bg-black/[0.04] hover:text-[#1c1c1e]'
                                }`}
                            >
                                <Icon
                                    className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-[#ff3b30]' : 'text-[#8e8e93]'}`}
                                    strokeWidth={active ? 2.2 : 1.8}
                                />
                                {isCompact ? null : <span>{item.label}</span>}
                            </Link>
                        );
                    })}
                </nav>

                <div className={`border-t border-black/[0.06] ${isCompact ? 'p-2.5' : 'p-4'}`}>
                    <button
                        type="button"
                        onClick={openGuideTour}
                        title={isCompact ? 'Panduan Penggunaan' : undefined}
                        className={`mb-2.5 flex min-h-[38px] w-full items-center rounded-[12px] bg-[#007aff]/10 text-[12.5px] font-semibold text-[#007aff] transition-colors hover:bg-[#007aff]/18 active:scale-[0.98] ${
                            isCompact ? 'justify-center px-0' : 'gap-2.5 px-3'
                        }`}
                    >
                        <HelpCircle className="h-[17px] w-[17px] shrink-0" />
                        {isCompact ? null : <span>Panduan</span>}
                    </button>

                    {isCompact ? null : (
                        <div className="mb-3 rounded-[12px] bg-[#ff9500]/10 px-3 py-2 text-[11px] font-medium text-[#8a4d00]">
                            Mode prototipe · data simulasi
                        </div>
                    )}

                    {user ? (
                        <div className={`flex items-center ${isCompact ? 'flex-col gap-2' : 'justify-between gap-2'}`}>
                            {isCompact ? null : (
                                <div className="min-w-0">
                                    <p className="truncate text-[13px] font-semibold text-[#1c1c1e]">{user.name}</p>
                                    <p className="truncate text-[11px] text-[#636366]">
                                        {user.role === 'admin' ? 'Administrator' : 'Petugas Layanan'}
                                    </p>
                                </div>
                            )}
                            <Link
                                href="/logout"
                                method="post"
                                as="button"
                                className="flex h-9 w-9 items-center justify-center rounded-full text-[#636366] transition-colors hover:bg-black/[0.05] hover:text-[#1c1c1e] active:scale-95"
                                title="Keluar"
                                aria-label="Keluar"
                            >
                                <LogOut className="h-4 w-4" />
                            </Link>
                        </div>
                    ) : null}
                </div>
            </>
        );
    }

    return (
        <div className="flex min-h-screen bg-[#f2f2f7] text-[#1c1c1e]">
            {/* Collapsible Light Frosted iOS Sidebar */}
            <aside
                className={`ios-glass fixed inset-y-0 left-0 z-20 hidden flex-col border-r border-black/[0.06] transition-[width] duration-200 lg:flex ${
                    collapsed ? 'w-[76px]' : 'w-60'
                }`}
            >
                {renderSidebar(collapsed)}
            </aside>

            {mobileOpen ? (
                <div className="fixed inset-0 z-40 flex lg:hidden">
                    <div className="fixed inset-0 bg-black/25 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
                    <aside className="relative z-50 flex w-68 flex-col bg-[#f9f9fb] shadow-xl">
                        {renderSidebar(false)}
                    </aside>
                </div>
            ) : null}

            <div
                className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ${
                    collapsed ? 'lg:pl-[76px]' : 'lg:pl-60'
                }`}
            >
                <header className="ios-glass sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-black/[0.06] px-4 py-3.5 sm:px-6 lg:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            className="flex h-10 w-10 items-center justify-center rounded-full text-[#1c1c1e] hover:bg-black/[0.05] active:scale-95 lg:hidden"
                            aria-label="Buka menu"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        <div className="min-w-0">
                            <h1 className="truncate text-[20px] font-bold tracking-[-0.025em] text-[#1c1c1e] sm:text-[22px]">
                                {title}
                            </h1>
                            {subtitle ? <p className="truncate text-[12px] text-[#636366]">{subtitle}</p> : null}
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <button
                            type="button"
                            onClick={openGuideTour}
                            aria-label="Buka panduan"
                            title="Panduan Penggunaan"
                            className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.06] bg-white/90 text-[#1c1c1e] shadow-xs transition-all hover:bg-white active:scale-95 lg:hidden"
                        >
                            <HelpCircle className="h-[18px] w-[18px]" strokeWidth={1.9} />
                        </button>
                        <NotificationBell />
                        {actions}
                    </div>
                </header>

                <main className="w-full flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
                    {flashMessage ? (
                        <div className="mb-4 rounded-[14px] border border-[#34c759]/25 bg-[#34c759]/10 px-4 py-3 text-[13px] font-medium text-[#1b6e2e]">
                            {flashMessage}
                        </div>
                    ) : null}
                    {flashError ? (
                        <div className="mb-4 rounded-[14px] border border-[#ff3b30]/25 bg-[#ff3b30]/10 px-4 py-3 text-[13px] font-medium text-[#b51b13]">
                            {flashError}
                        </div>
                    ) : null}
                    {children}
                </main>
            </div>

            <OnboardingGuide
                storageKey={guideStorageKey}
                open={guideOpen}
                startMode={guideStartMode}
                onOpenChange={setGuideOpen}
                onComplete={() => {
                    try {
                        window.localStorage.setItem(guideStorageKey, 'done');
                    } catch {
                        // Ignore storage restrictions.
                    }
                }}
            />
        </div>
    );
}
