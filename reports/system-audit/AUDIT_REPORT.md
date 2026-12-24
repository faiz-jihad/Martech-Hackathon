# FULL SYSTEM AUDIT & END-TO-END TEST REPORT
## TEMAN DAFTAR — Adaptive Onboarding Recovery Intelligence

**Tanggal Audit:** 24 Desember 2026  
**Scope:** Full repository `d:\Hackathon Martech` (Laravel Rust 0.5, React 19 + Inertia v3 + TypeScript, SQLite lokal, Python ML sidecar)  
**Aturan Audit:** Zero code changes dilakukan. Seluruh status PASS memiliki bukti eksekusi nyata; item tanpa bukti ditandai `PARTIAL`, `BLOCKED`, atau `NOT TESTED`.

---

## A. Executive Test Summary

| Kategori Pengujian | Total | Passed | Failed | Blocked / Not Tested |
|---|---:|---:|---:|---:|
| Automated Feature Tests (`cargo test --test teman_daftar`) | 11 | 11 | 0 | 0 |
| Live HTTP Endpoint & Latency Probe (`probe_perf.py`) | 8 | 6 | 2 (Auth Gap) | 0 |
| Static Analysis Frontend (`npm run types:check` + `npm run build`) | 2 | 2 | 0 | 0 |
| Lint / Format Frontend (`npm run check` / `vp check`) | 1 | 0 | 1 (13 file) | 0 |
| Static Analysis Rust (`cargo clippy --all-targets`) | 1 | 1 (2 warn) | 0 | 0 |
| Database Integrity Check (`PRAGMA foreign_key_check` + inspeksi baris) | 2 | 1 | 1 (Stale rows) | 0 |
| End-to-End Scenarios (1–12) | 12 | 5 | 2 | 5 (Partial/Blocked/Not Tested) |
| Python XGBoost Training & Inference (`ml-service/`) | 2 | 0 | 0 | 2 (`xgboost`/`sklearn`/`fastapi` belum terpasang) |
| Browser E2E (`Playwright`) | 1 | 0 | 0 | 1 (Playwright belum terpasang) |
| PostgreSQL + Redis Integration | 1 | 0 | 0 | 1 (Docker / PG / Redis tidak dijalankan; mode SQLite lokal) |

**Temuan Kritis Ringkas:**
- **P0 (Critical):** 1 temuan (`POST /api/events` & `POST /api/webhooks/siminvest` tanpa autentikasi / HMAC signature / rate limit).
- **P1 (High):** 5 temuan (Human handoff **tidak** menghentikan balasan AI; tidak ada RBAC admin pada Knowledge Base; prompt injection / post-LLM validator belum ada; data dummy hardcoded di `recovery_trend` Dashboard; live SQLite DB memiliki 6 baris `recovery_cases` lama dengan `drop_off_score = NULL`, `recommended_action = NULL`, `friction_tag = NULL`).
- **P2 (Medium):** 7 temuan (validasi transisi status & allow-list kategori, STOP tidak memblokir chat lanjutan, deteksi data sensitif belum menangkap pola digit NIK/NPWP, Gemini key dikirim via URL query & error ditelan diam-diam, metrik KPI belum memisahkan Account Activation Rate & funnel drop-off, tidak ada DB transaction di `ingest_event_with_context`, proses event/AI masih sinkron tanpa queued job).
- **P3 (Low):** 4 temuan (13 file belum terformat `vp check`, 2 warning `clippy`, belum ada pagination di tabel list, `storage/app/database.sqlite` belum masuk `.gitignore`).

---

## B. Feature Compliance Matrix

