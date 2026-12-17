# 03 Laporan dan komando (Telegram + n8n di VPS)

## Tujuan
- Laporan masuk ke pemilik tiap hari, plus ringkasan 3 hari dan mingguan.
- Pemilik memberi perintah **hanya dari Telegram**.
- Seluruh automasi berjalan di n8n pada VPS pemilik.

## Keputusan: n8n (VPS) sebagai mesin utama, Zapier dilepas
- n8n sudah dipakai untuk bot CS (Claude + Telegram + Scalev), biaya tetap per VPS, bebas memanggil API apa pun lewat HTTP, dan tidak dibatasi hitungan task.
- Zapier hanya unggul di koneksi OAuth siap pakai. Dipertahankan sementara hanya untuk Zap upload YouTube sampai dipindah ke n8n, lalu langganan dihentikan.
- Konsekuensi: konektor yang dipakai di chat Claude (Meta Ads MCP, Higgsfield, ElevenLabs, Canva) tidak bisa dipanggil dari n8n. n8n harus memakai API langsung: Meta Marketing API (token system user), Anthropic API (otak agen), ElevenLabs API, dan API pembuat gambar/video yang dipilih.

## Arsitektur
```
Telegram (pemilik) -> bot -> n8n webhook (VPS)
   -> router perintah -> agen Claude (Anthropic API) + tool HTTP (Meta API, dll)
   -> hasil / laporan -> Telegram
Jadwal n8n (cron): laporan harian, ringkasan 3 hari, mingguan, pengoptimal iklan
```

## Perintah Telegram (rencana)
- `/laporan` (harian), `/laporan3`, `/laporan7`
- `/spend` (spend dan CPP sekarang per akun/produk)
- `/pause <id>`, `/naik <id> <persen>`
- `/buat <produk> <jumlah>` (minta creative atau konten baru)
- Tombol persetujuan (Setujui / Tolak) untuk perubahan budget dan campaign baru.

## Pengaman
- Bot hanya menerima chat_id pemilik.
- Semua token di n8n Credentials, tidak di repo.
- Batas kenaikan budget per langkah dan batas total harian ada di kode n8n (aturan pasti, bukan keputusan LLM).
- Setiap perubahan iklan dicatat di laporan.

## Yang dibutuhkan dari pemilik
1. ~~URL publik n8n~~ Sudah ada: https://n8n.filodigital.my.id (HTTPS). Workflow dibuat sebagai file JSON di repo lalu diimpor pemilik; sesi Claude tidak punya akses jaringan ke n8n.
2. Bot Telegram baru (BotFather) untuk komando, token disimpan di n8n; chat_id pemilik.
3. Token Meta Marketing API (system user, izin ads_management/ads_read) untuk akun yang dipakai.
4. ~~Jam laporan harian~~ Diputuskan pemilik: 03:00 WIB (data kemarin sudah final). Ringkasan 3 hari tiap hari ke-3, mingguan tiap Senin 03:00. Dikirim tanpa bunyi (disable_notification) supaya tidak membangunkan; perintah dan tombol persetujuan tetap berbunyi.

## Langkah berikutnya
Bangun kerangka n8n: bot Telegram -> router perintah -> `/laporan` yang menarik data Meta Ads dan mengirim ringkasan. Setelah itu sambungkan pengoptimal dari `01`.


## Status build
- Bot: `Komando Midha` (@komando_midha_bot). Token sudah ada di n8n Credentials (Telegram API).
- `komando.workflow.json`: versi awal (Telegram Trigger -> Router -> Balas). Perintah: `/id`, `/ping`, `/laporan*` (masih stub).

### Cara pasang
1. n8n -> Create workflow -> menu titik tiga -> Import from file -> pilih `komando.workflow.json`.
2. Di node **Telegram Trigger** dan **Balas**, pilih credential bot baru (bukan "Telegram account" milik bot CS).
3. Klik **Publish**.
4. Kirim `/id` ke @komando_midha_bot. Bot membalas chat ID.
5. Buka node **Router**, isi `OWNER_CHAT_ID` dengan angka itu, Publish ulang. Sejak itu chat lain diabaikan.
6. Kirim `/ping` untuk memastikan jalan.

- Chat ID pemilik: 198044928. Isi di node Router sebagai teks: `const OWNER_CHAT_ID = '198044928';` dan pertahankan `if (chatId !== OWNER_CHAT_ID) return [];` (jangan tulis angka tanpa kutip, karena chatId berupa string).
- Telegram Trigger tidak bisa dites dengan "Execute step" saat Published. Uji dengan mengirim pesan ke bot dan cek tab Executions.

## Versi 2: laporan nyata (bot sudah terbukti aktif: /ping berhasil)
- Sumber di `src/`, bangun dengan `node businesses/03-laporan-komando/build.js`, uji dengan `node businesses/03-laporan-komando/test.js`.
- Akun yang dilaporkan: PARENTING (digital) dan SKINCARE (fisik; campaign berawalan `AFF-` dipisah sebagai Shopee Affiliate). Daftar akun dan versi Graph API ada di `src/permintaan.js`.
- Jadwal 03:00 WIB: harian; Senin +7 hari; tanggal kelipatan 3 +3 hari. Terkirim senyap. Perintah manual: `/laporan`, `/laporan3`, `/laporan7`.
- Pasang v2: (1) Unpublish workflow "Komando" lama (satu bot hanya boleh punya satu Telegram Trigger). (2) Import `komando.workflow.json` sebagai workflow baru. (3) Pilih credential bot di Telegram Trigger dan Kirim; pilih credential Meta (Header Auth: Name `Authorization`, Value `Bearer <token>`) di Ambil Data Meta. (4) Publish.
- Token Meta: system user dengan akses baca (`ads_read`) ke PARENTING dan SKINCARE. Izin `ads_management` baru ditambahkan saat pengoptimal (bisnis 01, Tahap B) dijalankan.
