# Autopost IG + Facebook Page

## Web dashboard (seperti autopost Threads)
Jalan di VPS, dibuka lewat browser: `http://IP-VPS:8091`

Di VPS:
```bash
git clone <repo> && cd AI-Agent-CS/social
npm install
cp .env.example .env   # isi token + APP_PASSWORD
npm install -g pm2 && pm2 start server.js --name autopost-igfb && pm2 save
```
Buka port: `ufw allow 8091` (kalau pakai ufw). Login: username bebas, password = `APP_PASSWORD`.

Fitur: upload video (drag & drop), centang IG/FB, caption beda per platform, FB Reel atau video biasa, cover IG, jadwal WIB, daftar antrean (Terjadwal/Tayang/Gagal), tombol Posting sekarang / Coba lagi / Hapus.
Server yang memegang jadwal IG dan FB, jadi browser boleh ditutup.

### IG manual (untuk keranjang affiliate)
Keranjang/tag produk affiliate (Shopee dll) tidak bisa dipasang lewat API Meta, hanya dari aplikasi IG.
Centang **IG manual** saat membuat posting: FB tetap otomatis, IG tidak diposting otomatis tapi muncul tombol
**📲 Siapkan untuk IG (HP)** → **📲 Buka di Instagram** (caption otomatis tersalin, video langsung dikirim ke aplikasi IG lewat menu share HP), **Salin caption IG**, **Download**, dan **Sudah diposting di IG**.

### Cover IG
Upload file JPG/PNG langsung di form, atau tempel link Dropbox / Google Drive (otomatis diubah jadi link file langsung).
File cover disajikan publik di `/c/<nama-acak>` karena server Meta harus bisa mengambilnya tanpa login.

### Upload massal
Tombol **Upload massal**: pilih banyak video + thumbnail sekaligus (thumbnail dipasangkan lewat nama file yang sama),
opsional file CSV caption (kolom `file`, `caption_ig`, `caption_fb`, `jadwal`), lalu jadwal otomatis
mulai tanggal X di jam-jam tertentu (mis. `07:00, 12:00, 19:00`). Ada pratinjau sebelum **Jadwalkan semua**.

### Shopee Video (manual)
Centang **Shopee Video** saat membuat posting (atau di Upload massal, atau tombol **+ Shopee** di posting yang sudah ada).
Menu **🛍 Shopee** berisi video + cover + caption singkat (maks 150 karakter, 3 hashtag; otomatis dari caption IG kalau
kolom Caption Shopee / `caption_shopee` kosong), tombol **⬇ Video**, **⬇ Cover**, **Salin caption**, **✔ Sudah di Shopee**.

