# Laporan Shared Value Enhancement — TEMAN DAFTAR

**Tanggal:** 2026-12-24  
**Prinsip Utama:** Menciptakan manfaat seimbang bagi **Calon Investor**, **Customer Service**, dan **Perusahaan (PT Sinarmas Sekuritas)** di atas fondasi kepatuhan, keamanan, dan kejujuran status prototipe.

---

## 1. Ringkasan Kondisi Awal
- Pondasi arsitektur sudah berjalan lokal: Laravel for Rust 0.5 + Inertia/React/TypeScript + SQLite + Python FastAPI/XGBoost 3.2.0 (`ml-service/`).
- WhatsApp masih `sandbox`, Meta Business Agent masih `unverified_not_connected`, webhook SimInvest masih *mock* (`SIMULATION`), dan model ML masih memakai dataset sintetis (2.500 baris).

## 2. Fitur yang Sudah Sesuai
- Guardrail keamanan & kepatuhan: larangan pengumpulan KTP/NPWP/selfie/OTP di WhatsApp (redaksi otomatis), penolakan saran saham/pengisian profil risiko, penghormatan `STOP` & consent, batas 2 pengingat/kasus jeda 24 jam, jeda saat `VERIFICATION_PROCESSING`.
- RBAC admin vs CS: CS tidak dapat menyetujui artikel KB (`403`) maupun membuka `/model-performance` (`403`).
- Funnel bisnis 8 tahap & atribusi *last-touch* 7 hari (anti-hitung ganda).
- Kalkulator skenario bisnis interaktif berbasis asumsi di halaman **Laporan**.

## 3. Masalah yang Ditemukan Saat Audit Shared Value
1. **Calon Investor:** Pesan pembuka proaktif tahap 1 sebelumnya masih menggunakan menu generik, padahal konteks kendala tahap (`classification.initial_message`) sudah tersedia.
2. **Customer Service:** Urutan prioritas pada **Ringkasan** & **Kasus Recovery** sebelumnya hanya membaca `risk_tier` tanpa memperhitungkan eskalasi aktif/kegagalan berulang dan **tidak menampilkan alasan prioritas** dalam bahasa sederhana.
3. **Perusahaan:** Halaman **Laporan** belum menampilkan ringkasan **Kasus per Tahap Pendaftaran**, **Tren Kasus Dibuka vs Selesai**, dan pemisahan eksplisit 5 outcome (termasuk *Funding/Transaksi* yang belum terintegrasi).

## 4. Perubahan yang Dilakukan
- **`src/actions/recovery.rs`:** Pesan proaktif tahap 1 kini menggabungkan `classification.initial_message` kontekstual dengan opsi *Lanjutkan sendiri / Butuh bantuan / Hubungi petugas / STOP*.
- **`src/http/handlers/dashboard.rs` & `src/http/handlers/recovery_cases.rs`:** Prioritas multi-faktor (eskalasi aktif → gagal berulang → tahap berdampak besar/risiko tinggi → risiko sedang → risiko rendah) disertai `priority_reason` berbahasa Indonesia sederhana (tanpa jargon ML).
- **`resources/js/pages/Dashboard.tsx` & `resources/js/pages/RecoveryCases/Index.tsx`:** Menampilkan `priority_reason` tepat di bawah badge prioritas agar CS tahu alasan urgensi dalam hitungan detik.
- **`src/http/handlers/analytics.rs` & `resources/js/pages/Analytics/Index.tsx`:** Menambahkan **Kasus per Tahap Pendaftaran** (`byStage`), **Tren Kasus Dibuka vs Selesai** (`completionTrend` dari DB aktual), catatan tegas bahwa **belum ada pembelajaran otomatis model**, dan pemisahan eksplisit 5 outcome berbeda (`Respons WA` ≠ `Lanjut Onboarding` ≠ `Onboarding Selesai` ≠ `Akun Aktif` ≠ `Funding/Transaksi`).

---

## 5. Pemetaan Fitur terhadap Manfaat Stakeholder

