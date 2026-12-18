// Putusan optimizer: aturan tetap (bukan LLM). Hasil: daftar aksi + ringkasan.
const DRY_RUN = false;            // true = hanya lapor rencana, tidak mengubah apa pun
const GRAPH_VERSION = 'v24.0';
const OWNER_CHAT_ID = '198044928';
const LIMIT = { SD: 63200, SMP: 79200 };  // CPP maks = 80% harga jual
const MIN_SPEND_X = 2;     // dinilai setelah spend 3 hari >= 2x batas CPP
const PAUSE_X = 1.5;       // pause bila CPP 3 hari > 1,5x batas (atau 0 purchase)
const SCALE_STEP = 1.25;   // naik 25% (kisaran izin 20-30%)
const DUP_BUDGET = 150000; // budget harian salinan pemenang
const DUP_MIN_PURCH = 3;
const DUP_COOLDOWN_DAYS = 6;

const [daftar, i3, i7] = $input.all().map((i) => i.json);
const gv = 'https://graph.facebook.com/' + GRAPH_VERSION + '/';
const tanggal = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
const ctx = { chatId: OWNER_CHAT_ID, tanggal, tahan: [], abaikan: [], galat: [], dry: DRY_RUN };
const noop = () => ({ json: { aksi: 'noop', method: 'GET', url: gv + 'me?fields=id', ctx } });

for (const [n, b] of [['daftar', daftar], ['insight 3 hari', i3], ['insight 7 hari', i7]]) {
  if (!b || b.error) ctx.galat.push(n + ': ' + ((b && b.error && b.error.message) || 'tidak ada respons'));
}
if (ctx.galat.length) return [noop()];

const PURCH = ['omni_purchase', 'purchase', 'offsite_conversion.fb_pixel_purchase'];
const purchases = (r) => {
  const a = r.actions || [];
  for (const t of PURCH) { const x = a.find((y) => y.action_type === t); if (x) return Number(x.value) || 0; }
  return 0;
};
const mapIns = (b) => { const m = {}; (b.data || []).forEach((r) => { m[r.campaign_id] = { spend: Number(r.spend) || 0, p: purchases(r) }; }); return m; };
const m3 = mapIns(i3), m7 = mapIns(i7);
const tier = (n) => {
  if (/(^|[^a-z0-9])aff([^a-z0-9]|$)/i.test(n)) return 'AFF';
  if (/(^|[^a-z0-9])smp([^a-z0-9]|$)/i.test(n)) return 'SMP';
  if (/(^|[^a-z0-9])sd([^a-z0-9]|$)/i.test(n)) return 'SD';
  return null;
};
const rp = (n) => 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const aksi = [];
const kandidat = [];
for (const c of daftar.data || []) {
  const t = tier(c.name);
  const off = /#off/i.test(c.name);
  const aktif = c.effective_status === 'ACTIVE';
  if (!t || t === 'AFF') { if (aktif) ctx.abaikan.push(c.name); continue; }
  const lim = LIMIT[t];
  const a3 = m3[c.id] || { spend: 0, p: 0 };
  const a7 = m7[c.id] || { spend: 0, p: 0 };
  const cpp3 = a3.p ? a3.spend / a3.p : null;
  const cpp7 = a7.p ? a7.spend / a7.p : null;
  const upd = (extra) => gv + c.id + '?' + extra;

  if (!aktif) {
    // Sudah dipause tapi belum bernama #OFF dan terbukti jelek: beri #OFF agar tidak diaktifkan lagi jam 00.
    if (c.effective_status === 'PAUSED' && !off && a7.spend > 0 && (a7.p === 0 || cpp7 > lim)) {
      aksi.push({ json: { aksi: 'rename_off', nama: c.name, info: '7 hari ' + rp(a7.spend) + ', ' + a7.p + ' purchase', method: 'POST', url: upd('name=' + encodeURIComponent(c.name + ' #OFF')), ctx } });
    }
    continue;
  }
  if (off) continue;
  if (a3.spend < MIN_SPEND_X * lim) { ctx.tahan.push(c.name + ' (spend 3 hari ' + rp(a3.spend) + ', belum cukup data)'); continue; }
  if (a3.p === 0 || cpp3 > lim * PAUSE_X) {
    aksi.push({ json: { aksi: 'pause_off', nama: c.name, info: '3 hari ' + rp(a3.spend) + ', ' + a3.p + ' purchase' + (cpp3 ? ', CPP ' + rp(cpp3) : '') + ', batas ' + rp(lim), method: 'POST', url: upd('status=PAUSED&name=' + encodeURIComponent(c.name + ' #OFF')), ctx } });
  } else if (cpp3 <= lim && cpp7 !== null && cpp7 <= lim && a3.p >= 2) {
    const b = Number(c.daily_budget);
    if (!b) { ctx.tahan.push(c.name + ' (lolos, tapi budget ada di ad set)'); continue; }
    const baru = Math.round((b * SCALE_STEP) / 1000) * 1000;
    aksi.push({ json: { aksi: 'scale', nama: c.name, info: 'CPP 3 hari ' + rp(cpp3) + ', 7 hari ' + rp(cpp7) + ', batas ' + rp(lim) + ', budget ' + rp(b) + ' jadi ' + rp(baru), method: 'POST', url: upd('daily_budget=' + baru), ctx } });
    if (a3.p >= DUP_MIN_PURCH) kandidat.push({ c, t, rasio: cpp3 / lim });
  } else {
    ctx.tahan.push(c.name + ' (CPP 3 hari ' + (cpp3 ? rp(cpp3) : '-') + ', batas ' + rp(lim) + ')');
  }
}

// Duplikat satu pemenang terbaik per jalan, bila tier itu belum punya salinan baru.
kandidat.sort((x, y) => x.rasio - y.rasio);
const baruAda = (t) => (daftar.data || []).some((c) => tier(c.name) === t && Date.now() - new Date(c.created_time).getTime() < DUP_COOLDOWN_DAYS * 86400000);
const best = kandidat.find((k) => !baruAda(k.t));
if (best) {
  const ro = encodeURIComponent(JSON.stringify({ rename_suffix: ' V2 ' + tanggal }));
  aksi.push({ json: { aksi: 'dupe', nama: best.c.name, tier: best.t, info: 'CPP/batas ' + best.rasio.toFixed(2), method: 'POST', url: gv + best.c.id + '/copies?deep_copy=true&status_option=PAUSED&rename_options=' + ro, ctx } });
}

if (!aksi.length) return [noop()];
if (DRY_RUN) { ctx.rencana = aksi.map((a) => a.json.aksi + ': ' + a.json.nama + ' (' + a.json.info + ')'); return [noop()]; }
return aksi;
