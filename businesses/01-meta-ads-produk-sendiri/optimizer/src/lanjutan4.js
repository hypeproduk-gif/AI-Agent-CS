// Tahap 6: setelah campaign baru AKTIF penuh, matikan iklan winning di campaign lama (bila tidak ada langkah yang gagal).
const GRAPH_VERSION = 'v24.0';
const gv = 'https://graph.facebook.com/' + GRAPH_VERSION + '/';
const put = $('Putusan').all();
const prev = $('Aktifkan Iklan').all().map((i) => i.json);
const res = $input.all();
const gagal = {};
prev.forEach((l, j) => { if (l.idx === undefined) return; const b = (res[j] && res[j].json) || {}; if (b.error) gagal[l.idx] = true; });
const out = [];
const sudah = new Set();
prev.forEach((l) => {
  if (l.idx === undefined || gagal[l.idx] || sudah.has(l.idx)) return;
  sudah.add(l.idx);
  const p = put[l.idx] && put[l.idx].json;
  if (p && p.src && p.src.pauseLama) out.push({ json: { aksi: 'pause_iklan_lama', idx: l.idx, method: 'POST', url: gv + p.src.adId + '?status=PAUSED' } });
});
if (!out.length) out.push({ json: { aksi: 'noop', method: 'GET', url: gv + 'me?fields=id' } });
return out;
