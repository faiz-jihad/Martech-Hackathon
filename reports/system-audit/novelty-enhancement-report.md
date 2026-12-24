# Laporan Novelty Enhancement & Admin Redesign — TEMAN DAFTAR

**Tanggal:** 2026-12-24  
**Fokus Inovasi:** *Predictive and Adaptive Onboarding Recovery Intelligence*  
**Lingkungan:** Prototipe Lokal (Laravel for Rust 0.5 + Inertia/React/TypeScript + SQLite + Python FastAPI/XGBoost 3.2.0)

---

## 1. Audit Fitur Existing

| Komponen | Status Aktual | Lokasi Utama | Catatan Audit |
|---|---|---|---|
| Event Ingestion & Idempotency | Berjalan lokal (mock webhook) | `src/actions/recovery.rs` | `db::transaction`, `idempotency_key`, fail-closed webhook secret |
| Predictive Risk Scoring (XGBoost + Fallback) | Berjalan lokal (data sintetis) | `ml-service/generate_and_train.py`, `src/actions/ml.rs` | Leakage-free 70/15/15 split, `scale_pos_weight`, Brier `0.212`, fallback `rule_fallback`. **Bug lama diperbaiki:** `help_request_count` sebelumnya di-hardcode `0`, kini dihitung dari jumlah pesan `applicant` aktual |
| Adaptive Recovery Strategy | Diperkuat (multi-tahap) | `src/actions/recovery.rs` | Sebelumnya hanya membaca `risk_tier` & `failed_attempts`; kini memakai `decide_adaptive_action` (tahap 1 → panduan alternatif tahap 2 → eskalasi petugas tahap 3+, menghormati `prior_response_status` & `STOP`) |
| Closed-Loop Recovery Intelligence | Baru dibangun | `database/migrations/2026_12_24_000007_create_recovery_interventions_table.rs`, `src/models/recovery_intervention.rs` | Mencatat setiap intervensi, respons pengguna, status lanjut daftar, kebutuhan petugas, dan penyelesaian |
| Conversational AI & Guardrails | Prototipe lokal | `src/actions/ai.rs` | Memakai KB `approved`, blokir prompt injection/rekomendasi saham/data sensitif (NIK/NPWP/OTP diredaksi). **Meta Business Agent belum terhubung** |
| Human Handoff & STOP Compliance | Berjalan lokal | `src/actions/ai.rs`, `src/http/handlers/recovery_cases.rs` | AI otomatis berhenti saat handoff atau `STOP`; batas maks 2 pengingat, jeda 24 jam, tahan saat `VERIFICATION_PROCESSING` |
| WhatsApp Cloud API Adapter | Dual-mode (`sandbox` aktif) | `src/actions/whatsapp.rs` | Webhook GET/POST & HMAC `X-Hub-Signature-256` siap; kredensial produksi Meta belum tersedia |
| Simulation Center (12 Skenario) | Berjalan lokal | `src/actions/simulation.rs` | Seluruh data berlabel `SIMULATION` dengan 8-step `recovery_traces` |
| Language Clarity Testing | Berjalan lokal | `src/actions/clarity.rs` | 30 pertanyaan sintetis + evaluasi manual manusia |
| RBAC Panel Teknis | Diperkuat | `src/http/handlers/model_performance.rs`, `Settings/Index.tsx` | Role `cs` kini ditolak `403` pada `/model-performance` dan link teknis disembunyikan dari non-admin |

---

## 2. Matriks Perbandingan dengan Sistem Perusahaan

> **Prinsip Kejujuran:** Kemampuan internal PT Sinarmas Sekuritas / SimInvest **tidak dikarang**. Yang terverifikasi dari sumber publik resmi hanya keberadaan asisten virtual WhatsApp **SiMona** (`0887-5050-700`), hotline `150 555`, dan email `cs@sinarmassekuritas.co.id`.

