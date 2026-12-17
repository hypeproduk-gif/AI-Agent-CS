# 03 Laporan dan komando

## Tujuan
Data laporan masuk ke pemilik per hari, per 3 hari, dan per minggu lewat Telegram atau WhatsApp.

## Status
- Telegram sudah dipakai di n8n untuk notifikasi order, laporan singkat (jam 9, 13, 18), dan rekap 23:55 (lihat `/README.md`).
- Rekomendasi: pakai Telegram dan n8n yang sudah ada. WhatsApp resmi butuh API berbayar; layanan tidak resmi berisiko nomor diblokir.

## Isi laporan yang direncanakan
- Harian: spend, purchase, CPP per produk, perubahan yang dilakukan pengoptimal.
- 3 hari dan 7 hari: tren, pemenang, yang dimatikan, creative baru, rekomendasi kenaikan spend.
- Perlu persetujuan: daftar hal yang menunggu keputusan pemilik.
- Affiliate: laba per creative (komisi dikurangi biaya iklan).

## Yang masih dibutuhkan
1. Telegram atau WhatsApp? (default: Telegram)
2. Chat ID Telegram tujuan (token bot disimpan di n8n Credentials, bukan di repo).
3. Jam kirim yang diinginkan.

## Langkah berikutnya
Tentukan kanal, lalu buat workflow n8n yang menerima ringkasan dari 01 dan 02.
