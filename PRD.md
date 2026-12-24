
# PRODUCT REQUIREMENTS DOCUMENT (PRD)

## TEMAN DAFTAR

### Onboarding Recovery Intelligence

**Versi:** 2.0 — Laravel Rust Edition
**Status:** Proposal / Prototype Development
**Kategori:** Fintech, AI Agent, Customer Onboarding, MarTech
**Kompetisi:** MARTECH HACK@THON 2026 — Sinar Mas Sekuritas × 1ENGAGE | Meta

# 1. Executive Summary

TEMAN DAFTAR adalah sistem pemulihan proses onboarding calon investor yang mengalami hambatan atau berhenti sebelum menyelesaikan pendaftaran akun investasi.

Sistem mengidentifikasi tahapan onboarding yang belum selesai, memahami alasan hambatan, dan memberikan bantuan kontekstual melalui simulasi percakapan WhatsApp. Tujuannya adalah membantu calon investor melanjutkan proses pendaftaran melalui kanal resmi tanpa mengharuskan mereka mengulang seluruh proses dari awal.

TEMAN DAFTAR bukan chatbot FAQ biasa. Produk ini dibangun dengan konsep **Onboarding Recovery Intelligence**, yaitu sistem yang menghubungkan event onboarding, klasifikasi hambatan, kebijakan komunikasi, AI assistance, dan human handoff.

### 1.1 Tujuan Produk

1. Mengidentifikasi calon investor yang mengalami hambatan onboarding.
2. Mengelompokkan hambatan berdasarkan tahap dan alasan.
3. Memberikan panduan yang relevan sesuai kondisi pengguna.
4. Mengelola pengingat secara terukur berdasarkan persetujuan pengguna.
5. Menyediakan eskalasi ke petugas ketika AI tidak dapat menyelesaikan masalah.
6. Menghasilkan analitik untuk mengevaluasi efektivitas pemulihan onboarding.

### 1.2 Target Prototype

Menghasilkan aplikasi web interaktif yang mendemonstrasikan proses recovery onboarding menggunakan data sintetis, simulasi event, simulasi percakapan WhatsApp, dan AI yang terhubung ke knowledge base.

Prototype tidak mengklaim sudah terintegrasi dengan sistem produksi Sinar Mas Sekuritas, SimInvest, atau WhatsApp Business Platform.

# 2. Problem Statement

## 2.1 Masalah Utama

Calon investor yang sudah menunjukkan minat untuk membuka akun dapat berhenti di tengah proses pendaftaran karena beberapa hambatan, seperti:

- Kesulitan mengunggah dokumen.
- Kegagalan selfie atau verifikasi e-KYC.
- Kebingungan memahami pertanyaan profil risiko.
- Ketidakjelasan informasi persyaratan NPWP.
- Tidak mendapatkan bantuan yang sesuai dengan tahap pendaftaran yang sedang dijalani.

Masalahnya bukan hanya pengguna berhenti mendaftar, tetapi juga sistem belum tentu mampu memberikan intervensi yang sesuai dengan penyebab dan waktu terjadinya hambatan.

## 2.2 Problem Statement

Bagaimana perusahaan sekuritas dapat mengidentifikasi calon investor yang mengalami hambatan onboarding dan membantu mereka menyelesaikan proses pendaftaran melalui komunikasi WhatsApp yang kontekstual, terukur, aman, dan tetap berada dalam batas kepatuhan layanan keuangan?

## 2.3 Target Pengguna

**Primary user:**

- Calon investor yang sudah memulai pendaftaran.
- Pengguna yang mengalami kendala e-KYC.
- Pengguna yang membutuhkan penjelasan terkait proses administrasi.

**Internal user:**

- Customer service.
- Tim operasional onboarding.
- Administrator sistem.
- Tim analitik dan manajemen.

# 3. Product Scope

## 3.1 Fitur Utama

### A. Admin Dashboard

Menampilkan ringkasan performa proses onboarding dan recovery.

Informasi:

- Total calon investor.
- Jumlah onboarding selesai.
- Jumlah onboarding terhenti.
- Jumlah recovery cases.
- Jumlah kasus berhasil dipulihkan.
- Persentase recovery.
- Distribusi hambatan berdasarkan tahap.
- Tren recovery berdasarkan waktu.

### B. Applicant Management

Mengelola data calon investor sintetis.

Informasi setiap calon investor:

