# Image otomatis SALGLOW (n8n)

Workflow: `image-salglow.workflow.json` (nama "Image Otomatis - SALGLOW"). Senin 04:20 WIB + tombol manual.
Alur: Susun Prompt -> Unduh Referensi -> Susun Body Gemini -> Gemini Image -> Ambil Gambar -> Telegram (foto, atau pesan gagal).

## Pasang (sekali)
1. n8n: Credentials -> Header Auth, nama "Gemini API Key", Name `x-goog-api-key`, Value = API key dari aistudio.google.com (key harus akun BERBAYAR: model image free tier kuotanya 0).
2. Import JSON. Di node "Gemini Image" pilih credential itu; di dua node Telegram pilih "telegram auto meta".
3. Di node "Susun Prompt" ganti `GANTI_...` (REF_POT, REF_RAK, REF_KARTON, REF_PAKET) dengan link foto label BARU. Drive: bagikan "siapa saja dengan link", format `https://drive.google.com/uc?export=download&id=FILE_ID`. Jangan pakai foto label lama (Desember 2026).
4. Jalankan manual sekali, cek hasil di Telegram, lalu Active.

Ubah prompt: edit `src/prompts.js` lalu `node businesses/01-meta-ads-produk-sendiri/image-otomatis/build.js`.
Catatan: pemasangan ke Meta (ad baru) tetap dikerjakan Claude di sesi, bukan n8n.
