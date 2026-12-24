import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { cfg } from './config.js';
import { publish } from './publish.js';

/** Parser CSV (mendukung tanda kutip, koma & baris baru di dalam sel). */
export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

export function sheetCsvUrl(u) {
  const m = u.match(/spreadsheets\/d\/([\w-]+)/);
  if (!m || u.includes('output=csv') || u.includes('format=csv')) return u;
  const gid = u.match(/[#&?]gid=(\d+)/)?.[1] || '0';
  return `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv&gid=${gid}`;
}

const norm = (h) => h.trim().toLowerCase().replace(/[^a-z]/g, '');
const COLS = {
  jadwal: ['jadwal', 'schedule', 'tanggal', 'waktu', 'tanggaljam'],
  caption: ['caption', 'teks', 'deskripsi'],
  akun: ['akun', 'account', 'tiktok', 'channel'],
  ai: ['ai', 'kontenai', 'aigenerated'],
  musik: ['musik', 'musica', 'music', 'lagu', 'audio'],
  foto: ['foto', 'photo', 'photos', 'gambar', 'linkfoto', 'link'],
};

/** Baca sheet -> [{id, due, caption, photos[]}] */
export function parseRows(csv) {
  const [head, ...body] = parseCsv(csv);
  const idx = {};
  for (const [k, names] of Object.entries(COLS)) idx[k] = head.findIndex((h) => names.includes(norm(h)));
  if (idx.jadwal < 0 || idx.foto < 0) throw new Error('Sheet harus punya kolom: jadwal, caption, foto (baris pertama = judul kolom)');
  return body.map((r, n) => {
    const jadwal = (r[idx.jadwal] || '').trim();
    const caption = idx.caption >= 0 ? (r[idx.caption] || '').trim() : '';
    const akun = idx.akun >= 0 ? (r[idx.akun] || '').trim().toLowerCase() : '';
    const ai = idx.ai >= 0 ? (/^(ya|yes|y|true|1)$/i.test((r[idx.ai] || '').trim()) ? true : /^(tidak|no|n|false|0)$/i.test((r[idx.ai] || '').trim()) ? false : null) : null;
    const musik = idx.musik >= 0 ? (r[idx.musik] || '').trim() : '';
    const photos = (r[idx.foto] || '').split(/[\s,;]+/).filter((x) => /^https?:\/\//.test(x));
    return { line: n + 2, jadwal, akun, ai, musik, due: parseWhen(jadwal), caption, photos,
      id: crypto.createHash('sha1').update([jadwal, akun, caption, photos.join('|'), ...(musik ? [musik] : [])].join('\n')).digest('hex').slice(0, 12) };
  }).filter((x) => x.jadwal || x.photos.length);
}

/** "2026-12-21 19:00" atau "21/12/2026 19:00" -> Date (zona TIMEZONE_OFFSET) */
export function parseWhen(s) {
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})/);
  let y, mo, d, h, mi;
  if (m) [, y, mo, d, h, mi] = m;
  else if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})[ T](\d{1,2})[:.](\d{2})/))) [, d, mo, y, h, mi] = m;
  else return null;
  const p = (x) => String(x).padStart(2, '0');
  const t = new Date(`${y}-${p(mo)}-${p(d)}T${p(h)}:${mi}:00${cfg.tzOffset}`);
  return isNaN(t) ? null : t;
}

export function directUrl(u) {
  const id = u.match(/\/d\/([\w-]+)/)?.[1] || (u.includes('drive.google.com') && u.match(/[?&]id=([\w-]+)/)?.[1]);
  return id ? `https://drive.google.com/uc?export=download&id=${id}` : u;
}

function ext(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) return '.jpg';
  if (buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return '.webp';
  if (buf.slice(1, 4).toString() === 'PNG') return '.png';
  if (buf.slice(4, 8).toString() === 'ftyp') return buf.slice(8, 12).toString() === 'qt  ' ? '.mov' : '.mp4';
  return null;
}

export async function download(url, dir, i) {
  const res = await fetch(directUrl(url), { redirect: 'follow' });
  if (!res.ok) throw new Error(`Download file gagal (HTTP ${res.status}): ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const e = ext(buf);
  if (!e) throw new Error(`Bukan foto/video (cek akses "Anyone with the link"): ${url}`);
  const f = path.join(dir, `${i}${e}`);
  fs.writeFileSync(f, buf);
  return f;
}

const loadState = () => (fs.existsSync(cfg.stateFile) ? JSON.parse(fs.readFileSync(cfg.stateFile, 'utf8')) : {});
const saveState = (s) => fs.writeFileSync(cfg.stateFile, JSON.stringify(s, null, 2));

/** Satu putaran: ambil sheet, upload baris yang sudah jatuh tempo. */
export async function tick({ dryRun = false, opts = {} } = {}) {
  if (!cfg.sheetUrl) throw new Error('SHEET_URL belum diisi di .env');
  const res = await fetch(sheetCsvUrl(cfg.sheetUrl));
  if (!res.ok) throw new Error(`Gagal baca sheet (HTTP ${res.status}). Pastikan dibagikan "Anyone with the link".`);
  const rows = parseRows(await res.text());
  const state = loadState();
  const now = new Date();
  let next = null; // waktu terdekat yang perlu dicek lagi
  const soon = (t) => { if (t && (!next || t < next)) next = t; };

  for (const r of rows) {
    const st = state[r.id];
    if (st?.status === 'done' || st?.status === 'gave_up') continue;
    if (!r.due) { if (!st) { console.log(`Baris ${r.line}: format jadwal tidak dikenali "${r.jadwal}"`); state[r.id] = { status: 'gave_up', error: 'jadwal tidak valid' }; } continue; }
    if (r.due > now) { if (r.photos.length) soon(r.due); continue; }
    if (st?.status === 'failed' && Date.now() - st.at < 10 * 60e3) { soon(new Date(st.at + 10 * 60e3)); continue; } // coba ulang tiap 10 menit
    if (!r.photos.length) continue;
    if (now - r.due > 24 * 3600e3 && !st) { // jangan posting jadwal basi (>24 jam) saat app baru nyala
      console.log(`Baris ${r.line}: jadwal sudah lewat >24 jam, dilewati`);
      state[r.id] = { status: 'gave_up', error: 'terlewat' }; continue;
    }
    console.log(`Baris ${r.line} (${r.jadwal}, akun ${r.akun || 'default'}): ${dryRun ? 'AKAN diupload' : 'upload'} ${r.photos.length} foto`);
    if (dryRun) continue;
    fs.mkdirSync(cfg.tmpDir, { recursive: true });
    const dir = fs.mkdtempSync(path.join(cfg.tmpDir, 'row-'));
    try {
      const files = [];
      for (const [i, u] of r.photos.entries()) files.push(await download(u, dir, i));
      const out = await publish(files, { ...opts, caption: r.caption, account: r.akun || 'default' });
      state[r.id] = { status: 'done', publishId: out.publishId, at: Date.now() };
      console.log(`  OK publish_id=${out.publishId}`);
    } catch (e) {
      const tries = (st?.tries || 0) + 1;
      state[r.id] = { status: tries >= 3 ? 'gave_up' : 'failed', tries, error: e.message, at: Date.now() };
      console.error(`  GAGAL (${tries}/3): ${e.message}`);
      if (tries < 3) soon(new Date(Date.now() + 10 * 60e3));
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    saveState(state);
  }
  saveState(state);
  return { rows, next };
}