- Applicant ID.
- Nama simulasi.
- Nomor WhatsApp simulasi.
- Tahap onboarding.
- Status onboarding.
- Alasan hambatan.
- Status persetujuan komunikasi.
- Waktu aktivitas terakhir.

Fitur:

- Melihat daftar calon investor.
- Mencari dan memfilter data.
- Membuka detail calon investor.
- Melihat riwayat event onboarding.
- Melihat riwayat percakapan.
- Memicu event simulasi.

### C. Onboarding Event Simulator

Mensimulasikan event yang berasal dari sistem onboarding.

Contoh event:

| Event                  | Deskripsi                         |
| ---------------------- | --------------------------------- |
| REGISTRATION_STARTED   | Pengguna memulai pendaftaran      |
| DOCUMENT_UPLOAD_FAILED | Pengunggahan dokumen gagal        |
| EKYC_FAILED            | Verifikasi e-KYC gagal            |
| RISK_PROFILE_PENDING   | Profil risiko belum selesai       |
| NPWP_PENDING           | Informasi NPWP belum diselesaikan |
| ONBOARDING_COMPLETED   | Pendaftaran selesai               |
| ACCOUNT_ACTIVATED      | Akun berhasil diaktifkan          |

Setiap event memiliki:

- Event ID.
- Applicant ID.
- Event type.
- Timestamp.
- Stage.
- Reason code.
- Metadata sintetis.

Sistem harus mampu menerima event, memvalidasi format, menyimpan riwayat, dan memicu proses recovery sesuai aturan.

### D. Recovery Intelligence Engine

Merupakan inti produk TEMAN DAFTAR.

Tanggung jawab:

1. Menerima event onboarding.
2. Memvalidasi status pengguna.
3. Memeriksa persetujuan komunikasi.
4. Mengidentifikasi tahap onboarding.
5. Mengklasifikasikan alasan hambatan.
6. Memeriksa aturan recovery.
7. Menentukan apakah bantuan otomatis dapat diberikan.
8. Membuat recovery case.
9. Memicu simulasi komunikasi atau human handoff.

Recovery Engine harus menggunakan aturan deterministik untuk keputusan penting. AI tidak boleh menjadi satu-satunya pengambil keputusan untuk mengirim pengingat atau mengubah status onboarding.

### E. WhatsApp Conversation Simulator

Menampilkan pengalaman komunikasi antara calon investor dan TEMAN DAFTAR.

Fitur:

- Tampilan percakapan seperti WhatsApp.
- Pesan masuk dan keluar simulasi.
- Respons AI kontekstual.
- Tombol quick reply.
- Status percakapan.
- Riwayat pesan.
- Simulasi perintah STOP.
- Simulasi eskalasi customer service.

Tidak mengirim pesan ke nomor WhatsApp sungguhan.

### F. AI Contextual Assistance

AI memberikan jawaban berdasarkan:

- Tahap onboarding pengguna.
- Alasan hambatan.
- Knowledge base yang telah disetujui.
- Konteks percakapan.

AI menggunakan Gemini API melalui backend Laravel Rust.

Contoh:

**Kondisi:** EKYC_FAILED

Pengguna: "Kenapa selfie saya gagal terus?"

TEMAN DAFTAR: "Verifikasi selfie dapat gagal apabila wajah kurang terlihat jelas atau pencahayaan kurang memadai. Coba gunakan pencahayaan yang cukup, pastikan wajah terlihat utuh, dan ikuti petunjuk pada halaman verifikasi resmi. Jangan mengirim foto identitas melalui WhatsApp."

AI wajib:

- Menggunakan informasi yang tersedia di knowledge base.
- Tidak mengarang persyaratan.
- Tidak memberikan rekomendasi investasi.
- Tidak memilihkan jawaban profil risiko.
- Tidak meminta dokumen identitas melalui WhatsApp.
- Mengarahkan pengguna ke kanal resmi jika diperlukan.

### G. Knowledge Base Management

Admin dapat mengelola informasi yang menjadi referensi AI.

Kategori:

- e-KYC.
- Dokumen identitas.
- Profil risiko.
- NPWP.
- Proses pendaftaran.
- Bantuan umum.

Setiap artikel memiliki:

- Judul.
- Kategori.
- Isi.
- Sumber informasi.
- Status verifikasi.
- Tanggal pembaruan.
- Admin yang memperbarui.

