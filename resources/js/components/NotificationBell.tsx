import { Link } from '@inertiajs/react';
import { Bell, BellRing, Check, Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

interface NotificationItem {
    id: string;
    title: string;
    body: string;
    severity: 'urgent' | 'warning' | 'info';
    href: string;
}

const SESSION_ISLAND_KEY = 'td_island_initial_shown_v1';

export default function NotificationBell() {
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState<NotificationItem[]>([]);
    const [islandItem, setIslandItem] = useState<NotificationItem | null>(null);
    const [islandPaused, setIslandPaused] = useState(false);
    const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>('default');
    const seenIdsRef = useRef<Set<string>>(new Set());
    const initialLoadRef = useRef(true);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (typeof window !== 'undefined' && 'Notification' in window) {
            setPerm(Notification.permission);
        } else {
            setPerm('unsupported');
        }
    }, []);

    const showIsland = useCallback((item: NotificationItem) => {
        setIslandItem(item);
        setIslandPaused(false);
    }, []);

    // Auto-collapse Dynamic Island after 6 seconds (unless hovered).
    useEffect(() => {
        if (!islandItem || islandPaused) return;
        const timer = window.setTimeout(() => {
            setIslandItem(null);
        }, 6000);
        return () => window.clearTimeout(timer);
    }, [islandItem, islandPaused]);

    const fetchNotifications = useCallback(async () => {
        try {
            const resp = await fetch('/api/notifications', {
                credentials: 'same-origin',
                headers: { Accept: 'application/json' },
            });
            if (!resp.ok) return;
            const data = (await resp.json()) as { items?: NotificationItem[] };
            const nextItems = data.items ?? [];
            setItems(nextItems);

            if (!initialLoadRef.current) {
                const newlyArrived = nextItems.filter((item) => !seenIdsRef.current.has(item.id));
                if (newlyArrived.length > 0) {
                    showIsland(newlyArrived[0]);
                }

                // Trigger browser Push Notification only for newly arrived items after initial load.
                if (
                    typeof window !== 'undefined' &&
                    'Notification' in window &&
                    Notification.permission === 'granted'
                ) {
                    for (const item of newlyArrived) {
                        new Notification(`TEMAN DAFTAR — ${item.title}`, {
                            body: item.body,
                            tag: item.id,
                        });
                    }
                }
            } else if (nextItems.length > 0) {
                // Show the top alert once per browser session so the Dynamic Island is immediately noticeable.
                try {
                    if (!window.sessionStorage.getItem(SESSION_ISLAND_KEY)) {
                        window.sessionStorage.setItem(SESSION_ISLAND_KEY, '1');
                        showIsland(nextItems[0]);
                    }
                } catch {
                    // Ignore storage restrictions.
                }
            }

            seenIdsRef.current = new Set(nextItems.map((i) => i.id));
            initialLoadRef.current = false;
        } catch {
            // Silent ignore on transient offline polling.
        }
    }, [showIsland]);

    useEffect(() => {
        void fetchNotifications();
        const timer = window.setInterval(() => {
            void fetchNotifications();
        }, 15000);

        let closed = false;
        let seq = 0;

        const pollRealtime = async () => {
            while (!closed && typeof window !== 'undefined') {
                try {
                    const resp = await fetch(`/ws/realtime?since=${seq}`, {
                        credentials: 'same-origin',
                        headers: { Accept: 'application/json' },
                    });
                    if (!resp.ok) {
                        await new Promise((r) => window.setTimeout(r, 3000));
                        continue;
                    }
                    const data = (await resp.json()) as { seq?: number; changed?: boolean };
                    if (typeof data.seq === 'number') {
                        seq = data.seq;
                    }
                    if (data.changed && !closed) {
                        void fetchNotifications();
                    }
                } catch {
                    await new Promise((r) => window.setTimeout(r, 3000));
                }
            }
        };

        void pollRealtime();

        return () => {
            closed = true;
            window.clearInterval(timer);
        };
    }, [fetchNotifications]);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    async function enableBrowserPush() {
        if (typeof window === 'undefined' || !('Notification' in window)) return;
        const result = await Notification.requestPermission();
        setPerm(result);
        if (result === 'granted') {
            new Notification('TEMAN DAFTAR — Notifikasi Aktif', {
                body: 'Anda akan menerima notifikasi browser saat ada eskalasi petugas atau STOP baru.',
            });
            showIsland({
                id: 'push-enabled',
                title: 'Notifikasi Push Aktif',
                body: 'Eskalasi CS & STOP baru akan muncul langsung di sini.',
                severity: 'info',
                href: '/recovery-cases',
            });
        }
    }

    const sevStyle = (sev: NotificationItem['severity']) => {
        if (sev === 'urgent') return 'border-l-red-500 bg-red-50/50';
        if (sev === 'warning') return 'border-l-amber-500 bg-amber-50/50';
        return 'border-l-blue-500 bg-blue-50/40';
    };

    const islandAccent = (sev: NotificationItem['severity']) => {
        if (sev === 'urgent') return { dot: 'bg-[#ff453a]', ring: 'bg-[#ff453a]/20 text-[#ff6961]' };
        if (sev === 'warning') return { dot: 'bg-[#ff9f0a]', ring: 'bg-[#ff9f0a]/20 text-[#ffd60a]' };
        return { dot: 'bg-[#0a84ff]', ring: 'bg-[#0a84ff]/20 text-[#64d2ff]' };
    };

    return (
        <>
            {/* Apple Dynamic Island Floating Notification Pill (Expanded) */}
            {islandItem ? (
                <div
                    role="status"
                    aria-live="polite"
                    onMouseEnter={() => setIslandPaused(true)}
                    onMouseLeave={() => setIslandPaused(false)}
                    className="dynamic-island-enter fixed top-4 left-1/2 z-50 flex w-[min(94vw,520px)] items-center gap-3.5 rounded-[28px] bg-[#1c1c1e]/98 px-4 py-3.5 text-white shadow-[0_18px_48px_rgba(0,0,0,0.35)] ring-1 ring-white/14 backdrop-blur-xl"
                >
                    <span
                        className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${islandAccent(islandItem.severity).ring}`}
                    >
                        <Bell className="h-5 w-5" strokeWidth={2.2} />
                        <span
                            className={`absolute top-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-[#1c1c1e] ${islandAccent(islandItem.severity).dot}`}
                        />
                    </span>

                    <div className="min-w-0 flex-1 pr-1">
                        <div className="flex items-center gap-2">
                            <p className="truncate text-[14.5px] leading-tight font-semibold text-white">
                                {islandItem.title}
                            </p>
                            <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-bold tracking-[0.04em] uppercase ${
                                    islandItem.severity === 'urgent'
                                        ? 'bg-[#ff453a]/25 text-[#ff8a80]'
                                        : islandItem.severity === 'warning'
                                          ? 'bg-[#ff9f0a]/25 text-[#ffd60a]'
                                          : 'bg-[#0a84ff]/25 text-[#70d7ff]'
                                }`}
                            >
                                {islandItem.severity === 'urgent'
                                    ? 'Penting'
                                    : islandItem.severity === 'warning'
                                      ? 'Perhatian'
                                      : 'Info'}
                            </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-white/75">{islandItem.body}</p>
                    </div>

                    <Link
                        href={islandItem.href}
                        onClick={() => setIslandItem(null)}
                        className="shrink-0 rounded-full bg-white px-4 py-2 text-[12.5px] font-semibold text-[#1c1c1e] transition-transform hover:bg-white/90 active:scale-95"
                    >
                        Buka
                    </Link>
                    <button
                        type="button"
                        onClick={() => setIslandItem(null)}
                        aria-label="Tutup notifikasi"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/70 transition-colors hover:bg-white/18 hover:text-white"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            ) : null}

            <div ref={containerRef} className="relative">
                <button
                    type="button"
                    onClick={() => setOpen((v) => !v)}
                    className="relative flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.06] bg-white/90 text-[#1c1c1e] shadow-xs transition-all hover:bg-white active:scale-95"
                    aria-label={`Notifikasi (${items.length})`}
                >
                    <Bell className="h-[18px] w-[18px]" strokeWidth={1.9} />
                    {items.length > 0 ? (
                        <span className="tabular-nums absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#ff3b30] px-1 text-[10px] font-bold text-white ring-2 ring-white">
                            {items.length}
                        </span>
                    ) : null}
                </button>

                {open ? (
                    <div className="ios-glass absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-[20px] border border-black/[0.08] shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                            <span className="text-xs font-semibold text-slate-900">Notifikasi ({items.length})</span>
                            {perm === 'granted' ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                                    <Check className="h-3 w-3" />
                                    Push Aktif
                                </span>
                            ) : perm === 'default' ? (
                                <button
                                    type="button"
                                    onClick={enableBrowserPush}
                                    className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700 hover:bg-red-100"
                                >
                                    <BellRing className="h-3 w-3" />
                                    Aktifkan Push
                                </button>
                            ) : (
                                <span className="text-[10px] text-slate-400">Push tidak aktif</span>
                            )}
                        </div>

                        <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                            {items.length === 0 ? (
                                <p className="px-4 py-8 text-center text-xs text-slate-400">
                                    Tidak ada notifikasi aktif saat ini.
                                </p>
                            ) : (
                                items.map((item) => (
                                    <Link
                                        key={item.id}
                                        href={item.href}
                                        onClick={() => setOpen(false)}
                                        className={`block border-l-2 px-4 py-3 text-xs transition-colors hover:bg-slate-50 ${sevStyle(item.severity)}`}
                                    >
                                        <p className="font-semibold text-slate-900">{item.title}</p>
                                        <p className="mt-0.5 text-slate-600">{item.body}</p>
                                    </Link>
                                ))
                            )}
                        </div>

                        <div className="border-t border-slate-100 bg-white/60 px-4 py-2.5">
                            <button
                                type="button"
                                onClick={() => {
                                    setOpen(false);
                                    showIsland(
                                        items[0] ?? {
                                            id: 'island-preview',
                                            title: 'Dynamic Island Siap',
                                            body: 'Notifikasi eskalasi CS & STOP akan tampil di sini.',
                                            severity: 'info',
                                            href: '/recovery-cases',
                                        },
                                    );
                                }}
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1c1c1e] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-black"
                            >
                                <Sparkles className="h-3 w-3" />
                                Pratinjau Dynamic Island
                            </button>
                        </div>
                    </div>
                ) : null}
            </div>
        </>
    );
}
