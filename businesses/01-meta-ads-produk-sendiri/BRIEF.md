# 01 Meta Ads produk sendiri (digital + fisik)

## Tujuan
Naikkan purchase dengan CPP sesuai kriteria pemilik, dan naikkan spend tiap 3 hari / tiap minggu. Pantau dan analisa tiap 3 hari dan 7 hari. Boleh bongkar pasang (pause, duplikat, ganti creative) selama CPP terjaga. Jika perlu creative baru, buat sendiri dengan pola creative winning sebagai referensi.

## Status
- Iklan sudah jalan dan convert. Belum ada otomasi.
- Akun iklan: produk digital = PARENTING (918717105876251); produk fisik = SKINCARE (1943338766018482, akun ini juga dipakai Shopee affiliate, jadi pisahkan per campaign lewat penamaan).

## Yang masih dibutuhkan dari pemilik
1. ~~Akun iklan~~ Sudah ditentukan (lihat Status).
2. CPP maksimal per produk, spend harian sekarang, target kenaikan spend (% per 3 hari / minggu).
3. Batas total spend harian yang tidak boleh dilewati.
4. Lokasi atau cara mengambil aset produk dan landing page untuk creative baru.

## Rencana
- **Tahap A (hanya baca):** audit 3 hari dan 7 hari, cari creative pemenang dan pemborosan, ringkas pola winning.
- **Tahap B (setelah kriteria tertulis di sini):** pengoptimal terjadwal tiap 3 hari. Naikkan budget pemenang bertahap (maks ~20-30% per langkah), pause yang melewati batas CPP, buat creative baru dari pola pemenang. Campaign/iklan baru PAUSED kecuali kriteria di atas mengizinkan langsung aktif.
- Laporan hasil dikirim lewat `03-laporan-komando`.

## Kriteria (diisi pemilik, 2026-12-18)
- Harga jual: TKA SD Rp79.000, TKA SMP Rp99.000 (digital); Salep Glowing Rp139.000, HPP Rp30.000 (fisik, margin kotor Rp109.000).
- CPP maks digital = 80% harga jual: **SD Rp63.200**, **SMP Rp79.200**.
- CPP maks fisik: **Rp87.000** (disetujui pemilik; 80% margin, titik impas Rp109.000).
- Kenaikan spend: 20-30% per 3 hari, hanya untuk campaign yang CPP-nya di bawah batas.
- Batas harian total: tidak ada, asalkan CPP tidak terlewati.
- Campaign AFF (affiliate): TIDAK diubah otomatis (keputusan pemilik: dibiarkan tetap, ROAS sekitar 1 yaitu komisi kira-kira setara spend). Hanya dilaporkan (spend, klik, CPC). Ide lanjutan: catat komisi per campaign agar ROAS tiap campaign AFF terlihat.
- Asumsi: jenjang SD/SMP dibaca dari nama campaign ("SD" / "SMP").

## Mode kerja (keputusan pemilik 2026-12-18)
Otomatis penuh tanpa menunggu persetujuan. Aturan di atas adalah izin tetap. Hasil dilaporkan ke Telegram setelah dijalankan. Pagar pengaman tetap: hanya pause dan naik/turun budget 20-30%, tidak pernah hapus, maksimal 1 kali ubah budget per campaign per 3 hari, semua perubahan dicatat.
Dijalankan 2026-12-18: pause SD ANGLE PS, 4DES TKA SMP MOTION CPR, TKA SD MANUAL (PARENTING).

## Aturan #OFF (pemilik, 2026-12-18)
Campaign dengan CPP jelek selama 3 hari: pause DAN tambahkan " #OFF" di akhir nama, agar tidak ikut aktif lagi oleh aturan jam 00 berikutnya. Setelah itu saya merancang campaign pengganti (creative, budget, dll) dari pola pemenang lalu menjalankannya sendiri.
Pola pemenang 14 hari (per iklan): "PS 8 IPA?" (SD, CPP Rp81.960 dan Rp105.700), "5agus tka smp b parent" (SMP, 7 purchase, CPP Rp58.880, di bawah batas Rp79.200). Gaya PS dan PARENT (orang tua) lebih menang dibanding MOTION.

## Tingkat pause (keputusan pemilik)
Yang di-OFF adalah seluruh campaign, bukan per creative, karena campaign dengan CPP jelek dianggap sudah punya sinyal buruk. Iklan terbaik dari campaign yang di-OFF boleh disalin ke campaign baru (sinyal baru), bukan campaign lamanya diaktifkan lagi.

## Optimizer otomatis (dibangun 2026-12-18; diperluas ke SKINCARE)
Berlaku untuk SEMUA campaign non-AFF di PARENTING dan SKINCARE. SKINCARE: batas CPP Rp87.000 untuk semua campaign. PARENTING: SD/SMP sesuai nama, campaign digital tanpa label memakai batas SD (Rp63.200).
Folder `optimizer/`: `optimizer.workflow.json` (build: `node optimizer/build.js`, tes: `node optimizer/test.js`).
Jalan 23:30 WIB pada tanggal habis dibagi 3 (sebelum aturan jam 00), laporan ke Telegram sesudah dijalankan.
Pasang: (1) buat token Meta baru dengan `ads_read` + `ads_management`, ganti Value credential "Meta Ads Komando"; (2) impor workflow, pilih credential Meta Ads Komando di node Ambil Data Meta, Jalankan, Atur Salinan, dan "telegram auto meta" di node Kirim; (3) Execute workflow sekali untuk uji (manual = tanpa batas tanggal), lalu Publish. Mode uji: ubah `DRY_RUN = true` di node Putusan.
Aturan: spend 3 hari < 2x batas = ditahan; 0 purchase atau CPP 3 hari > 1,5x batas = pause + #OFF; CPP 3 dan 7 hari <= batas dan >= 2 purchase = budget +25%; pemenang >= 3 purchase disalin (PAUSED lalu diaktifkan Rp150.000/hari), maks 1 salinan per jalan, jeda 6 hari per jenjang; pause yang belum #OFF dan CPP 7 hari jelek diberi #OFF.

