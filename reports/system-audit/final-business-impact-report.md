# Laporan Akhir Dampak Bisnis — TEMAN DAFTAR

**Tanggal:** 2026-12-24  
**Produk:** TEMAN DAFTAR — *Predictive & Adaptive Onboarding Recovery Intelligence*  
**Mitra Studi Kasus:** PT Sinarmas Sekuritas (SimInvest / SiMona)

---

## 1. Fitur yang Benar-Benar Berjalan (Teruji Otomatis Lokal)

- **Business Funnel 8 Tahap** (`src/http/handlers/analytics.rs`, `resources/js/pages/Analytics/Index.tsx`):
  1. `registration_started` (Pendaftaran Dimulai)
  2. `onboarding_friction_detected` (Hambatan Terdeteksi)
  3. `recovery_eligible` (Layak Didampingi — punya kendala, `consent = granted`, bukan `verifying`)
  4. `recovery_intervention_sent` (Bantuan Dikirim — di luar `STOP`/`monitoring`)
  5. `user_responded` (Pengguna Merespons)
  6. `user_resumed_onboarding` (Lanjut Pendaftaran — pindah tahap)
  7. `onboarding_completed` (Onboarding Selesai — termasuk yang kemudian aktif)
  8. `account_activated` (Akun Aktif — **terpisah tegas** dari `onboarding_completed`)
- **Closed-Loop Last-Touch Attribution (7 hari / 168 jam):**
  - Maksimal **1 kredit konversi per calon investor** (anti-hitung ganda meski terjadi intervensi berulang).
  - Memantau `openWithinWindow` (≤7 hari) dan `expiredNoOutcome` (>7 hari) secara eksplisit.
- **Adaptive Recovery Strategy Bertahap:**
  - `ekyc`/`document`: panduan sederhana (tahap 1) → panduan alternatif berbeda (tahap 2) → eskalasi petugas (tahap 3+ atau 2× risiko tinggi).
  - `risk_profile`: penjelasan netral tanpa mengarahkan jawaban; `npwp`: KB resmi & eskalasi jika berulang.
  - `help_request_count` aktual dihitung dari jumlah pesan `applicant`.
- **Predictive Recovery Pipeline + Baseline Pembanding (`ml-service/generate_and_train.py`):**
  - Stratified split 70/15/15, tanpa fitur masa depan, `OneHotEncoder`/`StandardScaler` hanya di-fit di dalam train `Pipeline`, fallback otomatis `rule_fallback`.
  - **Hasil aktual evaluasi pada 2.500 baris sintetis (test split `n=375`):**

| Model | Precision | Recall | F1 | ROC-AUC | PR-AUC | Brier Score |
|---|---:|---:|---:|---:|---:|---:|
| `DummyClassifier` (majority prior) | 0.6427 | 1.0000 | 0.7825 | 0.5000 | 0.6427 | 0.2296 |
| `LogisticRegression` (balanced) | **0.7889** | 0.6515 | 0.7136 | **0.7321** | **0.8454** | **0.2077** |
| `XGBoost` (`xgb-synthetic-v1`) | 0.7714 | 0.6722 | **0.7184** | 0.7162 | 0.8129 | 0.2120 |

> **Temuan Jujur:** Karena dataset sintetis dibangkitkan dari *linear logit*, `LogisticRegression` sedikit mengungguli `XGBoost` pada ROC-AUC, PR-AUC, dan Brier calibration. Pemilihan model produksi **wajib** diuji ulang pada dataset historis asli perusahaan.

- **Kalkulator Skenario Bisnis Interaktif (`Laporan`):** memisahkan data aktual vs input asumsi (`Konservatif`, `Moderat`, `Optimistis`), menghitung tambahan penyelesaian onboarding, total biaya estimasi, biaya per recovery, dan beban CS yang terhindar.
- **Dashboard 5 Menu (Recovery Action Center):** `Ringkasan`, `Kasus Recovery`, `Percakapan`, `Laporan`, `Pengaturan`, dengan RBAC `403` untuk role `cs` pada `/model-performance`.

---

## 2. Fitur yang Masih Simulasi / Belum Terverifikasi

