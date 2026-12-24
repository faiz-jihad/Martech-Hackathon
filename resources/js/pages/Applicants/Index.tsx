import { Head, Link, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
import AppLayout from '../../layouts/AppLayout';

interface ApplicantRow {
    id: number;
    applicant_code: string;
    full_name: string;
    masked_phone: string;
    issue_label: string;
    simple_status: string;
    recovery_case_id: number | null;
    current_stage: string;
    onboarding_status: string;
    last_activity_at: string;
}

interface ApplicantsIndexProps {
    applicants: ApplicantRow[];
    filters: {
        search?: string;
        status?: string;
        stage?: string;
    };
}

const STATUS_STYLE: Record<string, string> = {
    'Perlu Bantuan': 'bg-amber-50 text-amber-800 ring-amber-200',
    'Sedang Dibantu AI': 'bg-blue-50 text-blue-700 ring-blue-200',
    'Menunggu Petugas': 'bg-orange-50 text-orange-800 ring-orange-200',
    'Sedang Diverifikasi': 'bg-cyan-50 text-cyan-800 ring-cyan-200',
    Selesai: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

export default function ApplicantsIndex({ applicants, filters }: ApplicantsIndexProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [statusFilter, setStatusFilter] = useState('');
    const [stage, setStage] = useState(filters.stage ?? '');

    function applyServerFilters(next: { search?: string; stage?: string }) {
        router.get('/applicants', next, { preserveState: true, replace: true });
    }

    const visibleApplicants = statusFilter ? applicants.filter((a) => a.simple_status === statusFilter) : applicants;

    return (
        <AppLayout
            title="Calon Investor"
            subtitle="Daftar pengguna yang sedang mendaftar atau membutuhkan pendampingan"
        >
            <Head title="Calon Investor — TEMAN DAFTAR" />

            <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="relative min-w-[220px] flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') applyServerFilters({ search, stage });
                        }}
                        placeholder="Cari nama atau kode pengguna..."
                        className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
                    />
                </div>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-red-600"
                >
                    <option value="">Semua Status</option>
                    <option value="Perlu Bantuan">Perlu Bantuan</option>
                    <option value="Sedang Dibantu AI">Sedang Dibantu AI</option>
                    <option value="Menunggu Petugas">Menunggu Petugas</option>
                    <option value="Sedang Diverifikasi">Sedang Diverifikasi</option>
                    <option value="Selesai">Selesai</option>
                </select>
                <select
                    value={stage}
                    onChange={(e) => {
                        setStage(e.target.value);
                        applyServerFilters({ search, stage: e.target.value });
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-red-600"
                >
                    <option value="">Semua Tahap</option>
                    <option value="registration">Registrasi</option>
                    <option value="document_upload">Unggah KTP</option>
                    <option value="ekyc">Verifikasi Wajah</option>
                    <option value="risk_profile">Profil Risiko</option>
                    <option value="npwp">NPWP</option>
                </select>
                <button
                    type="button"
                    onClick={() => applyServerFilters({ search, stage })}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                    Cari
                </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                            <tr>
                                <th className="px-6 py-3">Calon Investor</th>
                                <th className="px-6 py-3">Kendala</th>
                                <th className="px-6 py-3">Status</th>
                                <th className="px-6 py-3 text-right">Tindakan</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {visibleApplicants.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-10 text-center text-sm text-slate-500">
                                        Tidak ada calon investor yang sesuai filter.
                                    </td>
                                </tr>
                            ) : (
                                visibleApplicants.map((applicant) => (
                                    <tr key={applicant.id} className="hover:bg-slate-50/70">
                                        <td className="px-6 py-3.5">
                                            <div className="font-medium text-slate-900">{applicant.full_name}</div>
                                            <div className="text-xs text-slate-400">
                                                {applicant.applicant_code} · {applicant.masked_phone}
                                            </div>
                                        </td>
                                        <td className="px-6 py-3.5 text-slate-700">{applicant.issue_label}</td>
                                        <td className="px-6 py-3.5">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                                                    STATUS_STYLE[applicant.simple_status] ??
                                                    'bg-slate-100 text-slate-600 ring-slate-200'
                                                }`}
                                            >
                                                {applicant.simple_status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3.5 text-right">
                                            <Link
                                                href={`/applicants/${applicant.id}`}
                                                className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-red-300 hover:text-red-700"
                                            >
                                                Lihat Detail
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppLayout>
    );
}
