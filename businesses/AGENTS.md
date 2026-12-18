# Daftar agen (satu komando, banyak agen)

Pemilik hanya bicara ke **Komando** lewat Telegram (@komando_midha_bot). Agen lain bekerja sendiri di ruangnya masing-masing dan hasilnya dilaporkan ke Telegram.

| Agen | Tugas | Ruang kerja | Jalan di | Lapor |
|---|---|---|---|---|
| **Agen Komando** | Pintu masuk Telegram + laporan performa: `/laporan` (kemarin), `/laporan3`, `/laporan7`, `/laporan N` (N hari, 1-90), otomatis 03:00 WIB | `03-laporan-komando` | n8n | Telegram |
| **Optimizer** | Tiap 3 hari 23:30 WIB: pause + `#OFF` campaign CPP tinggi, naikkan budget 25% yang sehat, duplikat creative winning. AFF tidak disentuh | `01-meta-ads-produk-sendiri/optimizer` | n8n | Telegram |
| **Agen Kreator** (room terpisah) | Campaign baru, angle baru, creative baru, ad copy, pasang ke Meta | room/chat baru (belum dibuat) | sesi Claude | chat + Telegram bila relay ada |
| **Image SALGLOW** | Generate image seller-POV mingguan via Gemini (milik Agen Kreator) | `01-meta-ads-produk-sendiri/image-otomatis` | n8n | Telegram |

Bisnis lain (02 Shopee, 04 AI influencer, 05 Ancient Plate, 06 Etsy/Pinterest) menjadi agen sendiri saat dimulai; tambahkan barisnya di sini.

## Aturan
- Satu ruang = satu tugas. Ruang tidak berbagi ingatan; `BRIEF.md` di foldernya adalah ingatannya.
- Perintah dari pemilik hanya lewat Telegram. Agen tidak menunggu persetujuan untuk tugas yang sudah diizinkan tetap di BRIEF; ia melapor setelah mengerjakan.
- Komando tidak mengubah iklan. Ia hanya membaca dan melapor; perubahan dikerjakan agen lain.
