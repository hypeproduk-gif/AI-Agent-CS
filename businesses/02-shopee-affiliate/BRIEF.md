# 02 Shopee Affiliate

## Tujuan
Otomasi pembuatan dan publish konten Shopee affiliate ke Meta (iklan), TikTok (carousel), dan Threads. Pinterest ditunda. TikTok Affiliate belakangan.

## Konsep dari pemilik
- **Semua kanal memakai iklan.**
- **Meta:** gambar statis yang memancing klik tinggi. Meta ads affiliate sudah jalan dan convert, saat ini produknya sembako.
- **TikTok:** carousel/photo slide 2-3 gambar, karena photo slide otomatis redirect ke link.
- **Threads:** storytelling, 1 utas = 3-4 posting. Posting sudah otomatis, tetapi pembuatan kontennya masih diperintah manual.
- **Pinterest:** pending.

## Status
- Posting Threads otomatis sudah ada (belum diketahui sumber inputnya).
- Belum ada otomasi pembuatan konten.

## Yang masih dibutuhkan dari pemilik
1. ~~Akun iklan Meta~~ Sudah ditentukan: SKINCARE (1943338766018482), dipakai bersama produk fisik. Campaign affiliate diberi awalan nama `AFF-` supaya terpisah dari produk fisik.
2. Cara posting Threads otomatis menerima konten (spreadsheet, Zap, n8n?) dan formatnya.
3. Cara ambil link Shopee sekarang, dan apakah sudah memakai sub-ID per creative.
4. Cek aturan program Shopee Affiliate tentang iklan berbayar ke link affiliate.
5. Cara publish carousel TikTok: lewat API atau manual (perlu diuji).

## Rencana
1. Ambil pola creative sembako yang menang dari akun iklan (iklan teratas) sebagai referensi.
2. Generator konten: gambar klik-tinggi untuk Meta, carousel 2-3 gambar untuk TikTok, utas 3-4 posting untuk Threads, semua dengan ID creative unik untuk pelacakan.
3. Hubungkan ke publish otomatis yang sudah ada.
4. Analisis laba per creative (biaya iklan vs komisi) lewat `03-laporan-komando`.

## Langkah berikutnya
Pemilik menjawab daftar di atas; mulai dari poin 2 (format input Threads) dan poin 1.