| Fitur | Sistem Perusahaan | TEMAN DAFTAR | Nilai Pembeda |
|---|---|---|---|
| FAQ otomatis | **BELUM TERVERIFIKASI** (SiMona ada secara publik, cakupan internal belum diaudit) | Prototipe (KB `approved` + fallback aman) | **Rendah** jika hanya sama |
| WhatsApp chatbot | **BELUM TERVERIFIKASI** (SiMona aktif; API internal belum diketahui) | Simulasi/Sandbox (bukan kanal tandingan) | **Rendah** jika berdiri sendiri |
| Human handoff | **BELUM TERVERIFIKASI** (hotline/CS ada; alur integrasi internal belum diketahui) | Berjalan lokal (jeda AI otomatis + ringkasan konteks) | **Rendah–Sedang** jika tanpa konteks adaptif |
| Deteksi risiko berhenti (drop-off) | **BELUM TERVERIFIKASI** | XGBoost 3.2.0 (data sintetis) + `rule_fallback` + `help_request_count` aktual | **Kandidat Novelty #1** |
| Strategi recovery adaptif bertahap | **BELUM TERVERIFIKASI** | Playbook deterministik (tahap 1 → alternatif tahap 2 → eskalasi tahap 3+ sesuai jenis kendala & riwayat respons) | **Kandidat Novelty #2** |
| Evaluasi keberhasilan recovery (Closed-Loop) | **BELUM TERVERIFIKASI** | Tabel `recovery_interventions` mencatat respons → lanjut daftar → selesai → efektivitas strategi & petugas | **Kandidat Novelty #3** |

---

## 3. Tiga Novelty Utama & Mekanismenya

1. **Predictive Onboarding Recovery (Prioritas Berbasis Risiko)**
   - Menggunakan 6 fitur yang diizinkan (`onboarding_stage`, `time_in_stage`, `failed_attempts`, `help_request_count` **aktual**, `previous_stage_delay`, `last_activity_hours`).
   - Model XGBoost (`xgb-synthetic-v1`, 2.500 baris sintetis, stratified split 70/15/15, `scale_pos_weight=0.5542`, test threshold `0.5`: Precision `0.7714`, Recall `0.6722`, F1 `0.7184`, ROC-AUC `0.7162`, PR-AUC `0.8129`, Brier `0.212`).
   - Jika ML service offline atau data belum memadai, sistem otomatis memakai baseline `rule_fallback`.
   - **Batasan tegas:** prediksi **hanya** menentukan urutan prioritas pendampingan — tidak menentukan kelayakan investasi, hasil e-KYC, atau pembukaan rekening.

2. **Adaptive Recovery Strategy (Playbook Bertahap Berbasis Konteks)**
   - `decide_adaptive_action` di `src/actions/recovery.rs` memilih strategi secara deterministik berdasarkan: jenis kendala, tahap pendaftaran, jumlah gagal, jumlah intervensi sebelumnya, status respons pengguna sebelumnya, tingkat risiko, dan **consent**.
   - Contoh alur:
     - **e-KYC / KTP:** gagal 1x → `guided_step_recovery` (panduan sederhana); gagal 2x (bukan high-risk) → `guided_alternative_recovery` (**pesan panduan alternatif berbeda**, mis. pencahayaan/lepas kacamata/matikan flash); gagal 3x+ atau 2x dengan risiko tinggi → `proactive_human_handoff`.
     - **Profil Risiko:** `light_education` (penjelasan netral arti pertanyaan, dilarang memilihkan jawaban).
     - **NPWP:** `guided_step_recovery` berbasis KB resmi; jika kendala berulang → langsung eskalasi ke petugas agar tidak mengarang aturan.
     - **Compliance Hard Rule:** `consent != "granted"` (`STOP`/pending) selalu memblokir pesan proaktif.

3. **Closed-Loop Recovery Intelligence (Siklus Evaluasi Hasil Aktual)**
   - Tabel baru `recovery_interventions` mencatat setiap intervensi dari awal sampai hasil akhirnya:
     - Event hambatan → insert intervensi (`outcome = "pending" / "monitoring" / "blocked_consent" / "escalated_handoff"`).
     - Pesan WhatsApp masuk dari pengguna → update `user_responded = true`, `user_responded_at`, `outcome = "responded"` (atau `"opted_out"` jika `STOP`).
     - Eskalasi manual/otomatis ke petugas → `handoff_required = true`, `outcome = "escalated_handoff"`.
     - Event tahap berikutnya berbeda → `user_resumed_onboarding = true`, `resumed_at`, `outcome = "resumed"`.
     - `ONBOARDING_COMPLETED` / `ACCOUNT_ACTIVATED` → `outcome = "completed"`, `resolved_at`.
   - Evaluasi agregat tanpa PII tersedia di halaman **Laporan** (`/analytics`) dan endpoint `GET /api/analytics/friction`.