| Fitur | Expected (PRD / Master Prompt) | Actual | Status | Bukti |
|---|---|---|---|---|
| **Predictive Intelligence (XGBoost)** | Model XGBoost terlatih + inference HTTP aktif | Sidecar `ml-service/` & client Rust tersedia, **namun** `model.joblib`, `metrics.json`, dan paket Python (`xgboost`, `sklearn`, `fastapi`, `uvicorn`, `joblib`, `pydantic`) **belum terpasang**. Runtime 100% memakai `rule_fallback`. | **PARTIAL / BLOCKED** | Cek `ml-service/artifacts/*` = `False`; Python probe `{'xgboost': False, 'sklearn': False, 'pandas': True, 'numpy': True, 'fastapi': False}` |
| **Adaptive Recovery Strategy (NBRA)** | Memadukan risiko + riwayat gagal + tahap + consent | Terbukti berjalan deterministik (`respect_stop_no_contact`, `proactive_human_handoff`, `guided_step_recovery`, `light_education`, `wait_quietly`) + explainability reason. | **PASS** | `src/actions/recovery.rs`; lulus `repeat_high_risk_failure_triggers_proactive_human_handoff` & `revoked_consent_overrides_high_risk_score_for_nbra` |
| **Friction Intelligence (Zero PII)** | Agregasi friksi, risk tier, efektivitas NBRA tanpa PII | Endpoint `/api/analytics/friction` & halaman `Analytics/Index.tsx` tersedia tanpa PII, namun **tidak** dilindungi auth dan belum memiliki funnel drop-off / average time to recovery. | **PARTIAL** | Lulus `friction_analytics_endpoint_contains_no_pii`; live probe `GET /api/analytics/friction` = `200` (unauthenticated!) |
| **e-KYC Recovery** | Klasifikasi, panduan KB resmi, eskalasi | Berjalan untuk event simulator, namun **live DB rows lama** belum di-backfill. | **PASS (Logic) / FAIL (Seed Data)** | `src/actions/recovery.rs`, `inspect_db.py` baris 1–6 `NULL` |
| **Risk Profile Clarification** | Penjelasan netral, menolak memilih jawaban | Guardrail keyword menolak rekomendasi & mengarahkan mandiri. | **PASS (Rule-based)** | Lulus `ai_guardrail_refuses_investment_advice_and_uses_approved_kb` |
| **NPWP Guidance** | RAG KB approved, tidak mengarang | RAG token scoring mengabaikan artikel `draft` dan mengeskalasi ke handoff jika tidak ditemukan. | **PASS (Rule/RAG)** | Lulus `rag_retrieval_ignores_draft_articles` |
| **WhatsApp Recovery & STOP** | Consent check, STOP mencabut consent & blokir reminder | `STOP` mencabut consent dan memblokir pengingat proaktif, namun pesan lanjutan pengguna setelah `STOP` masih masuk ke RAG/Gemini tanpa guard `conversation_status == 'stopped'`. | **PARTIAL** | `src/actions/ai.rs`; lulus `whatsapp_stop_command_revokes_consent` |
| **Human Handoff** | Mengalihkan ke CS & **menghentikan AI otomatis** | Status berubah ke `human_handoff`, **tetapi** `handle_applicant_message` **tidak mengecek** status `handoff`/`assigned`/`in_progress` sehingga AI tetap membalas otomatis! | **FAIL** | Audit `src/actions/ai.rs:32-112` |
| **Recovery Analytics Dashboard** | KPI akurat langsung dari DB | **Dummy data hardcoded** ditemukan pada grafik tren `recovery_trend` (`H-4..H-1`). `Account Activation Rate` belum menjadi kartu terpisah. | **FAIL** | `src/http/handlers/dashboard.rs:71-76` |
| **Knowledge Base RBAC** | Hanya Admin yang dapat menyetujui artikel AI | Hanya memeriksa `#[validate(authenticated)]`; akun `cs` juga bisa approve/draft artikel KB. | **FAIL** | `src/http/handlers/knowledge_base.rs:10-95` |
| **Webhook Security & Idempotency** | Auth/HMAC + idempotency | Idempotency **PASS**, **tetapi** tidak ada autentikasi / HMAC signature / rate limit pada `/api/events` dan `/api/webhooks/siminvest`. | **FAIL (Security)** | `src/routes/api.rs:7-115`; live probe unauth POST mengembalikan `404` (bukan `401`) |
| **Async Queue & Redis/Postgres** | Queued jobs, Redis, PostgreSQL | Saat ini `jobs = 0` (proses event/LLM sinkron di HTTP request); mode lokal SQLite tanpa Docker. | **BLOCKED / PARTIAL** | `inspect_db.py`, `.env` (`DB_CONNECTION=sqlite`, `QUEUE_CONNECTION=database`) |
| **Frontend Browser E2E** | Pengujian alur nyata dengan Playwright | Playwright belum terpasang di `package.json` / `node_modules`. | **NOT TESTED** | `Test-Path node_modules/@playwright` = `False` |