AI hanya boleh menggunakan artikel yang sudah berstatus approved.

### H. Human Handoff

Mengalihkan kasus kepada customer service ketika:

- Pengguna meminta bantuan manusia.
- AI tidak menemukan jawaban yang sesuai.
- Masalah terjadi berulang kali.
- Kasus membutuhkan pemeriksaan internal.
- Terdapat indikasi masalah sensitif atau keamanan.

Informasi handoff:

- Applicant ID.
- Recovery case ID.
- Kategori masalah.
- Ringkasan percakapan.
- Alasan eskalasi.
- Status penanganan.

Status:

- Pending.
- Assigned.
- In Progress.
- Resolved.

### I. Recovery Analytics

Menampilkan:

- Recovery rate.
- Onboarding completion rate.
- Jumlah kasus berdasarkan tahap.
- Jumlah kasus berdasarkan penyebab.
- Jumlah eskalasi ke manusia.
- Rata-rata waktu penyelesaian.
- Efektivitas pesan recovery.

---

# 4. User Journey

## 4.1 Journey Calon Investor

1. Calon investor memulai proses pendaftaran.
2. Sistem onboarding mengirim event.
3. Calon investor mengalami hambatan.
4. Event hambatan diterima TEMAN DAFTAR.
5. Recovery Engine memeriksa status dan consent.
6. Sistem membuat recovery case.
7. AI memberikan bantuan kontekstual melalui simulator WhatsApp.
8. Pengguna mengikuti panduan dan kembali ke portal resmi.
9. Sistem menerima event pembaruan status.
10. Recovery case ditutup apabila masalah selesai.

## 4.2 Journey Customer Service

1. Customer service membuka dashboard.
2. Melihat daftar kasus yang memerlukan bantuan.
3. Membuka detail kasus.
4. Membaca riwayat percakapan dan ringkasan AI.
5. Mengambil alih percakapan.
6. Memperbarui status penanganan.
7. Menyelesaikan recovery case.

## 4.3 Journey Admin

1. Admin login.
2. Memeriksa performa onboarding.
3. Mengelola knowledge base.
4. Memeriksa kasus yang belum terselesaikan.
5. Mengelola konfigurasi aturan recovery.
6. Mengevaluasi analytics.

# 5. Recovery Business Rules

## 5.1 Consent Management

- Sistem hanya boleh melakukan komunikasi proaktif apabila pengguna memberikan persetujuan.
- Status persetujuan disimpan dan dapat diaudit.
- Pengguna dapat mengetik STOP untuk menghentikan pengingat.
- STOP harus menghentikan seluruh pengingat proaktif berikutnya.

## 5.2 Reminder Policy

Untuk prototype:

- Maksimal dua pengingat per recovery issue.
- Jarak minimal 24 jam antarpengingat.
- Tidak mengirim pengingat jika onboarding sudah selesai.
- Tidak mengirim pengingat ketika pengguna sedang dalam proses verifikasi normal.
- Tidak mengirim pengingat jika consent tidak tersedia atau telah dicabut.
- Implementasi produksi wajib mengikuti kebijakan messaging platform dan aturan yang berlaku.

## 5.3 Status Handling

Status onboarding harus dibedakan dari status recovery.

Contoh:

| Onboarding status | Recovery status  |
| ----------------- | ---------------- |
| In Progress       | Monitoring       |
| Failed            | Pending Recovery |
| In Progress       | AI Assistance    |
| In Progress       | Human Handoff    |
| Completed         | Resolved         |
| Activated         | Closed           |

Pendaftaran selesai tidak otomatis berarti akun telah aktif.

# 6. AI Guardrails & Compliance

TEMAN DAFTAR merupakan produk pendukung proses onboarding, bukan penasihat investasi.

## 6.1 Larangan AI

AI dilarang:

- Memberikan rekomendasi saham atau instrumen investasi.
- Memberikan prediksi keuntungan.
- Mengarahkan pengguna untuk memilih jawaban profil risiko tertentu.
- Menentukan kelayakan atau persetujuan akun.
- Menggantikan proses e-KYC resmi.
- Mengklaim akun telah aktif tanpa konfirmasi sistem.
- Mengarang persyaratan administrasi.
- Meminta KTP, NPWP, selfie, atau biometrik melalui WhatsApp.

## 6.2 Sensitive Data Protection

Prototype menggunakan data sintetis.

