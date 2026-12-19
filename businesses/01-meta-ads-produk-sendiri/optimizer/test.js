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
assert.strictEqual(run('permintaan.js', [{}], {}, 'test').length, 8);
const prodLen = run('permintaan.js', [{}], {}, 'production').length;
assert.ok(prodLen === 0 || prodLen === 8);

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
const dS = { data: [camp('11', 'SALGLOW MOTION', 'ACTIVE', 600000), camp('12', 'SALGLOW BROAD', 'ACTIVE', 400000), camp('13', 'AFF TELOR', 'ACTIVE', 100000), camp('14', 'SALGLOW TUA', 'ACTIVE', 200000)] };
const s3 = { data: [ins('11', 400000, 2), ins('12', 300000, 5), ins('13', 400000, 0), ins('14', 50000, 1)] };
const s7 = { data: [ins('11', 900000, 4), ins('12', 700000, 10), ins('13', 900000, 0), ins('14', 900000, 6)] };
const iadS = { data: [
  { ad_id: '501', ad_name: 'MOTION 2', adset_id: '601', campaign_id: '11', campaign_name: 'SALGLOW MOTION', spend: '300000', actions: [{ action_type: 'omni_purchase', value: '4' }] },
  { ad_id: '502', ad_name: 'MOTION 3', adset_id: '602', campaign_id: '11', campaign_name: 'SALGLOW MOTION', spend: '200000', actions: [{ action_type: 'omni_purchase', value: '1' }] },
  { ad_id: '503', ad_name: 'AFF X', adset_id: '603', campaign_id: '13', campaign_name: 'AFF TELOR', spend: '900000', actions: [{ action_type: 'omni_purchase', value: '9' }] },
] };
const kosong = { data: [] };
const iadP = { data: [{ ad_id: '401', ad_name: 'PS IPA 1', adset_id: '701', campaign_id: '1', campaign_name: 'TKA SMP A', spend: '200000', actions: [{ action_type: 'omni_purchase', value: '4' }] }] };
const out = run('putusan.js', [daftar, i3, i7, iadP, dS, s3, s7, iadS]).map((i) => i.json);
assert.ok(out.some((o) => o.aksi === 'pause_off' && o.nama === 'SKINCARE / SALGLOW MOTION' && o.url.includes('/11?')));
assert.ok(out.some((o) => o.aksi === 'scale' && o.url.includes('/12?daily_budget=500000')));
assert.ok(!out.some((o) => o.aksi === 'dupe' && o.url.includes('/12/copies')), 'SKINCARE tidak lagi menyalin seluruh campaign');
const da = out.find((o) => o.aksi === 'dupe_ad' && o.nama.startsWith('SKINCARE'));
assert.ok(da && da.src.adId === '501' && da.url.includes('/11/copies?deep_copy=false') && da.src.namaBaru.startsWith('MOTION 2 V2 '), JSON.stringify(da));
assert.strictEqual(out.filter((o) => o.aksi === 'dupe_ad').length, 2);
const dp = out.find((o) => o.aksi === 'dupe_ad' && o.nama.startsWith('PARENTING'));
assert.ok(dp && dp.src.adId === '401' && dp.url.includes('/1/copies?deep_copy=false') && dp.nama.includes('PS IPA 1'), JSON.stringify(dp));
assert.ok(!out.some((o) => o.aksi === 'dupe'), 'tidak ada salin campaign utuh');
assert.ok(!out.some((o) => o.url.includes('/13?') || o.url.includes('/13/')), 'AFF tidak disentuh');
const by = (a) => out.filter((o) => o.aksi === a);
assert.strictEqual(by('scale').length, 2);
assert.ok(by('scale')[0].url.includes('/1?daily_budget=250000'), by('scale')[0].url);
assert.strictEqual(by('pause_off').length, 4);
assert.ok(out.some((o) => o.aksi === 'pause_off' && o.nama.includes('SALGLOW TUA') && o.info.includes('7 hari')), 'CPP 7 hari > 90rb -> OFF');
assert.ok(by('pause_off')[0].url.includes('status=PAUSED') && decodeURIComponent(by('pause_off')[0].url).includes('TKA SD B #OFF'));
assert.strictEqual(by('rename_off').length, 1);
assert.ok(decodeURIComponent(by('rename_off')[0].url).includes('X SMP D #OFF'));
assert.ok(!out.some((o) => o.url.includes('/5?') || o.url.includes('/6?')), 'AFF dan #OFF tidak disentuh');
// SMP F: CPP 100k = 1,26x batas -> ditahan, bukan pause/scale
assert.ok(out.some((o) => o.aksi === 'pause_off' && o.nama.includes('TKA SMP F')), 'SMP F CPP 7 hari 133rb > batas -> OFF');
assert.ok(out[0].ctx.saran.length === 2 && out[0].ctx.saran[0].includes('butuh creative baru'), 'rekomendasi creative baru');

