#!/usr/bin/env node
// Autopost video ke Instagram (Reels) + Facebook Page dari terminal.
// Jalankan:  node social/autopost.js
// Config di social/.env  (META_PAGE_TOKEN, FB_PAGE_ID, IG_USER_ID)
const fs = require('fs');
const path = require('path');
const readline = require('readline/promises');

// ---------- config ----------
const ENV = path.join(__dirname, '.env');
if (fs.existsSync(ENV)) for (const l of fs.readFileSync(ENV, 'utf8').split('\n')) {
  const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}
const V = process.env.GRAPH_VERSION || 'v21.0';
const API = `https://graph.facebook.com/${V}`;
const { META_PAGE_TOKEN: TOKEN, FB_PAGE_ID: PAGE, IG_USER_ID: IG } = process.env;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const c = { g: (s) => `\x1b[32m${s}\x1b[0m`, r: (s) => `\x1b[31m${s}\x1b[0m`, y: (s) => `\x1b[33m${s}\x1b[0m`, b: (s) => `\x1b[1m${s}\x1b[0m` };

async function graph(method, endpoint, params = {}) {
  const body = new URLSearchParams({ ...params, access_token: TOKEN });
  const url = method === 'GET' ? `${API}/${endpoint}?${body}` : `${API}/${endpoint}`;
  const json = await (await fetch(url, method === 'GET' ? {} : { method, body })).json();
  if (json.error) throw new Error(`${endpoint}: ${json.error.error_user_msg || json.error.message}`);
  return json;
}
async function rupload(url, buf) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `OAuth ${TOKEN}`, offset: '0', file_size: String(buf.length) },
    body: buf,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error || json.success === false) throw new Error(`upload gagal: ${JSON.stringify(json)}`);
  return json;
}

// ---------- Instagram Reels ----------
async function postIG({ file, url, caption, cover }) {
  const lim = (await graph('GET', `${IG}/content_publishing_limit`, { fields: 'quota_usage,config' })).data?.[0];
  if (lim) console.log(`  kuota IG 24 jam: ${lim.quota_usage}/${lim.config.quota_total}`);
  const p = { media_type: 'REELS', caption, share_to_feed: 'true', ...(cover ? { cover_url: cover } : {}) };
  let id;
  if (file) {
    const ct = await graph('POST', `${IG}/media`, { ...p, upload_type: 'resumable' });
    id = ct.id;
    console.log('  upload video ke IG...');
    await rupload(ct.uri || `https://rupload.facebook.com/ig-api-upload/${V}/${id}`, fs.readFileSync(file));
  } else id = (await graph('POST', `${IG}/media`, { ...p, video_url: url })).id;

  process.stdout.write('  IG memproses video');
  for (let i = 0; i < 120; i++) {
    const { status_code, status } = await graph('GET', id, { fields: 'status_code,status' });
    if (status_code === 'FINISHED') break;
    if (status_code === 'ERROR' || status_code === 'EXPIRED') throw new Error(`IG: ${status}`);
    process.stdout.write('.');
    await sleep(5000);
  }
  console.log();
  return (await graph('POST', `${IG}/media_publish`, { creation_id: id })).id;
}

// ---------- Facebook Page ----------
async function postFB({ file, url, caption, asReel, when }) {
  const sched = when ? { scheduled_publish_time: String(Math.floor(when.getTime() / 1000)) } : {};
  if (asReel) {
    const st = await graph('POST', `${PAGE}/video_reels`, { upload_phase: 'start' });
    console.log('  upload video ke FB...');
    if (file) await rupload(st.upload_url, fs.readFileSync(file));
    else {
      const r = await fetch(st.upload_url, { method: 'POST', headers: { Authorization: `OAuth ${TOKEN}`, file_url: url } });
      if (!r.ok) throw new Error(`upload gagal: ${await r.text()}`);
    }
    await graph('POST', `${PAGE}/video_reels`, {
      upload_phase: 'finish', video_id: st.video_id, description: caption,
      video_state: when ? 'SCHEDULED' : 'PUBLISHED', ...sched,
    });
    return st.video_id;
  }
  const extra = when ? { published: 'false', ...sched } : {};
  if (url) return (await graph('POST', `${PAGE}/videos`, { file_url: url, description: caption, ...extra })).id;
  const fd = new FormData();
  for (const [k, v] of Object.entries({ description: caption, access_token: TOKEN, ...extra })) fd.append(k, v);
  fd.append('source', new Blob([fs.readFileSync(file)]), path.basename(file));
  console.log('  upload video ke FB...');
  const json = await (await fetch(`https://graph-video.facebook.com/${V}/${PAGE}/videos`, { method: 'POST', body: fd })).json();
  if (json.error) throw new Error(json.error.message);
  return json.id;
}