Jika pengguna mengirim dokumen identitas atau data biometrik:

- Jangan meneruskan dokumen tersebut ke AI.
- Jangan menyimpan media sensitif dalam prototype.
- Berikan peringatan agar pengguna menggunakan kanal resmi.
- Catat kejadian tanpa menyimpan isi dokumen.

## 6.3 AI Failure Handling

Jika Gemini API:

- Tidak tersedia.
- Mengalami timeout.
- Menghasilkan jawaban di luar knowledge base.
- Menghasilkan respons yang melanggar guardrails.

Sistem harus menggunakan fallback response yang aman atau mengalihkan kasus kepada customer service.

## 6.4 Auditability

Catat:

- Event yang memicu recovery.
- Aturan yang dijalankan.
- Artikel knowledge base yang digunakan.
- Respons AI.
- Keputusan handoff.
- Perubahan consent.
- Aktivitas administrator.

Jangan menyimpan data sensitif yang tidak diperlukan.

# 7. Functional Requirements

| ID    | Requirement                                  | Priority |
| ----- | -------------------------------------------- | -------- |
| FR-01 | Admin dapat login                            | Must     |
| FR-02 | Dashboard menampilkan KPI onboarding         | Must     |
| FR-03 | Admin dapat melihat daftar applicant         | Must     |
| FR-04 | Sistem menerima event simulasi               | Must     |
| FR-05 | Sistem memvalidasi event                     | Must     |
| FR-06 | Sistem mengklasifikasikan hambatan           | Must     |
| FR-07 | Sistem memeriksa consent                     | Must     |
| FR-08 | Sistem membuat recovery case                 | Must     |
| FR-09 | Sistem menyediakan WhatsApp simulator        | Must     |
| FR-10 | AI menjawab menggunakan knowledge base       | Must     |
| FR-11 | Sistem menyediakan human handoff             | Must     |
| FR-12 | Sistem mencatat riwayat event dan percakapan | Must     |
| FR-13 | Sistem mendukung STOP                        | Must     |
| FR-14 | Admin dapat mengelola knowledge base         | Must     |
| FR-15 | Dashboard menampilkan recovery analytics     | Must     |
| FR-16 | Sistem menyediakan filter dan pencarian      | Should   |
| FR-17 | Sistem menyediakan ekspor laporan            | Could    |

# 8. Non-Functional Requirements

## 8.1 Performance

- Halaman dashboard harus responsif.
- Query menggunakan pagination.
- Endpoint utama ditargetkan memiliki p95 response time di bawah 500 ms pada lingkungan pengujian prototype, tidak termasuk waktu respons layanan AI eksternal.
- Proses AI tidak boleh memblokir request utama secara sinkron apabila dapat dijalankan melalui job.

## 8.2 Security

- Password disimpan menggunakan mekanisme hashing yang disediakan framework.
- Endpoint admin memerlukan autentikasi.
- Otorisasi diterapkan pada operasi sensitif.
- Validasi input dilakukan di backend.
- API key disimpan dalam environment secrets.
- Tidak ada secret di frontend atau repository.
- Aktivitas penting dicatat dalam audit log.

## 8.3 Reliability

- Event tidak boleh diproses dua kali tanpa kontrol idempotency.
- Job yang gagal harus dapat ditangani dengan retry policy.
- Kegagalan AI tidak boleh menghilangkan recovery case.
- Event dan pesan memiliki timestamp.
- Proses background harus dapat dipantau.

## 8.4 Maintainability

- Menggunakan modular architecture.
- Memisahkan handler, model, service, policy, dan job.
- Memiliki migration dan seed data.
- Memiliki automated tests.
- Tidak membuat microservices yang tidak diperlukan untuk prototype.

---

# 9. Technology Stack

## 9.1 Core Framework

**Laravel Rust**

Laravel Rust menjadi framework utama untuk seluruh backend dan integrasi frontend.

Fitur framework yang digunakan:

- Routing.
- Middleware.
- Authentication.
- Authorization.
- Typed models.
- Database migrations.
- Validation.
- Inertia.
- Queues.
- Durable workflows.
- Scheduling.
- Testing.

Laravel Rust dibangun di atas Axum dan Tokio. Tidak perlu membuat aplikasi Axum terpisah.

## 9.2 Frontend

- React.
- TypeScript.
- Inertia.
- Tailwind CSS.
- shadcn/ui.
- Vite Plus.

