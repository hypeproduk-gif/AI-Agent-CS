// Tahap 5: aktifkan iklan, ad set, lalu campaign baru (nama = nama creative + V2 + tanggal; budget Rp150.000/hari).
const GRAPH_VERSION = 'v24.0';
const DUP_BUDGET = 150000;
const gv = 'https://graph.facebook.com/' + GRAPH_VERSION + '/';
const put = $('Putusan').all();
const prev = $('Lanjutan Iklan').all().map((i) => i.json);
const res = $input.all();
const out = [];
prev.forEach((l, j) => {
  if (l.aksi !== 'salin_iklan') return;
  const b = (res[j] && res[j].json) || {};
  const na = b.copied_ad_id || (b.ad_object_ids && b.ad_object_ids[0] && b.ad_object_ids[0].copied_id) || null;
  const p = put[l.idx] && put[l.idx].json;
  if (!na || b.error || !p) return;
  const cbo = p.src.cbo;
  out.push({ json: { aksi: 'aktif_iklan', idx: l.idx, method: 'POST', url: gv + na + '?status=ACTIVE' } });
  out.push({ json: { aksi: 'aktif_adset', idx: l.idx, method: 'POST', url: gv + l.newAdset + '?status=ACTIVE' + (cbo ? '' : '&daily_budget=' + DUP_BUDGET) } });
  out.push({ json: { aksi: 'aktif_campaign', idx: l.idx, method: 'POST', url: gv + l.newC + '?status=ACTIVE&name=' + encodeURIComponent(p.src.namaBaru) + (cbo ? '&daily_budget=' + DUP_BUDGET : '') } });
});
if (!out.length) out.push({ json: { aksi: 'noop', method: 'GET', url: gv + 'me?fields=id' } });
return out;