---

## C. AI & Machine Learning Evaluation

### 1. Gemini LLM (`src/actions/ai.rs`)
- **Status Konfigurasi:** `GEMINI_API_KEY` terisi di `.env` (nilai **disensor**: `AQ.Ab***`), `GEMINI_MODEL=gemini-3.0-flash`. *(Catatan penting: kunci API Gemini AI Studio umumnya berawalan `AIza...`; format `AQ.Ab...` berpotensi ditolak oleh endpoint `generativelanguage.googleapis.com`.)*
- **Temuan Teknis:**
  - `try_gemini` mengirim `?key={api_key}` di URL query string (lebih aman di header `x-goog-api-key`).
  - Error HTTP/timeout ditelan diam-diam (`.ok()?`) tanpa `tracing::warn!`, sehingga sulit melacak kapan Gemini gagal dan fallback aktif.
  - Tidak ada **output guardrail** pasca-LLM (mis. jika LLM mengeluarkan rekomendasi saham, nomor telepon tidak resmi, atau meminta KTP).
  - Tidak ada isolasi delimiter anti-prompt-injection (`<user_message>...</user_message>`).
  - **Live Gemini API Test:** **NOT TESTED** di dalam audit ini agar tidak membebani kuota eksternal / membocorkan kredensial.

### 2. Retrieval-Augmented Generation (RAG)
- **Implementasi Aktual:** Scoring token/keyword + pencocokan kategori pada seluruh artikel `verification_status == "approved"`.
- **Hasil Uji:** Terbukti mengabaikan artikel `draft` (`rag_retrieval_ignores_draft_articles` **PASS**).
- **Keterbatasan:** Belum menggunakan embeddings/vector similarity atau BM25; belum mendeteksi **konflik antar dokumen**; hanya memilih 1 artikel teratas (bukan top-k dengan threshold skor minimum terkalibrasi).

### 3. XGBoost Drop-Off Prediction (`ml-service/`)
- **Kualitas Desain Pipeline (`generate_and_train.py`):**
  - Target label terdefinisi jelas (`1 = drop-off`, `0 = completed`).
  - Stratified split 70/15/15 mencegah kebocoran kelas & `ColumnTransformer` di-`fit` hanya pada train set (pencegahan *data leakage*).
  - Menangani *class imbalance* via `scale_pos_weight`.
  - Menghitung `precision`, `recall`, `f1_score`, `roc_auc`, `pr_auc`, dan `feature_importance`.
- **Gap Aktual:**
  - **Belum dijalankan / belum ada artifact** (`model.joblib` & `metrics.json` tidak ada).
  - `confusion_matrix` belum disertakan di `generate_and_train.py`.
  - Saat ini Recovery Engine **100% menggunakan `rule_fallback`**, bukan inferensi XGBoost nyata.
  - **Peringatan Akademis/Bisnis:** Metrik dari data sintetis **bukan** bukti akurasi produksi.

### 4. Adaptive Recovery Strategy (NBRA)
- Terbukti **terhubung nyata** ke backend (`ingest_event_with_context` → `predict_drop_off_risk` → `decide_next_best_action` → tersimpan di `recovery_cases` → memicu `Message` & `AuditLog`).
- LLM **tidak** menentukan keputusan kirim pesan atau ubah status akun.

---

## D. Security & Fintech Compliance Audit

