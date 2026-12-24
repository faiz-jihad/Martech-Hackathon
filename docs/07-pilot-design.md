# Rancangan Pilot Terkontrol — TEMAN DAFTAR

**Status Dokumen:** Rancangan Pilot (BELUM DIEKSEKUSI — tidak ada hasil eksperimen yang diklaim)  
**Tujuan:** Mengukur apakah pendampingan adaptif TEMAN DAFTAR memberikan *incremental uplift* penyelesaian onboarding dibandingkan layanan standar PT Sinarmas Sekuritas tanpa mengorbankan kepatuhan dan pengalaman pengguna.

---

## 1. Desain Kelompok Eksperimen (A/B Test)

| Komponen | Kelompok Kontrol (A) | Kelompok Treatment (B) |
|---|---|---|
| **Layanan** | Layanan standar perusahaan yang sudah berjalan (SiMona/hotline/email) | Layanan standar perusahaan **+** lapisan pendampingan adaptif TEMAN DAFTAR |
| **Kriteria Peserta** | Identik: calon investor baru dengan hambatan onboarding (`ekyc`, `document`, `risk_profile`, `npwp`) & memiliki *explicit opt-in* WhatsApp | Identik dengan Kelompok Kontrol |
| **Layanan Standar** | Tetap aktif penuh | **Tidak pernah dihilangkan atau dikurangi** |
| **Randomisasi** | Stratified 50/50 berdasarkan tahap onboarding & jenis perangkat/kanal masuk | Stratified 50/50 (seed/hash deterministik dari ID teranonimisasi) |
| **Periode Pengamatan** | Sama: 14 hari rekrutmen + **7 hari (168 jam) attribution window** | Sama persis |

---

## 2. Pengukuran & Kriteria Keberhasilan

- **Primary Metric:** `Onboarding Completion Rate` = calon investor menyelesaikan onboarding dalam 7 hari / calon investor *eligible* yang masuk kelompok.
- **Secondary Metrics:**
  - `Account Activation Rate` = akun efek aktif resmi / calon investor *eligible* (terpisah dari *onboarding completed*).
  - `Onboarding Resumption Rate` = pengguna melanjutkan ke tahap berikutnya setelah intervensi.
  - `Human Handoff Rate` & `Average Resolution Time`.
  - `Cost per Recovered Applicant` (biaya komunikasi WA aktual + biaya CS aktual + porsi infrastruktur).
- **Guardrail Metrics (Wajib):**
  - `STOP / Opt-out Rate` — jika melebihi ambang toleransi (mis. > 3% atau naik signifikan dibanding baseline), pilot langsung dihentikan.
  - **0 insiden** permintaan/penyimpanan KTP, NPWP, selfie, atau OTP melalui WhatsApp.
  - **0 insiden** rekomendasi saham atau pengisian jawaban profil risiko oleh AI.
  - **0 pengiriman** pesan kepada pengguna tanpa consent atau berstatus `VERIFICATION_PROCESSING`.

---

## 3. Larangan Eksperimen

**DILARANG keras** melakukan eksperimen A/B pada:
1. Pertanyaan atau hasil **profil risiko investasi**.
2. Kriteria atau keputusan **verifikasi e-KYC / pembukaan rekening**.
3. Pengiriman informasi sensitif atau pengurangan hak layanan standar pengguna.

---

## 4. Kebutuhan Data & Persetujuan Sebelum Pilot

1. Persetujuan Legal, Compliance, Kepatuhan Data Pribadi (UU PDP), dan TI PT Sinarmas Sekuritas.
2. Akses resmi webhook/event status onboarding (teranonimisasi) & izin Meta Business Agent / WhatsApp Business Platform (`SiMona`).
3. Dataset historis teranonimisasi minimal 3–6 bulan untuk pelatihan ulang & validasi *out-of-time* model XGBoost sebelum digunakan pada trafik nyata.
4. Persetujuan komunikasi (*explicit opt-in*) calon investor sebelum menerima pengingat proaktif.

---

## 5. Kriteria Penghentian (Stop / Rollback)

- Terjadi pelanggaran privasi/kepatuhan atau keluhan spam meningkat tajam.
- Rasio `STOP` melampaui ambang yang ditetapkan tim Kepatuhan.
- Gangguan layanan berdampak pada proses pendaftaran utama SimInvest.
- Dalam seluruh kasus penghentian, sistem otomatis *fail-open* ke layanan standar perusahaan tanpa mengganggu pendaftaran calon investor.

