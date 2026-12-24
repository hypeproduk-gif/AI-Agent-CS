# TikTok Photo Uploader

Upload foto ke TikTok otomatis lewat **TikTok Content Posting API resmi**. Tanpa dependensi npm (Node 18+).

Dua mode:

| Mode | Hasil | Syarat |
|---|---|---|
| `video` (default) | Foto digabung jadi slideshow MP4 9:16 lalu diupload | `ffmpeg` terpasang |
| `photo` | Photo carousel asli TikTok (JPEG/WEBP, maks 35) | `PUBLIC_BASE_URL` di domain yang sudah diverifikasi di TikTok |

## Setup sekali saja

1. Buat app di https://developers.tiktok.com/apps. Tambahkan produk **Login Kit** dan **Content Posting API**
   (scope `user.info.basic`, `video.upload`, `video.publish`).
2. Daftarkan Redirect URI `http://127.0.0.1:3000/callback`. Kalau TikTok menolak http, pakai URL https milikmu
   dan login dengan `auth --url` (lihat di bawah).
3. `cp .env.example .env`, lalu isi `TIKTOK_CLIENT_KEY` dan `TIKTOK_CLIENT_SECRET`.
4. Login:
   ```bash
   node src/cli.js auth
   ```
   Kalau Redirect URI bukan localhost, buka link yang tampil, izinkan, lalu salin URL tujuan redirect:
   ```bash
   node src/cli.js auth --url "https://situsmu.com/callback?code=...&state=..."
   ```

## Upload video jadi (mp4/mov)

Selain foto, `post` dan kolom foto di Google Sheet menerima **satu file video** (`.mp4` / `.mov`), diupload apa adanya
tanpa slideshow dan tanpa ffmpeg:

```bash
node src/cli.js post ./klip.mp4 -c "caption" -a toko1
```

Satu postingan = satu video, atau beberapa foto. Video dicampur dengan foto/video lain ditolak. Di sheet, isi kolom foto
dengan satu link Drive video (file besar >100 MB dari Drive bisa gagal karena halaman konfirmasi virus-scan).

## Banyak akun TikTok

Satu app TikTok bisa dipakai banyak akun. Login tiap akun dengan nama pendek (di browser, login TikTok akun yang
bersangkutan dulu, atau pakai jendela incognito):

```bash
node src/cli.js auth --account toko1
node src/cli.js auth --account toko2
node src/cli.js auth --account toko3
node src/cli.js accounts        # daftar akun yang sudah login
```

Di Sheet tambahkan kolom `akun` berisi nama tadi. Kolom kosong = akun `default`. Selama masa Sandbox, tiap akun
harus didaftarkan sebagai Target user di portal TikTok.

## Cara kerja utama: Google Sheet -> jadwal otomatis

1. Buat Google Sheet dengan baris pertama: `jadwal | akun | caption | foto` (kolom `akun` opsional).

   | jadwal | akun | caption | foto |
   |---|---|---|---|
   | 2026-12-21 19:00 | toko1 | Promo hari ini #fyp | https://drive.google.com/file/d/AAA/view, https://drive.google.com/file/d/BBB/view |

   - `jadwal`: `YYYY-MM-DD HH:mm` atau `DD/MM/YYYY HH:mm` (zona waktu diatur `TIMEZONE_OFFSET`, default WIB).
   - `foto`: link foto Google Drive (atur "Anyone with the link"), dipisah koma/spasi. Satu baris = satu postingan.
2. Bagikan sheet sebagai "Anyone with the link: Viewer", tempel linknya ke `SHEET_URL` di `.env`.
3. Jalankan `node src/cli.js sheet` dan biarkan hidup (di laptop yang menyala atau VPS). App membaca
   sheet dan mengupload baris tepat saat jadwalnya tiba. Baris yang sudah diupload dicatat di `state.json`, jadi
   tidak akan dobel posting. Gagal akan dicoba ulang maksimal 3 kali.
   `--dry-run` hanya menampilkan apa yang akan diupload.

## Jalan di VPS (laptop boleh mati)

1. Di laptop: isi `.env` dan jalankan `node src/cli.js auth` sekali, sehingga `tokens.json` terbuat.
2. Salin folder `tiktok-uploader/` (termasuk `.env` dan `tokens.json`) ke VPS Ubuntu/Debian, mis. dengan `scp -r`.
3. Di VPS, dari dalam folder itu: `sudo bash deploy/setup-vps.sh`. Ini memasang ffmpeg dan Node, lalu menjalankan app
   sebagai service yang otomatis hidup lagi kalau VPS restart. Log: `journalctl -u tiktok-uploader -f`.

App tidak polling tiap menit. Ia tidur sampai jadwal terdekat, membaca sheet, upload, lalu tidur lagi. Sebagai
pengecualian, ia tetap membaca sheet ringan tiap 30 menit (ubah dengan `--interval <detik>`) supaya baris baru yang
kamu tambahkan ikut terbaca. Token TikTok diperbarui otomatis di VPS.

TikTok API tidak punya fitur jadwal sendiri, jadi penjadwalannya dilakukan app ini; karena itu app harus hidup di VPS saat jadwal tiba.
Jadwal yang sudah lewat lebih dari 24 jam dilewati saat app baru dinyalakan.

## Pemakaian lain

```bash
# cek akun & opsi privasi
node src/cli.js whoami

# upload sekali (file atau folder)
node src/cli.js post ./foto -c "Caption #fyp #promo" --draft

# otomatis: taruh foto di folder inbox/, otomatis diupload
node src/cli.js watch
```