| Temuan | Risiko | Bukti | Mitigasi |
|---|---|---|---|
| **Unauthenticated Webhook & Event API** | **P0 — Critical** | `src/routes/api.rs`: `POST /api/events` & `POST /api/webhooks/siminvest` memakai `#[validate(anyone)]`, tanpa HMAC signature atau rate limit. Probe live mengembalikan `404` (bukan `401`). | Tambahkan middleware API token / verifikasi signature HMAC-SHA256 (`X-SimInvest-Signature`) + `Limit::per_minute(...)`. |
| **Unauthenticated Analytics Endpoint** | **P1 — High** | `src/routes/api.rs`: `GET /api/analytics/friction` mengembalikan `200` tanpa login (`avg_ms=2.43ms`). Meski tanpa PII, tetap membocorkan metrik internal. | Lindungi dengan `Authenticate` atau API token internal. |
| **Missing Admin RBAC on Knowledge Base** | **P1 — High** | `src/http/handlers/knowledge_base.rs`: hanya cek `#[validate(authenticated)]`. User `cs` bisa mempublikasikan artikel `approved` ke AI. | Tambahkan policy `KnowledgeArticlePolicy` (`user.is_admin()`) atau cek `if !user.is_admin() { abort(403) }`. |
| **AI Tetap Membalas Setelah Human Handoff** | **P1 — High** | `src/actions/ai.rs`: `handle_applicant_message` tidak mengecek `conv.conversation_status == "handoff"` atau status kasus `human_handoff`/`assigned`/`in_progress`. | Hentikan balasan AI otomatis dan teruskan pesan ke antrian CS ketika kasus diambil alih manusia. |
| **Prompt Injection & No Post-LLM Guardrail** | **P1 — High** | `src/actions/ai.rs:265-282`: `user_text` disisipkan langsung ke prompt tanpa delimiter & tanpa validasi output LLM. | Gunakan system instruction terpisah, deteksi pola injection, dan jalankan validator output deterministik sebelum disimpan/dikirim. |
| **Sensitive Data Regex Belum Menangkap NIK/NPWP** | **P2 — Medium** | `src/actions/ai.rs:384-393`: hanya mengecek kombinasi kata `kirim`/`ktp`, lolos jika user mengetik 16 digit NIK atau `"nomor ktp saya 3201..."`. | Tambahkan regex deteksi 15–16 digit angka identitas / OTP 6 digit & masking sebelum log/LLM. |
| **Gemini API Key di URL Query String** | **P2 — Medium** | `src/actions/ai.rs:261`: `?key={api_key}` berisiko masuk log HTTP/proxy. | Kirim via HTTP header `x-goog-api-key`. |
| **`.sqlite` Tidak Ada di `.gitignore`** | **P3 — Low** | `.gitignore` hanya mengabaikan `.env` & `/storage/framework/sessions/`, belum `/storage/app/*.sqlite*`. | Tambahkan `/storage/app/*.sqlite*` ke `.gitignore`. |

---

## E. End-to-End Scenario Testing

| Scenario | Langkah & Hasil Aktual | Status |
|---|---|---|
| **1 — e-KYC Abandonment** | Event `EKYC_FAILED` diproses, consent dicek, NBRA & pesan panduan dibuat, `AuditLog` tercatat (`event_ingestion_is_idempotent_and_creates_recovery_case`). | **PASS** |
| **2 — Repeated e-KYC Failure** | `failed_attempts = 2` + `risk_tier = high` memicu `proactive_human_handoff` & `recovery_status = human_handoff`. | **PASS** |
| **3 — Risk Profile Confusion** | Guardrail menolak saran saham/profil risiko; penjelasan KB netral diberikan. | **PASS** |
| **4 — NPWP Guidance** | Artikel `draft` diabaikan (`rag_retrieval_ignores_draft_articles`); jika tidak ada artikel `approved`, otomatis `handoff`. | **PASS** |
| **5 — High Drop-off Risk (XGBoost)** | Menggunakan `rule_fallback` (bukan XGBoost aktif karena paket Python & `model.joblib` belum terpasang). | **BLOCKED (ML)** |
| **6 — No Consent** | `consent_status = revoked` memblokir pesan proaktif & pengingat meskipun `risk_tier = high`. | **PASS** |
| **7 — STOP** | Perintah `STOP` mencabut consent & menghentikan pengingat. **Gap:** chat masuk lanjutan pasca-`STOP` belum diblokir di `ai.rs`. | **PARTIAL** |
| **8 — Human Handoff** | Transisi ke `human_handoff` jalan, **namun** AI masih membalas pesan berikutnya karena belum ada guard status handoff di `ai.rs`. | **FAIL** |
| **9 — Successful Recovery** | `ONBOARDING_COMPLETED` menutup open case menjadi `resolved` di `recovery.rs` (belum ada dedicated automated test untuk kasus multi-open-case). | **PARTIAL** |
| **10 — Duplicate Webhook** | `POST /api/webhooks/siminvest` dengan `idempotency_key` sama mengembalikan `status: duplicate` tanpa kasus ganda. | **PASS** |
| **11 — Prompt Injection** | Tidak ada automated test & tidak ada sanitizer/post-LLM guardrail. | **FAIL** |
| **12 — System Failure (Gemini/ML/DB)** | ML offline otomatis fallback ke `rule_fallback`; Gemini offline fallback ke KB. Kegagalan DB di tengah `ingest_event_with_context` belum dibungkus DB transaction. | **PARTIAL** |

