# Business Impact & Operational Efficiency Optimization — TEMAN DAFTAR

**Tanggal:** 2026-12-24  
**Fokus:** Efisiensi operasional CS, peningkatan penyelesaian onboarding SimInvest, dan tata kelola biaya berbasis bukti (tanpa angka rekaan).

---

## 1. Business Process Audit & 2. AS-IS vs TO-BE Workflow

| Tahap | Kondisi AS-IS (Sebelum TEMAN DAFTAR) | Kondisi TO-BE (Dengan TEMAN DAFTAR) |
|---|---|---|
| Deteksi hambatan | Menunggu laporan manual pelanggan atau cek periodik (terlambat) | Event hambatan terdeteksi otomatis & idempoten |
| Memahami kasus | CS membaca ulang seluruh percakapan & bertanya kembali | **Copilot Brief 6-poin** deterministik langsung di WhatsApp Hub |
| Penentuan tindakan | Pengingat seragam berisiko diabaikan / terasa spam | Playbook adaptif bertahap (tahap 1 → alternatif → eskalasi) + STOP gate |
| Penanganan awal | Pertanyaan berulang (e-KYC, KTP, NPWP, profil risiko) dijawab manual | AI + Approved KB menangani pertanyaan rutin; kasus kompleks ke CS |
| Evaluasi bisnis | Tidak ada atribusi intervensi atau pemetaan gap KB | Closed-loop last-touch 7 hari + Knowledge Gap queue + Business Impact Center |

## 3. Operational Efficiency Opportunity & 4. Business Impact Matrix

| Dimensi | Peluang | Impact / Effort | Prioritas |
|---|---|---|---|
| Operational Cost Efficiency | Otomatisasi pertanyaan rutin berbasis KB resmi | High Impact / Low Effort | **PRIORITAS UTAMA** |
| CS Productivity | Copilot brief 6-poin + draf balasan siap edit + prioritas multi-faktor | High Impact / Low Effort | **PRIORITAS UTAMA** |
| Onboarding Conversion | Playbook adaptif tahap 1 → alternatif → eskalasi (bukan spam) | High Impact / Medium Effort | **PRIORITAS UTAMA** |
| Process Optimization | Friction Root Cause + Knowledge Gap Detection | High Impact / Low Effort | **PRIORITAS UTAMA** |
| Management Decision Intelligence | Business Impact Center + Eksperimen A/B/C | High Impact / Medium Effort | **ROADMAP STRATEGIS** |
| Auto-learning / Contextual Bandit | Optimasi otomatis produksi | High Effort / High Risk | **HINDARI** (sampai data pilot valid) |

## 5. KPI Framework
- **Onboarding Completion Rate** = `(Completed + Activated) / Registration Started`
- **Account Activation Rate** = `Activated / Registration Started` (terpisah tegas!)
- **Self-Service Resolution Rate** = `Kasus resolved tanpa CS / Total resolved`
- **Average Resolution Time** = rata-rata `(resolved_at - created_at)` pada kasus selesai
- **Average Handling Time (AHT)** = *Belum tersedia* (butuh timer agen CS aktif)
- **Recovery Conversion Uplift** = *Menunggu Pilot Terkontrol* (Treatment vs Control)
- **Cost per Case / Cost per Incremental Recovery** = dihitung dari input tarif aktual perusahaan (tidak dikarang).

## 6. Operational Automation Matrix (8 Proses Aman)

| Proses | Sebelum | Sesudah | Risiko & Pengawasan Manusia |
|---|---|---|---|
| Klasifikasi & prioritas kasus | Manual | `compute_priority` (multi-faktor) | CS tetap bisa mengubah status |
| Ringkasan kasus | Manual | `build_copilot_brief` (deterministik DB) | Bebas halusinasi status akun |
| Knowledge retrieval | Pencarian manual | Approved KB + redaksi PII | Admin menyetujui konten KB |
| Pertanyaan berulang | Dijawab CS berulang | AI + KB resmi | Escalate jika di luar KB |
| Cek kelayakan & STOP | Manual | Hard compliance gate | Dilarang override consent |
| Pencatatan outcome | Spreadsheet/manual | `recovery_interventions` (7h last-touch) | Anti-hitung ganda |
| Deteksi gap KB | Tidak ada | `knowledge_gaps` grouped queue | Wajib review admin |
| Pelaporan | Rekap manual | `/business-impact` + Export CSV | Zero-PII |

## 7. Cost & Benefit Model & 8. Controlled Pilot Plan
- Seluruh tarif unit (WA, CS, infrastruktur) **tidak dikarang** — admin memasukkan tarif aktual pada `/business-impact` dan `/analytics`.
- Rancangan pilot terkontrol tersedia di [07-pilot-design.md](file:///d:/Hackathon%20Martech/docs/07-pilot-design.md) tanpa mengurangi layanan standar pelanggan.

## 9. Roadmap & 10. Validation Evidence
- **Selesai di turn ini (P1 Security + Business Impact Center):**
  - Constant-time webhook secret check (`subtle::ConstantTimeEq`) & sliding-window rate limiter (`429`) di `src/routes/api.rs`.
  - Halaman **Business Impact Center** (`/business-impact`) terproteksi RBAC `403` untuk `cs`.
- **Selanjutnya (butuh data/izin perusahaan):** integrasi tarif aktual, timer AHT CS, WABA/SiMona produksi, webhook resmi SimInvest, dan pilot terkontrol.