- **Meta Business Agent:** `unverified_not_connected` (adapter terpisah, tidak disamarkan dengan Gemini).
- **WhatsApp Business Platform Cloud API:** berjalan dalam mode `sandbox` lokal.
- **Webhook SimInvest:** menggunakan mock event dengan label `SIMULATION`.
- **Dataset XGBoost:** 2.500 baris sintetis (bukan data historis SimInvest).
- **Gemini API:** dipakai khusus sebagai adapter prototipe lokal percakapan berbasis KB `approved`.

---

## 3. Dampak Bisnis yang Dapat Diukur vs 4. Masih Berupa Hipotesis

| Kategori | Metrik / Klaim | Status |
|---|---|---|
| **Dapat diukur sekarang** (di sistem/simulasi) | Funnel 8 tahap, *Onboarding Completion Rate*, *Onboarding Resumption Rate*, *Human Handoff Rate*, *Average Resolution Time*, *Last-Touch Attribution* per strategi, *STOP Rate* | **Terimplementasi & Teruji** (`SIMULATION`) |
| **Masih hipotesis** (dilarang diklaim sebelum pilot) | *Recovery Conversion Uplift* (+X poin %), *Cost per Recovered Applicant* aktual, penghematan jam kerja CS aktual, kenaikan *Account Activation Rate* | **Menunggu Pilot Terkontrol** |

---

## 5. Kebutuhan Data dari Perusahaan

1. Dataset onboarding historis teranonimisasi (3–6 bulan) mencakup: tahap, durasi, jumlah gagal, delay antar-tahap, status selesai, dan status aktivasi akun terpisah.
2. Riwayat biaya operasional aktual (tarif pesan WhatsApp Business per kategori template & biaya rata-rata penanganan tiket CS).
3. Dokumen SOP & FAQ resmi terbaru untuk `Knowledge Base` berstatus `approved`.

## 6. Kebutuhan Integrasi Resmi

1. Event/webhook resmi status pendaftaran SimInvest (autentikasi HMAC/secret & `idempotency_key`).
2. Izin & kredensial resmi WhatsApp Business Platform / Meta Business Agent yang terhubung ke **SiMona**.
3. Integrasi antrean CS/CRM internal untuk sinkronisasi *human handoff* dan status resolusi.
4. Persetujuan Legal, Compliance, dan UU PDP (termasuk mekanisme *explicit opt-in* & `STOP`).

## 7. Rancangan Pilot Terkontrol

Dokumen rancangan lengkap tersedia di `docs/07-pilot-design.md`:
- Kelompok Kontrol (layanan standar SiMona/CS) vs Treatment (layanan standar + pendampingan TEMAN DAFTAR).
- Randomisasi terstratifikasi 50/50, kriteria peserta & jendela pengamatan identik (14 hari + 7 hari attribution window).
- Larangan eksperimen pada profil risiko investasi, keputusan e-KYC, atau informasi sensitif.
- Kriteria *stop/rollback* otomatis jika rasio `STOP` atau insiden kepatuhan melewati ambang batas.

---

## 8. Risiko, Keterbatasan & Validasi Akhir

| Pengujian | Status | Bukti |
|---|---|---|
| `npm run check:fix` | **PASS** | 23 file, 0 warning/error |
| `npm run types:check` | **PASS** | Exit code `0` |
| `npm run build` | **PASS** | 3.133 modul dalam `11.83s` |
| `ml-service/generate_and_train.py` | **PASS** | `metrics.json` terbarui dengan `baseline_comparison` |
| `cargo test --test teman_daftar` | **PASS** | **27 passed; 0 failed** (`7.78s`), mencakup test baru `business_funnel_separates_completed_from_activated_and_deduplicates_last_touch` |
| Playwright desktop/mobile | **NOT TESTED** | `@playwright/test` dan `playwright.config.ts` tidak terpasang di `node_modules` |

**Risiko utama:**
1. Angka simulasi dan kalkulator skenario **bukan** bukti pendapatan, keuntungan, atau dampak kausal.
2. Pada data sintetis linear, `LogisticRegression` lebih baik dari `XGBoost`; re-benchmark wajib dilakukan pada data aktual perusahaan.
3. Tanpa *explicit opt-in* dan integrasi resmi perusahaan, TEMAN DAFTAR hanya berjalan di lingkungan prototipe lokal.

