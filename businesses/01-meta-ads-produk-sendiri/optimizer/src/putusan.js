// Putusan optimizer: aturan tetap (bukan LLM). Hasil: daftar aksi + ringkasan.
const DRY_RUN = false;            // true = hanya lapor rencana, tidak mengubah apa pun
const GRAPH_VERSION = 'v24.0';
const OWNER_CHAT_ID = '198044928';
// Akun -> aturan jenjang. CPP maks digital = 80% harga jual; fisik = Rp87.000 (disetujui pemilik).
// Campaign AFF tidak pernah disentuh. Digital tanpa label SD/SMP memakai batas konservatif (SD).
const ACCOUNTS = [
  { name: 'PARENTING', dupeAd: true, limits: { SD: 63200, SMP: 79200, DIGITAL: 63200 }, tier: (n) => (/(^|[^a-z0-9])smp([^a-z0-9]|$)/i.test(n) ? 'SMP' : /(^|[^a-z0-9])sd([^a-z0-9]|$)/i.test(n) ? 'SD' : 'DIGITAL') },
  { name: 'SKINCARE', limits: { FISIK: 87000 }, off7: 90000, tier: () => 'FISIK', dupeAd: true }, // dupeAd: pemenang diduplikat per creative (1 iklan = 1 campaign baru), seperti akun PARENTING
];
const isAff = (n) => /(^|[^a-z0-9])aff([^a-z0-9]|$)/i.test(n);
const MIN_SPEND_X = 2;     // dinilai setelah spend 3 hari >= 2x batas CPP
const PAUSE_X = 1.5;       // pause bila CPP 3 hari > 1,5x batas (atau 0 purchase)
const SCALE_STEP = 1.25;   // naik 25% (kisaran izin 20-30%)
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
const mapIns = (b) => { const m = {}; (b.data || []).forEach((r) => { m[r.campaign_id] = { spend: Number(r.spend) || 0, p: purchases(r) }; }); return m; };
const rp = (n) => 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const aksi = [];
ACCOUNTS.forEach((acc, ai) => {
  const [daftar, i3, i7, iad] = all.slice(ai * 4, ai * 4 + 4);
  for (const [n, b] of [['daftar', daftar], ['insight 3 hari', i3], ['insight 7 hari', i7], ['insight iklan', iad]]) {
    if (!b || b.error) ctx.galat.push(acc.name + ' ' + n + ': ' + ((b && b.error && b.error.message) || 'tidak ada respons'));
  }
  if (!daftar || !i3 || !i7 || daftar.error || i3.error || i7.error) return;
  const iadOk = !!iad && !iad.error;
  const m3 = mapIns(i3), m7 = mapIns(i7);
  const kandidat = [];
  for (const c of daftar.data || []) {
    const aktif = c.effective_status === 'ACTIVE';
    const off = /#off/i.test(c.name);
    if (isAff(c.name)) { continue; }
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
    // Aturan 7 hari (SKINCARE): CPP 7 hari di atas off7 -> langsung OFF, walau spend 3 hari belum cukup.
    if (acc.off7 && a7.p > 0 && a7.spend >= MIN_SPEND_X * lim && cpp7 > acc.off7) {
      aksi.push({ json: { aksi: 'pause_off', nama: label, info: '7 hari ' + rp(a7.spend) + ', ' + a7.p + ' purchase, CPP ' + rp(cpp7) + ', batas 7 hari ' + rp(acc.off7), method: 'POST', url: upd('status=PAUSED&name=' + encodeURIComponent(c.name + ' #OFF')), ctx } });
      continue;
    }
    if (a3.spend < MIN_SPEND_X * lim) { if (a3.spend > 0) ctx.tahan.push(label + ' (spend 3 hari ' + rp(a3.spend) + ', belum cukup data)'); continue; }
    if (a3.p === 0 || cpp3 > lim * PAUSE_X) {
      aksi.push({ json: { aksi: 'pause_off', nama: label, info: '3 hari ' + rp(a3.spend) + ', ' + a3.p + ' purchase' + (cpp3 ? ', CPP ' + rp(cpp3) : '') + ', batas ' + rp(lim), method: 'POST', url: upd('status=PAUSED&name=' + encodeURIComponent(c.name + ' #OFF')), ctx } });
    } else if (cpp3 <= lim && cpp7 !== null && cpp7 <= lim && a3.p >= 2) {
      const b = Number(c.daily_budget);
      if (!b) { ctx.tahan.push(label + ' (lolos, tapi budget ada di ad set)'); continue; }
      const baru = Math.round((b * SCALE_STEP) / 1000) * 1000;
      aksi.push({ json: { aksi: 'scale', nama: label, info: 'CPP 3 hari ' + rp(cpp3) + ', 7 hari ' + rp(cpp7) + ', batas ' + rp(lim) + ', budget ' + rp(b) + ' jadi ' + rp(baru), method: 'POST', url: upd('daily_budget=' + baru), ctx } });
      if (a3.p >= DUP_MIN_PURCH && !acc.dupeAd) kandidat.push({ c, t, rasio: cpp3 / lim });
    } else {
      ctx.tahan.push(label + ' (CPP 3 hari ' + (cpp3 ? rp(cpp3) : '-') + ', batas ' + rp(lim) + ')');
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
      if (!c || isAff(c.name) || isAff(r.campaign_name || '')) continue;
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
      const nama = w.r.ad_name + ' V2 ' + tanggal;
      const ro = encodeURIComponent(JSON.stringify({ rename_suffix: ' V2 ' + tanggal }));
      aksi.push({ json: { aksi: 'dupe_ad', nama: acc.name + ' / ' + w.r.ad_name + ' (dari ' + w.c.name + ')', info: '3 hari ' + w.pu + ' purchase, CPP ' + rp(w.cpp) + ', batas ' + rp(w.lim), method: 'POST', url: gv + w.c.id + '/copies?deep_copy=false&status_option=PAUSED&rename_options=' + ro, src: { adsetId: w.r.adset_id, adId: w.r.ad_id, namaBaru: nama, cbo: !!Number(w.c.daily_budget) }, ctx } });
    }
  }
});

if (ctx.galat.length && !aksi.length) return [noop()];
if (!aksi.length) return [noop()];
if (DRY_RUN) { ctx.rencana = aksi.map((a) => a.json.aksi + ': ' + a.json.nama + ' (' + a.json.info + ')'); return [noop()]; }
return aksi;