## Izin tetap: buat campaign baru, angle baru, creative baru (pemilik, 2026-12-18)
Selain laporan 23:30, analisis 3 hari dan 7 hari, off campaign, dan duplikat creative pemenang, tugas rutin juga membuat campaign baru dengan angle baru, ad copy baru, dan creative baru. Ini keharusan, tidak menunggu persetujuan pemilik. Pemilik hanya menerima laporan setelah dikerjakan.
Pembagian kerja: aturan on/off, naik budget, dan duplikat berjalan otomatis di n8n (optimizer). Pembuatan creative dan campaign baru dikerjakan Claude di sesi, karena Higgsfield, Canva, ElevenLabs dan Meta Ads MCP hanya bisa dipakai dari chat, tidak dari n8n.
Pagar pengaman tetap: campaign baru mulai Rp150.000 per hari, tidak pernah hapus, hanya pause. Pola dasar: angle dari pemenang (SELLER POV, PS pertanyaan, PARENT), satu angle satu creative, gaya berbeda dari yang sudah mati.
Dijalankan 2026-12-18: SKINCARE "SALGLOW SELLER V2 18DES" (6SELLER, 7SELLER, MOTION 2, MOTION 4, Rp150.000 per hari). "SalGlow-12Aug-CPR-Testing" di-OFF.

## Langkah berikutnya
1. (Selesai) Semua kriteria terisi.
2. Jalankan Tahap A (audit baca-saja) dengan batas di atas.

## Catatan risiko
8 akun iklan pemilik sudah DISABLED karena "unusual activity". Perubahan otomatis dibuat kecil dan tidak terlalu sering.

## Pembagian ruang kerja (pemilik, 2026-12-18)
Ruang ini selesai di tugas **monitoring, #OFF, dan duplikat creative winning** (Optimizer, n8n). Tugas **campaign baru, angle baru, creative baru** dipindah ke ruang/agen terpisah ("Kreator"); lihat `businesses/AGENTS.md`. Status akhir ruang ini: optimizer live; "SALGLOW SELLER V2 18DES" = duplikat creative winning (6SELLER, 7SELLER, MOTION 2, MOTION 4), tugas Agen Komando/Optimizer, SELESAI; workflow image Gemini (`image-otomatis`) dipindah ke ruang Kreator (butuh Gemini API key berbayar dan foto label baru). Ruang Kreator memulai dari bagian "Izin tetap" di atas.

## Dijalankan 2026-12-18 (Agen Kreator)
**Performa PARENTING (cost_per_result = CPP, bukan field `cpp` Meta yang = cost per reach):** hanya 2 campaign aktif, keduanya TKA SD ANGLE PS (Copy 2: 3 hari Rp66.451 / 7 hari Rp118.916; Copy: 7 hari Rp90.201), di atas batas SD Rp63.200 (tugas Optimizer). Tidak ada campaign SMP aktif. Pemenang 14 hari: "5agus tka smp b parent" (CPP Rp58.880), "PS 8 IPA?" (SD). Pola PS pertanyaan dan PARENT POV mengalahkan MOTION.
**Performa SKINCARE:** semua SALGLOW lama #OFF, CPP 7 hari Rp106-116 ribu (di atas Rp87.000). "SALGLOW SELLER V2 18DES" aktif, belum ada spend. AFF tidak disentuh.
**Dipublish LIVE, masing-masing CBO Rp150.000/hari, OUTCOME_SALES, pixel Purchase, 1 ad 1 creative image 1080x1350:**
- TKA SD PS SALAH DIMANA 18DES (120253497452790389), ad 120253497462210389, LP /lptka-sd
- TKA SD PARENT POV CHAT 18DES (120253497454260389), ad 120253497462320389, LP /lptka-sd
- TKA SMP PARENT POV KELAS9 18DES (120253497454490389), ad 120253497462360389, ortu remaja 25+, LP /lptka-smp
- TKA SMP PS PAKET MANA 18DES (120253497454510389), ad 120253497462510389, ortu remaja 25+, LP /lptka-smp
File gambar + generator: `creative/img-18des/`.
**SKINCARE: belum ada campaign baru.** Alasan: seller-POV butuh foto/video produk label baru ("Desember 2028"); aset di sini tidak bisa diverifikasi, dan host Meta CDN diblokir proxy sandbox. Lanjut: user kirim foto label baru, atau izinkan host scontent-iad6-1.xx.fbcdn.net, lalu buat dari ide 1-7 di `SALGLOW-seller-pov-v2.md` (Rak stok, Cek kualitas, Kardus stok baru, Paket siap jemput).
**Catatan:** (1) gambar smp_parent berisi "8 paket, dari mudah ke sulit" (urutan itu saya simpulkan, mohon dicek); (2) exclude provinsi seperti pemenang SMP PARENT lama belum dipasang; (3) `ads_create_upload_url` belum tersedia, upload lewat URL raw GitHub; (4) batas CPP untuk Optimizer: SD Rp63.200, SMP Rp79.200, SALGLOW Rp87.000.
