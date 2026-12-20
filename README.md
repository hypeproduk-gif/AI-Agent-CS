# AI Agent CS

Bot CS WhatsApp (Wablas → n8n → Claude Haiku 4.5) untuk SalGlow, KarierKit, dan KitJelangNikah.

## Struktur

- `n8n/src/` — kode Code node (prompt produk, susun konteks, olah balasan)
- `n8n/build.js` — gabungkan `src/` jadi `n8n/ai-agent-cs.workflow.json` siap import
- `n8n/lp-attribution.workflow.json` — webhook penerima atribusi dari LP
- `lp/wa-redirect.js` — script LP: capture fbclid/_fbc/_fbp + UTM, buat kode ref, buka wa.me
- `lp/index.html` — contoh LP
- `lp/scalev-embed.html` — script siap tempel ke Custom HTML landing page Scalev
- `n8n/rekap-harian.workflow.json` — rekap harian Telegram 23:55 WIB
- `n8n/scalev-setup.workflow.json` — jalankan manual sekali untuk melihat ID store & varian Scalev
- `n8n/src/order-config.js` — konfigurasi Scalev (store, varian, berat, fee COD)
- `n8n/tiktok-upload.workflow.json` — auto upload video ke TikTok dari antrean Google Sheet (lihat bagian bawah)
- `n8n/test/run.js` — tes logika + simulasi workflow penuh dengan HTTP tiruan

```bash
node n8n/test/run.js   # tes + build ulang workflow
```

## Setup di n8n

1. Buat 3 credential **Header Auth**:
   - `Anthropic API` → Name `x-api-key`, Value = API key Anthropic
   - `Wablas` → Name `Authorization`, Value = token Wablas
   - `Scalev` → Name `Authorization`, Value = `Bearer sk_...` (Scalev → Settings → Developers → API Keys)
   - `Scalev Storefront` → Name `X-Scalev-Storefront-Api-Key`, Value = `sfpk_...` (untuk Purchase CAPI)
2. Tambah kolom `handoff`, `ref`, `last_order_id`, `last_order_at`, `first_chat_at`, `last_chat_at` (string)
   di `leads_context`. Buat Data Table `aics_orders` (order_id, phone, paket, method, price, total, ref, created_at). di Data Table `leads_context`.
   Buat Data Table `lp_attribution` dengan kolom: ref, product, fbclid, fbc, fbp, utm_source,
   utm_medium, utm_campaign, utm_content, utm_term, landing_url, referrer, user_agent, client_ip, clicked_at.
3. Import `n8n/ai-agent-cs.workflow.json`, pilih credential di node **Claude** dan **Kirim WhatsApp**, cek credential Telegram.
3a. Import `n8n/scalev-setup.workflow.json`, pilih credential Scalev, klik Execute. Salin `store_id`,
    `store_unique_id`, `variant_id`, `variant_unique_id` SalGlow B1G1/B2G2 ke `n8n/src/order-config.js`
    (plus berat paket), lalu `node n8n/test/run.js` untuk build ulang, dan import ulang workflow utama.
    Pilih credential Scalev di node Scalev Lokasi/Gudang/Kurir/Buat Order.
4. Import `n8n/lp-attribution.workflow.json`, pilih tabel `lp_attribution`, aktifkan.
5. Nonaktifkan workflow lama, aktifkan v2 (path webhook sama).

Jangan pernah commit API key. Simpan hanya di n8n Credentials.

## Auto upload TikTok (`n8n/tiktok-upload.workflow.json`)

Mendukung **video** dan **foto slide** (carousel, sampai 35 foto). Alur: tiap jam ambil 1 baris `status=ready` dari Google Sheet → (video: unduh file; foto: kirim URL gambar) → TikTok Content Posting API (`FILE_UPLOAD`) → cek status tiap 30 dtk → tandai `posted`/`failed`.

1. Sheet bernama `antrean` dengan kolom: `type` (`video` atau `photo`, kosong = video), `video_url`, `image_urls` (URL foto dipisah koma/spasi/baris baru, urutan = urutan slide), `caption`, `privacy`, `status`, `posted_at`, `publish_id`, `error`. Isi `status` = `ready` untuk video yang mau diposting. `privacy`: `PUBLIC_TO_EVERYONE` / `SELF_ONLY` (kosong = `SELF_ONLY`).
2. Daftar app di developers.tiktok.com, aktifkan produk **Login Kit** + **Content Posting API**, scope `video.publish` (atau `video.upload`), redirect URI = URL callback OAuth n8n.
3. n8n → Credentials → **OAuth2 API**: Auth URL `https://www.tiktok.com/v2/auth/authorize/`, Access Token URL `https://open.tiktokapis.com/v2/oauth/token/`, Client ID = client key, Scope `video.publish`, Authentication = Body. Connect akun TikTok.
4. Import workflow, pilih credential Google Sheets & TikTok, ganti `GANTI_ID_GOOGLE_SHEET`, tes lewat **Tes Manual**.

Catatan: posting foto hanya bisa lewat URL, dan domain/prefix URL gambar harus diverifikasi di TikTok Developer Portal (Manage apps → URL properties). Link Google Drive tidak bisa; pakai hosting sendiri atau bucket (S3/R2/Supabase). Caption foto jadi judul (90 karakter pertama) + deskripsi.

Catatan: app TikTok yang belum lolos audit hanya bisa posting `SELF_ONLY` (privat); ajukan audit agar bisa publik. Video maksimal 64 MB (1 chunk), MP4/H.264.