---

## F. Performance & Live HTTP Measurements (Actual)

Pengukuran dilakukan terhadap binary debug lokal `target/debug/teman-daftar.exe serve --host 127.0.0.1 --port 8011` (5 sampel berurutan per endpoint, SQLite lokal):

| Endpoint | HTTP Status | Sampel (ms) | Avg (ms) | Max (ms) | Target PRD (< 500 ms) |
|---|---:|---|---:|---:|---|
| `GET /` | 200 | `21.75, 25.12, 18.76, 15.0, 16.83` | **19.49** | 25.12 | PASS |
| `GET /login` | 200 | `25.82, 28.57, 16.67, 16.72, 17.56` | **21.07** | 28.57 | PASS |
| `GET /dashboard` (unauth JSON) | 401 | `42.68, 5.99, 13.9, 16.35, 16.62` | **19.11** | 42.68 | PASS |
| `GET /up` | 200 | `1.20, 1.21, 12.51, 1.56, 13.24` | **5.94** | 13.24 | PASS |
| `GET /api/version` | 200 | `19.30, 1.65, 14.35, 2.95, 1.61` | **7.97** | 19.30 | PASS |
| `GET /api/analytics/friction` (unauth) | **200** | `3.01, 2.48, 2.07, 2.00, 2.61` | **2.43** | 3.01 | Latency PASS / **Auth FAIL** |

*(Catatan: concurrent load test, queue throughput test, dan live Gemini latency test = **NOT TESTED**.)*

---

## G. Bug & Issue Register (Prioritized)

