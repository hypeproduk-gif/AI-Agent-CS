// Gabungkan hasil Meta Insights menjadi satu pesan per periode.
const reqs = $('Susun Permintaan').all().map((i) => i.json);
const resps = $input.all().map((i) => i.json);
const PURCHASE_TYPES = ['omni_purchase', 'purchase', 'offsite_conversion.fb_pixel_purchase'];
const rp = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const purchases = (actions) => {
  if (!actions) return 0;
  for (const t of PURCHASE_TYPES) {
    const a = actions.find((x) => x.action_type === t);
    if (a) return Number(a.value) || 0;
  }
  return 0;
};
const summarize = (rows) => {
  const s = { spend: 0, clicks: 0, pur: 0, imp: 0 };
  for (const r of rows) {
    s.spend += Number(r.spend) || 0;
    s.clicks += Number(r.inline_link_clicks || r.clicks) || 0;
    s.imp += Number(r.impressions) || 0;
    s.pur += purchases(r.actions);
  }
  return s;
};
const top = (rows, n, isAff) =>
  rows.slice().sort((a, b) => Number(b.spend) - Number(a.spend)).slice(0, n).map((r) => {
    const sp = Number(r.spend) || 0;
    if (isAff) {
      const c = Number(r.inline_link_clicks || r.clicks) || 0;
      return '  - ' + r.campaign_name + ': ' + rp(sp) + ', ' + c + ' klik' + (c ? ', CPC ' + rp(sp / c) : '');
    }
    const p = purchases(r.actions);
    return '  - ' + r.campaign_name + ': ' + rp(sp) + ', ' + p + ' purchase' + (p ? ', CPP ' + rp(sp / p) : '');
  });
const block = (label, rows, isAff) => {
  if (!rows.length) return label + '\n  Tidak ada data / tidak ada pengeluaran.';
  const s = summarize(rows);
  const head = isAff
    ? 'Spend ' + rp(s.spend) + ' | Klik ' + s.clicks + (s.clicks ? ' | CPC ' + rp(s.spend / s.clicks) : '')
    : 'Spend ' + rp(s.spend) + ' | Purchase ' + s.pur + (s.pur ? ' | CPP ' + rp(s.spend / s.pur) : ' | CPP -');
  return [label, '  ' + head].concat(top(rows, 3, isAff)).join('\n');
};

const groups = {};
reqs.forEach((rq, i) => {
  const key = rq.days;
  (groups[key] = groups[key] || { rq, parts: [] });
  const body = resps[i] || {};
  const acc = rq.acc;
  if (body.error) {
    groups[key].parts.push('PERINGATAN ' + acc.name + ': gagal ambil data (' + (body.error.message || 'error') + ')');
    return;
  }
  const rows = body.data || [];
  if (acc.affPrefix) {
    // Campaign affiliate: nama diawali "AFF" lalu spasi/-/_/: (mis. "AFF SEMBAKO", "AFF-sembako").
    const isAff = (r) => /^aff[\s\-_:.]/i.test(String(r.campaign_name).trim());
    const aff = rows.filter(isAff);
    const own = rows.filter((r) => !isAff(r));
    groups[key].parts.push(block(acc.name + ' - ' + acc.segment, own, false));
    groups[key].parts.push(block(acc.name + ' - Shopee Affiliate (AFF)', aff, true));
  } else {
    groups[key].parts.push(block(acc.name + ' - ' + acc.segment, rows, false));
  }
});

return Object.keys(groups).map((k) => {
  const g = groups[k];
  const title = g.rq.days === 1
    ? 'LAPORAN HARIAN ' + g.rq.until
    : 'LAPORAN ' + g.rq.days + ' HARI ' + g.rq.since + ' s/d ' + g.rq.until;
  let text = title + '\n\n' + g.parts.join('\n\n');
  if (text.length > 3900) text = text.slice(0, 3900) + '\n...(dipotong)';
  return { json: { chatId: g.rq.chatId, text, silent: g.rq.silent } };
});
