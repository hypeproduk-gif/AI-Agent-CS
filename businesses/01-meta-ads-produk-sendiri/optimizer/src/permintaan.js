// Optimizer Meta (PARENTING + SKINCARE): jalan tiap 3 hari (tanggal habis dibagi 3, 23:30 WIB), atau kapan saja saat dites manual.
const GRAPH_VERSION = 'v24.0';
const ACCOUNT_IDS = ['918717105876251', '1943338766018482']; // PARENTING, SKINCARE

const manual = typeof $execution !== 'undefined' && $execution.mode === 'test';
const jakartaDay = new Date(Date.now() + 7 * 3600 * 1000).getUTCDate();
if (!manual && jakartaDay % 3 !== 0) return [];

const out = [];
for (const id of ACCOUNT_IDS) {
  const base = 'https://graph.facebook.com/' + GRAPH_VERSION + '/act_' + id;
  const ins = (preset) => base + '/insights?level=campaign&fields=' + encodeURIComponent('campaign_id,campaign_name,spend,actions,inline_link_clicks') + '&date_preset=' + preset + '&limit=500';
  out.push({ json: { kind: 'daftar', url: base + '/campaigns?fields=' + encodeURIComponent('id,name,status,effective_status,daily_budget,created_time,bid_strategy') + '&limit=500' } });
  out.push({ json: { kind: 'i3', url: ins('last_3d') } });
  out.push({ json: { kind: 'i7', url: ins('last_7d') } });
  out.push({ json: { kind: 'adsets', url: base + '/adsets?fields=' + encodeURIComponent('id,campaign_id,effective_status') + '&limit=500' } });
  out.push({ json: { kind: 'iad', url: base + '/insights?level=ad&fields=' + encodeURIComponent('ad_id,ad_name,adset_id,campaign_id,campaign_name,spend,actions') + '&date_preset=last_7d&limit=500' } });
}
return out;
