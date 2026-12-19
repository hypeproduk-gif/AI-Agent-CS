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
- CPP maks fisik (SALGLOW): **Rp83.400** = 60% x Rp139.000 (keputusan pemilik 19 Des, menggantikan Rp87.000).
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
**[DIGANTI 19 Des, acuan 7 hari saja]** Pada hari ke-3 dan kelipatannya: spend 7 hari < 2x batas = ditahan; 0 purchase atau CPP 7 hari > batas (digital 80% harga, SALGLOW 60% harga) = pause + #OFF; CPP 7 hari <= batas dan >= 2 purchase = budget +25%; creative (iklan) pemenang >= 3 purchase 7 hari, CPP <= batas, disalin ke campaign baru sendiri Rp150.000/hari (PARENTING dan SKINCARE sama), maks 1 per akun per jalan, jeda 14 hari per creative; laporan memberi REKOMENDASI CREATIVE BARU untuk campaign asal (pabrik creative: pisah pemenang, suntik creative baru). Teks lama: spend 3 hari < 2x batas = ditahan; 0 purchase atau CPP 3 hari > 1,5x batas = pause + #OFF; CPP 3 dan 7 hari <= batas dan >= 2 purchase = budget +25%; pemenang >= 3 purchase disalin (PAUSED lalu diaktifkan Rp150.000/hari), maks 1 salinan per jalan, jeda 6 hari per jenjang; pause yang belum #OFF dan CPP 7 hari jelek diberi #OFF.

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


## Aturan Optimizer terbaru (19 Des, menggantikan semua aturan optimizer di atas)
- Acuan 7 hari, jalan di hari ke-3 dan kelipatannya. OFF + #OFF bila CPP 7d > 60% harga (fisik Rp83.400) atau > 80% harga (digital SD Rp63.200, SMP Rp79.200).
- Creative winning (min 3 purchase, CPP di bawah batas) dipisah ke campaign baru Rp150.000; iklan winning di campaign lama di-OFF-kan dan laporan memberi rekomendasi 3 creative baru.
- Campaign hasil pisah (nama berisi V2) yang stabil (umur >= 7 hari, >= 3 purchase, CPP 7d dan 3d di bawah batas) diganti ke cost cap = rata-rata CPP 7d x 1,15.
- Naik budget 20% bila CPP 7d di bawah batas dan purchase >= 3 (fisik dan digital).
- AFF: naik budget 20% bila spend harian 3 hari > 75% budget dan CPC link < Rp50; tidak pernah di-off bot. Laporan memuat ranking AFF winning dan pola kata kunci produk.
