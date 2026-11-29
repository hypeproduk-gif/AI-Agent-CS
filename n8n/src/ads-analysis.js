// Analisa otomatis Meta Ads (harian 08:00 WIB) → Telegram.
// Data: Graph API /act_{id}/insights level ad, 7 hari terakhir per hari (time_increment=1).
// Hasil: ringkasan akun, aksi per iklan (MATIKAN / SCALE / FATIGUE / CREATIVE LEMAH / PANTAU),
// closing riil dari aics_orders (lewat ref → lp_attribution.utm_content/utm_campaign), lalu Claude
// menulis 3–5 rekomendasi prioritas. Token: credential "Meta CAPI" (butuh izin ads_read).

// Akun aktif. Hapus yang tidak dipakai.
const AD_ACCOUNTS = [
  { id: '1352437720385356', name: 'midha 2' },
  { id: '489926849154617', name: '489926849154617' },
  { id: '918717105876251', name: 'PARENTING' },
  { id: '195373243319242', name: 'Kartika 01' },
  { id: '1943338766018482', name: 'SKINCARE' },
  { id: '349544474374586', name: 'c cantik berseri' },
  { id: '670585581856219', name: 'b cantik berseri' },
  { id: '4267319736888402', name: 'Ghina 3' },
  { id: '2124529904624650', name: 'Ghina 2' },
];

// Ambang keputusan (Rupiah). Sesuaikan dengan margin produk.
const ADS_RULES = {
  targetCpa: 60000, // biaya per closing yang masih untung
  killSpend: 1.5, // spend ≥ 1,5× target CPA tanpa closing → matikan
  minRoas: 2, // ROAS minimal untuk scale
  minCtr: 0.8, // % CTR link; di bawah ini = creative lemah
  maxFrequency: 3, // frekuensi 7 hari; di atas ini + CTR turun = fatigue
  ctrDrop: 0.3, // CTR kemarin turun ≥30% dari rata-rata 6 hari sebelumnya
  minSpendToJudge: 20000, // iklan di bawah ini belum dinilai
};

const INSIGHT_FIELDS = [
  'account_id', 'campaign_id', 'campaign_name', 'adset_id', 'adset_name', 'ad_id', 'ad_name',
  'spend', 'impressions', 'reach', 'frequency', 'inline_link_clicks', 'actions', 'action_values', 'date_start',
].join(',');

// Satu item per akun → node HTTP "Meta Insights" dijalankan per item.
function insightRequests() {
  return AD_ACCOUNTS.map((a) => ({
    account: a,
    path: `act_${a.id}/insights`,
    query: { level: 'ad', date_preset: 'last_7d', time_increment: 1, fields: INSIGHT_FIELDS, limit: 500 },
  }));
}

const RESULT_ACTIONS = {
  purchase: ['offsite_conversion.fb_pixel_purchase', 'purchase', 'omni_purchase'],
  chat: ['onsite_conversion.messaging_conversation_started_7d'],
  lead: ['lead', 'offsite_conversion.fb_pixel_lead'],
};

function actionValue(list, types) {
  const found = (list || []).filter((a) => types.includes(a.action_type));
  // Ambil satu tipe saja (tipe pertama yang ada) supaya purchase tidak terhitung dobel.
  for (const t of types) {
    const a = found.find((x) => x.action_type === t);
    if (a) return Number(a.value || 0);
  }
  return 0;
}

const num = (v) => Number(v || 0);
const rp = (n) => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');
const pct1 = (n) => (Math.round(n * 10) / 10).toString().replace('.', ',') + '%';

// Closing riil dari sistem CS: order.ref → atribusi LP → utm_content (ad id/nama) / utm_campaign.
function realClosings(orders = [], attribution = [], sinceKey) {
  const byRef = {};
  attribution.forEach((a) => { if (a && a.ref) byRef[a.ref] = a; });
  const out = {};
  orders.filter((o) => o.ref && o.status !== 'canceled' && (!sinceKey || dayKey(o.created_at) >= sinceKey)).forEach((o) => {
    const a = byRef[o.ref];
    if (!a) return;
    for (const key of [a.utm_content, a.utm_campaign].filter(Boolean)) {
      const k = String(key).toLowerCase();
      out[k] = out[k] || { count: 0, revenue: 0 };
      out[k].count += 1;
      out[k].revenue += num(o.total);
    }
  });
  return out;
}