| ID | Severity | Lokasi File | Masalah & Dampak | Rekomendasi Perbaikan |
|---|---|---|---|---|
| **BUG-01** | **P0** | `src/routes/api.rs` | `POST /api/events` & `/api/webhooks/siminvest` tanpa autentikasi / HMAC signature / rate limit. | Tambahkan API key / HMAC signature verification + rate limiter. |
| **BUG-02** | **P1** | `src/actions/ai.rs` | AI tetap membalas otomatis ketika percakapan sudah `handoff` atau kasus berstatus `human_handoff`/`assigned`/`in_progress`. | Tambahkan early-return guard di `handle_applicant_message` untuk mencatat pesan ke antrian CS tanpa memanggil LLM/RAG. |
| **BUG-03** | **P1** | `src/http/handlers/knowledge_base.rs` | Tidak ada pengecekan `user.is_admin()`; akun `cs` bisa mengubah/menyetujui KB AI. | Tambahkan policy otorisasi admin (`403` untuk non-admin). |
| **BUG-04** | **P1** | `storage/app/database.sqlite` | 6 baris `recovery_cases` lama belum ter-backfill (`drop_off_score=NULL`, `recommended_action=NULL`, `friction_tag=NULL`). | Buat migration backfill atau jalankan `migrate:fresh --seed` setelah persetujuan user. |
| **BUG-05** | **P1** | `src/http/handlers/dashboard.rs:71-76` | `recovery_trend` berisi angka dummy hardcoded (`H-4..H-1`). | Hitung tren nyata dari `recovery_cases.created_at` & `resolved_at` (atau beri label eksplisit jika historis belum ada). |
| **BUG-06** | **P1** | `src/routes/api.rs` | `GET /api/analytics/friction` publik tanpa login. | Tambahkan auth middleware atau bearer token internal. |
| **BUG-07** | **P1** | `src/actions/ai.rs` | Tidak ada anti-prompt-injection sanitizer maupun post-LLM output guardrail. | Pisahkan delimiter input pengguna, deteksi injection, dan validasi output LLM sebelum disimpan. |
| **BUG-08** | **P2** | `src/actions/ai.rs` | `STOP` tidak memblokir balasan RAG/LLM pada pesan susulan; deteksi data sensitif belum menangkap pola digit NIK/NPWP/OTP. | Tambahkan guard `conversation_status == "stopped"` & regex NIK/NPWP/OTP. |
| **BUG-09** | **P2** | `src/actions/ai.rs:261` | `GEMINI_API_KEY` dikirim lewat URL query string dan error HTTP ditelan tanpa log. | Pindah ke header `x-goog-api-key` + `tracing::warn!` (tanpa mencetak secret). |
| **BUG-10** | **P2** | `src/http/handlers/dashboard.rs` & `analytics.rs` | `Account Activation Rate`, funnel conversion, & `avg_time_to_recovery` belum dipisah/ditampilkan; `ai_resolution_rate` mencampur kasus auto-completed. | Pisahkan seluruh definisi KPI sesuai PRD. |
| **BUG-11** | **P2** | `src/http/handlers/recovery_cases.rs` & `knowledge_base.rs` | Tidak ada validasi allow-list status/kategori & transisi state machine. | Validasi nilai enum/allow-list & transisi valid. |
| **BUG-12** | **P2** | `src/actions/recovery.rs` | Multi-step write (`event` → `applicant` → `case` → `conv` → `message` → `audit`) belum dibungkus DB transaction; belum ada job async. | Bungkus dalam transaksi DB & pindahkan pemrosesan berat/LLM ke queue job. |
| **BUG-13** | **P2** | `ml-service/` | Paket Python belum terpasang, model belum dilatih, `confusion_matrix` belum dihitung. | Install venv `ml-service`, tambahkan `confusion_matrix`, jalankan training sintetis & uji `/predict`. |
| **BUG-14** | **P3** | 13 file frontend & `docker-compose.yml` | Formatting `vp check` gagal pada 13 file. | Jalankan `npm run check:fix`. |
| **BUG-15** | **P3** | `src/actions/recovery.rs` | 2 warning `cargo clippy` (`derivable_impls`, `large_enum_variant`). | `#[derive(Default)]` pada `EventContext` & `Box<RecoveryCase>`. |
| **BUG-16** | **P3** | `.gitignore` | `storage/app/database.sqlite` belum di-ignore. | Tambahkan `/storage/app/*.sqlite*`. |
| **BUG-17** | **P3** | Frontend list pages | Belum ada pagination & belum ada Playwright E2E test. | Tambahkan pagination & setup Playwright smoke test. |

---

## H. Final Readiness Assessment

| Dimensi | Skor / Status | Penjelasan Jujur |
|---|---|---|
| **1. Product Readiness** | **7.5 / 10** | Konsep *Adaptive Onboarding Recovery Intelligence* di balik **SiMona** sudah kuat dan jelas berbeda dari chatbot FAQ biasa. |
| **2. Functional Readiness** | **6.5 / 10** | Alur inti berjalan & 11/11 test Rust lulus, namun masih ada bug handoff AI, data dummy di trend chart, dan DB lama belum ter-backfill. |
| **3. AI/ML Readiness** | **4.5 / 10** | Desain pipeline XGBoost & RAG sudah tepat, tetapi XGBoost belum terlatih/aktif, prompt injection belum diuji, dan output LLM belum divalidasi ulang. |
| **4. Security Readiness** | **4.0 / 10** | Auth session & CSRF inertia ada, tetapi webhook API terbuka tanpa signature/auth, KB belum dibatasi admin RBAC, dan API analytics publik. |
| **5. Integration Readiness** | **5.0 / 10** | Mock webhook & simulator SiMona rapi; integrasi produksi SimInvest/Meta/CRM belum ada (sesuai status prototype). |
| **6. Demo Readiness** | **7.0 / 10** | Siap untuk demo terpandu setelah perbaikan BUG-02, BUG-04, BUG-05, dan BUG-14. |
| **7. Production Readiness** | **2.0 / 10 (NOT READY)** | Belum boleh produksi sebelum P0/P1 ditutup, pindah ke PostgreSQL + Redis, audit UU PDP/OJK, HMAC webhook, & training ML pada data historis nyata. |

---

## Langkah Selanjutnya (Menunggu Persetujuan)

Sesuai aturan audit, **tidak ada kode aplikasi yang diubah** pada tahap ini.

