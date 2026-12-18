// Susun satu permintaan Meta Insights per (periode x akun iklan).
const GRAPH_VERSION = 'v24.0';
const ACCOUNTS = [
  { id: '918717105876251', name: 'PARENTING', segment: 'Produk Digital' },
  { id: '1943338766018482', name: 'SKINCARE', segment: 'Produk Fisik' },
];

const ctx = $input.first().json;
const fmt = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d);
const DAY = 86400000;
const now = Date.now();
const out = [];
if (ctx.action === 'kerja') {
  const since = Math.floor((now - DAY * ctx.days) / 1000);
  const until = Math.floor(now / 1000);
  for (const acc of ACCOUNTS) {
    const q = ['fields=' + encodeURIComponent('event_type,translated_event_type,actor_id,actor_name,object_id,object_name,object_type,extra_data,event_time'), 'since=' + since, 'until=' + until, 'limit=500'].join('&');
    out.push({ json: { kind: 'kerja', chatId: ctx.chatId, days: ctx.days, since, until, acc, url: 'https://graph.facebook.com/' + GRAPH_VERSION + '/act_' + acc.id + '/activities?' + q } });
  }
  return out;
}
for (const days of ctx.periods) {
  const since = fmt(new Date(now - DAY * days));
  const until = fmt(new Date(now - DAY));
  for (const acc of ACCOUNTS) {
    const q = [
      'level=campaign',
      'fields=' + encodeURIComponent('campaign_name,spend,impressions,clicks,inline_link_clicks,actions'),
      'time_range=' + encodeURIComponent(JSON.stringify({ since, until })),
      'limit=200',
    ].join('&');
    out.push({ json: {
      chatId: ctx.chatId, silent: ctx.silent, days, since, until, acc,
      url: 'https://graph.facebook.com/' + GRAPH_VERSION + '/act_' + acc.id + '/insights?' + q,
    } });
  }
}
return out;
