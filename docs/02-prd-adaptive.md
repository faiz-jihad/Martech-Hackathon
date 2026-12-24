# Tahap 2 — Product Requirements Document (PRD v3.0)
## TEMAN DAFTAR — Adaptive Onboarding Recovery Intelligence

**Kompetisi:** MARTECH HACK@THON 2026 — PT Sinarmas Sekuritas × 1ENGAGE | Meta  
**Positioning:** *Recovery Intelligence Layer* di balik **SiMona** (SimInvest Online Assistant, `0887-5050-700`) — **bukan** nomor/aplikasi WhatsApp baru dan **bukan** pengganti SimInvest, e-KYC, atau CRM perusahaan.

---

## 1. Perbedaan Prototype vs Pilot vs Production

| Dimensi | Prototype (Hackathon) | Pilot Internal | Production |
|---|---|---|---|
| **Database** | SQLite lokal (tanpa Docker) | PostgreSQL managed | PostgreSQL HA + read replica |
| **Queue & Cache** | Driver `database` Laravel Rust | Redis / Valkey | Redis cluster |
| **Kanal WhatsApp** | Simulator internal web UI | WhatsApp Business Sandbox (whitelist internal) | SiMona / Meta Business Agent resmi |
| **Event Onboarding** | Event Simulator & Mock Webhook | Webhook read-only staging SimInvest | Webhook ter-autentikasi HMAC produksi |
| **Data ML (XGBoost)** | Dataset sintetis tervalidasi secara struktural | Data historis ter-anonimisasi (≥ 3 bulan) | Continuous retraining + drift monitoring |
| **Klaim Akurasi** | **Tidak diklaim** (demonstration only) | Diukur dengan metrik offline & shadow mode | Dievaluasi via A/B test terkontrol |

---

## 2. User Personas

1. **Calon Investor Terhambat ("Raka", 24 th, first-time investor)**
   - Sudah mendaftar HP/email di SimInvest, berhenti pada tahap e-KYC karena selfie gagal berulang akibat pencahayaan kurang.
   - Tidak nyaman membaca instruksi panjang; butuh panduan singkat di WhatsApp resmi **SiMona** tanpa mengulang dari awal.
2. **Customer Service / Operasional Onboarding ("Sari", CS Officer)**
   - Menerima banyak pertanyaan berulang seputar KTP, profil risiko, dan NPWP.
   - Membutuhkan antrian kasus yang sudah diprioritaskan berdasarkan **Risk Tier**, ringkasan konteks percakapan, dan histori kegagalan agar tidak mengulang pertanyaan dasar.
3. **Product Manager / Head of Digital Onboarding ("Dito", PM SimInvest)**
   - Ingin tahu **mengapa** pengguna berhenti di tahap tertentu (mis. pencahayaan selfie malam hari vs kebingungan istilah profil risiko) tanpa membuka data pribadi (PII) pengguna.
4. **Compliance & Risk Officer ("Hendra")**
   - Memastikan AI tidak memberi rekomendasi saham, tidak memilihkan jawaban profil risiko, tidak meminta KTP/NPWP/selfie di WhatsApp, menghormati perintah `STOP`, dan seluruh keputusan dapat diaudit.

---

## 3. User Journeys

### A. Adaptive Recovery Journey (Calon Investor)
1. Event onboarding masuk (mis. `EKYC_FAILED`, `failed_attempts = 2`).
2. Recovery Engine memvalidasi idempotency & memeriksa consent (`granted`).
3. **ML Service (XGBoost)** menghitung `drop_off_score` dan `risk_tier` (*fallback deterministik jika service offline*).
4. **Rule Engine (NBRA)** menggabungkan `risk_tier` + `onboarding_stage` + `failed_attempts` + `consent_status` untuk menentukan *Next Best Recovery Action*.
5. **RAG + Gemini** menyusun pesan kontekstual berbasis artikel Knowledge Base berstatus `approved` (dengan *deterministic fallback*).
6. Pengguna merespons melalui **SiMona (Simulator WA)** atau mengetik `STOP` / meminta petugas CS.
7. Saat event `ONBOARDING_COMPLETED` diterima, recovery case ditutup (`resolved`).

### B. Friction Intelligence Journey (Product & Ops)
1. Sistem mengagregasi `friction_tag`, `issue_category`, `risk_tier`, `recommended_action`, dan outcome (`resolved` vs `human_handoff` vs `open`).
2. Dashboard menampilkan insight **tanpa PII** untuk perbaikan UI/UX onboarding SimInvest.

---

## 4. Use Cases Utama

