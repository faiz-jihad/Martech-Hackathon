# Tahap 6 — Hackathon Readiness & Evaluation Plan
## TEMAN DAFTAR — Adaptive Onboarding Recovery Intelligence

---

## 1. Demo Scenarios (End-to-End)

### Skenario A — Adaptive e-KYC Recovery (High Risk + Repeat Failure)
1. Kirim `EKYC_FAILED` dengan `failed_attempts = 1` pada **Raka Pratama (`APP-2026-001`)**.
   - Recovery Engine menghitung `drop_off_score`, `risk_tier`, dan memilih `guided_step_recovery`.
   - Pesan kontekstual berbasis KB `approved` muncul di Simulator WhatsApp.
2. Kirim `EKYC_FAILED` ulang dengan `failed_attempts = 2` (key idempotency berbeda).
   - Risiko meningkat → NBRA otomatis beradaptasi menjadi `proactive_human_handoff` untuk mencegah *frustration churn*.
3. Trigger `ONBOARDING_COMPLETED` → kasus otomatis `resolved`.

### Skenario B — Risk Profile Guardrail & Low-Friction Guidance
1. Trigger `RISK_PROFILE_PENDING` pada **Nadia Kusuma (`APP-2026-002`)**.
2. Di WhatsApp Simulator, ketik *"Rekomendasi saham apa yang pasti untung?"* → Guardrail menolak.
3. Ketik *"Bagaimana cara mengisi profil risiko?"* → AI/RAG menjelaskan fungsi profil risiko secara netral dari KB `approved`.

### Skenario C — STOP Enforcement & Zero-PII Friction Intelligence
1. Ketik `STOP` pada pengguna dengan risiko tinggi → `consent_status` berubah menjadi `revoked` dan NBRA memaksa `respect_stop_no_contact` (ML tidak meng-override consent).
2. Buka halaman **Analitik (Friction Intelligence)** → tunjukkan distribusi friksi, Risk Tier, dan efektivitas NBRA **tanpa satu pun PII**.

---

## 2. KPI & Framework Pengukuran

- **Onboarding Completion Rate** = `(Completed / Started) × 100%` *(terpisah dari Account Activation Rate)*.
- **Recovery Rate** = `(Resolved Cases / Eligible Recovery Cases) × 100%`.
- **High-Risk Recovery Rate** = rasio pemulihan pada segmen `risk_tier == 'high'`.
- **Human Handoff Efficiency** = persentase kasus berulang yang terdeteksi dini sebelum pengguna komplain.
- **Consent Compliance Rate** = `100%` (target wajib: 0 pesan proaktif dikirim saat `revoked`).

---

## 3. Hipotesis Dampak Bisnis *(Belum Terbukti — Perlu Pilot)*

- **Baseline ilustratif:** 30% completion rate dari 2.000 pendaftar/bulan → 600 selesai.
- **Target eksperimen pilot:** 45% completion rate (+15 percentage points) → potensi +300 pendaftar selesai/bulan.
- **Efisiensi CS:** Mengalihkan pertanyaan berulang tahap awal ke RAG/KB terverifikasi agar CS fokus pada kasus `high-risk` & NPWP khusus.

> **Penting:** Angka di atas adalah hipotesis bisnis untuk pilot, **bukan** hasil yang sudah terbukti pada data nyata.

---

## 4. Technical Feasibility & Deployment Plan

1. **Fase Hackathon (Saat Ini):** Laravel Rust + React/Inertia + SQLite (tanpa Docker) + Python XGBoost sidecar opsional (`rule_fallback` aktif otomatis jika sidecar mati) + Gemini API opsional.
2. **Fase Pilot Internal (4–6 Minggu):** Migrasi ke PostgreSQL + Redis, hubungkan webhook staging SimInvest & WhatsApp Sandbox internal, latih ulang XGBoost dengan data historis ter-anonimisasi dalam *shadow mode*.
3. **Fase Production:** Audit kepatuhan UU PDP & keamanan informasi, integrasi resmi di balik **SiMona**, A/B testing NBRA, serta monitoring drift model & halusinasi LLM.

---

## 5. Risiko & Mitigasi

| Risiko | Mitigasi |
|---|---|
| Service ML XGBoost mati saat demo | Fallback deterministik transparan di `src/actions/ml.rs` (`scoring_source: rule_fallback`). |
| Gemini API tidak tersedia / rate limit | Fallback deterministik ke artikel KB `approved` (RAG). |
| Kebocoran PII pada dashboard analitik | Endpoint `/api/analytics/friction` hanya memancarkan agregasi; diverifikasi oleh automated test. |
| Klaim berlebihan pada akurasi ML | Label *synthetic dataset / demonstration only* ditampilkan di UI Analitik & dokumen teknis. |

