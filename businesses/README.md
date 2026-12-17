# Bisnis digital: satu folder, satu chat

Tiap bisnis dikerjakan di chat/sesi sendiri. Chat tidak berbagi ingatan, jadi **berkas `BRIEF.md` di foldernya adalah ingatan bisnis itu**. Awali chat baru dengan:

> Baca `businesses/<folder>/BRIEF.md` dan `businesses/_shared/ACCOUNTS.md`, lalu lanjutkan dari "Langkah berikutnya".

Di akhir sesi, perbarui bagian Status dan Langkah berikutnya di BRIEF.md.

| Folder | Bisnis | Prioritas |
|---|---|---|
| `01-meta-ads-produk-sendiri` | Pantau dan optimasi iklan produk digital + fisik | Mulai dulu |
| `02-shopee-affiliate` | Konten Shopee aff: Meta, TikTok carousel, Threads | Mulai dulu |
| `03-laporan-komando` | Laporan harian/3 hari/mingguan ke Telegram | Bersama 01 dan 02 |
| `04-ai-influencer` | Model cowok dan cewek | Setelah 02 jalan |
| `05-animasi-youtube` | Animasi HyperFrames/Remotion + Ancient Plate | Paralel, ringan |
| `06-etsy-pinterest` | Etsy aff + Pinterest | Menunggu panduan pemilik |
| (di luar folder ini) | Bot CS WhatsApp | Sudah jalan, lihat `/README.md` dan `/PLAYBOOK.md` |

## Aturan bersama
- Jangan simpan API key, token, atau password di repo. Simpan di n8n Credentials atau Zapier.
- Perubahan iklan otomatis: langkah kecil, ada batas harian, iklan lama di-pause (tidak dihapus), semua tercatat di laporan.
- Campaign baru dibuat PAUSED kecuali pemilik sudah memberi kriteria tertulis di BRIEF bisnis itu.
- Konten AI wajib diberi label dan disclosure affiliate sesuai aturan platform.
- Data lintas bisnis (akun, koneksi) ada di `_shared/ACCOUNTS.md`.
