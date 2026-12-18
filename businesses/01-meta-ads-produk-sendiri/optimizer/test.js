// Tes optimizer dengan data tiruan. Jalankan: node businesses/01-meta-ads-produk-sendiri/optimizer/test.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const run = (file, input, named = {}, mode = 'test') =>
  new Function('$input', '$', '$execution', src(file))(
    { all: () => input.map((j) => ({ json: j })), first: () => ({ json: input[0] }) },
    (n) => ({ all: () => (named[n] || []).map((j) => ({ json: j })) }),
    { mode });

// Permintaan: manual = 3 permintaan; produksi = tergantung tanggal (dibagi 3)
assert.strictEqual(run('permintaan.js', [{}], {}, 'test').length, 6);
const prodLen = run('permintaan.js', [{}], {}, 'production').length;
assert.ok(prodLen === 0 || prodLen === 6);

const old = new Date(Date.now() - 30 * 86400000).toISOString();
const camp = (id, name, st, b) => ({ id, name, status: st, effective_status: st, daily_budget: b ? String(b) : undefined, created_time: old });
const ins = (id, spend, p) => ({ campaign_id: id, spend: String(spend), actions: p ? [{ action_type: 'omni_purchase', value: String(p) }] : [] });
const daftar = { data: [
  camp('1', 'TKA SMP A', 'ACTIVE', 200000),
  camp('2', 'TKA SD B', 'ACTIVE', 300000),
  camp('3', 'TKA SD C', 'ACTIVE', 300000),
  camp('4', 'X SMP D', 'PAUSED', 100000),
  camp('5', 'AFF SEMBAKO', 'ACTIVE', 100000),
  camp('6', 'TKA SD E #OFF', 'PAUSED', 100000),
  camp('7', 'TKA SMP F', 'ACTIVE', 200000),
] };
const i3 = { data: [ins('1', 200000, 4), ins('2', 300000, 0), ins('3', 50000, 1), ins('7', 200000, 2)] };
const i7 = { data: [ins('1', 300000, 5), ins('2', 500000, 1), ins('4', 90000, 0), ins('7', 400000, 3)] };
const dS = { data: [camp('11', 'SALGLOW MOTION', 'ACTIVE', 600000), camp('12', 'SALGLOW BROAD', 'ACTIVE', 400000), camp('13', 'AFF TELOR', 'ACTIVE', 100000)] };
const s3 = { data: [ins('11', 400000, 2), ins('12', 300000, 5), ins('13', 400000, 0)] };
const s7 = { data: [ins('11', 900000, 4), ins('12', 700000, 10), ins('13', 900000, 0)] };
const out = run('putusan.js', [daftar, i3, i7, dS, s3, s7]).map((i) => i.json);
assert.ok(out.some((o) => o.aksi === 'pause_off' && o.nama === 'SKINCARE / SALGLOW MOTION' && o.url.includes('/11?')));
assert.ok(out.some((o) => o.aksi === 'scale' && o.url.includes('/12?daily_budget=500000')));
assert.ok(out.some((o) => o.aksi === 'dupe' && o.url.includes('/12/copies')));
assert.ok(!out.some((o) => o.url.includes('/13?') || o.url.includes('/13/')), 'AFF tidak disentuh');
const by = (a) => out.filter((o) => o.aksi === a);
assert.strictEqual(by('scale').length, 2);
assert.ok(by('scale')[0].url.includes('/1?daily_budget=250000'), by('scale')[0].url);
assert.strictEqual(by('pause_off').length, 2);
assert.ok(by('pause_off')[0].url.includes('status=PAUSED') && decodeURIComponent(by('pause_off')[0].url).includes('TKA SD B #OFF'));
assert.strictEqual(by('rename_off').length, 1);
assert.ok(decodeURIComponent(by('rename_off')[0].url).includes('X SMP D #OFF'));
assert.strictEqual(by('dupe').length, 2);
assert.ok(by('dupe')[0].url.includes('/1/copies') && by('dupe')[0].url.includes('status_option=PAUSED'));
assert.ok(!out.some((o) => o.url.includes('/5?') || o.url.includes('/6?')), 'AFF dan #OFF tidak disentuh');
assert.ok(out[0].ctx.tahan.some((t) => t.includes('TKA SD C')));
// SMP F: CPP 100k = 1,26x batas -> ditahan, bukan pause/scale
assert.ok(out[0].ctx.tahan.some((t) => t.includes('TKA SMP F')));

// Tanpa aksi -> noop
const diam = run('putusan.js', [{ data: [camp('3', 'TKA SD C', 'ACTIVE', 1)] }, { data: [] }, { data: [] }, { data: [] }, { data: [] }, { data: [] }]).map((i) => i.json);
assert.strictEqual(diam.length, 1); assert.strictEqual(diam[0].aksi, 'noop');
// Data Meta galat -> noop + peringatan
const gal = run('putusan.js', [{ error: { message: 'Token invalid' } }, { data: [] }, { data: [] }, { data: [] }, { data: [] }, { data: [] }]).map((i) => i.json);
assert.ok(gal[0].ctx.galat[0].includes('Token invalid'));

// Aksi lanjutan: salinan -> aktifkan dengan budget 150000
const hasil = out.map((o) => (o.aksi === 'dupe' ? { copied_campaign_id: '999' } : { success: true }));
const lan = run('lanjutan.js', hasil, { Putusan: out }).map((i) => i.json);
assert.strictEqual(lan.length, 2);
assert.ok(lan[0].url.includes('/999?daily_budget=150000&status=ACTIVE'), lan[0].url);

// Laporan
const act = lan.map(() => ({ success: true }));
const rep = run('laporan.js', act, { Putusan: out, Jalankan: hasil, 'Aksi Lanjutan': lan })[0].json;
assert.strictEqual(rep.chatId, '198044928');
assert.ok(rep.text.includes('OK PAUSE + #OFF: PARENTING / TKA SD B') && rep.text.includes('OK NAIK BUDGET: PARENTING / TKA SMP A') && rep.text.includes('salinan AKTIF'), rep.text);
// Laporan dengan kegagalan token
const gagal = out.map(() => ({ error: { message: '(#200) Requires ads_management permission' } }));
const rep2 = run('laporan.js', gagal.map(() => ({ success: true })), { Putusan: out, Jalankan: gagal, 'Aksi Lanjutan': [{ aksi: 'noop' }] })[0].json;
assert.ok(rep2.text.includes('GAGAL PAUSE + #OFF') && rep2.text.includes('ads_management'), rep2.text);
console.log(rep.text);
console.log('\nSemua tes lolos.');