// ---------- input ----------
async function multiline(rl, label) {
  console.log(`${c.b(label)} ${c.y('(boleh beberapa baris, ketik . di baris baru untuk selesai)')}`);
  const lines = [];
  for (;;) { const l = await rl.question(''); if (l.trim() === '.') break; lines.push(l); }
  return lines.join('\n').trim();
}
function parseWhen(s) {
  s = s.trim();
  if (!s || s === 'sekarang') return null;
  // format: 2026-12-01 19:00  (WIB)
  const m = s.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}):(\d{2})$/);
  if (!m) throw new Error('format jadwal: YYYY-MM-DD HH:MM');
  const d = new Date(`${m[1]}T${m[2].padStart(2, '0')}:${m[3]}:00+07:00`);
  if (d <= new Date()) throw new Error('jadwal sudah lewat');
  return d;
}

(async () => {
  if (!TOKEN || !PAGE || !IG) {
    console.log(c.r('Config belum ada.') + ' Salin social/.env.example jadi social/.env lalu isi token-nya.');
    process.exit(1);
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log(c.b('\n=== Autopost IG + FB ===\n'));

  let src = (await rl.question(`${c.b('Video')} (path file atau link .mp4): `)).trim().replace(/^["']|["']$/g, '');
  const isUrl = /^https?:\/\//.test(src);
  if (!isUrl && !fs.existsSync(src)) { console.log(c.r('File tidak ditemukan: ' + src)); process.exit(1); }
  const media = isUrl ? { url: src } : { file: src };

  const tgt = ((await rl.question(`${c.b('Posting ke')} [1] IG+FB  [2] IG saja  [3] FB saja (default 1): `)).trim() || '1');
  const doIG = tgt !== '3', doFB = tgt !== '2';

  const capIG = doIG ? await multiline(rl, 'Caption IG') : '';
  let capFB = '';
  if (doFB) {
    capFB = await multiline(rl, 'Caption FB (kosongkan = sama dengan IG)');
    if (!capFB) capFB = capIG;
  }
  const asReel = doFB && (((await rl.question(`${c.b('FB sebagai')} [1] Reel  [2] Video biasa (default 1): `)).trim() || '1') === '1');
  const cover = doIG ? (await rl.question(`${c.b('Cover IG')} (link gambar, enter = lewati): `)).trim() : '';

  let when;
  for (;;) {
    try { when = parseWhen(await rl.question(`${c.b('Jadwal')} WIB (YYYY-MM-DD HH:MM, enter = sekarang): `)); break; }
    catch (e) { console.log(c.r(e.message)); }
  }

  console.log(`\n${c.b('Ringkasan')}\n  video : ${src}\n  ke    : ${[doIG && 'IG Reels', doFB && (asReel ? 'FB Reel' : 'FB Video')].filter(Boolean).join(' + ')}\n  jadwal: ${when ? when.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB' : 'sekarang'}`);
  if (((await rl.question('Lanjut? (y/n): ')).trim().toLowerCase()) !== 'y') process.exit(0);
  rl.close();

  let ok = true;
  if (doFB) {
    try { const id = await postFB({ ...media, caption: capFB, asReel, when }); console.log(c.g(`✔ FB ${when ? 'terjadwal' : 'tayang'} (id ${id})`)); }
    catch (e) { ok = false; console.log(c.r(`✘ FB: ${e.message}`)); }
  }
  if (doIG) {
    if (when) {
      // IG API tidak punya fitur jadwal, jadi script menunggu sampai jamnya.
      console.log(c.y(`⏳ IG akan diposting ${when.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB. Biarkan terminal ini tetap terbuka.`));
      while (Date.now() < when.getTime()) await sleep(Math.min(30000, when.getTime() - Date.now()));
    }
    try { const id = await postIG({ ...media, caption: capIG, cover }); console.log(c.g(`✔ IG tayang (id ${id})`)); }
    catch (e) { ok = false; console.log(c.r(`✘ IG: ${e.message}`)); }
  }
  process.exit(ok ? 0 : 1);
})();