function analyzeAds(rows = [], { orders = [], attribution = [] } = {}, now = new Date(), rules = ADS_RULES) {
  const yesterday = dayKey(new Date(now.getTime() - 86400000).toISOString());
  const days = rows.map((r) => r.date_start).filter(Boolean).sort();
  const since = days[0] || yesterday;
  const closings = realClosings(orders, attribution, since);

  const ads = {};
  for (const r of rows) {
    if (!r || !r.ad_id) continue;
    const a = ads[r.ad_id] = ads[r.ad_id] || {
      id: r.ad_id, name: r.ad_name, campaign: r.campaign_name, campaignId: r.campaign_id, adset: r.adset_name,
      account: r.account_id, spend: 0, impressions: 0, clicks: 0, purchases: 0, revenue: 0, chats: 0, leads: 0,
      freqMax: 0, y: { spend: 0, impressions: 0, clicks: 0 }, prev: { impressions: 0, clicks: 0 },
    };
    const spend = num(r.spend); const imp = num(r.impressions); const clk = num(r.inline_link_clicks);
    a.spend += spend; a.impressions += imp; a.clicks += clk;
    a.purchases += actionValue(r.actions, RESULT_ACTIONS.purchase);
    a.revenue += actionValue(r.action_values, RESULT_ACTIONS.purchase);
    a.chats += actionValue(r.actions, RESULT_ACTIONS.chat);
    a.leads += actionValue(r.actions, RESULT_ACTIONS.lead);
    a.freqMax = Math.max(a.freqMax, num(r.frequency));
    if (r.date_start === yesterday) { a.y.spend += spend; a.y.impressions += imp; a.y.clicks += clk; } else { a.prev.impressions += imp; a.prev.clicks += clk; }
  }

  const list = Object.values(ads).map((a) => {
    const real = closings[String(a.id).toLowerCase()] || closings[String(a.name || '').toLowerCase()] || null;
    const results = Math.max(a.purchases, real ? real.count : 0);
    const revenue = Math.max(a.revenue, real ? real.revenue : 0);
    const ctr = a.impressions ? (a.clicks / a.impressions) * 100 : 0;
    const ctrY = a.y.impressions ? (a.y.clicks / a.y.impressions) * 100 : 0;
    const ctrPrev = a.prev.impressions ? (a.prev.clicks / a.prev.impressions) * 100 : 0;
    const m = {
      ...a, results, revenue, realClosing: real ? real.count : 0, ctr, ctrY, ctrPrev,
      cpm: a.impressions ? (a.spend / a.impressions) * 1000 : 0,
      cpc: a.clicks ? a.spend / a.clicks : 0,
      cpa: results ? a.spend / results : 0,
      costPerChat: a.chats ? a.spend / a.chats : 0,
      roas: a.spend ? revenue / a.spend : 0,
    };
    m.action = decide(m, rules);
    return m;
  }).sort((x, y) => y.spend - x.spend);

  const total = list.reduce((s, a) => ({
    spend: s.spend + a.spend, impressions: s.impressions + a.impressions, clicks: s.clicks + a.clicks,
    results: s.results + a.results, revenue: s.revenue + a.revenue, chats: s.chats + a.chats, ySpend: s.ySpend + a.y.spend,
  }), { spend: 0, impressions: 0, clicks: 0, results: 0, revenue: 0, chats: 0, ySpend: 0 });
  total.ctr = total.impressions ? (total.clicks / total.impressions) * 100 : 0;
  total.cpa = total.results ? total.spend / total.results : 0;
  total.roas = total.spend ? total.revenue / total.spend : 0;

  return { since, until: yesterday, total, ads: list };
}