Frontend dikembangkan dalam aplikasi Laravel Rust yang sama melalui integrasi Inertia.

## 9.3 Database

**PostgreSQL**

Digunakan untuk:

- Applicants.
- Onboarding events.
- Recovery cases.
- Conversations.
- Messages.
- Knowledge base.
- Consent records.
- Audit logs.

## 9.4 Cache & Queue

**Redis**

Digunakan untuk:

- Cache.
- Background queue.
- Pemrosesan event.
- Job recovery.
- Reminder scheduling.

## 9.5 AI

**Gemini API**

Digunakan untuk:

- Memahami pertanyaan pengguna.
- Menghasilkan respons kontekstual.
- Mengambil informasi dari knowledge base.
- Menghasilkan ringkasan percakapan untuk customer service.

Keputusan penting tetap berada di backend dan tidak diserahkan langsung kepada model AI.

## 9.6 Testing

- Laravel Rust testing helpers.
- Unit testing.
- Integration testing.
- Playwright untuk end-to-end testing.

## 9.7 Deployment

- Frontend dan backend dalam satu aplikasi.
- Linux-compatible hosting atau Laravel Cloud.
- PostgreSQL managed database.
- Redis/Valkey untuk cache dan queue.
- Environment secrets untuk API key.

# 10. System Architecture

## 10.1 Architecture Pattern

Menggunakan **Modular Monolith dengan Event-Driven Workflow**.

Satu aplikasi Laravel Rust dibagi menjadi beberapa domain:

1. Identity & Access Management.
2. Applicant Management.
3. Onboarding Event Management.
4. Recovery Intelligence.
5. AI Assistance.
6. Conversation Management.
7. Knowledge Base.
8. Human Handoff.
9. Analytics.
10. Audit & Compliance.

## 10.2 Application Flow

1. Event diterima oleh endpoint atau simulator.
2. Event divalidasi.
3. Event disimpan ke PostgreSQL.
4. Recovery Engine memeriksa status dan consent.
5. Recovery rules dijalankan.
6. Job dimasukkan ke queue jika diperlukan.
7. AI menghasilkan bantuan berdasarkan knowledge base.
8. Pesan ditampilkan pada WhatsApp simulator.
9. Interaksi dicatat.
10. Analytics diperbarui.

## 10.3 Frontend Pages

| Page               | Fungsi                    |
| ------------------ | ------------------------- |
| Login              | Autentikasi admin         |
| Dashboard          | Ringkasan KPI             |
| Applicants         | Daftar calon investor     |
| Applicant Detail   | Detail dan event history  |
| Event Simulator    | Simulasi event onboarding |
| WhatsApp Simulator | Simulasi percakapan       |
| Recovery Cases     | Pengelolaan kasus         |
| Knowledge Base     | Manajemen artikel         |
| Analytics          | Analisis performa         |
| Settings           | Konfigurasi sistem        |

# 11. Database Design

Entitas utama:

## 11.1 users

Menyimpan administrator dan customer service.

Field:

- id
- name
- email
- password_hash
- role
- created_at
- updated_at

## 11.2 applicants

Menyimpan calon investor sintetis.

Field:

- id
- applicant_code
- full_name
- phone_simulated
- onboarding_status
- current_stage
- consent_status
- last_activity_at
- created_at
- updated_at

## 11.3 onboarding_events

Menyimpan event onboarding.

Field:

- id
- applicant_id
- event_type
- stage
- reason_code
- metadata
- idempotency_key
- occurred_at
- created_at

## 11.4 recovery_cases

Menyimpan kasus pemulihan.

Field:

- id
- applicant_id
- onboarding_event_id
- issue_category
- issue_reason
- recovery_status
- reminder_count
- assigned_to
- resolved_at
- created_at
- updated_at

## 11.5 conversations

Menyimpan sesi percakapan.

Field:

- id
- applicant_id
- recovery_case_id
- channel
- conversation_status
- started_at
- ended_at

## 11.6 messages

Menyimpan pesan simulasi.

Field:

- id
- conversation_id
- sender_type
- message_type
- message_content
- ai_model
- knowledge_reference
- created_at

## 11.7 knowledge_articles

Menyimpan referensi AI.

Field:

- id
- title
- category
- content
- source_url
- verification_status
- verified_by
- updated_at

## 11.8 consent_records

Menyimpan histori persetujuan komunikasi.

Field:

- id
- applicant_id
- consent_type
- consent_status
- source
- recorded_at
- revoked_at

## 11.9 audit_logs

Menyimpan aktivitas penting.

Field:

- id
- actor_id
- action
- entity_type
- entity_id
- metadata
- created_at

Relasi dan tipe kolom harus didefinisikan melalui model dan migration Laravel Rust yang sesuai dokumentasi versi project.

# 12. KPI & Measurement

## 12.1 Primary KPI

**Onboarding Completion Rate**

Jumlah calon investor yang menyelesaikan pendaftaran dibagi jumlah calon investor yang memulai pendaftaran dalam cohort pengukuran.

Rumus:

Completion Rate = (Jumlah pendaftaran selesai / Jumlah pendaftaran dimulai) × 100%

**Recovery Rate**

Jumlah recovery cases yang berhasil diselesaikan dibagi jumlah recovery cases yang memenuhi syarat pengukuran.

Rumus:

Recovery Rate = (Recovery cases resolved / Eligible recovery cases) × 100%

## 12.2 Secondary KPI

- AI resolution rate.
- Human handoff rate.
- Reminder response rate.
- Average time to recovery.
- Recovery rate per onboarding stage.
- Drop-off rate per onboarding stage.

## 12.3 Target Eksperimen

Target ilustratif proposal:

- Baseline completion rate: 30%.
- Target completion rate: 45%.
- Peningkatan: 15 percentage points.

Contoh asumsi:

- 2.000 pendaftaran dimulai per bulan.
- Baseline 30% menghasilkan 600 pendaftaran selesai.
- Target 45% menghasilkan 900 pendaftaran selesai.
- Potensi peningkatan: 300 pendaftaran selesai per bulan.

Angka tersebut merupakan hipotesis bisnis yang perlu divalidasi melalui data aktual dan pilot, bukan hasil yang sudah terbukti.

**Penting:** Pendaftaran selesai dan akun aktif harus diukur secara terpisah.

---

# 13. Prototype Demonstration Scenarios

Prototype harus memiliki minimal tiga skenario demo.

## Scenario A — e-KYC Recovery

1. Admin membuka Applicant Detail.
2. Memicu event EKYC_FAILED.
3. Recovery Engine membuat recovery case.
4. WhatsApp simulator menerima pesan kontekstual.
5. Pengguna bertanya mengenai kegagalan selfie.
6. AI memberikan panduan dari knowledge base.
7. Pengguna diarahkan kembali ke portal resmi.
8. Admin memicu event ONBOARDING_COMPLETED.
9. Recovery case berubah menjadi Resolved.

## Scenario B — Risk Profile Clarification

1. Admin memicu event RISK_PROFILE_PENDING.
2. Recovery case dibuat.
3. Pengguna bertanya mengenai profil risiko.
4. AI menjelaskan pengertian dan tujuan pertanyaan.
5. AI tidak menyarankan jawaban tertentu.
6. Pengguna diarahkan mengisi informasi secara mandiri.

## Scenario C — NPWP Guidance & Human Handoff

1. Admin memicu event NPWP_PENDING.
2. Pengguna bertanya tentang persyaratan NPWP.
3. AI mencari referensi approved pada knowledge base.
4. Jika jawaban tidak tersedia, AI tidak mengarang.
5. Sistem menawarkan bantuan customer service.
6. Recovery case masuk ke status Human Handoff.
7. Customer service mengambil alih.

---

# 14. Acceptance Criteria

Prototype dinyatakan memenuhi kebutuhan apabila:

| ID    | Acceptance Criteria                                           |
| ----- | ------------------------------------------------------------- |
| AC-01 | Admin berhasil login                                          |
| AC-02 | Dashboard menampilkan data sintetis                           |
| AC-03 | Applicant dapat dilihat dan difilter                          |
| AC-04 | Event simulator dapat membuat event                           |
| AC-05 | Event tervalidasi dan tersimpan                               |
| AC-06 | Event duplikat ditangani secara idempotent                    |
| AC-07 | Recovery Engine dapat mengklasifikasikan hambatan             |
| AC-08 | Sistem memeriksa consent sebelum komunikasi proaktif          |
| AC-09 | WhatsApp simulator dapat mengirim dan menerima pesan simulasi |
| AC-10 | AI menggunakan knowledge base approved                        |
| AC-11 | AI tidak memberikan rekomendasi investasi                     |
| AC-12 | Perintah STOP menghentikan pengingat                          |
| AC-13 | Human handoff dapat dilakukan                                 |
| AC-14 | Analytics menghitung metrik dengan definisi yang benar        |
| AC-15 | Riwayat event dan aktivitas penting dapat diaudit             |
| AC-16 | Prototype tidak menyimpan dokumen identitas atau biometrik    |
| AC-17 | Seluruh alur demo dapat dijalankan tanpa integrasi produksi   |

