# TEMAN DAFTAR — Adaptive Onboarding Recovery Intelligence

**Kompetisi:** MARTECH HACK@THON 2026 — PT Sinarmas Sekuritas / SimInvest × 1ENGAGE | Meta  
**Repositori:** [Martech-Hackathon](https://github.com/faiz-jihad/Martech-Hackathon)

> **Status Prototipe (Jujur & Transparan):**  
> Aplikasi ini berjalan dalam mode **SANDBOX / SIMULATION** menggunakan data sintetis untuk keperluan demonstrasi.  
> - **WhatsApp Business Cloud API:** mode `sandbox` (simulator end-to-end aktif).  
> - **Meta Business Agent:** **belum terhubung** (membutuhkan izin akun WABA resmi perusahaan).  
> - **SimInvest Event Webhook:** menggunakan *mock event* terproteksi `X-Webhook-Secret`.  
> - **Telegram Bot:** channel pengujian sementara (`polling` / `webhook`) yang melewati engine AI & recovery yang sama.

---

## 1. Apa itu TEMAN DAFTAR?

Banyak calon investor berhenti di tengah pendaftaran **SimInvest** karena kendala **e-KYC / selfie**, kebingungan mengisi **profil risiko**, atau pertanyaan **persyaratan NPWP**.

**TEMAN DAFTAR** bukan chatbot FAQ biasa dan tidak menggantikan aplikasi resmi SimInvest maupun peran customer service (CS). Sistem ini bertindak sebagai **lapisan intelijen pemulihan onboarding** dengan 5 siklus:

```text
DETECT (Event) → UNDERSTAND (Konteks & Riwayat) → DECIDE (Strategi Adaptif) → ASSIST (WhatsApp / Telegram / CS) → LEARN (Closed-Loop 7 Hari)
```

### Tiga Nilai Pembeda Utama
1. **Predictive Onboarding Recovery:** Mengurutkan prioritas kasus menggunakan aturan multi-faktor + sidecar ML (XGBoost / Logistic Regression pada dataset sintetis) dengan *rule fallback* otomatis. Skor risiko hanya untuk prioritas pendampingan, bukan kelayakan rekening.
2. **Adaptive Recovery Strategy:** Memilih bantuan bertahap (panduan kontekstual → panduan alternatif → eskalasi CS) tanpa mengulang pesan identik, serta patuh pada perintah `STOP` dan jeda saat verifikasi berlangsung.
3. **Closed-Loop & Zero-PII Analytics:** Melacak perjalanan intervensi (respons → lanjut daftar → selesai, terpisah tegas dari status *akun aktif*) serta mendeteksi *knowledge gap* tanpa menampilkan data pribadi calon investor.

---

## 2. Stack Teknologi

- **Backend:** Laravel for Rust (`laravel-rust 0.5`, Axum + Tokio)
- **Frontend:** React 19, TypeScript, Inertia v3, Tailwind CSS v4, Recharts, Lucide React, Vite Plus
- **Database Lokal:** SQLite (`storage/app/database.sqlite`) — siap jalan tanpa Docker
- **AI & Guardrails:** Gemini API (`gemini-3.1-flash-lite`, *retry* otomatis, `temperature: 0.2`) + RAG terbatas pada artikel Knowledge Base berstatus `approved` + *deterministic fallback*
- **ML Sidecar (Opsional):** Python FastAPI + XGBoost (`ml-service/`)
- **Channel Komunikasi:** WhatsApp Simulator & Cloud API Adapter (`sandbox`) + Telegram Bot Adapter (`polling` / `webhook`)

---

## 3. Cara Menjalankan Aplikasi (Lokal, Tanpa Docker)

### Prasyarat Windows
- Rust (`rustc >= 1.99`) + **Visual Studio C++ Build Tools** (workload *Desktop development with C++* & Windows SDK)
- Node.js & npm
- Python 3.11+ (opsional, hanya jika ingin menyalakan `ml-service`)

### Langkah Setup
```powershell
# 1. Salin environment & install dependensi frontend
Copy-Item .env.example .env
npm install
npm run build

# 2. Jalankan migrasi & seeder database SQLite
cargo run -- migrate
cargo run -- db:seed

# 3. Jalankan backend server, queue worker, dan Vite
npm run dev
```

Buka **`http://localhost:8000`** di browser:
- **`/`** — Halaman utama (*Floo Landing Scroll Story*)
- **`/login`** — Portal masuk (tersedia tombol pilih cepat akun demo):
  - **Administrator:** `admin@temandaftar.local` / `password`
  - **Customer Service:** `cs@temandaftar.local` / `password`

### (Opsional) Menyalakan ML Sidecar (Port 8001)
Jika tidak dijalankan, backend otomatis menggunakan `rule_fallback` yang aman.
```powershell
cd ml-service
.\.venv\Scripts\uvicorn app:app --host 127.0.0.1 --port 8001
```

### (Opsional) Menyalakan Telegram Bot Sementara
1. Isi `TELEGRAM_ENABLED=true`, `TELEGRAM_BOT_TOKEN=<token>`, dan `TELEGRAM_MODE=polling` di `.env`.
2. Jalankan worker di terminal terpisah:
   ```powershell
   cargo run -- telegram:poll
   ```
3. Di Telegram, kirim `/start APP-2026-001` untuk menautkan akun simulasi. Detail lengkap ada di [08-telegram-bot-setup.md](file:///d:/Hackathon%20Martech/docs/08-telegram-bot-setup.md).

---

## 4. Peta Fitur & Navigasi Dashboard

Navigasi utama disederhanakan menjadi **5 menu**:
1. **Ringkasan (`/dashboard`)** — Hero *Onboarding Selesai*, KPI pendaftar/perhatian/petugas, *Funnel Onboarding*, *Tren Recovery*, *Distribusi Prioritas*, *Kendala Terbanyak* (*click-to-filter*), dan *Antrean Prioritas*.
2. **Kasus Recovery (`/recovery-cases`)** — Tampilan segmen **Kanban** & **Tabel**, filter status/kendala, serta detail kasus + **Copilot 6-poin**.
3. **Percakapan (`/simulator/whatsapp`)** — Inbox WhatsApp terpadu (juga menerima pesan Telegram yang tertaut), badge sumber (`KB Resmi` / `Panduan Asisten`), draf Copilot siap sunting, tombol ambil alih CS, dan kirim pengingat manual.
4. **Laporan (`/analytics`)** — Analitik funnel 8-tahap, efektivitas strategi, *Recovery Intelligence Center* (`/intelligence`), *Business Impact* (`/business-impact`), dan *Eksperimen A/B/C* (`/experiments`).
5. **Pengaturan (`/settings`)** — Progres kesiapan produksi, *Knowledge Base* (`/knowledge-base`), batas pengingat otomatis, status provider, serta alat simulasi & evaluasi khusus Admin (`/simulation-center`, `/language-clarity`, `/model-performance`).

**Fitur UX Tambahan:**
- **Panduan Awal (Onboarding Guide):** Modal tur interaktif 6 langkah saat pertama kali masuk (dapat diputar ulang dari tombol *Panduan* di sidebar).
- **Sidebar Ringkas:** Tombol *collapse* di pojok atas sidebar untuk memperluas ruang kerja.
- **Notifikasi Dynamic Island + Push:** Pil notifikasi melayang di tengah atas layar untuk eskalasi CS, `STOP`, *knowledge gap*, dan pesan masuk baru calon investor.

---

## 5. Kepatuhan & Batasan Keamanan

- **Zero Sensitive Data:** Sistem **tidak pernah** meminta atau menyimpan foto/nomor KTP, NPWP, selfie, biometrik, atau OTP melalui WhatsApp maupun Telegram (unggahan hanya di aplikasi resmi SimInvest; angka sensitif otomatis disensor `[REDACTED]`).
- **Netralitas Investasi:** AI dilarang memberi rekomendasi saham atau memilihkan jawaban profil risiko.
- **Consent & STOP:** Pengingat proaktif dibatasi maksimal 2× per kasus dengan jeda 24 jam, dijeda saat verifikasi/handoff CS, dan langsung berhenti jika pengguna mengirim `STOP`.

---

## 6. Pengujian & Verifikasi

```powershell
# Frontend lint, typecheck, & production build
npm run check:fix
npm run types:check
npm run build

# Backend Rust tests (jalankan saat server npm run dev tidak mengunci .exe)
cargo test --test teman_daftar
cargo test --test telegram_adapter
```

---

## 7. Daftar Dokumentasi Lanjutan

- [02-prd-adaptive.md](file:///d:/Hackathon%20Martech/docs/02-prd-adaptive.md) — Spesifikasi produk & strategi adaptif
- [03-ai-ml-design.md](file:///d:/Hackathon%20Martech/docs/03-ai-ml-design.md) — Desain Gemini + RAG & pipeline XGBoost
- [04-system-architecture.md](file:///d:/Hackathon%20Martech/docs/04-system-architecture.md) — Arsitektur modular monolith & alur data
- [06-hackathon-readiness.md](file:///d:/Hackathon%20Martech/docs/06-hackathon-readiness.md) — Kesiapan demo & skenario uji
- [07-pilot-design.md](file:///d:/Hackathon%20Martech/docs/07-pilot-design.md) — Rancangan pilot terkontrol (Treatment vs Control)
- [08-telegram-bot-setup.md](file:///d:/Hackathon%20Martech/docs/08-telegram-bot-setup.md) — Panduan setup & keamanan Telegram Bot
