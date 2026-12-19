// Susun laporan Telegram dari hasil aksi.
const put = $('Putusan').all().map((i) => i.json);
const run = $('Jalankan').all().map((i) => i.json);
const lanj = $('Aksi Lanjutan').all().map((i) => i.json);
const act = $('Atur Salinan').all().map((i) => i.json);
const lanj2 = $('Lanjutan Iklan').all().map((i) => i.json);
const act2 = $('Atur Iklan').all().map((i) => i.json);
const lanj3 = $('Aktifkan Iklan').all().map((i) => i.json);
const act3 = $('Atur Akhir').all().map((i) => i.json);
const lanj4 = $('Jeda Iklan Lama').all().map((i) => i.json);
const act4 = $input.all().map((i) => i.json);
const ctx = (put[0] && put[0].ctx) || { chatId: '198044928', tanggal: '', tahan: [], abaikan: [], galat: [] };
const rp = (n) => 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const galat = (b) => (b && b.error && (b.error.message || 'error')) || null;

const baris = [];
put.forEach((p, i) => {
  if (p.aksi === 'noop') return;
  const e = galat(run[i]);
  const tag = { pause_off: 'PAUSE + #OFF', rename_off: 'BERI #OFF', scale: 'NAIK BUDGET', dupe: 'DUPLIKAT', dupe_ad: 'DUPLIKAT CREATIVE', scale_aff: 'NAIK BUDGET AFF', cost_cap: 'COST CAP' }[p.aksi] || p.aksi;
  let s = (e ? 'GAGAL ' : 'OK ') + tag + ': ' + p.nama + ' (' + p.info + ')';
  if (e) s += ' -> ' + e;
  if (!e && p.aksi === 'dupe') {
    const a = lanj.find((l) => l.idx === i);
    const k = a ? act[lanj.indexOf(a)] : null;
    const e2 = k && galat(k);
    s += !a ? ' -> salinan dibuat PAUSED, ID tidak terbaca (cek Ads Manager)' : e2 ? ' -> salinan dibuat PAUSED, gagal diaktifkan: ' + e2 : ' -> salinan AKTIF, budget Rp150.000/hari';
  }
  if (!e && p.aksi === 'dupe_ad') {
    const a1 = lanj.findIndex((l) => l.idx === i && l.aksi === 'salin_adset');
    const eA = a1 < 0 ? 'campaign baru dibuat PAUSED, ID tidak terbaca' : galat(act[a1]);
    const a2 = lanj2.findIndex((l) => l.idx === i && l.aksi === 'salin_iklan');
    const eB = eA ? null : a2 < 0 ? 'salin ad set gagal/ID tidak terbaca' : galat(act2[a2]);
    const fin = lanj3.map((l, k) => ({ l, k })).filter((x) => x.l.idx === i);
    const eC = eA || eB ? null : fin.length ? (fin.map((x) => galat(act3[x.k])).filter(Boolean)[0] || null) : 'iklan belum diaktifkan (ID iklan tidak terbaca)';
    const er = eA || eB || eC;
    s += er ? ' -> setengah jadi, sisa PAUSED di Ads Manager: ' + er : ' -> campaign baru "' + p.src.namaBaru + '" AKTIF, 1 creative, Rp150.000/hari';
    if (!er && p.src.pauseLama) {
      const k4 = lanj4.findIndex((l) => l.idx === i && l.aksi === 'pause_iklan_lama');
      s += k4 < 0 ? '; iklan lama belum di-OFF-kan' : galat(act4[k4]) ? '; iklan lama GAGAL di-OFF-kan: ' + galat(act4[k4]) : '; iklan lama di-OFF-kan';
    }
  }
  if (!e && p.aksi === 'cost_cap') {
    const errs = lanj.map((l, k) => ({ l, k })).filter((x) => x.l.idx === i && x.l.aksi === 'cap_adset').map((x) => galat(act[x.k])).filter(Boolean);
    if (errs.length) s += ' -> strategi diganti, tapi cap ad set gagal: ' + errs[0];
  }
  baris.push(s);
});

let teks = 'OPTIMASI META (PARENTING + SKINCARE) ' + ctx.tanggal + '\n\n';
if (ctx.galat && ctx.galat.length) teks += 'PERINGATAN gagal ambil data: ' + ctx.galat.join('; ') + '\n';
else if (ctx.dry && ctx.rencana) teks += 'MODE UJI (tidak mengubah apa pun). Rencana:\n- ' + ctx.rencana.join('\n- ') + '\n';
else if (!baris.length) teks += 'Tidak ada perubahan.\n';
else teks += baris.join('\n') + '\n';
if (ctx.saran && ctx.saran.length) teks += '\nREKOMENDASI CREATIVE BARU (suntik ke campaign lama supaya matang):\n- ' + ctx.saran.join('\n- ') + '\n';
if (ctx.affRek && ctx.affRek.length) teks += '\nAFF WINNING (CPC link < Rp50, 7 hari):\n- ' + ctx.affRek.join('\n- ') + '\nPola kata kunci: ' + ctx.affPola + '\nCari produk Shopee serupa (kategori/kata kunci sama, rentang harga mirip); kandidat detail lewat riset di room Shopee.\n';
if (ctx.tahan && ctx.tahan.length) teks += '\nDitahan:\n- ' + ctx.tahan.join('\n- ') + '\n';
if (ctx.abaikan && ctx.abaikan.length) teks += '\nAktif tanpa label SD/SMP (tidak disentuh): ' + ctx.abaikan.join(', ') + '\n';
if (teks.length > 3900) teks = teks.slice(0, 3900) + '\n...(dipotong)';
return [{ json: { chatId: ctx.chatId, text: teks } }];
