import {
    ArrowRight,
    Brain,
    CheckCircle2,
    GitBranch,
    Headphones,
    MessageCircle,
    ShieldAlert,
    TrendingUp,
} from 'lucide-react';
import { useState } from 'react';

type DiagramTab = 'main' | 'predictive' | 'adaptive' | 'closed_loop';

const TABS: Array<{ id: DiagramTab; label: string }> = [
    { id: 'main', label: 'Alur Utama' },
    { id: 'predictive', label: 'Prioritas Risiko' },
    { id: 'adaptive', label: 'Strategi Adaptif' },
    { id: 'closed_loop', label: 'Closed-Loop & Handoff' },
];

export default function IntelligenceFlowDiagram() {
    const [tab, setTab] = useState<DiagramTab>('main');

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-sm font-semibold text-slate-900">Arsitektur Visual Sistem</h2>
                    <p className="text-[11px] text-slate-500">Diagram interaktif tanpa paragraf panjang</p>
                </div>
                <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1" role="tablist">
                    {TABS.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            role="tab"
                            aria-selected={tab === t.id}
                            onClick={() => setTab(t.id)}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                                tab === t.id
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {tab === 'main' ? (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 overflow-x-auto pb-1">
                    {[
                        {
                            label: 'Event Masuk',
                            sub: 'SimInvest / Mock',
                            icon: TrendingUp,
                            tone: 'bg-slate-100 text-slate-700',
                        },
                        {
                            label: 'Penilaian Risiko',
                            sub: 'Baseline / ML',
                            icon: Brain,
                            tone: 'bg-indigo-50 text-indigo-700',
                        },
                        {
                            label: 'Strategi Adaptif',
                            sub: 'Playbook + STOP',
                            icon: GitBranch,
                            tone: 'bg-amber-50 text-amber-800',
                        },
                        {
                            label: 'Pesan WA',
                            sub: 'Sandbox / SiMona',
                            icon: MessageCircle,
                            tone: 'bg-emerald-50 text-emerald-700',
                        },
                        {
                            label: 'Handoff CS',
                            sub: 'Kondisional',
                            icon: Headphones,
                            tone: 'bg-orange-50 text-orange-700',
                        },
                        {
                            label: 'Pelacakan Hasil',
                            sub: 'Closed-Loop',
                            icon: CheckCircle2,
                            tone: 'bg-blue-50 text-blue-700',
                        },
                    ].map((node, i, arr) => {
                        const Icon = node.icon;
                        return (
                            <div key={node.label} className="flex items-center gap-2">
                                <div
                                    className={`min-w-[118px] rounded-xl border border-slate-200/80 px-3 py-2.5 ${node.tone}`}
                                >
                                    <Icon className="h-4 w-4" />
                                    <p className="mt-1.5 text-xs font-semibold">{node.label}</p>
                                    <p className="text-[10px] opacity-80">{node.sub}</p>
                                </div>
                                {i < arr.length - 1 ? <ArrowRight className="h-4 w-4 shrink-0 text-slate-300" /> : null}
                            </div>
                        );
                    })}
                </div>
            ) : null}

            {tab === 'predictive' ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {[
                        { label: 'Gagal Berulang', weight: 'Tinggi', cls: 'border-red-200 bg-red-50 text-red-800' },
                        { label: 'Tahap e-KYC/KTP', weight: 'Tinggi', cls: 'border-red-200 bg-red-50 text-red-800' },
                        {
                            label: 'Lama Tidak Aktif',
                            weight: 'Sedang',
                            cls: 'border-amber-200 bg-amber-50 text-amber-800',
                        },
                        {
                            label: 'Durasi di Tahap',
                            weight: 'Sedang',
                            cls: 'border-amber-200 bg-amber-50 text-amber-800',
                        },
                        {
                            label: 'Jeda Tahap Lalu',
                            weight: 'Rendah',
                            cls: 'border-slate-200 bg-slate-50 text-slate-700',
                        },
                        {
                            label: 'Riwayat Bantuan',
                            weight: 'Mitigasi',
                            cls: 'border-emerald-200 bg-emerald-50 text-emerald-800',
                        },
                    ].map((f) => (
                        <div key={f.label} className={`rounded-lg border px-3 py-2.5 ${f.cls}`}>
                            <p className="text-[10px] font-semibold uppercase tracking-wide opacity-75">{f.weight}</p>
                            <p className="mt-1 text-xs font-semibold">{f.label}</p>
                        </div>
                    ))}
                </div>
            ) : null}

            {tab === 'adaptive' ? (
                <div className="mt-5 grid gap-3 md:grid-cols-4">
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                        <div className="flex items-center gap-1.5 text-red-700">
                            <ShieldAlert className="h-4 w-4" />
                            <span className="text-xs font-semibold">Cek Kepatuhan</span>
                        </div>
                        <p className="mt-1.5 text-[11px] text-red-900">STOP / Tanpa Izin → Tahan Pesan</p>
                    </div>
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                        <p className="text-xs font-semibold text-blue-800">Tahap 1</p>
                        <p className="mt-1.5 text-[11px] text-blue-900">Panduan sederhana kontekstual</p>
                    </div>
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                        <p className="text-xs font-semibold text-amber-800">Tahap 2</p>
                        <p className="mt-1.5 text-[11px] text-amber-900">Panduan alternatif (bukan ulang)</p>
                    </div>
                    <div className="rounded-xl border border-orange-200 bg-orange-50 p-3">
                        <p className="text-xs font-semibold text-orange-800">Tahap 3+</p>
                        <p className="mt-1.5 text-[11px] text-orange-900">Eskalasi langsung ke petugas CS</p>
                    </div>
                </div>
            ) : null}

            {tab === 'closed_loop' ? (
                <div className="mt-5 flex flex-wrap items-center gap-2">
                    {[
                        'Intervensi Dikirim',
                        'Pengguna Merespons',
                        'Lanjut Pendaftaran',
                        'Onboarding Selesai',
                        'Evaluasi Last-Touch (7 hari)',
                    ].map((step, i, arr) => (
                        <div key={step} className="flex items-center gap-2">
                            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800">
                                {step}
                            </span>
                            {i < arr.length - 1 ? <ArrowRight className="h-3.5 w-3.5 text-slate-300" /> : null}
                        </div>
                    ))}
                    <span className="ml-auto rounded-full bg-orange-50 px-3 py-1.5 text-[11px] font-medium text-orange-800 ring-1 ring-orange-200">
                        AI berhenti otomatis saat CS mengambil alih
                    </span>
                </div>
            ) : null}
        </div>
    );
}