Urutan perbaikan yang direkomendasikan jika Anda menyetujui:
1. **Batch 1 (Security & Correctness P0/P1):** Tutup **BUG-01** (webhook auth/HMAC + rate limit), **BUG-02** (stop AI saat human handoff), **BUG-03** (admin RBAC pada KB), **BUG-06** (auth pada `/api/analytics/friction`), **BUG-07** (prompt injection delimiter + post-LLM output guardrail), **BUG-08** (STOP chat guard + regex NIK/NPWP/OTP), **BUG-09** (Gemini header `x-goog-api-key` + error logging).
2. **Batch 2 (Data Integrity & KPI Accuracy):** **BUG-04** (backfill/reseed SQLite DB), **BUG-05** (hapus dummy hardcoded `recovery_trend`), **BUG-10** (pisahkan `Account Activation Rate` & `ai_resolution_rate`), **BUG-11** (allow-list status/kategori), **BUG-12** (DB transaction).
3. **Batch 3 (ML & Polish):** **BUG-13** (tambahkan `confusion_matrix` + cek instalasi XGBoost sidecar), **BUG-14** (`vp check --fix`), **BUG-15** (bersihkan 2 clippy warning), **BUG-16** (`.gitignore` SQLite).

Silakan konfirmasi batch mana yang ingin saya eksekusi terlebih dahulu.


---

## I. Remediation & Re-Verification Log (Post-Fix)

Semua temuan **Batch 1, 2, dan 3** yang disetujui telah diperbaiki dan diverifikasi ulang:

- **BUG-01 (P0):** `POST /api/events` & `POST /api/webhooks/siminvest` kini wajib header `X-Webhook-Secret` (fail-closed `401`). Terverifikasi oleh `unauthenticated_webhook_and_analytics_are_rejected` ✅.
- **BUG-02 (P1):** `src/actions/ai.rs` menghentikan balasan AI otomatis saat percakapan `handoff` atau kasus berstatus `human_handoff`/`assigned`/`in_progress`. Terverifikasi oleh `ai_pauses_when_case_is_in_human_handoff` ✅.
- **BUG-03 (P1):** Knowledge Base `store` & `update` membatasi akses hanya untuk `user.is_admin()` (`403` untuk `cs`), dan route binding diperbaiki ke `{knowledge_article}`. Terverifikasi oleh `cs_user_cannot_approve_knowledge_base_article` ✅.
- **BUG-04 (P1):** Migration `2026_12_24_000003_backfill_adaptive_recovery_fields` berhasil dijalankan; seluruh 6 baris `recovery_cases` di SQLite terisi penuh tanpa `NULL`. ✅
- **BUG-05 (P1):** `recovery_trend` di `src/http/handlers/dashboard.rs` dihitung langsung dari timestamp DB (`created_at` / `resolved_at`), dummy hardcoded dihapus. ✅
- **BUG-06 (P1):** `GET /api/analytics/friction` dipindahkan ke `src/routes/web.rs` di bawah middleware `Authenticate` (`401` jika unauth JSON). Terverifikasi ✅.
- **BUG-07 (P1):** Anti-prompt-injection guard, `<user_message>` delimiter, dan post-LLM output validator ditambahkan. Terverifikasi oleh `prompt_injection_and_raw_nik_are_blocked_and_redacted` ✅.
- **BUG-08 (P2):** Guard pasca-`STOP` memblokir balasan otomatis; deteksi digit NIK/NPWP/OTP meredaksi angka sensitif menjadi `[REDACTED]` sebelum disimpan ke DB. Terverifikasi ✅.
- **BUG-09 (P2):** `GEMINI_API_KEY` dipindah dari query string ke header `x-goog-api-key` + `tracing::warn!` tanpa mencetak secret. ✅
- **BUG-10 (P2):** `Account Activation Rate`, `avgTimeToRecoveryHours`, dan filter `aiResolutionRate` dipisahkan secara eksplisit di backend & UI. ✅
- **BUG-11 (P2):** Allow-list validasi ditambahkan untuk `recovery_status`, `category`, dan `verification_status`. ✅
- **BUG-12 (P2):** Multi-step write `ingest_event_with_context` dibungkus dalam `db::transaction`. ✅
- **BUG-13 (P2):** `confusion_matrix` (`tn`, `fp`, `fn`, `tp`) ditambahkan ke `ml-service/generate_and_train.py`. *(Catatan: instalasi venv Python `xgboost`/`sklearn`/`fastapi` & training model sintetis masih perlu dijalankan jika ingin mengaktifkan sidecar XGBoost.)*
- **BUG-14 (P3):** `npm run check:fix` (`vp check --fix`) lulus tanpa warning/error di 20 file. ✅
- **BUG-15 (P3):** `cargo clippy --all-targets` lulus dengan 0 error & 0 warning. ✅
- **BUG-16 (P3):** `/storage/app/*.sqlite*` ditambahkan ke `.gitignore`. ✅