### TikTok (draft manual)
Sama seperti Shopee: centang **TikTok** (atau **+ TikTok** di posting yang ada), buka menu **🎵 TikTok**,
**📲 Siapkan share → 📲 Bagikan ke TikTok** (caption otomatis tersalin), lalu di TikTok pilih **Draf**.
Caption TikTok otomatis dari caption IG (kalimat awal + hashtag + #fyp) kalau kolom `caption_tiktok` kosong.

### TikTok draf otomatis (Content Posting API, upload ke inbox)
1. developers.tiktok.com → Manage apps → buat app. Tambah produk **Login Kit** dan **Content Posting API**, scope `user.info.basic`, `video.upload`, `video.publish`.
2. Redirect URI (Login Kit, Web): `https://<domain-dashboard>/tiktok/callback`. Verifikasi domain kalau diminta.
3. Isi `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, dan `PUBLIC_URL` (https) di `.env`, restart.
4. Dashboard → Kelola akun → **+ Hubungkan akun TikTok**. Saat posting, pilih "Otomatis ke draf TikTok: <akun>".
Pada jadwalnya dashboard mencoba **posting langsung (publik, dengan caption)**; selama app belum lolos audit TikTok (hanya boleh private) otomatis jatuh ke **draf/inbox** (caption disalin dari menu 🎵 TikTok).
Sebelum app disetujui TikTok, gunakan mode Sandbox dan daftarkan akunmu sebagai target user.

### Feed & Carousel
**Jenis posting** di form: Reels (1 video), Feed (1 foto), Carousel (2–10 foto/video, urutan = urutan file dipilih).
Foto untuk Instagram harus JPG (rasio 4:5 sampai 1.91:1). Facebook memposting foto saja (video di carousel dilewati).
Butuh `PUBLIC_URL` (https) karena Meta mengambil file dari `/m/<kunci-acak>`.

### Upload massal campuran (reels + feed + carousel)
Tambah kolom `tipe` di CSV (`reels` / `feed` / `carousel`). Satu baris = satu posting, urutan baris = urutan tayang.
Carousel: tulis beberapa file di kolom `file` dipisah `|` (mis. `03_a.jpg|03_b.jpg|03_c.jpg`). Cover reels = foto dengan nama sama
dengan videonya, atau kolom `cover`. Jadwal kosong = slot otomatis ke-n (baris ke-n).

### Banyak akun
Klik **Kelola akun** → tempel **Page access token** (Graph API Explorer → `me/accounts` → `access_token` milik Page yang diinginkan) → **Tambah**.
Nama Page dan IG yang tertaut terdeteksi otomatis. Pilih akun di dropdown **Akun** saat membuat posting.
Akun dari `.env` otomatis jadi akun pertama. Daftar akun tersimpan di `data/accounts.json`.

---

## Alternatif: terminal
```bash
node social/autopost.js
```
Script akan bertanya: file video (seret file ke terminal atau tempel link .mp4), tujuan (IG+FB / IG / FB), caption IG, caption FB, FB sebagai Reel atau video biasa, cover IG, dan jadwal.

- **Jadwal FB** dipegang Facebook (terminal boleh ditutup setelah selesai).
- **Jadwal IG**: API IG tidak punya fitur jadwal, jadi terminal harus tetap terbuka sampai jamnya.
- Tanpa jadwal = langsung tayang.

Butuh Node.js 18+. Config: salin `social/.env.example` → `social/.env`, isi 3 nilai (cara dapatnya di bawah).

---

## Mode antrean otomatis (opsional, GitHub Actions)

`post.js` membaca `queue.json`, memposting item yang jadwalnya (`at`) sudah lewat, lalu mencatat hasilnya di `posted.json` agar tidak dobel.
GitHub Actions (`.github/workflows/social-post.yml`) menjalankannya tiap 15 menit.

## Format queue.json
| field | isi |
|---|---|
| `id` | unik, jangan diubah setelah tayang |
| `at` | waktu ISO, contoh `2026-12-01T19:00:00+07:00` |
| `platforms` | `["ig","fb"]`, `["ig"]`, atau `["fb"]` |
| `type` | `image`, `reel`, `carousel` (2–10 media), `story`, `text` (khusus FB) |
| `media` | URL **publik** langsung ke file (jpg/mp4). Bukan link Google Drive viewer |
| `caption` | teks yang sama untuk semua platform, **atau** objek beda per platform: `{"ig": "...", "fb": "..."}` |

## Setup sekali
1. IG harus akun **Business/Creator** dan tertaut ke Facebook Page.
2. Buat app di developers.facebook.com (tipe Business), tambahkan produk *Instagram Graph API* dan *Facebook Login for Business*.
3. Lewat Graph API Explorer, minta izin: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish`, `business_management`.
4. Tukar user token ke long-lived, lalu `GET /me/accounts` → ambil `access_token` Page (Page token dari long-lived user token tidak kedaluwarsa) dan `id` Page.
5. `GET /{page-id}?fields=instagram_business_account` → `IG_USER_ID`.
6. Untuk terminal: isi di `social/.env`. Untuk mode antrean: di GitHub repo → Settings → Secrets and variables → Actions, isi `META_PAGE_TOKEN`, `FB_PAGE_ID`, `IG_USER_ID`.

Karena app hanya dipakai untuk akun milik sendiri (kamu admin app), tidak perlu App Review.

## Tes lokal
```bash
node social/post.js --dry-run
```

## Batasan
- IG membatasi posting via API per 24 jam per akun; script mengecek `content_publishing_limit` dan berhenti bila kuota habis.
- Item gagal tercatat di `posted.json` (field `error`) dan dicoba lagi di run berikutnya. Hapus entrinya untuk memaksa ulang.
