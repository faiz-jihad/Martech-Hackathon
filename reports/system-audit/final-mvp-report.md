# FINAL MVP REPORT — TEMAN DAFTAR
## Adaptive Onboarding Recovery Intelligence

**Tanggal Laporan:** 24 Desember 2026  
**Repository:** `d:\Hackathon Martech`  
**Stack:** Laravel Rust 0.5 · React 19 + TypeScript + Inertia v3 + Tailwind CSS v4 + Vite Plus · SQLite (demo lokal) / PostgreSQL + Redis (target pilot/produksi) · Gemini API (`gemini-3.1-flash-lite`) · Python FastAPI + XGBoost 3.2.0 · WhatsApp Business Platform Dual-Mode Adapter

---

## 1. Repository Audit Summary

- Backend awal: modular monolith **Laravel Rust 0.5** (bukan Laravel PHP / Composer / Artisan).
- Database lokal: **SQLite** (`storage/app/database.sqlite`, 8 migration aktif, 0 FK violation) dengan `docker-compose.yml` PostgreSQL 16 + Redis 7 siap untuk pilot/deployment.
- Seluruh 6 baris `recovery_cases` lama telah ter-backfill (0 `NULL` pada field adaptive).
- Secret management: `.env` dan `/storage/app/*.sqlite*` di-ignore oleh `.gitignore`; tidak ada API key di kode frontend atau report ini (disensor `AQ.Ab8***`).

---

## 2. Fitur yang Berhasil Dibangun & Diintegrasikan

### Berfungsi Secara Lokal (End-to-End Tested)
- **Authentication & RBAC:** Session login (`admin@temandaftar.local`, `cs@temandaftar.local`), proteksi `Authenticate`, Admin-only RBAC pada Knowledge Base (`403` untuk `cs`).
- **Predictive Drop-Off Intelligence (XGBoost 3.2.0):** Sidecar Python FastAPI (`ml-service/`), dataset sintetis 2.500 baris, stratified split 70/15/15, `scale_pos_weight`, **Brier Score calibration**, **Threshold Analysis (0.3–0.7)**, Confusion Matrix, Feature Importance, dan fallback deterministik (`rule_fallback`) di Rust.
- **Adaptive Recovery Engine (NBRA):** Transaksi DB (`db::transaction`), idempotency `idempotency_key`, klasifikasi friksi (`friction_tag`), aturan deterministik (`respect_stop_no_contact`, `proactive_human_handoff`, `guided_step_recovery`, `light_education`, `wait_quietly`), `VERIFICATION_PROCESSING` (menahan pengingat saat verifikasi normal berjalan), serta auto-resolve + audit cancellation saat `ONBOARDING_COMPLETED`.
- **AI Engine (Gemini + Approved-KB RAG + Guardrails):** Integrasi live `gemini-3.1-flash-lite` via header `x-goog-api-key`, RAG token-relevance terbatas hanya pada artikel `approved`, anti-prompt-injection + `<user_message>` delimiter, post-LLM validator, redaksi otomatis NIK/NPWP/OTP (`[REDACTED]`), dan fallback aman.
- **Human Handoff & Resume:** Eskalasi otomatis/manual menghentikan balasan AI otomatis; pengembalian status ke `ai_assistance` mengaktifkan kembali `conversation_status = "active"`.
- **Friction Intelligence & Model Performance Dashboard:** Data real dari DB (`recovery_trend` dihitung dari timestamp asli, **zero hardcoded dummy**) dan `ml-service/artifacts/metrics.json`. Endpoint `/api/analytics/friction` dilindungi auth dan **zero PII**.

### Berfungsi Melalui Simulator & Sandbox Adapter
- **WhatsApp Business Platform Dual-Mode Adapter (`src/actions/whatsapp.rs`):**
  - `GET /api/webhooks/whatsapp` (Meta `hub.mode` / `hub.verify_token` / `hub.challenge` handshake).
  - `POST /api/webhooks/whatsapp` (parsing text, interactive button/list reply, delivery status `sent`→`delivered`→`read`→`failed`, constant-time `X-Hub-Signature-256` HMAC-SHA256 verification, idempotency via `webhook_receipts`).
  - Menu interaktif 2-tahap persis sesuai spesifikasi (3 tombol awal → 5 pilihan kendala).
  - Exponential backoff retry (maks 3 percobaan untuk 5xx/429/network error).
  - Simulator WA di UI menampilkan tombol interaktif & badge `delivery_status` (`simulated`/`sent`/`delivered`/`read`/`failed`).

### Berfungsi Melalui WhatsApp Cloud API (Production Adapter Siap, Kredensial Belum Diisi)
- Kode pengiriman Cloud API `https://graph.facebook.com/{version}/{phone_number_id}/messages` sudah diimplementasikan penuh dengan Bearer token & HMAC signature verification, **tetapi saat ini berjalan di mode `WHATSAPP_MODE=sandbox`** karena kredensial Meta produksi belum tersedia.

### Memerlukan Akses Internal PT Sinarmas Sekuritas
- Akses nomor & template resmi **SiMona** (`0887-5050-700`) / Meta Business Agent.
- Webhook produksi SimInvest & e-KYC ter-autentikasi.
- Data historis onboarding ter-anonimisasi untuk retraining XGBoost nyata.
- Integrasi CRM CS produksi & persetujuan legal/kepatuhan OJK/UU PDP.

---

## 3. Arsitektur Final