function decide(a, r) {
  if (a.spend < r.minSpendToJudge) return { code: 'BARU', label: '⚪ Belum cukup data' };
  if (!a.results && a.spend >= r.targetCpa * r.killSpend) return { code: 'KILL', label: '🔴 MATIKAN', why: `spend ${rp(a.spend)} tanpa closing` };
  if (a.results && a.cpa > r.targetCpa * r.killSpend) return { code: 'KILL', label: '🔴 MATIKAN', why: `CPA ${rp(a.cpa)} jauh di atas target` };
  const dropped = a.ctrPrev && a.ctrY && a.ctrY < a.ctrPrev * (1 - r.ctrDrop);
  if (a.freqMax > r.maxFrequency && dropped) return { code: 'FATIGUE', label: '🟠 FATIGUE — ganti creative', why: `freq ${a.freqMax.toFixed(1)}, CTR ${pct1(a.ctrPrev)}→${pct1(a.ctrY)}` };
  if (a.results && a.cpa <= r.targetCpa && (a.roas >= r.minRoas || !a.revenue)) return { code: 'SCALE', label: '🟢 SCALE +20%', why: `CPA ${rp(a.cpa)}${a.roas ? `, ROAS ${a.roas.toFixed(1)}` : ''}` };
  if (a.ctr < r.minCtr) return { code: 'WEAK', label: '🟡 CREATIVE LEMAH', why: `CTR ${pct1(a.ctr)}` };
  return { code: 'HOLD', label: '🔵 PANTAU' };
}

// Ringkas data untuk Claude (hemat token).
function adsAdviceRequest(analysis, model = 'claude-haiku-5-5') {
  const rows = analysis.ads.slice(0, 30).map((a) => [
    a.name, a.campaign, rp(a.spend), `CTR ${pct1(a.ctr)}`, `CPM ${rp(a.cpm)}`, `freq ${a.freqMax.toFixed(1)}`,
    `chat ${a.chats}`, `closing ${a.results}`, a.cpa ? `CPA ${rp(a.cpa)}` : 'CPA -', a.roas ? `ROAS ${a.roas.toFixed(1)}` : '', a.action.code,
  ].join(' | ')).join('\n');
  return {
    model,
    max_tokens: 900,
    system: 'Kamu media buyer Meta Ads senior untuk brand D2C Indonesia (jualan via WhatsApp, COD). ' +
      `Target CPA ${rp(ADS_RULES.targetCpa)}. Dari data 7 hari per iklan, tulis 3–5 rekomendasi PRIORITAS yang bisa langsung dieksekusi hari ini ` +
      '(sebut nama iklan/campaign, aksi spesifik, alasan berbasis angka). Sertakan 1 hipotesis kenapa creative pemenang menang dan ide creative lanjutan. ' +
      'Bahasa Indonesia, singkat, format bullet "• ", tanpa markdown tebal, tanpa pembuka/penutup.',
    messages: [{ role: 'user', content: `Periode ${analysis.since} s/d ${analysis.until}\nTotal spend ${rp(analysis.total.spend)}, closing ${analysis.total.results}, CPA ${rp(analysis.total.cpa)}, ROAS ${analysis.total.roas.toFixed(2)}\n\nnama | campaign | spend | CTR | CPM | freq | chat | closing | CPA | ROAS | aksi_sistem\n${rows}` }],
  };
}

