# Tahap 4 — System Architecture & Integration Analysis
## TEMAN DAFTAR — Adaptive Onboarding Recovery Intelligence

---

## 1. High-Level Architecture (Modular Monolith + ML Sidecar)

```mermaid
flowchart LR
    SimInvest["SimInvest / e-KYC Events (Mock Webhook in Prototype)"]
    SiMona["SiMona / WhatsApp Business Platform (Simulator in Prototype)"]
    Core["Laravel Rust Modular Monolith"]
    DB["Database (SQLite Demo / PostgreSQL Pilot)"]
    Queue["Queue & Cache (DB Demo / Redis Pilot)"]
    ML["Python FastAPI + XGBoost Risk Service"]
    Gemini["Gemini API (Optional + Deterministic Fallback)"]
    KB["Approved Knowledge Base (RAG)"]
    CS["CS Dashboard & Friction Analytics (React + Inertia)"]

    SimInvest -->|"POST /api/webhooks/siminvest"| Core
    SiMona -->|"Inbound / Outbound Messages"| Core
    Core --> DB
    Core --> Queue
    Core -->|"POST /predict (3s timeout, fallback rule)"| ML
    Core -->|"Approved Articles Only"| KB
    Core -->|"Contextual Prompt + Guardrails"| Gemini
    Core --> CS
```

**Alasan Arsitektur:**
- **Modular Monolith (Laravel Rust):** Mengurangi kompleksitas operasional hackathon & pilot dibanding memecah banyak microservices.
- **ML Inference Terpisah (Python + XGBoost):** Ekosistem ML Python matang dan tidak membebani runtime Rust; jika service mati, Rust memiliki *deterministic fallback*.

---

## 2. Adaptive Recovery Sequence Diagram

```mermaid
sequenceDiagram
    participant W as SimInvest Webhook / Simulator
    participant R as Laravel Rust Recovery Engine
    participant M as XGBoost ML Service
    participant K as RAG Approved KB
    participant G as Gemini API
    participant C as SiMona Simulator / CS

    W->>R: Event EKYC_FAILED (idempotency_key)
    R->>R: Validasi schema & cek idempotency
    R->>M: POST /predict (features tanpa PII)
    M-->>R: drop_off_score, risk_tier (atau rule_fallback)
    R->>R: NBRA Decision + cek Consent/STOP
    alt consent != granted
        R-->>C: Blokir pesan proaktif (respect_stop_no_contact)
    else failed_attempts >= 2 & risk == high
        R-->>C: Eskalasi proactive_human_handoff ke CS
    else consent == granted
        R->>K: Retrieve top approved article (RAG)
        R->>G: Generate contextual guidance (opsional)
        R-->>C: Kirim panduan kontekstual di SiMona
    end
```

---

## 3. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ RECOVERY_CASES : assigned_to
    USERS ||--o{ KNOWLEDGE_ARTICLES : verified_by
    USERS ||--o{ AUDIT_LOGS : actor_id
    APPLICANTS ||--o{ ONBOARDING_EVENTS : triggers
    APPLICANTS ||--o{ RECOVERY_CASES : owns
    APPLICANTS ||--o{ CONVERSATIONS : participates
    APPLICANTS ||--o{ CONSENT_RECORDS : grants_revokes
    ONBOARDING_EVENTS ||--o| RECOVERY_CASES : initiates
    RECOVERY_CASES ||--o{ CONVERSATIONS : links
    CONVERSATIONS ||--o{ MESSAGES : contains
```

### Kolom Adaptive Intelligence Baru pada `recovery_cases`
- `drop_off_score` (`REAL`, nullable) — probabilitas drop-off `0.0–1.0`
- `risk_tier` (`TEXT`, default `'medium'`) — `low` | `medium` | `high`
- `recommended_action` (`TEXT`, nullable) — aksi NBRA terpilih
- `strategy_reason` (`TEXT`, nullable) — penjelasan deterministik (explainability)
- `scoring_source` (`TEXT`, default `'rule_fallback'`) — `xgboost` | `rule_fallback`
- `friction_tag` (`TEXT`, nullable) — tag agregasi friksi tanpa PII
- `failed_attempts` (`INTEGER`, default `0`) — jumlah kegagalan berulang di tahap terkait

---

## 4. API Contract & Event Schema

### `POST /api/webhooks/siminvest` (Mock Webhook)
```json
{
  "applicant_code": "APP-2026-001",
  "event_type": "EKYC_FAILED",
  "reason_code": "SELFIE_LOW_LIGHT",
  "idempotency_key": "siminvest-ekyc-2026-0001",
  "failed_attempts": 2,
  "time_in_stage_hours": 14.5,
  "previous_stage_delay_hours": 3.0,
  "last_activity_hours": 8.0
}
```
Response:
```json
{
  "status": "processed",
  "event_id": 12,
  "recovery_case_id": 6,
  "risk_tier": "high",
  "drop_off_score": 0.84,
  "recommended_action": "proactive_human_handoff",
  "scoring_source": "rule_fallback",
  "proactive_sent": true
}
```

### `GET /api/analytics/friction` (Zero PII Aggregate)
Mengembalikan hanya metrik agregat: `summary`, `byFrictionTag`, `byRiskTier`, `byRecommendedAction`, `strategyEffectiveness`, dan `dataNotice`.

---

## 5. Matriks Integrasi Ekosistem SimInvest (4 Klasifikasi)

| Komponen | Klasifikasi | Keterangan |
|---|---|---|
| **SiMona WhatsApp (`0887-5050-700`)** & hotline `150 555` | 1. Terverifikasi Sumber Resmi | Kanal resmi sudah ada; TEMAN DAFTAR menjadi *intelligence layer* di baliknya. |
| Tahap onboarding (e-KTP, *liveness*, RDN, NPWP, profil risiko) | 1. Terverifikasi Sumber Resmi | Sesuai informasi publik pendaftaran SimInvest. |
| Format webhook e-KYC & skema status CRM internal | 2. Asumsi Arsitektur | Membutuhkan dokumentasi resmi dari tim engineering Sinarmas Sekuritas. |
| Event Simulator, Mock Webhook, WhatsApp Simulator, XGBoost Service | 3. Mock API pada Prototype | Berjalan lokal penuh tanpa data nasabah sungguhan. |
| Akses WhatsApp Business Platform / Meta Business Agent, SSO/RBAC internal, CRM produksi, data historis ML | 4. Butuh Izin & Integrasi Perusahaan | Membutuhkan approval legal, kepatuhan, dan keamanan informasi (OJK/UU PDP). |

