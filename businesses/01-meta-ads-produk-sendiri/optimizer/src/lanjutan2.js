// Tahap 3: setelah ad set disalin ke campaign baru, salin satu iklan pemenang ke ad set itu (PAUSED).
const GRAPH_VERSION = 'v24.0';
const gv = 'https://graph.facebook.com/' + GRAPH_VERSION + '/';
const put = $('Putusan').all();
const prev = $('Aksi Lanjutan').all().map((i) => i.json);
const res = $input.all();
const out = [];
prev.forEach((l, j) => {
  if (l.aksi !== 'salin_adset') return;
  const b = (res[j] && res[j].json) || {};
  const na = b.copied_adset_id || (b.ad_object_ids && b.ad_object_ids[0] && b.ad_object_ids[0].copied_id) || null;
  const p = put[l.idx] && put[l.idx].json;
  if (na && !b.error && p) out.push({ json: { aksi: 'salin_iklan', idx: l.idx, newC: l.newC, newAdset: na, method: 'POST', url: gv + p.src.adId + '/copies?adset_id=' + na + '&status_option=PAUSED' } });
});
if (!out.length) out.push({ json: { aksi: 'noop', method: 'GET', url: gv + 'me?fields=id' } });
return out;