| Stakeholder | Fitur Pendukung | Manfaat | KPI | Status |
|---|---|---|---|---|
| **Calon Investor** | Pesan proaktif kontekstual + panduan alternatif tahap 2 + menu opsi lanjut sendiri/petugas | Memahami kendala tanpa mengulang konteks & bebas memilih sendiri | Kejelasan bahasa (Run #1: R=4.50, C=3.90, A=4.33), Resumption Rate | **IMPLEMENTED** (lokal/simulasi) |
| **Calon Investor** | Penghormatan consent, `STOP`, batas 2 pengingat/24 jam, guardrail anti-KTP/selfie | Kepercayaan, privasi, dan kontrol penuh atas pesan | `STOP / Opt-out Rate`, 0 insiden kebocoran data sensitif | **IMPLEMENTED** (lokal/simulasi) |
| **Calon Investor** | Kepuasan pengguna pasca-recovery (survei CSAT singkat) | Mengukur persepsi kualitas bantuan secara langsung | CSAT / Skor Kepuasan | **NOT IMPLEMENTED** |
| **Customer Service** | Daftar prioritas multi-faktor + alasan prioritas sederhana + riwayat intervensi | Menangani kasus paling mendesak lebih cepat tanpa menebak konteks | Average Resolution Time, beban kasus prioritas tinggi | **IMPLEMENTED** |
| **Customer Service** | Human handoff + jeda AI otomatis + inbox 3 panel | AI membantu, bukan mengambil alih tanggung jawab CS | Human Handoff Rate, efektivitas handoff | **IMPLEMENTED** |
| **Perusahaan** | Funnel 8 tahap + Atribusi *last-touch* 7 hari + tren dibuka vs selesai | Menemukan titik hambatan terbesar tanpa hitung ganda | Onboarding Completion Rate, Resumption Rate, Kendala Tersulit | **IMPLEMENTED** (data simulasi) |
| **Perusahaan** | Kalkulator skenario bisnis (`Konservatif`/`Moderat`/`Optimistis`) | Perencanaan biaya vs target recovery secara transparan | Estimasi Cost per Incremental Recovery | **IMPLEMENTED** (berbasis asumsi) |
| **Perusahaan** | Pengukuran *Recovery Conversion Uplift* & *Funding/Transaksi* | Bukti dampak bisnis kausal nyata | Uplift Treatment vs Control, Aktivasi → Funding | **REQUIRES COMPANY INTEGRATION** |
| **Semua Stakeholder** | Meta Business Agent & WhatsApp Cloud API produksi (SiMona) | Percakapan resmi terverifikasi pada kanal yang sudah dipakai nasabah | Delivery Rate, Latency, CSAT | **REQUIRES COMPANY INTEGRATION** |
| **Semua Stakeholder** | Retraining berkala model risiko pada data asli (dibandingkan LogisticRegression) | Kalibrasi prediksi nyata & mencegah *drift* | ROC-AUC, PR-AUC, Brier Score *out-of-time* | **NEEDS IMPROVEMENT** (saat ini data sintetis & manual) |

---

## 6. Hasil Pengujian Aktual & Bukti

| Pengujian | Status | Bukti |
|---|---|---|
| `npm run check:fix` | **PASS** | 23 file bersih, 0 warning/lint/type error |
| `npm run types:check` | **PASS** | Exit code `0` |
| `npm run build` | **PASS** | 3.133 modul ter-build dalam `19.06s` |
| Scan istilah teknis terlarang di 5 UI admin umum | **PASS** | 0 temuan |
| `cargo test --test teman_daftar` | **PASS** | **27 passed; 0 failed** (`11.67s`) |
| Uji visual Playwright desktop/mobile | **NOT TESTED** | `@playwright/test` dan `playwright.config.ts` tidak terpasang |

---

## 7. KPI yang Sudah Dapat Diukur (Simulasi/Lokal) vs 8. Butuh Data Perusahaan
- **Dapat diukur sekarang:** *Onboarding Completion Rate*, *Onboarding Resumption Rate*, *Human Handoff Rate*, *Average Resolution Time*, *Last-Touch Attribution*, *STOP Rate*, *Kasus per Tahap*, dan skor *Language Clarity*.
- **Membutuhkan data/integrasi perusahaan:** *Recovery Conversion Uplift* (hasil pilot Control vs Treatment), *Cost per Incremental Recovery* aktual, *Funding/Transaksi* pasca-aktivasi, CSAT pengguna nyata, dan performa model prediksi pada data historis SimInvest.

## 9. Risiko & Keterbatasan Sistem
1. Prototipe lokal (`sandbox` WA, `SIMULATION` data, `unverified_not_connected` Meta Business Agent).
2. Belum ada *online learning* / retraining otomatis model ML — pembaruan model dilakukan manual.
3. `LogisticRegression` mengungguli `XGBoost` pada dataset sintetis linear-logit; jangan mengklaim keunggulan XGBoost sebelum uji data asli.
4. Uji browser Playwright lintas viewport belum dilakukan pada repository ini.

## 10. Rekomendasi Pengembangan Berikutnya
1. Jalankan pilot terkontrol sesuai [07-pilot-design.md](file:///d:/Hackathon%20Martech/docs/07-pilot-design.md) bersama tim SiMona/CS PT Sinarmas Sekuritas.
2. Tambahkan survei kepuasan 1-klik (CSAT 1–5) opsional setelah kasus `resolved` di WhatsApp.
3. Integrasikan dataset historis teranonimisasi (3–6 bulan) dan uji ulang `XGBoost` vs `LogisticRegression` menggunakan *out-of-time split*.
4. Tambahkan Playwright E2E test suite untuk verifikasi visual desktop & mobile.

