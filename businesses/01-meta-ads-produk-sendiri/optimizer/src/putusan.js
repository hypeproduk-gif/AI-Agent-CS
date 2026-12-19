// Putusan optimizer: aturan tetap (bukan LLM). Hasil: daftar aksi + ringkasan.
const DRY_RUN = false;            // true = hanya lapor rencana, tidak mengubah apa pun
const GRAPH_VERSION = 'v24.0';
const OWNER_CHAT_ID = '198044928';
// Akun -> aturan jenjang. CPP maks digital = 80% harga jual; fisik SALGLOW = 60% x Rp139.000 = Rp83.400. Acuan semua aturan: 7 hari.
// Campaign AFF tidak pernah disentuh. Digital tanpa label SD/SMP memakai batas konservatif (SD).
const ACCOUNTS = [
  { name: 'PARENTING', dupeAd: true, limits: { SD: 63200, SMP: 79200, DIGITAL: 63200 }, tier: (n) => (/(^|[^a-z0-9])smp([^a-z0-9]|$)/i.test(n) ? 'SMP' : /(^|[^a-z0-9])sd([^a-z0-9]|$)/i.test(n) ? 'SD' : 'DIGITAL') },
  { name: 'SKINCARE', limits: { FISIK: 83400 }, tier: () => 'FISIK', dupeAd: true }, // dupeAd: pemenang diduplikat per creative (1 iklan = 1 campaign baru), seperti akun PARENTING
];
const isAff = (n) => /(^|[^a-z0-9])aff([^a-z0-9]|$)/i.test(n);
const MIN_SPEND_X = 2;     // dinilai setelah spend 7 hari >= 2x batas CPP
const SCALE_STEP = 1.2;    // naik 20%
const SCALE_MIN_PURCH = 3; // naik budget hanya bila purchase 7 hari >= 3
const CAP_FACTOR = 1.15;   // cost cap = rata-rata CPP 7 hari x 1,15
const CAP_MIN_AGE_DAYS = 7;
const AFF_STEP = 1.2, AFF_UTIL = 0.75, AFF_CPC_MAX = 50; // AFF: naik 20% bila spend harian 3 hari > 75% budget dan CPC link < Rp50
const DUP_BUDGET = 150000; // budget harian salinan pemenang
const DUP_MIN_PURCH = 3;
const DUP_COOLDOWN_DAYS = 6;
const DUP_AD_COOLDOWN_DAYS = 14; // creative yang sudah punya campaign V2 baru tidak diduplikat lagi

const all = $input.all().map((i) => i.json);
const gv = 'https://graph.facebook.com/' + GRAPH_VERSION + '/';
const tanggal = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
const ctx = { chatId: OWNER_CHAT_ID, tanggal, tahan: [], abaikan: [], galat: [], dry: DRY_RUN };
const noop = () => ({ json: { aksi: 'noop', method: 'GET', url: gv + 'me?fields=id', ctx } });

