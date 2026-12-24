import { Form, Head } from '@inertiajs/react';
import { BookOpen, Plus } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import AppLayout from '../../layouts/AppLayout';
import type { KnowledgeArticle } from '../../types';

interface KnowledgeBaseProps {
    articles: KnowledgeArticle[];
}

export default function KnowledgeBaseIndex({ articles }: KnowledgeBaseProps) {
    return (
        <AppLayout
            title="Knowledge Base"
            subtitle="AI hanya boleh menggunakan artikel berstatus Approved sebagai referensi jawaban"
        >
            <Head title="Knowledge Base — TEMAN DAFTAR" />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div className="flex items-center gap-2">
                        <Plus className="h-4 w-4 text-red-600" />
                        <h2 className="text-sm font-semibold text-slate-900">Tambah Artikel Referensi</h2>
                    </div>

                    <Form action="/knowledge-base" method="post" className="mt-4 space-y-3">
                        {({ errors, processing }) => (
                            <>
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-700">Judul</label>
                                    <input
                                        name="title"
                                        required
                                        placeholder="Panduan Verifikasi Selfie e-KYC"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                                    />
                                    {errors.title ? <p className="mt-1 text-xs text-red-600">{errors.title}</p> : null}
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-700">Kategori</label>
                                    <select
                                        name="category"
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-red-600"
                                    >
                                        <option value="ekyc">e-KYC</option>
                                        <option value="document">Dokumen Identitas</option>
                                        <option value="risk_profile">Profil Risiko</option>
                                        <option value="npwp">NPWP</option>
                                        <option value="registration">Proses Pendaftaran</option>
                                        <option value="general">Bantuan Umum</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-700">Isi Artikel</label>
                                    <textarea
                                        name="content"
                                        required
                                        rows={5}
                                        placeholder="Tulis panduan terverifikasi tanpa rekomendasi investasi..."
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-700">
                                        Sumber Informasi (opsional)
                                    </label>
                                    <input
                                        name="source_url"
                                        type="text"
                                        placeholder="https://portal-resmi.example/panduan"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-red-600"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-700">
                                        Status Verifikasi
                                    </label>
                                    <select
                                        name="verification_status"
                                        defaultValue="draft"
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-red-600"
                                    >
                                        <option value="draft">Draft</option>
                                        <option value="approved">Approved</option>
                                        <option value="archived">Archived</option>
                                    </select>
                                </div>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan Artikel'}
                                </button>
                            </>
                        )}
                    </Form>
                </div>

                <div className="space-y-4 lg:col-span-2">
                    {articles.length === 0 ? (
                        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                            Belum ada artikel knowledge base.
                        </div>
                    ) : (
                        articles.map((article) => (
                            <div key={article.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <BookOpen className="h-4 w-4 text-slate-400" />
                                            <h3 className="text-sm font-semibold text-slate-900">{article.title}</h3>
                                        </div>
                                        <div className="mt-2 flex items-center gap-2">
                                            <StatusBadge status={article.category} />
                                            <StatusBadge status={article.verification_status} />
                                        </div>
                                    </div>
                                    <Form
                                        action={`/knowledge-base/${article.id}`}
                                        method="patch"
                                        className="flex gap-2"
                                    >
                                        {({ processing }) => (
                                            <>
                                                <input
                                                    type="hidden"
                                                    name="verification_status"
                                                    value={
                                                        article.verification_status === 'approved'
                                                            ? 'draft'
                                                            : 'approved'
                                                    }
                                                />
                                                <button
                                                    type="submit"
                                                    disabled={processing}
                                                    className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                                >
                                                    {article.verification_status === 'approved'
                                                        ? 'Jadikan Draft'
                                                        : 'Approve'}
                                                </button>
                                            </>
                                        )}
                                    </Form>
                                </div>
                                <p className="mt-3 text-sm leading-relaxed text-slate-600">{article.content}</p>
                                {article.source_url ? (
                                    <p className="mt-2 text-xs text-slate-400">Sumber: {article.source_url}</p>
                                ) : null}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
