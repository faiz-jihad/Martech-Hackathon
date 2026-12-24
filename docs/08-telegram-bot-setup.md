# Panduan Integrasi Telegram Bot (Channel Pengujian Sementara)

Telegram Bot ditambahkan **hanya sebagai adapter komunikasi sementara** untuk menguji seluruh siklus **TEMAN DAFTAR** (`DETECT → UNDERSTAND → DECIDE → ASSIST → LEARN`) tanpa mengubah arsitektur inti, engine AI, strategi adaptif, database, analitik, maupun adapter WhatsApp.

## 1. Konfigurasi Environment (`.env`)

Jangan pernah menaruh token asli di repository, kode frontend, atau laporan.

```env
TELEGRAM_ENABLED=false
TELEGRAM_BOT_TOKEN=
TELEGRAM_MODE=polling
TELEGRAM_WEBHOOK_SECRET=ganti-dengan-secret-acak-panjang
TELEGRAM_API_BASE=https://api.telegram.org
```

| Variabel | Fungsi | Default |
|---|---|---|
| `TELEGRAM_ENABLED` | Mengaktifkan/menonaktifkan adapter Telegram | `false` |
| `TELEGRAM_BOT_TOKEN` | Token bot dari `@BotFather` (hanya backend, tidak pernah di-log) | kosong |
| `TELEGRAM_MODE` | `polling` (pengembangan lokal) atau `webhook` (server HTTPS) | `polling` |
| `TELEGRAM_WEBHOOK_SECRET` | Header `X-Telegram-Bot-Api-Secret-Token` (**wajib** pada mode `webhook`, *fail-closed*) | kosong |
| `TELEGRAM_API_BASE` | Endpoint API Telegram (dapat diarahkan ke mock server saat pengujian) | `https://api.telegram.org` |

## 2. Membuat Bot di `@BotFather`
1. Buka Telegram, cari `@BotFather`, kirim `/newbot`.
2. Beri nama & username bot pengujian.
3. Simpan token bot **hanya** di file `.env` lokal.

## 3. Menjalankan Mode Lokal (`polling`)
1. Pastikan migrasi terbaru sudah dijalankan:
   ```powershell
   cargo run -- migrate
   ```
   (Menambahkan kolom opsional `telegram_chat_id` unik di tabel `applicants` — tidak mengubah data WhatsApp.)
2. Set di `.env`:
   ```env
   TELEGRAM_ENABLED=true
   TELEGRAM_BOT_TOKEN=<TOKEN_DARI_BOTFATHER>
   TELEGRAM_MODE=polling
   ```
3. Jalankan worker polling di terminal terpisah:
   ```powershell
   cargo run -- telegram:poll
   ```
4. Buka bot di Telegram dan hubungkan ke data simulasi memakai **kode pendaftaran** (`applicant_code`, misalnya dari Pusat Simulasi atau halaman Calon Investor):
   ```text
   /start APP-2026-0001
   ```

## 4. Mode Webhook (Hanya untuk Deployment HTTPS)
1. Set `TELEGRAM_MODE=webhook` dan `TELEGRAM_WEBHOOK_SECRET=<SECRET_ACAK>`.
2. Daftarkan webhook Telegram ke `https://<domain-anda>/api/webhooks/telegram` dengan `secret_token` yang sama:
   ```text
   POST https://api.telegram.org/bot<TOKEN>/setWebhook
   body: { "url": "https://<domain-anda>/api/webhooks/telegram", "secret_token": "<SECRET_ACAK>" }
   ```
3. Endpoint otomatis menolak request (404 jika mode bukan `webhook`/nonaktif, 401 jika secret tidak cocok atau kosong, 413 jika payload > 64 KB, 429 jika melebihi rate limit).

## 5. Perintah Bot yang Didukung
| Perintah | Aksi |
|---|---|
| `/start <KODE_PENDAFTARAN>` | Menautkan numeric `chat_id` ke data calon investor yang belum tertaut & mengirim menu awal |
| `/start` | Menampilkan menu awal (jika sudah tertaut) atau menolak akses (jika belum tertaut) |
| `/help` | Menampilkan menu kategori kendala (e-KYC, Profil Risiko, NPWP, Teknis, Petugas CS) |
| `/stop` | Mencabut consent, menghentikan pengingat proaktif, menandai intervensi `opted_out` |
| `/resume` | Mengaktifkan kembali consent & bantuan otomatis atas permintaan eksplisit pengguna |
| `/handoff` | Mengalihkan percakapan ke petugas CS dan menghentikan balasan otomatis AI |

## 6. Batasan & Keamanan
- **Bukan kanal produksi**: status di Pengaturan selalu ditandai `is_production_verified: false`.
- **Tidak mempercayai `@username`**: identitas hanya ditautkan lewat `telegram_chat_id` numerik unik & `applicant_code` yang belum dimiliki akun lain.
- **Anti data sensitif**: foto, dokumen, audio, dan video otomatis ditolak dengan peringatan keamanan agar KTP/NPWP/selfie tidak terkirim lewat Telegram.
- **Token tidak pernah di-log**: error transport HTTP sengaja disensor karena URL Bot API memuat token.
- **Idempotensi & rate limit**: `update_id` dicatat di `webhook_receipts` (`provider = "telegram"`), dibatasi 20 pesan/menit per `chat_id`, dan maksimal 1.000 karakter per pesan.

