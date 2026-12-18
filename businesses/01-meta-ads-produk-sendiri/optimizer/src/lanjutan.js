// Setelah salinan dibuat (status PAUSED): atur budget dan aktifkan. Tanpa salinan: item kosong agar alur lanjut.
const GRAPH_VERSION = 'v24.0';
const DUP_BUDGET = 150000;
const gv = 'https://graph.facebook.com/' + GRAPH_VERSION + '/';
const put = $('Putusan').all();
const res = $input.all();
const out = [];
res.forEach((r, i) => {
  const p = put[i] && put[i].json;
  if (!p || p.aksi !== 'dupe') return;
  const b = r.json || {};
  const newId = b.copied_campaign_id || (b.ad_object_ids && b.ad_object_ids[0] && b.ad_object_ids[0].copied_id) || null;
  if (newId && !b.error) out.push({ json: { aksi: 'aktifkan_salinan', idx: i, method: 'POST', url: gv + newId + '?daily_budget=' + DUP_BUDGET + '&status=ACTIVE' } });
});
if (!out.length) out.push({ json: { aksi: 'noop', method: 'GET', url: gv + 'me?fields=id' } });
return out;