// Tanpa aksi -> noop
const diam = run('putusan.js', [{ data: [camp('3', 'TKA SD C', 'ACTIVE', 1)] }, { data: [] }, { data: [] }, kosong, kosong, kosong, kosong, kosong]).map((i) => i.json);
assert.strictEqual(diam.length, 1); assert.strictEqual(diam[0].aksi, 'noop');
// Data Meta galat -> noop + peringatan
const gal = run('putusan.js', [{ error: { message: 'Token invalid' } }, kosong, kosong, kosong, kosong, kosong, kosong, kosong]).map((i) => i.json);
assert.ok(gal[0].ctx.galat[0].includes('Token invalid'));

// Aksi lanjutan: salinan -> aktifkan dengan budget 150000 (PARENTING), campaign kosong -> salin ad set (SKINCARE)
const outC = out.filter((o) => o.aksi !== 'dupe_ad' || o.nama.startsWith('SKINCARE')); // rantai uji: satu salinan iklan
const hasil = outC.map((o) => (o.aksi === 'dupe_ad' ? { copied_campaign_id: o.nama.startsWith('SKINCARE') ? '777' : '778' } : { success: true }));
const lan = run('lanjutan.js', hasil, { Putusan: outC }).map((i) => i.json);
const sa = lan.find((l) => l.aksi === 'salin_adset' && l.url.includes('/601/'));
assert.ok(sa.url.includes('/601/copies?campaign_id=777&deep_copy=false&status_option=PAUSED'), sa.url);
// Tahap iklan
const resA = lan.map((l) => (l.aksi === 'salin_adset' ? { copied_adset_id: '888' } : { success: true }));
const lan2 = run('lanjutan2.js', resA, { Putusan: outC, 'Aksi Lanjutan': lan }).map((i) => i.json);
assert.strictEqual(lan2.length, 1);
assert.ok(lan2[0].url.includes('/501/copies?adset_id=888&status_option=PAUSED'), lan2[0].url);
// Tahap aktivasi
const lan3 = run('lanjutan3.js', [{ copied_ad_id: '555' }], { Putusan: outC, 'Lanjutan Iklan': lan2 }).map((i) => i.json);
assert.strictEqual(lan3.length, 3);
assert.ok(lan3[0].url.includes('/555?status=ACTIVE') && lan3[1].url.includes('/888?status=ACTIVE'));
assert.ok(lan3[2].url.includes('/777?status=ACTIVE&name=MOTION%202%20V2%20') && lan3[2].url.includes('daily_budget=150000'), lan3[2].url);

// Laporan
const okAll = (a) => a.map(() => ({ success: true }));
const named = { Putusan: outC, Jalankan: hasil, 'Aksi Lanjutan': lan, 'Atur Salinan': resA, 'Lanjutan Iklan': lan2, 'Atur Iklan': [{ copied_ad_id: '555' }], 'Aktifkan Iklan': lan3 };
const rep = run('laporan.js', okAll(lan3), named)[0].json;
assert.strictEqual(rep.chatId, '198044928');
assert.ok(rep.text.includes('OK PAUSE + #OFF: PARENTING / TKA SD B') && rep.text.includes('OK NAIK BUDGET: PARENTING / TKA SMP A'), rep.text);
assert.ok(rep.text.includes('OK DUPLIKAT CREATIVE: SKINCARE / MOTION 2') && rep.text.includes('campaign baru "MOTION 2 V2 ') && rep.text.includes('AKTIF, 1 creative'), rep.text);
// Laporan dengan kegagalan token
const gagal = out.map(() => ({ error: { message: '(#200) Requires ads_management permission' } }));
const rep2 = run('laporan.js', [{ success: true }], { Putusan: out, Jalankan: gagal, 'Aksi Lanjutan': [{ aksi: 'noop' }], 'Atur Salinan': [{ success: true }], 'Lanjutan Iklan': [{ aksi: 'noop' }], 'Atur Iklan': [{ success: true }], 'Aktifkan Iklan': [{ aksi: 'noop' }] })[0].json;
assert.ok(rep2.text.includes('GAGAL PAUSE + #OFF') && rep2.text.includes('ads_management'), rep2.text);
console.log(rep.text);
console.log('\nSemua tes lolos.');
