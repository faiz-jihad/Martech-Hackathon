import { Brain, CheckCircle2, GitBranch, Headphones, MessageCircle, ShieldAlert, TrendingUp } from 'lucide-react';
import { type ComponentType, useState } from 'react';

type DiagramTab = 'main' | 'predictive' | 'adaptive' | 'closed_loop';

interface StepNode {
    title: string;
    sub: string;
    icon: ComponentType<{ className?: string }>;
    ring: string;
}

const TABS: Array<{ id: DiagramTab; label: string }> = [
    { id: 'main', label: 'Alur Utama' },
    { id: 'predictive', label: 'Prioritas Risiko' },
    { id: 'adaptive', label: 'Strategi Adaptif' },
    { id: 'closed_loop', label: 'Closed-Loop' },
];

const STEP_DATA: Record<DiagramTab, StepNode[]> = {
    main: [
        { title: 'Event Masuk', sub: 'SimInvest / Mock', icon: TrendingUp, ring: 'bg-[#f2f2f7] text-[#1c1c1e]' },
        { title: 'Penilaian Risiko', sub: 'Baseline / ML', icon: Brain, ring: 'bg-[#5856d6]/12 text-[#5856d6]' },
        { title: 'Strategi Adaptif', sub: 'Playbook + STOP', icon: GitBranch, ring: 'bg-[#ff9500]/14 text-[#d97706]' },
        { title: 'Pesan WA', sub: 'Sandbox / SiMona', icon: MessageCircle, ring: 'bg-[#34c759]/14 text-[#1e8e3e]' },
        { title: 'Handoff CS', sub: 'Kondisional', icon: Headphones, ring: 'bg-[#ff3b30]/12 text-[#ff3b30]' },
        { title: 'Pelacakan Hasil', sub: 'Closed-Loop', icon: CheckCircle2, ring: 'bg-[#007aff]/12 text-[#007aff]' },
    ],
    predictive: [
        { title: 'Gagal Berulang', sub: 'Bobot tinggi', icon: Brain, ring: 'bg-[#ff3b30]/12 text-[#ff3b30]' },
        { title: 'Tahap e-KYC/KTP', sub: 'Bobot tinggi', icon: ShieldAlert, ring: 'bg-[#ff3b30]/12 text-[#ff3b30]' },
        { title: 'Lama Tidak Aktif', sub: 'Bobot sedang', icon: TrendingUp, ring: 'bg-[#ff9500]/14 text-[#d97706]' },
        { title: 'Durasi Tahap', sub: 'Bobot sedang', icon: GitBranch, ring: 'bg-[#ff9500]/14 text-[#d97706]' },
        {
            title: 'Riwayat Bantuan',
            sub: 'Mitigasi risiko',
            icon: CheckCircle2,
            ring: 'bg-[#34c759]/14 text-[#1e8e3e]',
        },
    ],
    adaptive: [
        {
            title: 'Cek Kepatuhan',
            sub: 'STOP → tahan pesan',
            icon: ShieldAlert,
            ring: 'bg-[#ff3b30]/12 text-[#ff3b30]',
        },
        { title: 'Tahap 1', sub: 'Panduan kontekstual', icon: MessageCircle, ring: 'bg-[#007aff]/12 text-[#007aff]' },
        { title: 'Tahap 2', sub: 'Panduan alternatif', icon: GitBranch, ring: 'bg-[#ff9500]/14 text-[#d97706]' },
        { title: 'Tahap 3+', sub: 'Eskalasi petugas CS', icon: Headphones, ring: 'bg-[#ff3b30]/12 text-[#ff3b30]' },
    ],
    closed_loop: [
        { title: 'Intervensi', sub: 'Pesan dikirim', icon: MessageCircle, ring: 'bg-[#007aff]/12 text-[#007aff]' },
        { title: 'Respons', sub: 'Balasan pengguna', icon: TrendingUp, ring: 'bg-[#5856d6]/12 text-[#5856d6]' },
        { title: 'Lanjut Daftar', sub: 'Pindah tahap', icon: GitBranch, ring: 'bg-[#ff9500]/14 text-[#d97706]' },
        { title: 'Selesai', sub: 'Atribusi 7 hari', icon: CheckCircle2, ring: 'bg-[#34c759]/14 text-[#1e8e3e]' },
    ],
};

export default function IntelligenceFlowDiagram() {
    const [tab, setTab] = useState<DiagramTab>('main');
    const steps = STEP_DATA[tab];

    return (
        <div className="ios-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1c1c1e]">
                        Arsitektur Visual Sistem
                    </h2>
                    <p className="text-[11px] text-[#8e8e93]">Alur kerja bertahap</p>
                </div>
                <div className="flex flex-wrap gap-1 rounded-full bg-[#f2f2f7] p-1" role="tablist">
                    {TABS.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            role="tab"
                            aria-selected={tab === t.id}
                            onClick={() => setTab(t.id)}
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                                tab === t.id
                                    ? 'bg-white text-[#1c1c1e] shadow-xs'
                                    : 'text-[#636366] hover:text-[#1c1c1e]'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Clean iOS Connected Stepper */}
            <div className="mt-6 overflow-x-auto pb-1">
                <ol
                    className="relative grid min-w-[540px] gap-2"
                    style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
                >
                    {/* Connecting hairline track behind icons */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-[21px] right-[8%] left-[8%] h-[2px] rounded-full bg-black/[0.07]"
                    />

                    {steps.map((step, idx) => {
                        const Icon = step.icon;
                        return (
                            <li key={step.title} className="relative flex flex-col items-center px-1 text-center">
                                <div className="relative">
                                    <div
                                        className={`flex h-11 w-11 items-center justify-center rounded-full ring-4 ring-white ${step.ring}`}
                                    >
                                        <Icon className="h-[18px] w-[18px]" />
                                    </div>
                                    <span className="tabular-nums absolute -top-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#1c1c1e] text-[9px] font-bold text-white ring-2 ring-white">
                                        {idx + 1}
                                    </span>
                                </div>
                                <p className="mt-3 text-[12px] font-semibold tracking-[-0.01em] text-[#1c1c1e]">
                                    {step.title}
                                </p>
                                <p className="mt-0.5 text-[11px] text-[#8e8e93]">{step.sub}</p>
                            </li>
                        );
                    })}
                </ol>
            </div>

            {tab === 'closed_loop' ? (
                <p className="mt-4 rounded-[12px] bg-[#ff9500]/10 px-3.5 py-2 text-center text-[11px] font-medium text-[#8a4d00]">
                    AI berhenti otomatis saat CS mengambil alih percakapan
                </p>
            ) : null}
        </div>
    );
}
