// Setelah salinan dibuat (status PAUSED): atur budget dan aktifkan. Tanpa salinan: item kosong agar alur lanjut.
const GRAPH_VERSION = 'v24.0';
const DUP_BUDGET = 150000;
const gv = 'https://graph.facebook.com/' + GRAPH_VERSION + '/';
const put = $('Putusan').all();
const res = $input.all();
const out = [];
res.forEach((r, i) => {
  const p = put[i] && put[i].json;
  if (p && p.aksi === 'dupe_ad') {
    const b2 = r.json || {};
    const nc = b2.copied_campaign_id || (b2.ad_object_ids && b2.ad_object_ids[0] && b2.ad_object_ids[0].copied_id) || null;
    if (nc && !b2.error) out.push({ json: { aksi: 'salin_adset', idx: i, newC: nc, method: 'POST', url: gv + p.src.adsetId + '/copies?campaign_id=' + nc + '&deep_copy=false&status_option=PAUSED' } });
    return;
  }
  if (p && p.aksi === 'cost_cap') {
    if (!(r.json && r.json.error) && p.cap) p.cap.adsets.forEach((id) => out.push({ json: { aksi: 'cap_adset', idx: i, method: 'POST', url: gv + id + '?bid_amount=' + p.cap.bid } }));
    return;
  }
  if (!p || p.aksi !== 'dupe') return;
  const b = r.json || {};
  const newId = b.copied_campaign_id || (b.ad_object_ids && b.ad_object_ids[0] && b.ad_object_ids[0].copied_id) || null;
  if (newId && !b.error) out.push({ json: { aksi: 'aktifkan_salinan', idx: i, method: 'POST', url: gv + newId + '?daily_budget=' + DUP_BUDGET + '&status=ACTIVE' } });
});
if (!out.length) out.push({ json: { aksi: 'noop', method: 'GET', url: gv + 'me?fields=id' } });
return out;
