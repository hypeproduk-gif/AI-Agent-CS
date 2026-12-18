// Susun laporan Telegram dari hasil aksi.
const put = $('Putusan').all().map((i) => i.json);
const run = $('Jalankan').all().map((i) => i.json);
const lanj = $('Aksi Lanjutan').all().map((i) => i.json);
const act = $input.all().map((i) => i.json);
const ctx = (put[0] && put[0].ctx) || { chatId: '198044928', tanggal: '', tahan: [], abaikan: [], galat: [] };
const rp = (n) => 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const galat = (b) => (b && b.error && (b.error.message || 'error')) || null;

const baris = [];
put.forEach((p, i) => {
  if (p.aksi === 'noop') return;
  const e = galat(run[i]);
  const tag = { pause_off: 'PAUSE + #OFF', rename_off: 'BERI #OFF', scale: 'NAIK BUDGET', dupe: 'DUPLIKAT' }[p.aksi] || p.aksi;
  let s = (e ? 'GAGAL ' : 'OK ') + tag + ': ' + p.nama + ' (' + p.info + ')';
  if (e) s += ' -> ' + e;
  if (!e && p.aksi === 'dupe') {
    const a = lanj.find((l) => l.idx === i);
    const k = a ? act[lanj.indexOf(a)] : null;
    const e2 = k && galat(k);
    s += !a ? ' -> salinan dibuat PAUSED, ID tidak terbaca (cek Ads Manager)' : e2 ? ' -> salinan dibuat PAUSED, gagal diaktifkan: ' + e2 : ' -> salinan AKTIF, budget Rp150.000/hari';
  }
  baris.push(s);
});

let teks = 'OPTIMASI META (PARENTING + SKINCARE) ' + ctx.tanggal + '\n\n';
if (ctx.galat && ctx.galat.length) teks += 'PERINGATAN gagal ambil data: ' + ctx.galat.join('; ') + '\n';
else if (ctx.dry && ctx.rencana) teks += 'MODE UJI (tidak mengubah apa pun). Rencana:\n- ' + ctx.rencana.join('\n- ') + '\n';
else if (!baris.length) teks += 'Tidak ada perubahan.\n';
else teks += baris.join('\n') + '\n';
if (ctx.tahan && ctx.tahan.length) teks += '\nDitahan:\n- ' + ctx.tahan.join('\n- ') + '\n';
if (ctx.abaikan && ctx.abaikan.length) teks += '\nAktif tanpa label SD/SMP (tidak disentuh): ' + ctx.abaikan.join(', ') + '\n';
if (teks.length > 3900) teks = teks.slice(0, 3900) + '\n...(dipotong)';
return [{ json: { chatId: ctx.chatId, text: teks } }];