`watch` memantau `inbox/`. Foto yang sudah stabil diupload jadi satu postingan (maks 35), lalu dipindah ke `posted/`
(atau `failed/` kalau gagal). Caption diambil dari `inbox/caption.txt`, atau `DEFAULT_CAPTION`.
Pakai `--per-file` supaya satu foto = satu postingan; caption per foto lewat file `nama-foto.txt` di sebelahnya.

## Batasan TikTok yang perlu kamu tahu

- **App yang belum diaudit TikTok** hanya bisa posting dengan privasi `SELF_ONLY` (privat). Untuk posting publik,
  ajukan audit di developer portal. Sambil menunggu, pakai `DRAFT=true`: foto masuk ke draft TikTok dan kamu tinggal
  menekan Post di aplikasi.
- Mode `photo` hanya bisa menarik foto dari URL domain yang sudah diverifikasi. Server statis lokal ada di port 8080
  (folder `.tmp/serve`). Sambungkan ke internet lewat tunnel (mis. Cloudflare Tunnel) dan isi `PUBLIC_BASE_URL`.
- Token akses diperbarui otomatis. `tokens.json` berisi kredensial, jangan di-commit (sudah di `.gitignore`).

## Tes

```bash
node test/run.js   # simulasi lengkap dengan server TikTok tiruan
```

## Mode Buffer (disarankan kalau app TikTok sendiri ditolak audit)

TikTok menolak audit app untuk pemakaian pribadi. Alternatifnya, posting lewat Buffer, yang sudah punya izin
publik. App ini yang membaca Google Sheet dan mengisi antrean Buffer; Buffer yang memposting ke TikTok sesuai jam.
Setelah post masuk antrean Buffer, laptop/VPS boleh mati.

1. Sambungkan 3 akun TikTok di Buffer (Channels). Paket gratis: 3 channel, 10 post antre per channel.
2. Buat API key di Buffer (Settings -> API), isi `BUFFER_API_KEY` di `.env` (jangan kirim ke chat).
3. Cek channel: `node src/cli.js buffer channels`. Isi kolom `akun` di sheet dengan nama channel
   (`@` boleh), atau petakan lewat `BUFFER_CHANNELS=toko1=<id>,toko2=<id>,toko3=<id>`.
4. Uji dulu tanpa mengirim: `node src/cli.js buffer --once --dry-run`, lalu `node src/cli.js buffer --once`.
5. Jalankan terus: `node src/cli.js buffer` (di VPS: `sudo bash deploy/setup-vps.sh`, service-nya sudah memakai mode buffer).

Cara kerja antrean: tiap channel diisi sampai `BUFFER_QUEUE_LIMIT` post yang belum tayang. Baris sisanya menunggu;
saat satu post tayang, slot kosong terisi otomatis (app tidur sampai saat itu, plus cek sheet tiap 1 jam; ubah dengan `--interval <detik>`).
Kolom opsional `ai` (ya/tidak) menandai konten AI per baris. Status per baris ada di `buffer-state.json`.
Jadwal harus di masa depan (minimal 5 menit); baris telat <24 jam dijadwalkan ulang ke sekitar 5 menit lagi.
Kalau koneksi putus tepat saat membuat post, baris ditandai "cek manual di Buffer" supaya tidak terkirim dobel.

Belum diuji dengan API Buffer asli (tes memakai server tiruan). Uji satu video dan satu carousel dulu sebelum
mengisi banyak baris.

## Mode TikTok Studio (tidak resmi, otomasi browser)

Menjadwalkan lewat fitur Schedule bawaan TikTok Studio, dengan Chrome yang dikendalikan Playwright, membaca sheet
yang sama. Tidak memakai API TikTok, jadi tidak butuh audit. Risikonya: melanggar ketentuan TikTok, tampilan Studio
bisa berubah, dan TikTok bisa meminta verifikasi/CAPTCHA. Belum diuji pada TikTok Studio asli.

1. `npm i playwright` (memakai Google Chrome yang sudah terpasang, tidak mengunduh browser).
2. Login sekali per akun: `node src/cli.js studio login -a toko1` (login manual, tutup jendela kalau selesai).
3. Uji: `node src/cli.js studio --once --dry-run` (mengisi form, TIDAK menekan Schedule, screenshot di `.tmp/`).
4. Jalan: `node src/cli.js studio` (jadwal 20 menit sampai 29 hari ke depan; menit dibulatkan ke 5).
Jalankan di laptop/komputer rumah dengan jendela browser terlihat; VPS (IP datacenter) paling rentan diminta verifikasi.

### Foto + lagu (slideshow berlagu, mode Buffer)

Postingan carousel foto lewat API tidak bisa membawa lagu. Solusinya: foto digabung jadi video (3 detik per foto, `SECONDS_PER_PHOTO`) dengan lagu, lalu diupload sebagai video.

- Kolom opsional `musik` di sheet: `acak` (pilih acak dari folder `music/`), awalan nama file di `music/` (mis. `lofi`), atau link Drive file mp3. Kosong = carousel foto biasa tanpa suara. `tidak` = paksa tanpa lagu.
- `MUSIC_DEFAULT=acak` di `.env` membuat semua baris foto berlagu acak tanpa mengisi kolom.
- Folder `music/` berisi 5 lagu buatan sendiri (ElevenLabs Music): `midnight-swagger`, `velvet-streets`, `iron-mirage`, `last-word`, `rebel-hours`. Tambahkan mp3 lain ke folder itu untuk variasi.
- Lagu diulang bila lebih pendek dari video, dan diberi fade in/out. Butuh `ffmpeg`.
