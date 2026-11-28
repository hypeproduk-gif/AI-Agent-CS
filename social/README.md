# Auto-post IG + Facebook Page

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
6. Di GitHub repo → Settings → Secrets and variables → Actions, isi `META_PAGE_TOKEN`, `FB_PAGE_ID`, `IG_USER_ID`.

Karena app hanya dipakai untuk akun milik sendiri (kamu admin app), tidak perlu App Review.

## Tes lokal
```bash
node social/post.js --dry-run
```

## Batasan
- IG membatasi posting via API per 24 jam per akun; script mengecek `content_publishing_limit` dan berhenti bila kuota habis.
- Item gagal tercatat di `posted.json` (field `error`) dan dicoba lagi di run berikutnya. Hapus entrinya untuk memaksa ulang.