function adsReportText(analysis, response, errors = []) {
  const t = analysis.total;
  const advice = ((response && response.content) || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim();
  const group = (code) => analysis.ads.filter((a) => a.action.code === code);
  const line = (a) => `• ${a.name} — ${rp(a.spend)}${a.action.why ? ` (${a.action.why})` : ''}`;
  const section = (title, code, max = 8) => {
    const g = group(code);
    return g.length ? ['', title, ...g.slice(0, max).map(line)] : [];
  };
  return [
    `📣 ANALISA META ADS — ${analysis.since} s/d ${analysis.until}`,
    '',
    `💸 Spend 7 hari: ${rp(t.spend)} (kemarin ${rp(t.ySpend)})`,
    `🖱️ CTR link: ${pct1(t.ctr)} • 💬 Chat: ${t.chats}`,
    `🛒 Closing: ${t.results} • CPA ${t.cpa ? rp(t.cpa) : '-'} • ROAS ${t.roas ? t.roas.toFixed(2) : '-'}`,
    ...section('🔴 MATIKAN', 'KILL'),
    ...section('🟢 SCALE', 'SCALE'),
    ...section('🟠 FATIGUE (ganti creative)', 'FATIGUE'),
    ...section('🟡 CREATIVE LEMAH', 'WEAK', 5),
    ...(advice ? ['', '🧠 REKOMENDASI AI', advice] : []),
    ...(errors.length ? ['', '⚠️ Gagal ambil data: ' + errors.join('; ')] : []),
    ...(!analysis.ads.length ? ['', 'Tidak ada iklan dengan delivery 7 hari terakhir.'] : []),
  ].join('\n').slice(0, 4000);
}

// ===== Eksekusi aksi: on/off iklan, naik/turun budget, naik/turun bid/cost cap =====
// mode 'approve' (default): tiap usulan dikirim ke Telegram dengan tombol "✅ Jalankan" (link webhook bertanda tangan).
// mode 'auto': aksi langsung dijalankan (tetap dalam batas di bawah), lalu dilaporkan ke Telegram.
// Mode & batas bisa ditimpa dari pengaturan admin: config.ads = { mode, scaleUp, ... }.
const ADS_CONTROL = {
  mode: 'approve',
  scaleUp: 0.2, // budget +20% untuk iklan pemenang
  scaleDown: 0.2, // budget −20% untuk fatigue / CPA mulai mahal
  capUp: 0.1, // bid/cost cap +10% untuk pemenang yang dibatasi cap
  capDown: 0.1, // cap −10% kalau CPA di atas target
  minBudget: 50000,
  maxBudget: 2000000, // batas atas budget harian per adset/campaign
  actionUrl: 'https://n8n.filodigital.my.id/webhook/aics-ads-action',
};
const CAP_STRATEGIES = ['LOWEST_COST_WITH_BID_CAP', 'COST_CAP', 'TARGET_COST'];

function adsControl(settings) {
  return { ...ADS_CONTROL, ...((settings && settings.ads) || {}) };
}

// Data budget & cap aktif per akun (budget dalam Rupiah karena offset IDR = 1).
function adsetRequestQuery() {
  return {
    fields: 'id,name,status,daily_budget,bid_amount,bid_strategy,campaign{id,name,daily_budget,bid_strategy}',
    effective_status: JSON.stringify(['ACTIVE']),
    limit: 500,
  };
}

function proposeActions(analysis, adsets = [], ctl = ADS_CONTROL, rules = ADS_RULES) {
  const byName = {};
  adsets.forEach((s) => { if (s && s.id) byName[s.name] = s; });
  const out = {};
  const add = (a) => {
    const prev = out[a.id];
    if (!prev || a.type === 'pause') out[a.id] = a; // satu perubahan per objek per hari, pause menang
  };
  const budgetTarget = (s) => {
    if (!s) return null;
    if (num(s.daily_budget)) return { id: s.id, name: 'adset ' + s.name, budget: num(s.daily_budget) };
    if (s.campaign && num(s.campaign.daily_budget)) return { id: s.campaign.id, name: 'campaign ' + s.campaign.name, budget: num(s.campaign.daily_budget) };
    return null;
  };
  const clamp = (v) => Math.round(Math.min(ctl.maxBudget, Math.max(ctl.minBudget, v)) / 1000) * 1000;
  const hasCap = (s) => s && num(s.bid_amount) && CAP_STRATEGIES.includes(s.bid_strategy);

  for (const ad of analysis.ads) {
    const s = byName[ad.adset];
    const code = ad.action.code;
    const expensive = ad.results && ad.cpa > rules.targetCpa && code !== 'KILL';
    if (code === 'KILL') {
      add({ type: 'pause', id: ad.id, value: 'PAUSED', title: `⏸️ Matikan iklan "${ad.name}"`, why: ad.action.why });
    } else if (code === 'SCALE') {
      if (hasCap(s)) {
        add({ type: 'cap', id: s.id, value: Math.round(num(s.bid_amount) * (1 + ctl.capUp)), title: `⬆️ Naikkan cap adset ${s.name}: ${rp(s.bid_amount)} → ${rp(num(s.bid_amount) * (1 + ctl.capUp))}`, why: ad.action.why });
      }
      const t = budgetTarget(s);
      if (t && t.budget < ctl.maxBudget) add({ type: 'budget', id: t.id, value: clamp(t.budget * (1 + ctl.scaleUp)), title: `⬆️ Naikkan budget ${t.name}: ${rp(t.budget)} → ${rp(clamp(t.budget * (1 + ctl.scaleUp)))}`, why: ad.action.why });
    } else if (code === 'FATIGUE' || expensive) {
      const why = ad.action.why || `CPA ${rp(ad.cpa)} > target ${rp(rules.targetCpa)}`;
      if (expensive && hasCap(s)) {
        add({ type: 'cap', id: s.id, value: Math.round(num(s.bid_amount) * (1 - ctl.capDown)), title: `⬇️ Turunkan cap adset ${s.name}: ${rp(s.bid_amount)} → ${rp(num(s.bid_amount) * (1 - ctl.capDown))}`, why });
      } else {
        const t = budgetTarget(s);
        if (t && t.budget > ctl.minBudget) add({ type: 'budget', id: t.id, value: clamp(t.budget * (1 - ctl.scaleDown)), title: `⬇️ Turunkan budget ${t.name}: ${rp(t.budget)} → ${rp(clamp(t.budget * (1 - ctl.scaleDown)))}`, why });
      }
    }
  }
  return Object.values(out);
}

function actionToken(a, secret) {
  return sha256([secret, a.type, a.id, a.value, a.day].join('|')).slice(0, 32);
}

function signActions(actions, secret, now = new Date(), ctl = ADS_CONTROL) {
  const day = dayKey(now.toISOString());
  return actions.map((a) => {
    const s = { ...a, day };
    const q = `type=${s.type}&id=${s.id}&value=${encodeURIComponent(s.value)}&day=${day}&t=${actionToken(s, secret)}`;
    return { ...s, url: `${ctl.actionUrl}?${q}` };
  });
}

// Validasi klik tombol: tanda tangan cocok & link maksimal 2 hari.
function verifyAction(q = {}, secret, now = new Date()) {
  if (!secret) return { ok: false, error: 'Secret belum diset (admin_password / ads_secret di tabel settings)' };
  const a = { type: q.type, id: String(q.id || '').replace(/\D/g, ''), value: q.value, day: q.day };
  if (!['pause', 'activate', 'budget', 'cap'].includes(a.type) || !a.id) return { ok: false, error: 'Aksi tidak dikenal' };
  if (q.t !== actionToken(a, secret)) return { ok: false, error: 'Link tidak valid' };
  const age = (Date.parse(dayKey(now.toISOString())) - Date.parse(a.day)) / 86400000;
  if (!(age >= 0 && age <= 1)) return { ok: false, error: 'Link sudah kedaluwarsa, tunggu rekomendasi berikutnya' };
  return { ok: true, action: a, request: actionRequest(a) };
}

function actionRequest(a) {
  if (a.type === 'pause') return { id: a.id, body: { status: 'PAUSED' } };
  if (a.type === 'activate') return { id: a.id, body: { status: 'ACTIVE' } };
  if (a.type === 'budget') return { id: a.id, body: { daily_budget: Math.round(num(a.value)) } };
  return { id: a.id, body: { bid_amount: Math.round(num(a.value)) } };
}

function actionResultText(a, res) {
  const ok = res && (res.success === true || res.id);
  const err = res && res.error ? res.error.error_user_msg || res.error.message : '';
  return `${ok ? '✅ BERHASIL' : '❌ GAGAL'}: ${a.title || `${a.type} ${a.id} → ${a.value}`}${err ? '\n' + err : ''}`;
}