- **Backend:** Laravel Rust 0.5 Modular Monolith (`src/actions/`, `src/http/handlers/`, `src/models/`, `src/routes/`, `src/config/`)
- **Frontend:** React 19 + TypeScript + Inertia v3 + Tailwind CSS v4 + Recharts + Lucide (`13` halaman aktif termasuk `/model-performance`)
- **ML Sidecar:** Python 3.10 + FastAPI + XGBoost 3.2.0 (`http://127.0.0.1:8001`)
- **Messaging:** WhatsApp Cloud API Adapter (`sandbox` / `cloud_api`) + `webhook_receipts` idempotency table
- **AI:** Gemini `gemini-3.1-flash-lite` + Approved-KB RAG + Defense-in-Depth Guardrails

---

## 4. Evaluasi AI & ML (Bukti Nyata)

### Gemini API Live Verification
- `gemini-3.0-flash` & `gemini-2.0-flash` → **HTTP 404** (tidak tersedia / dipensiunkan).
- **`gemini-3.1-flash-lite`** → **HTTP 200 (2471.2 ms)** dengan respons Bahasa Indonesia real.

### XGBoost Drop-Off Prediction (Synthetic Dataset — *Bukan Klaim Akurasi Produksi*)
- Dataset: `2.500` baris sintetis (`1.750` train / `375` val / `375` test, stratified, `scale_pos_weight = 0.5542`).
- **Test Metrics (threshold `0.5`):** Precision `0.7714` · Recall `0.6722` · F1 `0.7184` · ROC-AUC `0.7162` · PR-AUC `0.8129` · **Brier Score `0.2120`**.
- **Confusion Matrix (test, threshold `0.5`):** `TN=86, FP=48, FN=79, TP=162`.
- **Optimal F1 pada sweep:** threshold `0.4` → **F1 `0.7677`** (Precision `0.7480`, Recall `0.7884`).
- **Live Laravel Rust ↔ XGBoost E2E Probe:** `POST /api/webhooks/siminvest` → **`HTTP 200` (20.35 ms)**, `scoring_source: "xgboost"`, `drop_off_score: 0.9036`, `risk_tier: "high"`, `recommended_action: "proactive_human_handoff"`.

---

## 5. Hasil Pengujian & Status Kesiapan

| Area | Status | Bukti |
|---|---|---|
| Automated Backend/API/AI/WA Tests (`cargo test --test teman_daftar`) | **PASS** | **20 passed; 0 failed** (9.52s) |
| Database Migrations (`storage/app/database.sqlite`) | **PASS** | 8 migrations ran cleanly; 0 FK errors |
| Live Cross-Service Rust ↔ XGBoost Probe | **PASS** | `scoring_source: "xgboost"` (20.35 ms) |
| Live Gemini API (`gemini-3.1-flash-lite`) | **PASS** | `HTTP 200` (2471.2 ms) |
| Webhook Auth & Analytics Auth | **PASS** | Unauth webhook → `401`; unauth analytics → `401` |
| WhatsApp Cloud API Live Meta Delivery | **BLOCKED** | Kredensial Meta (`WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`) belum tersedia; mode `sandbox` aktif |
| Frontend Lint/Typecheck/Build (`vp check`, `vp build`) | **PASS** | 0 warning, 0 lint/type error di 21 file; 13 halaman ter-build |
| Rust Clippy (`cargo clippy --all-targets`) | **PASS (2 style warn)** | 0 error; 2 minor style warnings (`too_many_arguments`, `collapsible_if`) |
| Browser E2E (`Playwright`) | **NOT TESTED** | Playwright belum terpasang di repo |
| PostgreSQL + Redis Live | **BLOCKED** | Mode lokal SQLite tanpa Docker (`docker-compose.yml` tersedia) |

---

## 6. Known Limitations & Akses Produksi yang Dibutuhkan

1. **Meta WhatsApp Business Platform:** Dibutuhkan `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, template message terverifikasi Meta, dan URL webhook HTTPS publik.
2. **Eksternal / Internal Sinarmas Sekuritas:** Webhook resmi SimInvest/e-KYC, integrasi di balik **SiMona** (`0887-5050-700`), CRM CS, serta data historis ter-anonimisasi untuk retraining XGBoost.
3. **Database & Queue Produksi:** Pindah dari SQLite lokal ke PostgreSQL + Redis (`docker-compose.yml` & konfigurasi sudah disiapkan).
4. **Browser E2E & Load Test:** Playwright E2E dan pengujian beban konkuren perlu ditambahkan sebelum pilot eksternal.

---

## 7. Cara Menjalankan Demo End-to-End (2 Terminal)

**Terminal 1 — ML Risk Service (XGBoost):**
```powershell
cd "d:\Hackathon Martech\ml-service"
.\.venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8001
```

**Terminal 2 — Laravel Rust + React/Inertia:**
```powershell
cd "d:\Hackathon Martech"
npm run dev
```

Akses **http://localhost:8000** (`admin@temandaftar.local` / `password` atau `cs@temandaftar.local` / `password`).

---

## 8. Production Readiness Assessment

- **MVP Hackathon Demo Readiness:** **READY (9.0 / 10)** — seluruh alur inti berjalan nyata, teruji 20/20 automated tests, Gemini live `HTTP 200`, XGBoost live `20.35 ms`, WhatsApp dual-mode webhook & interactive menu siap demo.
- **Production Readiness:** **NOT READY (3.5 / 10)** — memerlukan kredensial Meta Cloud API, integrasi resmi SimInvest/SiMona, migrasi ke PostgreSQL + Redis, retraining XGBoost pada data nyata, audit kepatuhan OJK/UU PDP, dan pengujian beban/Playwright E2E.