---

## 4. Arsitektur Sistem

```text
SimInvest Events (Mock Webhook)
        │
        ▼
[1] Ingestion & Idempotency (db::transaction, idempotency_key)
        │
        ▼
[2] Context Analysis (stage, consent, failed_attempts, actual help_request_count, prior_interventions)
        │
        ▼
[3] Predictive Scoring (XGBoost FastAPI :8001  ──fallback──►  rule_fallback baseline)
        │
        ▼
[4] Adaptive Recovery Strategy Engine (hard STOP rules + step-based playbook)
        │
        ├──► Meta Business Agent Adapter [BELUM TERVERIFIKASI]
        └──► Prototype Adapter: Gemini + Approved-KB RAG / Fallback
        │
        ▼
[5] WhatsApp Adapter (Sandbox / Cloud API)  ◄──►  Calon Investor
        │
        ▼
[6] Closed-Loop Tracker (`recovery_interventions`)  ──►  Recovery Action Center & Laporan (Zero-PII)
```

---

## 5. Perubahan UI Admin (Recovery Action Center)

- **Navigasi disederhanakan menjadi tepat 5 bagian** (`resources/js/layouts/AppLayout.tsx`):
  1. **Ringkasan** (`/dashboard`) — 4 angka utama (*Kasus Perlu Bantuan*, *Kasus Perlu Petugas*, *Kasus Selesai*, *Pendaftaran Selesai Setelah Pendampingan*) + **Daftar Prioritas Penanganan**.
  2. **Kasus Recovery** (`/recovery-cases`) — diurutkan berdasarkan prioritas (`Tinggi` → `Sedang` → `Rendah`) dengan kolom: *ID Pengguna (dimasking)*, *Tahap*, *Kendala*, *Prioritas*, *Bantuan Sebelumnya*, *Saran Tindakan*, *Tindakan*.
  3. **Percakapan** (`/simulator/whatsapp`) — inbox WhatsApp 3 panel dengan aksi petugas.
  4. **Laporan** (`/analytics`) — 4 ringkasan utama, 1 grafik distribusi kendala, 7 metrik hasil pendampingan, tabel efektivitas strategi closed-loop, dan tabel kendala tersulit.
  5. **Pengaturan** (`/settings`) — grup non-teknis; alat teknis & simulasi **hanya tampil untuk role `admin`**.
- **Pemisahan akses informasi teknis:** skor probabilitas, `scoring_source`, dan kode strategi disembunyikan dari CS/admin umum di `RecoveryCases/Show.tsx` (hanya muncul dalam `<details>` *"Informasi Teknis (Khusus Administrator)"* jika `isAdmin === true`) dan `/model-performance` mengembalikan **HTTP 403** untuk role `cs`.
- **Cek istilah teknis:** `Select-String` pada 5 file UI umum (`Dashboard.tsx`, `RecoveryCases/Index.tsx`, `Analytics/Index.tsx`, `Settings/Index.tsx`, `AppLayout.tsx`) mengembalikan **0 kecocokan** untuk `xgboost`, `webhook`, `inference`, `recovery engine`, `rule_fallback`, `nbra`, `api_key`, `secret`, `access_token`, `bearer`.

---

## 6. Implementasi yang Berhasil & 7. Masih Simulasi

- **Berfungsi penuh secara lokal (teruji):**
  - Migrasi `2026_12_24_000007_create_recovery_interventions_table` terpasang di `storage/app/database.sqlite`.
  - Playbook adaptif bertahap (`guided_step_recovery` → `guided_alternative_recovery` → `proactive_human_handoff`).
  - `help_request_count` aktual diteruskan ke prediksi risiko.
  - Closed-loop tracking (`pending` → `responded` → `resumed` → `completed` / `escalated_handoff` / `opted_out`).
  - Endpoint `GET /api/analytics/friction` berisi `closedLoopByStrategy` + `evaluationNotice` (zero PII).
  - RBAC `403` pada `/model-performance` untuk user `cs`.
  - Frontend build (`vp check --fix`, `tsc --noEmit`, `vp build`) bersih.