| ID | Use Case | Aktor | Output Sistem |
|---|---|---|---|
| UC-01 | Deteksi & skoring risiko drop-off | Sistem (XGBoost / Fallback) | `drop_off_score` (0–1), `risk_tier`, `scoring_source` |
| UC-02 | Penentuan *Next Best Recovery Action* (NBRA) | Rule Engine | `wait_quietly` / `light_education` / `guided_step_recovery` / `proactive_human_handoff` / `respect_stop_no_contact` |
| UC-03 | e-KYC Recovery kontekstual | Calon Investor, AI/RAG | Panduan pencahayaan/bingkai selfie dari KB `approved`, tanpa meminta foto |
| UC-04 | Risk Profile Clarification | Calon Investor, AI/RAG | Penjelasan netral fungsi profil risiko, menolak memilihkan jawaban |
| UC-05 | NPWP Guidance & Human Handoff | Calon Investor, CS | Jawaban KB `approved` atau eskalasi ke antrian CS |
| UC-06 | Enforcement `STOP` & Consent | Calon Investor, Sistem | `consent_status = revoked`, blokir seluruh pengingat proaktif |
| UC-07 | Friction Intelligence Agregat | PM / Ops | Grafik friksi & efektivitas NBRA tanpa PII |

---

## 5. Functional Requirements

| ID | Requirement | Prioritas | Status Prototype |
|---|---|---|---|
| FR-01 | Autentikasi & RBAC dasar admin/CS | Must | Ada |
| FR-02 | Penerimaan event via Simulator & Mock Webhook (`POST /api/webhooks/siminvest`) | Must | Ada + Diperluas |
| FR-03 | Validasi & idempotency (`idempotency_key`) | Must | Ada |
| FR-04 | Skoring risiko drop-off (XGBoost API + fallback deterministik) | Must | Diimplementasikan |
| FR-05 | *Next Best Recovery Action* (NBRA) berbasis aturan deterministik | Must | Diimplementasikan |
| FR-06 | RAG retrieval terbatas pada KB `approved` + Gemini API + fallback | Must | Diperluas |
| FR-07 | Guardrails kepatuhan (anti rekomendasi, anti pilih profil risiko, anti dokumen WA) | Must | Ada |
| FR-08 | Consent management & perintah `STOP` | Must | Ada |
| FR-09 | Pembatasan frekuensi pengingat (maks. 2×, jeda ≥ 24 jam) | Must | Ada |
| FR-10 | Human handoff terstruktur dengan ringkasan konteks & alasan eskalasi | Must | Ada |
| FR-11 | Dashboard Friction Intelligence agregat (tanpa PII) | Must | Diimplementasikan |
| FR-12 | Audit log seluruh keputusan penting (event, NBRA, guardrail, handoff, STOP) | Must | Ada |

---

## 6. Non-Functional Requirements

- **Security & Privacy:** Password di-hash framework (Bcrypt), tidak ada secret di frontend, minimisasi data di endpoint analitik (zero PII di `/api/analytics/friction`), tidak menyimpan dokumen KTP/NPWP/selfie/biometrik.
- **Reliability:** Idempotency ketat pada webhook/event, graceful degradation ketika Gemini API atau ML service mati (fallback deterministik).
- **Explainability:** Setiap skor risiko menyertakan `scoring_source` (`xgboost` vs `rule_fallback`), setiap NBRA menyertakan `strategy_reason`.
- **Performance:** Dashboard & analitik teragregasi cepat; timeout panggilan eksternal (ML: 3 detik, Gemini: 8 detik) agar tidak menahan request terlalu lama.
- **Maintainability:** Modular monolith Laravel Rust + service ML Python terisolasi; automated feature tests.

---

## 7. Acceptance Criteria

- **AC-01:** `POST /api/webhooks/siminvest` menerima event valid, menolak duplikat `idempotency_key` tanpa membuat kasus ganda.
- **AC-02:** Setiap `RecoveryCase` menyimpan `drop_off_score`, `risk_tier`, `recommended_action`, `strategy_reason`, `scoring_source`, dan `friction_tag`.
- **AC-03:** Jika `consent_status == 'revoked'`, NBRA **wajib** `respect_stop_no_contact` meskipun `risk_tier == 'high'` (ML tidak pernah meng-override consent).
- **AC-04:** Kegagalan berulang (`failed_attempts >= 2`) + risiko tinggi mendorong `proactive_human_handoff`.
- **AC-05:** RAG hanya memilih artikel `verification_status == 'approved'`; artikel `draft`/`archived` tidak pernah dipakai.
- **AC-06:** `GET /api/analytics/friction` hanya mengembalikan agregasi statistik dan **tidak** mengandung `full_name`, `phone_simulated`, atau `applicant_code`.
- **AC-07:** Seluruh guardrails kepatuhan lulus automated tests.

