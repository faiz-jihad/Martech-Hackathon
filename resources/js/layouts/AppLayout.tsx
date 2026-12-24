import { Link, usePage } from '@inertiajs/react';
import { BarChart3, Home, LogOut, Menu, MessageCircle, Settings, ShieldCheck, Users, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import type { SharedProps } from '../types';

interface AppLayoutProps {
    title: string;
    subtitle?: string;
    actions?: ReactNode;
    children: ReactNode;
}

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

    function isActive(item: (typeof NAV_ITEMS)[number]) {
        return item.match.some(
            (prefix) =>
                currentUrl === prefix || currentUrl.startsWith(`${prefix}/`) || currentUrl.startsWith(`${prefix}?`),
        );
    }

    const sidebarContent = (
        <>
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white">
                        <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold tracking-tight text-white">TEMAN DAFTAR</p>
                        <p className="truncate text-[11px] text-slate-400">Pendampingan Pendaftaran</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
                    aria-label="Tutup menu"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            <nav className="flex-1 space-y-1 px-3 py-5">
                {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item);

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                                active
                                    ? 'bg-red-600 text-white shadow-xs'
                                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                            }`}
                        >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span>{item.label}</span>
                        </Link>
                    );
                })}
            </nav>

            <div className="border-t border-slate-800 p-4">
                <p className="mb-3 rounded-lg bg-slate-900 px-3 py-2 text-[11px] leading-relaxed text-slate-400">
                    Mode prototipe dengan data simulasi.
                </p>
                {user ? (
                    <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-white">{user.name}</p>
                            <p className="truncate text-[11px] text-slate-400">
                                {user.role === 'admin' ? 'Administrator' : 'Petugas Layanan'}
                            </p>
                        </div>
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                            title="Keluar"
                        >
                            <LogOut className="h-4 w-4" />
                        </Link>
                    </div>
                ) : null}
            </div>
        </>
    );

    return (
        <div className="flex min-h-screen bg-slate-50 text-slate-900">
            <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col bg-slate-950 text-slate-100 lg:flex">
                {sidebarContent}
            </aside>

            {mobileOpen ? (
                <div className="fixed inset-0 z-40 flex lg:hidden">
                    <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
                    <aside className="relative z-50 flex w-64 flex-col bg-slate-950 text-slate-100">
                        {sidebarContent}
                    </aside>
                </div>
            ) : null}

            <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
                <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-4 backdrop-blur sm:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                            aria-label="Buka menu"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        <div className="min-w-0">
                            <h1 className="truncate text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                                {title}
                            </h1>
                            {subtitle ? (
                                <p className="mt-0.5 truncate text-xs text-slate-500 sm:text-sm">{subtitle}</p>
                            ) : null}
                        </div>
                    </div>
                    {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
                </header>

                <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8">
                    {flashMessage ? (
                        <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                            {flashMessage}
                        </div>
                    ) : null}
                    {flashError ? (
                        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                            {flashError}
                        </div>
                    ) : null}
                    {children}
                </main>
            </div>
        </div>
    );
}
