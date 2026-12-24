# Tahap 3 — AI/ML Design
## TEMAN DAFTAR — Adaptive Onboarding Recovery Intelligence

---

## 1. Pembagian Tanggung Jawab Teknologi

| Teknologi | Tanggung Jawab | Batasan Keras (Hard Boundary) |
|---|---|---|
| **XGBoost (Python FastAPI)** | Memprediksi `drop_off_probability` (0–1), `risk_tier` (`low`/`medium`/`high`), dan faktor risiko utama. | **Tidak boleh** mengirim pesan, menentukan consent, atau mengubah status akun. |
| **Rule-Based Engine (Laravel Rust)** | Menentukan *Next Best Recovery Action* (NBRA), memeriksa consent/STOP, frekuensi pengingat, idempotency, dan auto-resolve. | Sumber kebenaran (*single source of truth*) keputusan operasional. |
| **RAG (Approved KB Retrieval)** | Mengambil artikel resmi perusahaan berstatus `approved` paling relevan (berbasis skor token & kategori tahap). | Mengabaikan artikel `draft`/`archived`. |
| **Gemini LLM** | Memahami bahasa alami dan menyusun jawaban ramah berbasis konteks tahap + artikel RAG. | Tidak boleh mengarang syarat, memberi saran investasi, atau memilih profil risiko. |
| **Friction Classifier** | Mengelompokkan kendala ke `friction_tag` (`selfie_lighting`, `ktp_blur_or_crop`, `risk_term_confusion`, `npwp_missing_or_unclear`, dll.). | Tidak menyimpan konten dokumen identitas/OTP. |
| **Analytics (Aggregate)** | Mengukur efektivitas NBRA dan pola friksi per tahap. | Zero PII (`full_name`, `phone_simulated`, `applicant_code` dikecualikan). |

---

## 2. Rancangan Dataset Sintetis XGBoost

> **Peringatan Penting:** Dataset sintetis **hanya** digunakan untuk pengembangan pipeline, demonstrasi arsitektur, dan pengujian awal. **Jangan** mengklaim akurasi produksi sebelum model dilatih ulang menggunakan data historis nyata perusahaan yang telah di-anonimisasi.

### Definisi Target & Label
- `onboarding_completion_label`:
  - `1` = **Drop-off** (calon investor berhenti dan tidak menyelesaikan onboarding dalam jendela observasi 7 hari).
  - `0` = **Completed** (calon investor berhasil menyelesaikan onboarding).
- **Target kelas positif = `1` (Drop-off)** karena tujuan bisnis adalah mendeteksi pengguna berisiko tinggi agar mendapat bantuan tepat waktu.

### Fitur Input

| Fitur | Tipe | Deskripsi & Alasan Bisnis |
|---|---|---|
| `onboarding_stage` | Kategorikal | `registration`, `document_upload`, `ekyc`, `risk_profile`, `npwp` |
| `time_in_stage` | Numerik (jam) | Durasi pengguna tertahan di tahap saat ini |
| `failed_attempts` | Integer | Jumlah kegagalan upload/e-KYC pada tahap ini |
| `help_request_count` | Integer | Frekuensi permintaan bantuan atau pesan tanya |
| `previous_stage_delay` | Numerik (jam) | Keterlambatan menyelesaikan tahap sebelumnya |
| `last_activity_hours` | Numerik (jam) | Lama waktu sejak aktivitas terakhir |

### Feature Engineering
- `failure_rate_per_hour = failed_attempts / max(time_in_stage, 0.5)` — membedakan pengguna yang *stuck* karena gagal cepat vs hanya jeda istirahat.
- `is_friction_stage` — indikator biner untuk tahap friksi tinggi (`ekyc`, `document_upload`).
- `inactivity_ratio = last_activity_hours / max(time_in_stage, 0.5)` — mendeteksi kecenderungan *abandonment*.

