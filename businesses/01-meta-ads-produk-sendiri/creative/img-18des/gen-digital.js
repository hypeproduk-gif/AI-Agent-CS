const { chromium } = require('playwright');
const base = `*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;overflow:hidden;font-family:'DejaVu Sans',Arial,sans-serif}`;
const cards = {
sd_ps_salah: `<style>${base}
body{background:#f6efe0;padding:70px 70px}
.paper{background:#fffdf6;height:100%;border-radius:18px;box-shadow:0 12px 40px #0002;padding:70px 64px;background-image:repeating-linear-gradient(transparent 0 61px,#cfe0f0 61px 63px);position:relative}
h1{font-size:68px;line-height:1.28;color:#1b2a4a;font-weight:800}
.red{color:#d62828;text-decoration:underline wavy #d62828 3px}
.q{font-size:40px;color:#444;margin-top:44px;line-height:1.5}
.box{position:absolute;left:64px;right:64px;bottom:64px;background:#1b2a4a;color:#fff;border-radius:22px;padding:38px 42px;font-size:40px;line-height:1.45}
.box b{color:#ffd166}
.tag{font-size:30px;color:#fff;background:#d62828;display:inline-block;padding:8px 22px;border-radius:30px;margin-bottom:34px}</style>
<div class=paper><div class=tag>Orang tua kelas 6, baca dulu</div>
<h1>Soal sudah dikerjakan, tapi anak <span class=red>tidak tahu salahnya di mana?</span></h1>
<div class=q>Latihan banyak, tapi tanpa pembahasan, anak hanya tahu "salah" tanpa tahu sebabnya.</div>
<div class=box><b>Bank Soal TKA SD Kelas 6</b><br>Matematika + B. Indonesia: 370 soal<br>IPA: 130 soal<br>Setiap soal ada pembahasan.</div></div>`,
sd_parent: `<style>${base}
body{background:#e9f5ee;padding:60px}
.chat{background:#fff;border-radius:30px;padding:56px;height:100%;box-shadow:0 14px 40px #0002}
.hd{font-size:30px;color:#2d6a4f;margin-bottom:36px;font-weight:700}
.b{background:#d8f3dc;border-radius:26px 26px 26px 6px;padding:32px 38px;font-size:40px;line-height:1.38;color:#1b4332;margin-bottom:22px;max-width:92%}
.b2{background:#f1f3f5;border-radius:26px 26px 6px 26px;padding:32px 38px;font-size:40px;line-height:1.38;color:#222;margin:0 0 22px auto;max-width:92%}
.cta{margin-top:26px;background:#2d6a4f;color:#fff;border-radius:22px;padding:30px 38px;font-size:38px;line-height:1.4}
.cta b{color:#ffe066}</style>
<div class=chat><div class=hd>💬 Obrolan sesama orang tua</div>
<div class=b>Anak saya kelas 6, latihan soalnya banyak tapi saya tidak bisa bantu cek jawabannya 😅</div>
<div class=b2>Cari yang ada pembahasan tiap soalnya, jadi anak bisa belajar dari salahnya sendiri.</div>
<div class=b>Ada yang begitu? Isinya apa saja?</div>
<div class=cta><b>Bank Soal TKA SD Kelas 6</b><br>Matematika + B. Indonesia 370 soal<br>IPA 130 soal (modul antisipasi 2027)<br>Semua dilengkapi pembahasan</div></div>`,
smp_parent: `<style>${base}
body{background:#1d3557;padding:64px;color:#fff}
.t{font-size:34px;color:#a8dadc;letter-spacing:2px;margin-bottom:34px}
h1{font-size:74px;line-height:1.22;font-weight:800}
h1 em{font-style:normal;color:#ffd166}
.l{margin-top:70px;font-size:52px;line-height:1.5}
.l div{background:#ffffff14;border-left:10px solid #ffd166;padding:30px 36px;margin-bottom:30px;border-radius:0 14px 14px 0}
.f{position:absolute;left:64px;right:64px;bottom:64px;font-size:38px;color:#a8dadc}</style>
<div class=t>CATATAN ORANG TUA ANAK KELAS 9</div>
<h1>"Sudah belajar kok," kata anak. <em>Tapi belajarnya sudah sesuai TKA?</em></h1>
<div class=l><div>400 soal TKA SMP</div><div>8 paket, dari mudah ke sulit</div><div>Pembahasan di tiap nomor</div></div>
<div class=f>Bank Soal TKA SMP · tinggal ikuti urutan paketnya</div>`,
smp_ps_paket: `<style>${base}
body{background:#fff3b0;padding:70px}
.card{background:#fff;border:6px solid #111;border-radius:12px;height:100%;padding:60px 56px;box-shadow:16px 16px 0 #111}
h1{font-size:70px;line-height:1.25;color:#111;font-weight:800}
h1 u{text-decoration-color:#e63946;text-decoration-thickness:10px}
.steps{margin-top:80px}
.s{display:flex;align-items:center;font-size:48px;margin-bottom:46px;color:#222}
.n{width:84px;height:84px;border-radius:50%;background:#111;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;margin-right:24px;font-size:34px;flex:none}
.p{position:absolute;left:70px;right:70px;bottom:70px;background:#e63946;color:#fff;font-size:38px;text-align:center;padding:30px 20px;border-radius:12px;font-weight:800;white-space:nowrap;border:6px solid #111}</style>
<div class=card><h1>Latihan soal TKA SMP, <u>mulai dari paket yang mana?</u></h1>
<div class=steps><div class=s><div class=n>1</div>Mulai dari paket paling dasar</div><div class=s><div class=n>2</div>Naik bertahap ke paket 8</div><div class=s><div class=n>3</div>Cek pembahasan tiap nomor</div></div></div>
<div class=p>Bank Soal TKA SMP: 400 soal, 8 paket</div>`
};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});
for(const [k,v] of Object.entries(cards)){await p.setContent(`<html><body>${v}</body></html>`);await p.screenshot({path:k+'.png'});}
await b.close();})();