const PURCH = ['omni_purchase', 'purchase', 'offsite_conversion.fb_pixel_purchase'];
const purchases = (r) => {
  const a = r.actions || [];
  for (const t of PURCH) { const x = a.find((y) => y.action_type === t); if (x) return Number(x.value) || 0; }
  return 0;
};
const mapIns = (b) => { const m = {}; (b.data || []).forEach((r) => { m[r.campaign_id] = { spend: Number(r.spend) || 0, p: purchases(r), clicks: Number(r.inline_link_clicks) || 0 }; }); return m; };
const rp = (n) => 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const aksi = [];
ACCOUNTS.forEach((acc, ai) => {
  const [daftar, i3, i7, iad, adsets] = all.slice(ai * 5, ai * 5 + 5);
  for (const [n, b] of [['daftar', daftar], ['insight 3 hari', i3], ['insight 7 hari', i7], ['insight iklan', iad]]) {
    if (!b || b.error) ctx.galat.push(acc.name + ' ' + n + ': ' + ((b && b.error && b.error.message) || 'tidak ada respons'));
  }
  if (!daftar || !i3 || !i7 || daftar.error || i3.error || i7.error) return;
  const iadOk = !!iad && !iad.error;
  const m3 = mapIns(i3), m7 = mapIns(i7);
  const kandidat = [];
  const offIds = new Set();
  const affRows = [];
  for (const c of daftar.data || []) {
    const aktif = c.effective_status === 'ACTIVE';
    const off = /#off/i.test(c.name);
    if (isAff(c.name)) {
      const x7 = m7[c.id], x3 = m3[c.id];
      if (x7 && x7.spend > 0) affRows.push({ name: c.name, spend: x7.spend, cpc: x7.clicks ? x7.spend / x7.clicks : null });
      const bA = Number(c.daily_budget);
      if (aktif && !off && bA && x3 && x3.clicks > 0 && x3.spend / 3 > AFF_UTIL * bA && x3.spend / x3.clicks < AFF_CPC_MAX) {
        const baruA = Math.round((bA * AFF_STEP) / 1000) * 1000;
        aksi.push({ json: { aksi: 'scale_aff', nama: acc.name + ' / ' + c.name, info: 'spend/hari 3 hari ' + rp(x3.spend / 3) + ' (' + Math.round((x3.spend / 3 / bA) * 100) + '% budget), CPC ' + rp(x3.spend / x3.clicks) + ', budget ' + rp(bA) + ' jadi ' + rp(baruA), method: 'POST', url: gv + c.id + '?daily_budget=' + baruA, ctx } });
      }
      continue;
    }
    const t = acc.tier(c.name);
    const lim = acc.limits[t];
    const a3 = m3[c.id] || { spend: 0, p: 0 };
    const a7 = m7[c.id] || { spend: 0, p: 0 };
    const cpp3 = a3.p ? a3.spend / a3.p : null;
    const cpp7 = a7.p ? a7.spend / a7.p : null;
    const label = acc.name + ' / ' + c.name;
    const upd = (extra) => gv + c.id + '?' + extra;

    if (!aktif) {
      // Sudah dipause tapi belum bernama #OFF dan terbukti jelek: beri #OFF agar tidak diaktifkan lagi jam 00.
      if (c.effective_status === 'PAUSED' && !off && a7.spend > 0 && (a7.p === 0 || cpp7 > lim)) {
        aksi.push({ json: { aksi: 'rename_off', nama: label, info: '7 hari ' + rp(a7.spend) + ', ' + a7.p + ' purchase', method: 'POST', url: upd('name=' + encodeURIComponent(c.name + ' #OFF')), ctx } });
      }
      continue;
    }
    if (off) continue;
    // Campaign hasil pisah (nama berisi " V2 ") yang sudah stabil -> cost cap = rata-rata CPP 7 hari x 1,15
    if (/\sV2\s/i.test(c.name) && c.bid_strategy !== 'COST_CAP' && Date.now() - new Date(c.created_time).getTime() >= CAP_MIN_AGE_DAYS * 86400000 && a7.p >= SCALE_MIN_PURCH && cpp7 <= lim && a3.p > 0 && cpp3 <= lim) {
      const cap = Math.round((cpp7 * CAP_FACTOR) / 100) * 100;
      const ads = ((adsets && adsets.data) || []).filter((x) => x.campaign_id === c.id && /ACTIVE|PAUSED/.test(x.effective_status || 'ACTIVE')).map((x) => x.id);
      const cbo = !!Number(c.daily_budget);
      if (ads.length) aksi.push({ json: { aksi: 'cost_cap', nama: label, info: 'stabil: CPP 7 hari ' + rp(cpp7) + ', 3 hari ' + rp(cpp3) + ', cap ' + rp(cap), method: 'POST', url: cbo ? upd('bid_strategy=COST_CAP') : gv + ads[0] + '?bid_strategy=COST_CAP&bid_amount=' + cap, cap: { adsets: cbo ? ads : [], bid: cap }, ctx } });
    }
    if (a7.spend < MIN_SPEND_X * lim) { if (a7.spend > 0) ctx.tahan.push(label + ' (spend 7 hari ' + rp(a7.spend) + ', belum cukup data)'); continue; }
    if (a7.p === 0 || cpp7 > lim) {
      offIds.add(c.id);
      aksi.push({ json: { aksi: 'pause_off', nama: label, info: '7 hari ' + rp(a7.spend) + ', ' + a7.p + ' purchase' + (cpp7 ? ', CPP ' + rp(cpp7) : '') + ', batas ' + rp(lim), method: 'POST', url: upd('status=PAUSED&name=' + encodeURIComponent(c.name + ' #OFF')), ctx } });
    } else if (a7.p >= SCALE_MIN_PURCH) {
      const b = Number(c.daily_budget);
      if (!b) { ctx.tahan.push(label + ' (lolos, tapi budget ada di ad set)'); continue; }
      const baru = Math.round((b * SCALE_STEP) / 1000) * 1000;
      aksi.push({ json: { aksi: 'scale', nama: label, info: 'CPP 7 hari ' + rp(cpp7) + ', batas ' + rp(lim) + ', budget ' + rp(b) + ' jadi ' + rp(baru), method: 'POST', url: upd('daily_budget=' + baru), ctx } });
      if (a3.p >= DUP_MIN_PURCH && !acc.dupeAd) kandidat.push({ c, t, rasio: cpp3 / lim });
    } else {
      ctx.tahan.push(label + ' (CPP 7 hari ' + (cpp7 ? rp(cpp7) : '-') + ', batas ' + rp(lim) + ')');
    }
  }
  // Duplikat satu pemenang terbaik per akun per jalan, bila jenjang itu belum punya campaign baru.
  kandidat.sort((x, y) => x.rasio - y.rasio);
  const baruAda = (t) => (daftar.data || []).some((c) => !isAff(c.name) && acc.tier(c.name) === t && Date.now() - new Date(c.created_time).getTime() < DUP_COOLDOWN_DAYS * 86400000);
  const best = kandidat.find((k) => !baruAda(k.t));
  if (best) {
    const ro = encodeURIComponent(JSON.stringify({ rename_suffix: ' V2 ' + tanggal }));
    aksi.push({ json: { aksi: 'dupe', nama: acc.name + ' / ' + best.c.name, info: 'CPP/batas ' + best.rasio.toFixed(2), method: 'POST', url: gv + best.c.id + '/copies?deep_copy=true&status_option=PAUSED&rename_options=' + ro, ctx } });
  }
  // Akun dupeAd: duplikat creative (iklan) pemenang ke campaign baru sendiri, walau campaign asalnya mahal atau sudah #OFF.
  if (acc.dupeAd && iadOk) {
    const campById = {}; (daftar.data || []).forEach((c) => { campById[c.id] = c; });
    const sudahV2 = (nama) => (daftar.data || []).some((c) => c.name.toLowerCase().startsWith((nama + ' V2 ').toLowerCase()) && Date.now() - new Date(c.created_time).getTime() < DUP_AD_COOLDOWN_DAYS * 86400000);
    const cand = [];
    for (const r of iad.data || []) {
      const c = campById[r.campaign_id];
      if (!c || isAff(c.name) || isAff(r.campaign_name || '') || /\sV2\s/i.test(c.name)) continue; // iklan di campaign V2 sudah terpisah
      const lim = acc.limits[acc.tier(c.name + ' ' + (r.ad_name || ''))];
      const sp = Number(r.spend) || 0; const pu = purchases(r);
      if (pu < DUP_MIN_PURCH || sp < MIN_SPEND_X * lim) continue;
      const cpp = sp / pu;
      if (cpp > lim) continue;
      if (sudahV2(r.ad_name)) continue;
      cand.push({ r, c, cpp, pu, lim, rasio: cpp / lim });
    }
    cand.sort((x, y) => x.rasio - y.rasio);
    const w = cand[0];
    if (w) {
      const adsCamp = (iad.data || []).filter((r) => r.campaign_id === w.c.id);
      const pauseLama = w.c.effective_status === 'ACTIVE' && !/#off/i.test(w.c.name) && !offIds.has(w.c.id) && adsCamp.length >= 2;
      if (pauseLama) {
        const lemah = adsCamp.filter((r) => r.ad_id !== w.r.ad_id && (Number(r.spend) || 0) >= w.lim && (purchases(r) === 0 || (Number(r.spend) || 0) / purchases(r) > w.lim)).map((r) => r.ad_name);
        const fmt = /video|motion|reels|vid/i.test(w.r.ad_name) ? 'video' : 'gambar statis';
        (ctx.saran = ctx.saran || []).push(acc.name + ' / ' + w.c.name + ': winner "' + w.r.ad_name + '" (' + w.pu + ' purchase, CPP ' + rp(w.cpp) + ') dipisah dan di-OFF-kan di campaign ini. Buat 3 creative baru ' + fmt + ' dengan angle yang sama seperti "' + w.r.ad_name + '": (1) ganti ' + (fmt === 'video' ? 'hook 3 detik pertama' : 'teks utama/headline di gambar') + ', (2) ganti visual pembuka/bukti, (3) ganti penawaran dan CTA; pertahankan produk, harga, dan tampilan label. ' + (lemah.length ? 'Creative yang boleh diganti (spend cukup, CPP lewat batas): ' + lemah.slice(0, 5).join(', ') + '.' : 'Belum ada creative lemah yang perlu diganti.'));
      }
      const nama = w.r.ad_name + ' V2 ' + tanggal;
      const ro = encodeURIComponent(JSON.stringify({ rename_suffix: ' V2 ' + tanggal }));
      aksi.push({ json: { aksi: 'dupe_ad', nama: acc.name + ' / ' + w.r.ad_name + ' (dari ' + w.c.name + ')', info: '7 hari ' + w.pu + ' purchase, CPP ' + rp(w.cpp) + ', batas ' + rp(w.lim), method: 'POST', url: gv + w.c.id + '/copies?deep_copy=false&status_option=PAUSED&rename_options=' + ro, src: { adsetId: w.r.adset_id, adId: w.r.ad_id, namaBaru: nama, cbo: !!Number(w.c.daily_budget), pauseLama }, ctx } });
    }
  }
  // Rekomendasi produk affiliate dari pola campaign AFF yang winning (CPC link murah, spend besar)
  const top = affRows.filter((x) => x.cpc !== null && x.cpc < AFF_CPC_MAX && x.spend >= 100000).sort((x, y) => y.spend - x.spend).slice(0, 5);
  if (top.length) {
    const stop = new Set(['aff', 'off', 'shopee', 'campaign', 'produk', 'untuk', 'dengan', 'yang']);
    const cnt = {};
    top.forEach((x) => { new Set(x.name.toLowerCase().replace(/#off|\bv2\b/g, ' ').split(/[^a-z]+/).filter((t) => t.length >= 4 && !stop.has(t))).forEach((t) => { cnt[t] = (cnt[t] || 0) + 1; }); });
    const kata = Object.entries(cnt).sort((x, y) => y[1] - x[1]).slice(0, 4).map((e) => e[0] + ' (' + e[1] + 'x)');
    (ctx.affRek = ctx.affRek || []).push(...top.map((x) => x.name + ': spend 7 hari ' + rp(x.spend) + ', CPC ' + rp(x.cpc)));
    ctx.affPola = kata.length ? kata.join(', ') : 'belum ada kata kunci berulang';
  }
});

if (ctx.galat.length && !aksi.length) return [noop()];
if (!aksi.length) return [noop()];
if (DRY_RUN) { ctx.rencana = aksi.map((a) => a.json.aksi + ': ' + a.json.nama + ' (' + a.json.info + ')'); return [noop()]; }
return aksi;
