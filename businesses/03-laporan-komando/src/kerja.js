// Laporan kerja agen dari Activity Log Meta (/kerja3, /kerja7, /kerja N). Menangkap semua perubahan oleh manusia/agen, bukan sistem Meta.
{
  const rqs = $('Susun Permintaan').all().map((i) => i.json);
  if (rqs.length && rqs[0].kind === 'kerja') {
    const resps = $input.all().map((i) => i.json);
    const rp = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');
    const jam = (t) => { const d = new Date(typeof t === 'number' || /^\d+$/.test(String(t)) ? Number(t) * 1000 : t); return new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(d).replace(',', ''); };
    const num = (v) => (v === null || v === undefined || v === '' ? NaN : Number(v));
    const parts = [];
    const total = {};
    rqs.forEach((rq, i) => {
      const rows = (resps[i] && resps[i].data) || [];
      const tipe = {};
      const grup = {};
      for (const r of rows) {
        if (String(r.actor_id) === '0') continue; // perubahan sistem Meta (review, delivery) tidak dihitung
        const et = String(r.event_type || '');
        let ex = {};
        try { ex = typeof r.extra_data === 'string' ? JSON.parse(r.extra_data) : (r.extra_data || {}); } catch (e) { ex = {}; }
        const nama = r.object_name || r.object_id;
        const isAff = /(^|[^a-z0-9])aff([^a-z0-9]|$)/i.test(String(nama));
        const oldV = ex.old_value; const newV = ex.new_value;
        let label = null; let detail = '';
        if (/run_status/.test(et)) {
          const ns = ex.run_status ? num(ex.run_status.new_value) : NaN;
          const t = String(newV || '');
          const offT = /paus|dijeda|nonaktif|tidak aktif|not active|inactive|\boff\b/i.test(t);
          const onT = /^(active|aktif)$/i.test(t.trim());
          if (offT) label = 'OFF'; else if (onT) label = 'ON'; else if (ns === 1) label = 'ON'; else if (ns === 2) label = 'OFF';
          else if (/peninjauan|review|proses|dihapus|hapus|deleted|pending|menunggu|ditolak|disapproved/i.test(t)) continue; // status sistem Meta, bukan keputusan agen
          else { label = 'STATUS LAIN'; detail = t + (isNaN(ns) ? '' : ' (kode ' + ns + ')'); }
          if (r.object_type === 'AD') label += ' (ad)';
        } else if (/budget/.test(et)) {
          const a = num(oldV); const b = num(newV);
          if (isNaN(a) || isNaN(b) || a === b) continue;
          label = b > a ? 'NAIK BUDGET' : 'TURUN BUDGET';
          detail = rp(a) + ' -> ' + rp(b) + ' (' + (b > a ? '+' : '') + Math.round((b / a - 1) * 100) + '%)';
        } else if (/bid/.test(et)) {
          const a = num(oldV); const b = num(newV);
          if (String(oldV) === String(newV)) continue;
          if (!isNaN(a) && !isNaN(b) && a !== b) { label = b > a ? 'NAIK BID' : 'TURUN BID'; detail = rp(a) + ' -> ' + rp(b); }
          else if (oldV !== null && oldV !== undefined && oldV !== '') { label = 'UBAH BID'; detail = String(oldV) + ' -> ' + String(newV || ''); }
          else continue; // set awal saat objek dibuat, bukan perubahan
        } else if (/^create_(campaign_group|campaign|ad_set|adset|ad)$/.test(et)) {
          label = /copy/i.test(String(nama)) ? 'DUPLIKAT' : 'BARU ' + et.replace('create_', '').replace('campaign_group', 'campaign').replace('adset', 'ad set').replace('_', ' ');
        } else continue;
        if (isAff && /^(ON|OFF)/.test(label)) continue; // AFF diatur aturan tengah malam pemilik, bukan agen
        tipe[label] = (tipe[label] || 0) + 1;
        total[label] = (total[label] || 0) + 1;
        (grup[label] = grup[label] || []).push(nama + (detail ? ' [' + detail + ']' : ''));
      }
      const ringkas = Object.keys(tipe).map((k) => k + ' ' + tipe[k]).join(', ') || 'tidak ada perubahan';
      const urut = ['OFF', 'ON', 'NAIK BUDGET', 'TURUN BUDGET', 'NAIK BID', 'TURUN BID', 'UBAH BID', 'DUPLIKAT'];
      const keys = Object.keys(grup).sort((x, y) => { const ix = urut.indexOf(x.replace(' (ad)', '')); const iy = urut.indexOf(y.replace(' (ad)', '')); return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy); });
      const isi = keys.map((k) => {
        const uniq = grup[k].filter((x, i, arr) => arr.indexOf(x) === i);
        if (/^BARU ad$/.test(k)) return '- ' + k + ': ' + uniq.length + ' (tidak dirinci)';
        return '- ' + k + ' ' + uniq.length + ': ' + uniq.slice(0, 10).join(', ') + (uniq.length > 10 ? ', +' + (uniq.length - 10) + ' lagi' : '');
      });
      parts.push(rq.acc.name + ' (' + rq.acc.segment + ')' + (isi.length ? '\n' + isi.join('\n') : '\n- tidak ada perubahan'));
    });
    const first = rqs[0];
    const tgl = (u) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date(u * 1000));
    let text = 'KERJA AGEN ' + first.days + ' HARI (' + tgl(first.since) + ' s/d ' + tgl(first.until) + ')\n\n' + parts.join('\n\n');
    if (text.length > 3900) text = text.slice(0, 3900) + '\n...(dipotong)';
    return [{ json: { chatId: first.chatId, text, silent: false } }];
  }
}