---

# 15. Development Roadmap

## Phase 1 — Foundation

- Membuat project Laravel Rust.
- Memastikan environment dan toolchain berjalan.
- Memahami struktur project.
- Mengonfigurasi PostgreSQL.
- Menyiapkan autentikasi.
- Menyiapkan layout dashboard.

**Output:** aplikasi dasar dapat berjalan.

## Phase 2 — Core Onboarding

- Applicant Management.
- Database migrations.
- Onboarding Event Simulator.
- Event validation.
- Event history.

**Output:** sistem dapat menerima dan menyimpan event sintetis.

## Phase 3 — Recovery Engine

- Stage classification.
- Reason classification.
- Consent management.
- Recovery rules.
- Recovery case management.
- Queue jobs.

**Output:** sistem mampu menentukan kasus yang perlu dipulihkan.

## Phase 4 — AI & Conversation

- Knowledge Base Management.
- Gemini integration.
- AI contextual assistance.
- WhatsApp simulator.
- STOP handling.
- Human handoff.

**Output:** alur percakapan recovery berjalan.

## Phase 5 — Analytics & Testing

- Dashboard analytics.
- Recovery metrics.
- Unit tests.
- Integration tests.
- Playwright E2E tests.
- Security validation.

**Output:** prototype dapat diuji dari awal hingga akhir.

## Phase 6 — Demo Preparation

- Seed data.
- Tiga skenario demonstrasi.
- Demo script.
- Backup fallback apabila Gemini API tidak tersedia.
- Presentasi arsitektur dan hasil pengujian.

**Output:** prototype siap dipresentasikan.

---

# 16. Out of Scope

Fitur berikut tidak termasuk dalam prototype:

1. Integrasi langsung ke database produksi SimInvest.
2. Integrasi e-KYC sungguhan.
3. Pengiriman WhatsApp ke pengguna nyata.
4. Pengambilan keputusan aktivasi akun.
5. Penyimpanan KTP, NPWP, selfie, atau biometrik.
6. Rekomendasi produk investasi.
7. Penentuan profil risiko pengguna.
8. Integrasi CRM perusahaan yang belum mendapatkan persetujuan.
9. Klaim bahwa sistem sudah menjadi Meta Business Agent produksi.

Integrasi tersebut hanya dapat dikembangkan setelah memperoleh dokumentasi, izin, akses teknis, dan validasi kepatuhan dari pihak terkait.

# 17. Definition of Done

TEMAN DAFTAR dinyatakan siap untuk demonstrasi ketika:

- Aplikasi Laravel Rust dapat dijalankan.
- PostgreSQL terhubung.
- Redis dan queue worker berjalan.
- Admin dapat login.
- Dashboard menampilkan data.
- Event onboarding dapat disimulasikan.
- Recovery Engine dapat membuat recovery case.
- AI dapat menjawab berdasarkan knowledge base.
- WhatsApp simulator berjalan.
- STOP dan consent enforcement berjalan.
- Human handoff berfungsi.
- Analytics menampilkan metrik yang konsisten.
- Ketiga skenario demo berhasil.
- Automated tests lulus.
- Tidak ada klaim integrasi produksi yang belum terbukti.

# 18. Technical References

Dokumentasi resmi yang harus menjadi acuan implementasi:

- Laravel Rust: https://laravel.com/rust
- Laravel Rust Documentation: https://laravel.com/rust/docs
- Laravel Rust Installation: https://laravel.com/rust/docs/installation
- Laravel Rust Announcement: https://laravel.com/blog/introducing-laravel-for-rust

**Instruksi teknis utama:** seluruh implementasi wajib mengikuti API dan struktur Laravel Rust pada versi yang terpasang di project. Jangan mengasumsikan bahwa package Composer, Artisan command, Eloquent, atau API Laravel PHP berlaku di Laravel Rust.

---

**Dokumen berakhir — PRD TEMAN DAFTAR v2.0**