- **Masih berupa simulasi / belum terverifikasi produksi:**
  - **Meta Business Agent:** `unverified_not_connected` (belum ada izin/API WABA resmi perusahaan).
  - **WhatsApp Cloud API:** berjalan dalam mode `sandbox` lokal.
  - **Webhook SimInvest:** menggunakan mock event / secret lokal.
  - **Model XGBoost:** dilatih pada 2.500 baris **dataset sintetis**, bukan data historis SimInvest.
  - **Gemini API:** digunakan khusus sebagai adapter prototipe percakapan lokal, bukan pengganti diam-diam Meta Business Agent.

---

## 8. Hasil Pengujian Aktual

| Pengujian | Status | Bukti |
|---|---|---|
| `npm run check:fix` | **PASS** | 23 file bersih, 0 warning/lint/type error |
| `npm run types:check` | **PASS** | Exit code `0` |
| `npm run build` | **PASS** | 3.133 modul ter-build dalam `14.36s` |
| Cek istilah teknis terlarang di UI admin umum | **PASS** | 0 temuan |
| `cargo test --test teman_daftar` | **PASS** | **26 passed; 0 failed** (`1.81s`), mencakup 3 test baru: `adaptive_strategy_escalates_step_1_to_alternative_to_handoff`, `closed_loop_intervention_tracks_response_resume_and_completion`, `cs_user_cannot_access_model_performance_page` |
| `cargo run -- migrate` (DB lokal) | **PASS** | `2026_12_24_000007_create_recovery_interventions_table` selesai (`1 migration ran.`) |
| Uji visual Playwright desktop/mobile | **NOT TESTED** | Belum dijalankan pada turn ini |

---

## 9. Tujuh Metrik Novelty Terukur

| # | Metrik | Definisi (Pembilang / Penyebut) | Sumber Data |
|---|---|---|---|
| 1 | Kemampuan prediksi risiko berhenti | Precision, Recall, F1, ROC-AUC, PR-AUC, Brier Score | `ml-service/artifacts/metrics.json` (data sintetis; khusus admin) |
| 2 | Keberhasilan pemilihan strategi adaptif | `intervensi tahap 2+ berstatus resumed/completed` / `total intervensi tahap 2+` | `recovery_interventions` |
| 3 | Tingkat respons pengguna | `intervensi dengan user_responded = true` / `total intervensi` | `recovery_interventions` |
| 4 | Tingkat kembali melanjutkan pendaftaran | `intervensi dengan user_resumed_onboarding = true` / `total intervensi` | `recovery_interventions` |
| 5 | Tingkat penyelesaian onboarding setelah intervensi | `intervensi dengan outcome = 'completed'` / `total intervensi` | `recovery_interventions` |
| 6 | Waktu penyelesaian kendala | Rata-rata `(resolved_at - created_at)` pada kasus selesai (jam) | `recovery_cases` |
| 7 | Efektivitas handoff ke petugas | `intervensi handoff_required = true & completed` / `total handoff_required = true` | `recovery_interventions` |

> **Catatan Metodologi:** Seluruh metrik operasional di atas adalah **data observasional simulasi**. Tanpa eksperimen terkontrol (A/B test / *holdout group*), angka korelasi ini **tidak** boleh diklaim sebagai bukti dampak kausal.

---

## 10. Risiko & Keterbatasan

1. **Data sintetis:** metrik XGBoost (`ROC-AUC 0.7162`, `PR-AUC 0.8129`) hanya memvalidasi pipeline dan **tidak** mencerminkan akurasi di produksi.
2. **Ketergantungan integrasi eksternal:** integrasi Meta Business Agent dan webhook internal SimInvest membutuhkan akses resmi dan persetujuan TI/Legal PT Sinarmas Sekuritas.
3. **Korelasional vs Kausal:** evaluasi closed-loop siap menerima data pilot, tetapi pembuktian uplift nyata memerlukan desain *controlled experiment* (grup kontrol vs grup recovery adaptif).
4. **Cakupan uji UI browser:** Playwright E2E visual lintas viewport belum dijalankan ulang pasca-redesign.

