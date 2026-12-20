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
