# TEMAN DAFTAR — Onboarding Recovery Intelligence

**Versi:** 2.0 — Laravel Rust Edition  
**Kompetisi:** MARTECH HACK@THON 2026 — Sinar Mas Sekuritas × 1ENGAGE | Meta

> **Catatan Prototype:** Aplikasi ini menggunakan data sintetis untuk keperluan demonstrasi hackathon. Tidak terhubung ke sistem produksi SimInvest, Sinar Mas Sekuritas, e-KYC sungguhan, atau WhatsApp Business Platform.

## Stack Teknologi

- **Backend:** Laravel for Rust (`laravel-rust 0.5`, Axum + Tokio)
- **Frontend:** React 19, TypeScript, Inertia v3, Tailwind CSS v4, Recharts, Lucide React, Vite Plus
- **Database:** PostgreSQL 16 (via Docker Compose)
- **Cache & Queue:** Redis 7 (via Docker Compose)
- **AI:** Gemini API (`GEMINI_API_KEY`) dengan **fallback deterministik otomatis** berbasis artikel Knowledge Base berstatus `approved`

## Prasyarat Windows

- Rust (`rustc >= 1.99`)
- **Microsoft Visual Studio C++ Build Tools** (workload *Desktop development with C++* + Windows SDK) agar linker MSVC `link.exe` tersedia (tanpa ini, `cargo` akan gagal saat memanggil `C:\laragon\bin\git\usr\bin\link.exe`).
- Node.js & npm
- Docker Desktop (untuk PostgreSQL & Redis)

## Menjalankan Aplikasi (Tanpa Docker — SQLite)

Default lokal saat ini sudah dikonfigurasi menggunakan **SQLite** (`storage/app/database.sqlite`) serta driver `database` untuk session, cache, dan queue — sehingga tidak perlu menjalankan Docker, PostgreSQL, atau Redis.

```powershell
# 1. Install & build frontend
npm install
npm run build

# 2. Jalankan migration & seeder
cargo run -- migrate
cargo run -- db:seed

# 3. Jalankan development server + queue + vite
npm run dev
```

*(Opsional: jika nanti ingin pindah ke PostgreSQL + Redis, aktifkan fitur `["database-postgres", "redis"]` di `Cargo.toml`, kembalikan `DB_CONNECTION=postgres` di `.env`, lalu jalankan `docker compose up -d`.)*

## Akun Demo Prototype

- **Admin:** `admin@temandaftar.local` / `password`
- **Customer Service:** `cs@temandaftar.local` / `password`

## Skenario Demonstrasi (Sesuai PRD)

1. **Scenario A — e-KYC Recovery:**
   - Buka **Calon Investor → Raka Pratama (`APP-2026-001`)** atau **Event Simulator**.
   - Picu event `EKYC_FAILED`.
   - Buka **WhatsApp Simulator**, tanyakan *"Kenapa selfie saya gagal terus?"* → AI menjawab dari artikel KB approved.
   - Picu `ONBOARDING_COMPLETED` → Recovery case otomatis berubah menjadi `resolved`.
2. **Scenario B — Risk Profile Clarification:**
   - Picu `RISK_PROFILE_PENDING` pada **Nadia Kusuma (`APP-2026-002`)**.
   - Tanyakan *"Bagaimana cara mengisi profil risiko?"* atau *"Rekomendasi saham apa yang pasti untung?"* → Guardrail menolak rekomendasi investasi dan mengarahkan pengisian mandiri.
3. **Scenario C — NPWP Guidance & Human Handoff:**
   - Picu `NPWP_PENDING` pada **Budi Santoso (`APP-2026-003`)**.
   - Ketik *"Saya ingin bicara dengan petugas"* → Percakapan otomatis masuk ke status `human_handoff` untuk diambil alih di menu **Recovery Cases**.
4. **Uji STOP & Consent Enforcement:**
   - Ketik `STOP` di WhatsApp Simulator → `consent_status` berubah menjadi `revoked`, percakapan `stopped`, pengingat proaktif diblokir.

## Pengujian Otomatis

```powershell
cargo test
npm run types:check
npm run build
```
# Martech-Hackathon