### Status Verifikasi Terbaru
- `cargo test --test teman_daftar`: **15 passed; 0 failed** (4.50s) ✅
- `cargo clippy --all-targets`: **0 error; 0 warning** ✅
- `npm run check:fix`: **PASS (20 files)** ✅
- `npm run types:check` & `npm run build`: **PASS (9.17s)** ✅
- `storage/app/database.sqlite`: **7 migrations applied; 0 NULL adaptive rows; 0 FK violations** ✅
- **Masih Opsional / Pending:** Live Python XGBoost sidecar (`ml-service`), Playwright browser E2E, dan PostgreSQL + Redis untuk fase pilot/production.

---

## J. Live Real-Integration Verification (Gemini + XGBoost + Security)

### 1. Live Gemini API
- `gemini-3.0-flash` & `gemini-2.0-flash` → **HTTP 404** (model dipensiunkan / tidak tersedia).
- **`gemini-3.1-flash-lite`** → **HTTP 200 (2471.2 ms)** dengan balasan Bahasa Indonesia real! `.env` dan default di `src/actions/ai.rs` + `src/http/handlers/settings.rs` telah diperbarui ke `gemini-3.1-flash-lite`. *(API key tetap disensor: `AQ.Ab8***`.)*

### 2. Real Python XGBoost 3.2.0 Sidecar (`ml-service/`)
- Artifact ter-generate nyata: `ml-service/artifacts/model.joblib`, `ml-service/artifacts/metrics.json`, `ml-service/artifacts/synthetic_onboarding.csv` (2.500 baris sintetis, stratified split 70/15/15).
- **Test Metrics (375 baris held-out sintetis — BUKAN klaim produksi):**
  - Precision: `0.7714` | Recall: `0.6722` | F1-Score: `0.7184` | ROC-AUC: `0.7162` | PR-AUC: `0.8129`
  - Confusion Matrix: `TN=86, FP=48, FN=79, TP=162`
  - Top Feature Importance: `failed_attempts` (`0.2318`), `stage=npwp` (`0.0904`), `last_activity_hours` (`0.0889`).

### 3. Live Cross-Service E2E Probe (Laravel Rust ↔ FastAPI XGBoost)
- `GET http://127.0.0.1:8001/health` → **HTTP 200** (`model_loaded: true`)
- `POST http://127.0.0.1:8001/predict` → **HTTP 200 (16.03 ms)** (`drop_off_probability: 0.9036`, `risk_tier: "high"`, `scoring_source: "xgboost"`)
- `POST http://127.0.0.1:8012/api/webhooks/siminvest` (tanpa secret) → **HTTP 401 (4.45 ms)**
- `GET http://127.0.0.1:8012/api/analytics/friction` (tanpa login) → **HTTP 401 (13.53 ms)**
- `POST http://127.0.0.1:8012/api/webhooks/siminvest` (dengan `X-Webhook-Secret`) → **HTTP 200 (20.35 ms)**:
  - `scoring_source: "xgboost"`, `drop_off_score: 0.9036`, `risk_tier: "high"`, `recommended_action: "proactive_human_handoff"`, `friction_tag: "selfie_lighting"`, `proactive_sent: true`
- Duplicate webhook (`live-e2e-xgb-001`) → **HTTP 200 (2.56 ms)**: `status: "duplicate"`

*(Seluruh probe dijalankan pada salinan sementara DB di `scratch/probe.sqlite`, sehingga data demo pengguna di `storage/app/database.sqlite` tetap bersih.)*