### Preprocessing & Pencegahan Data Leakage
1. **Stratified Split** menjadi **Train (70%) / Validation (15%) / Test (15%)**.
2. Seluruh encoder (`OneHotEncoder`) dan parameter preprocessing di-`fit` **hanya pada Train set** menggunakan `sklearn.pipeline.Pipeline` + `ColumnTransformer`.
3. Tidak menggunakan fitur masa depan (*post-outcome features* seperti `resolved_at`, `onboarding_completed_at`, atau `recovery_case_status`).
4. **Class Imbalance:** Dihitung otomatis `scale_pos_weight = count(neg) / count(pos)` pada Train set agar model tidak bias ke kelas mayoritas.

### Metrik Evaluasi & Interpretabilitas
- **Precision** (menghindari terlalu banyak *false alarm* / pesan tidak perlu).
- **Recall** (menangkap sebanyak mungkin pengguna berisiko drop-off).
- **F1-Score** (keseimbangan precision & recall).
- **ROC-AUC** & **PR-AUC** (PR-AUC sangat krusial saat distribusi kelas tidak seimbang).
- **Feature Importance (gain/weight)** dilaporkan di `ml-service/artifacts/metrics.json` untuk auditabilitas.

### Batasan Dataset Sintetis
1. Korelasi dibangun berdasarkan hipotesis domain, bukan distribusi empiris SimInvest.
2. Tidak mencerminkan variasi musiman, kampanye akuisisi, atau segmen demografis nyata.
3. Metrik evaluasi dari data sintetis **bukan** klaim performa produksi.

---

## 3. Adaptive Recovery Strategy — Next Best Recovery Action (NBRA)

| Kondisi (Urutan Prioritas Deterministik) | `recommended_action` | Penjelasan |
|---|---|---|
| `onboarding_status` ∈ `{completed, activated}` | `none_completed` | Tidak ada intervensi; kasus otomatis `resolved` / `closed`. |
| `consent_status != 'granted'` | `respect_stop_no_contact` | **Hard rule kepatuhan.** ML tidak boleh meng-override consent. |
| `failed_attempts >= 2` **dan** `risk_tier == 'high'` | `proactive_human_handoff` | Pengguna mengalami kendala berulang & risiko tinggi; eskalasi cepat ke CS. |
| `risk_tier == 'high'` (kegagalan pertama) | `guided_step_recovery` | Panduan terstruktur langkah demi langkah berbasis RAG/KB `approved`. |
| `risk_tier == 'medium'` | `light_education` | Penjelasan singkat relevan sesuai tahap & friction tag. |
| `risk_tier == 'low'` | `wait_quietly` | Beri waktu pengguna menyelesaikan mandiri (hindari *message fatigue*). |

---

## 4. Friction Intelligence (Zero PII)

Data yang diagregasi:
- Distribusi `friction_tag` (`selfie_lighting`, `ktp_blur_or_crop`, `risk_term_confusion`, `npwp_missing_or_unclear`, `consent_missing`, `general_onboarding`).
- Distribusi `risk_tier` (`low` / `medium` / `high`).
- Efektivitas `recommended_action` (total kasus, jumlah `resolved`, tingkat pemulihan per strategi).

**Larangan PII:** Dashboard & endpoint `/api/analytics/friction` tidak pernah memuat `full_name`, `phone_simulated`, `applicant_code`, atau isi dokumen.

---

## 5. AI Guardrails (Defense-in-Depth)

1. **Input Guardrail:** Deteksi perintah `STOP`/`berhenti` → cabut consent seketika; deteksi indikasi pengiriman dokumen identitas (`KTP`, `NPWP`, `selfie`, `OTP`, `PIN`) → blokir penerusan ke LLM, jangan simpan isi sensitif, kirim peringatan.
2. **Policy Guardrail:** Deteksi permintaan rekomendasi saham, prediksi keuntungan, atau pemilihan profil risiko → tolak sopan dan arahkan keputusan mandiri.
3. **RAG Grounding:** Prompt Gemini hanya menerima artikel `verification_status == 'approved'`.
4. **Output Fallback:** Jika Gemini timeout/error/key kosong, gunakan jawaban deterministik dari artikel KB `approved` atau eskalasi ke CS.
5. **Audit Trail:** Setiap aksi penting dicatat ke `audit_logs` tanpa menyertakan payload sensitif.

