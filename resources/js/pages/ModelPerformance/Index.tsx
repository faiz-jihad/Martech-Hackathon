import { Head } from '@inertiajs/react';
import { Activity, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import AppLayout from '../../layouts/AppLayout';

interface MetricsBlock {
    precision: number;
    recall: number;
    f1_score: number;
    roc_auc: number;
    pr_auc: number;
    brier_score?: number;
    confusion_matrix: { tn: number; fp: number; fn: number; tp: number };
}

interface ThresholdRow {
    threshold: number;
    precision: number;
    recall: number;
    f1_score: number;
    roc_auc: number;
    pr_auc: number;
}

interface ModelMetrics {
    model_version: string;
    disclaimer: string;
    dataset: {
        total_rows: number;
        train_rows: number;
        val_rows: number;
        test_rows: number;
        positive_class_label: string;
        positive_rate: number;
        scale_pos_weight: number;
    };
    validation_metrics: MetricsBlock;
    test_metrics: MetricsBlock;
    threshold_analysis?: ThresholdRow[];
    feature_importance: Array<{ feature: string; importance: number }>;
}

interface ModelPerformanceProps {
    metrics: ModelMetrics | null;
    serviceStatus: {
        configuredUrl: string | null;
        online: boolean;
        modelLoaded: boolean;
        fallbackMode: string;
    };
}

export default function ModelPerformanceIndex({ metrics, serviceStatus }: ModelPerformanceProps) {
    return (
        <AppLayout
            title="Model Performance (XGBoost)"
            subtitle="Evaluasi aktual model prediksi risiko drop-off dari ml-service/artifacts/metrics.json (tanpa angka hardcoded)"
        >
            <Head title="Model Performance — TEMAN DAFTAR" />

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
                <div className="flex items-center gap-3">
                    {serviceStatus.online && serviceStatus.modelLoaded ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                        <AlertTriangle className="h-5 w-5 text-amber-600" />
                    )}
                    <div>
                        <p className="text-sm font-semibold text-slate-900">
                            XGBoost Sidecar:{' '}
                            {serviceStatus.online && serviceStatus.modelLoaded
                                ? 'ONLINE (Aktif)'
                                : 'OFFLINE (Rule Fallback)'}
                        </p>
                        <p className="font-mono text-xs text-slate-500">
                            {serviceStatus.configuredUrl ?? 'ML_SERVICE_URL belum dikonfigurasi'}
                        </p>
                    </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
                    <Activity className="h-3.5 w-3.5" />
                    Dataset Sintetis · Bukan Klaim Akurasi Produksi
                </span>
            </div>

            {!metrics ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    Artifact <code>ml-service/artifacts/metrics.json</code> belum ditemukan. Jalankan{' '}
                    <code>python ml-service/generate_and_train.py</code>.
                </div>
            ) : (
                <>
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-6">
                        {[
                            { label: 'Precision (Test)', value: metrics.test_metrics.precision.toFixed(4) },
                            { label: 'Recall (Test)', value: metrics.test_metrics.recall.toFixed(4) },
                            { label: 'F1-Score (Test)', value: metrics.test_metrics.f1_score.toFixed(4) },
                            { label: 'ROC-AUC (Test)', value: metrics.test_metrics.roc_auc.toFixed(4) },
                            { label: 'PR-AUC (Test)', value: metrics.test_metrics.pr_auc.toFixed(4) },
                            {
                                label: 'Brier Score',
                                value:
                                    metrics.test_metrics.brier_score !== undefined
                                        ? metrics.test_metrics.brier_score.toFixed(4)
                                        : '—',
                            },
                        ].map((card) => (
                            <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                                <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900">{card.value}</p>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 grid gap-6 lg:grid-cols-2">
                        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                            <h2 className="text-sm font-semibold text-slate-900">Feature Importance (Top 10)</h2>
                            <div className="mt-4 h-72">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={metrics.feature_importance} layout="vertical">
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                        <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                                        <YAxis
                                            dataKey="feature"
                                            type="category"
                                            width={170}
                                            tick={{ fontSize: 10, fill: '#475569' }}
                                        />
                                        <Tooltip />
                                        <Bar dataKey="importance" fill="#4f46e5" radius={[0, 6, 6, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                            <h2 className="text-sm font-semibold text-slate-900">Confusion Matrix (Test Set)</h2>
                            <p className="mt-0.5 text-xs text-slate-500">
                                Split stratified: Train {metrics.dataset.train_rows} / Val {metrics.dataset.val_rows} /
                                Test {metrics.dataset.test_rows} · Positive rate:{' '}
                                {(metrics.dataset.positive_rate * 100).toFixed(1)}%
                            </p>
                            <div className="mt-6 grid grid-cols-2 gap-4 text-center">
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                                    <p className="text-xs font-medium text-emerald-700">True Negative (TN)</p>
                                    <p className="mt-1 font-mono text-3xl font-semibold text-emerald-900">
                                        {metrics.test_metrics.confusion_matrix.tn}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
                                    <p className="text-xs font-medium text-amber-700">False Positive (FP)</p>
                                    <p className="mt-1 font-mono text-3xl font-semibold text-amber-900">
                                        {metrics.test_metrics.confusion_matrix.fp}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-red-200 bg-red-50 p-5">
                                    <p className="text-xs font-medium text-red-700">False Negative (FN)</p>
                                    <p className="mt-1 font-mono text-3xl font-semibold text-red-900">
                                        {metrics.test_metrics.confusion_matrix.fn}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-5">
                                    <p className="text-xs font-medium text-indigo-700">True Positive (TP)</p>
                                    <p className="mt-1 font-mono text-3xl font-semibold text-indigo-900">
                                        {metrics.test_metrics.confusion_matrix.tp}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {metrics.threshold_analysis && metrics.threshold_analysis.length > 0 ? (
                        <div className="mt-6 rounded-xl border border-slate-200 bg-white shadow-xs">
                            <div className="border-b border-slate-200 px-5 py-4">
                                <h2 className="text-sm font-semibold text-slate-900">Threshold Analysis (Test Set)</h2>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 text-xs font-medium text-slate-500 uppercase">
                                        <tr>
                                            <th className="px-5 py-3">Threshold</th>
                                            <th className="px-5 py-3">Precision</th>
                                            <th className="px-5 py-3">Recall</th>
                                            <th className="px-5 py-3">F1-Score</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 font-mono text-xs">
                                        {metrics.threshold_analysis.map((row) => (
                                            <tr key={row.threshold} className="hover:bg-slate-50/70">
                                                <td className="px-5 py-3 font-semibold">{row.threshold.toFixed(1)}</td>
                                                <td className="px-5 py-3">{row.precision.toFixed(4)}</td>
                                                <td className="px-5 py-3">{row.recall.toFixed(4)}</td>
                                                <td className="px-5 py-3">{row.f1_score.toFixed(4)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : null}

                    <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                        <strong>Disclaimer ({metrics.model_version}):</strong> {metrics.disclaimer}
                    </div>
                </>
            )}
        </AppLayout>
    );
}
