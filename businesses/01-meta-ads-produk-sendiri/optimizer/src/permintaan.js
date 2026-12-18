// Optimizer PARENTING: jalan tiap 3 hari (tanggal habis dibagi 3, 23:30 WIB), atau kapan saja saat dites manual.
const GRAPH_VERSION = 'v24.0';
const ACCOUNT_ID = '918717105876251';

const manual = typeof $execution !== 'undefined' && $execution.mode === 'test';
const jakartaDay = new Date(Date.now() + 7 * 3600 * 1000).getUTCDate();
if (!manual && jakartaDay % 3 !== 0) return [];

const base = 'https://graph.facebook.com/' + GRAPH_VERSION + '/act_' + ACCOUNT_ID;
const ins = (preset) => base + '/insights?level=campaign&fields=' + encodeURIComponent('campaign_id,campaign_name,spend,actions') + '&date_preset=' + preset + '&limit=500';
return [
  { json: { kind: 'daftar', url: base + '/campaigns?fields=' + encodeURIComponent('id,name,status,effective_status,daily_budget,created_time') + '&limit=500' } },
  { json: { kind: 'i3', url: ins('last_3d') } },
  { json: { kind: 'i7', url: ins('last_7d') } },
];
