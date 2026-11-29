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
- `n8n/analisa-meta-ads.workflow.json` — analisa Meta Ads 08:00 WIB (logika di `n8n/src/ads-analysis.js`): ambil insight 7 hari per iklan dari semua akun di `AD_ACCOUNTS`, gabung closing riil (ref LP → utm_content), tandai MATIKAN / SCALE / FATIGUE / CREATIVE LEMAH sesuai `ADS_RULES`, rekomendasi AI, kirim Telegram. Token di credential `Meta CAPI` harus punya izin `ads_read`. Agar closing riil cocok per iklan, isi URL parameter iklan `utm_content={{ad.id}}`.
  Usulan aksi (pause iklan, budget ±20%, bid/cost cap ±10%, batas `minBudget`/`maxBudget` di `ADS_CONTROL`) dikirim per pesan dengan tombol **✅ Jalankan**. Mode otomatis: set `"ads": { "mode": "auto" }` di config pengaturan. Token Meta butuh `ads_read` + `ads_management`.
- `n8n/eksekusi-aksi-meta-ads.workflow.json` — webhook tombol ✅ (`/webhook/aics-ads-action`): link ditandatangani dengan `admin_password` (atau baris `ads_secret`) di tabel settings, berlaku 2 hari.
- `n8n/scalev-setup.workflow.json` — jalankan manual sekali untuk melihat ID store & varian Scalev
- `n8n/src/order-config.js` — konfigurasi Scalev (store, varian, berat, fee COD)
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
