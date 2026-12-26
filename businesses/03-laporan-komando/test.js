// Tes logika komando dengan data Meta tiruan. Jalankan: node businesses/03-laporan-komando/test.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const run = (file, input, extra = {}) =>
  new Function('$input', '$', src(file))({ first: () => ({ json: input[0] }), all: () => input.map((j) => ({ json: j })) },
    (name) => ({ all: () => (extra[name] || []).map((j) => ({ json: j })) }));

// Router: Telegram
const tg = (id, t) => [{ message: { chat: { id }, text: t } }];
assert.deepStrictEqual(run('router.js', tg(999, '/ping')), []);
assert.strictEqual(run('router.js', tg(198044928, '/ping'))[0].json.action, 'balas');
assert.deepStrictEqual(run('router.js', tg(198044928, '/laporan7'))[0].json.periods, [7]);
assert.strictEqual(run('router.js', tg(198044928, '/laporan'))[0].json.silent, false);
// Router: jadwal
const sched = run('router.js', [{ timestamp: 'x' }])[0].json;
assert.ok(sched.periods.includes(1) && sched.silent === false);

// Permintaan: 2 akun x 2 periode
const reqs = run('permintaan.js', [{ chatId: '1', silent: true, periods: [1, 7] }]).map((i) => i.json);
assert.strictEqual(reqs.length, 4);
assert.ok(reqs[0].url.includes('act_918717105876251') && reqs[0].url.startsWith('https://graph.facebook.com/'));
assert.strictEqual(reqs[0].since, reqs[0].until);

// Laporan dengan respons tiruan
const mk = (name, spend, clicks, pur) => ({ campaign_name: name, spend: String(spend), inline_link_clicks: String(clicks), actions: pur ? [{ action_type: 'purchase', value: String(pur) }] : [] });
const resp = [
  { data: [mk('DIGITAL-A', 500000, 300, 5), mk('DIGITAL-B', 200000, 100, 0)] },
  { data: [mk('FISIK-1', 300000, 200, 3), mk('AFF SEMBAKO', 150000, 1200, 0), mk('AFFINITY-X', 1000, 1, 0)] },
  { error: { message: 'Token invalid' } },
  { data: [] },
];
const out = run('laporan.js', resp, { 'Susun Permintaan': reqs });
assert.strictEqual(out.length, 2);
const t1 = out.find((o) => o.json.text.startsWith('LAPORAN HARIAN')).json.text;
assert.ok(t1.includes('Spend Rp700.000 | Purchase 5 | CPP Rp140.000'), t1);
assert.ok(t1.includes('Shopee Affiliate (AFF)') && t1.includes('1200 klik') && t1.includes('CPC Rp125'), t1);
assert.ok(t1.includes('FISIK-1') && !t1.includes('AFF SEMBAKO: Rp150.000, 0 purchase') && t1.includes('AFFINITY-X'), t1);
const t7 = out.find((o) => o.json.text.startsWith('LAPORAN 7 HARI')).json.text;
assert.ok(t7.includes('PERINGATAN PARENTING') && t7.includes('Token invalid'), t7);

// /kerja
assert.strictEqual(run('router.js', tg(198044928, '/kerja7'))[0].json.days, 7);
assert.strictEqual(run('router.js', tg(198044928, '/kerja'))[0].json.days, 7);
assert.strictEqual(run('router.js', tg(198044928, '/kerja 14'))[0].json.days, 14);
const kreq = run('permintaan.js', [{ action: 'kerja', chatId: '1', days: 3 }]).map((i) => i.json);
assert.strictEqual(kreq.length, 2); assert.ok(kreq[0].url.includes('/activities?') && kreq[0].kind === 'kerja');
const ev = (et, actor, name, ex, ot) => ({ event_type: et, actor_id: actor, object_name: name, object_type: ot || 'CAMPAIGN', event_time: 1797600000, extra_data: JSON.stringify(ex) });
const kresp = [
  { data: [ev('update_campaign_run_status', '5', 'X #OFF', { old_value: 'Active', new_value: 'Paused', run_status: { old_value: 1, new_value: 2 } }), ev('update_campaign_budget', '5', 'Y', { old_value: 100000, new_value: 125000 }), ev('update_ad_run_status', '0', 'MOTION 2', { new_value: 'Active' }, 'AD'), ev('create_campaign', '5', 'Z - Copy', {}), ev('update_ad_set_bid_amount', '5', 'S', { old_value: 5000, new_value: 4000 }, 'ADSET')] },
  { data: [] },
];
const kout = run('kerja.js', kresp, { 'Susun Permintaan': kreq });
assert.ok(/OFF 1/.test(kout[0].json.text) && /NAIK BUDGET 1/.test(kout[0].json.text) && /DUPLIKAT 1/.test(kout[0].json.text) && /TURUN BID 1/.test(kout[0].json.text));
assert.ok(!/MOTION 2/.test(kout[0].json.text)); // perubahan sistem Meta (actor 0) tidak dihitung
console.log(t1 + '\n\n' + t7 + '\n\nSemua tes lolos.');
