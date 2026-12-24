import fs from 'node:fs';
import path from 'node:path';
import { cfg } from './config.js';
import { sheetCsvUrl, parseRows, download } from './sheet.js';
import { VID_EXT, makeSlideshow } from './slideshow.js';
import { tiktokChannels, pickChannel, uploadAsset, createPost } from './buffer.js';

const loadState = () => (fs.existsSync(cfg.bufferStateFile) ? JSON.parse(fs.readFileSync(cfg.bufferStateFile, 'utf8')) : {});
const saveState = (s) => fs.writeFileSync(cfg.bufferStateFile, JSON.stringify(s, null, 2));
const MIN_LEAD = 5 * 60e3; // Buffer butuh waktu tayang di masa depan

/** Pilih lagu: 'acak' = acak dari folder music/, nama file di music/, atau link (Drive). */
async function pickTrack(spec, dir) {
  if (/^https?:\/\//.test(spec)) return download(spec, dir, 'musik');
  const all = fs.existsSync(cfg.musicDir) ? fs.readdirSync(cfg.musicDir).filter((f) => /\.(mp3|m4a|wav|aac)$/i.test(f)) : [];
  const hit = /^(acak|random)$/i.test(spec) ? all[Math.floor(Math.random() * all.length)] : all.find((f) => f.toLowerCase().startsWith(spec.toLowerCase()));
  if (!hit) throw Object.assign(new Error(`Lagu "${spec}" tidak ditemukan di folder music/`), { final: true });
  return path.join(cfg.musicDir, hit);
}

/**
 * Satu putaran: baca sheet, lalu isi antrean Buffer tiap channel (maks BUFFER_QUEUE_LIMIT post
 * yang belum tayang). Baris sisanya menunggu sampai ada slot kosong.
 * Mengembalikan { next } = kapan perlu bangun lagi (slot kosong berikutnya / jadwal baris berikutnya).
 */
export async function bufferTick({ dryRun = false } = {}) {
  if (!cfg.sheetUrl) throw new Error('SHEET_URL belum diisi di .env');
  const res = await fetch(sheetCsvUrl(cfg.sheetUrl));
  if (!res.ok) throw new Error(`Gagal baca sheet (HTTP ${res.status}). Pastikan dibagikan "Anyone with the link".`);
  const rows = parseRows(await res.text()).filter((r) => r.photos.length || r.due);
  const channels = await tiktokChannels();
  if (!channels.length) throw new Error('Belum ada channel TikTok di akun Buffer ini.');
  const state = loadState();
  const now = Date.now();
  let next = null;
  const soon = (t) => { if (t && (!next || t < next)) next = t; };

  // hitung antrean per channel dari catatan sendiri (post yang belum lewat jam tayangnya)
  const queued = {};
  for (const st of Object.values(state)) {
    if (st.status === 'queued' && st.due > now) (queued[st.channel] ||= []).push(st.due);
  }

  const todo = rows.filter((r) => !['queued', 'gave_up'].includes(state[r.id]?.status)).sort((a, b) => (a.due || 0) - (b.due || 0));
  for (const r of todo) {
    const st = state[r.id];
    const fail = (msg, final) => {
      const tries = (st?.tries || 0) + 1;
      state[r.id] = { status: final || tries >= 3 ? 'gave_up' : 'failed', tries, error: msg, at: Date.now() };
      console.error(`Baris ${r.line}: ${msg}${final || tries >= 3 ? ' (dilewati)' : ` (coba ${tries}/3)`}`);
      if (!(final || tries >= 3)) soon(Date.now() + 10 * 60e3);
      saveState(state);
    };
    if (state[r.id]?.status === 'sending') { // proses putus saat membuat post: jangan kirim dobel
      console.error(`Baris ${r.line}: status tidak pasti (putus saat kirim). Cek di Buffer, lalu hapus/ubah manual. Dilewati.`);
      state[r.id] = { ...state[r.id], status: 'gave_up', error: 'cek manual di Buffer' }; saveState(state); continue;
    }
    if (!r.due) { if (!st) fail(`format jadwal tidak dikenali "${r.jadwal}"`, true); continue; }
    if (!r.photos.length) continue;
    if (st?.status === 'failed' && Date.now() - st.at < 10 * 60e3) { soon(st.at + 10 * 60e3); continue; }
    if (now - r.due > 24 * 3600e3) { fail('jadwal sudah lewat >24 jam', true); continue; }
    const ch = pickChannel(channels, r.akun);
    if (!ch) { fail(`akun "${r.akun || '(kosong)'}" tidak cocok dengan channel TikTok di Buffer (lihat: buffer channels)`, true); continue; }
    const q = (queued[ch.id] ||= []);
    if (q.length >= cfg.queueLimit) { soon(Math.min(...q) + 60e3); continue; } // tunggu slot kosong
    const due = new Date(Math.max(r.due.getTime(), now + MIN_LEAD));
    console.log(`Baris ${r.line} (${r.jadwal}, ${ch.name}): ${dryRun ? 'AKAN dijadwalkan di Buffer' : 'jadwalkan di Buffer'} (${r.photos.length} file)`);
    if (dryRun) { q.push(due.getTime()); continue; }

    fs.mkdirSync(cfg.tmpDir, { recursive: true });
    const dir = fs.mkdtempSync(path.join(cfg.tmpDir, 'buf-'));
    try {
      let files = [];
      for (const [i, u] of r.photos.entries()) files.push(await download(u, dir, i));
      const musik = r.musik || cfg.musicDefault;
      if (musik && !/^(tidak|no|0|-)$/i.test(musik) && !files.some((f) => VID_EXT.includes(path.extname(f).toLowerCase()))) {
        const track = await pickTrack(musik, dir);
        console.log(`  slideshow berlagu: ${path.basename(track)}`);
        files = [makeSlideshow(files, `show-${r.id}.mp4`, track)];
      }
      const vids = files.filter((f) => VID_EXT.includes(path.extname(f).toLowerCase()));
      if (vids.length && files.length > 1) throw Object.assign(new Error('Satu postingan = satu video saja, atau beberapa foto.'), { final: true });
      const assets = state[r.id]?.assets || [];
      for (const f of files.slice(assets.length)) assets.push(await uploadAsset(ch.org, f));
      state[r.id] = { status: 'sending', assets, channel: ch.id, due: due.getTime(), tries: st?.tries || 0 };
      saveState(state); // ditandai sebelum createPost supaya tidak dobel kalau putus di tengah
      const ai = r.ai ?? cfg.bufferAi;
      let id;
      try {
        id = await createPost({ channel: ch.id, caption: [r.caption, cfg.hashtags].filter(Boolean).join(' '), due, kind: vids.length ? 'video' : 'image', assets, ai });
      } catch (e) {
        if (!e.definite) throw Object.assign(new Error(`Koneksi putus saat membuat post. Cek di Buffer apakah sudah masuk: ${e.message}`), { final: true });
        throw e;
      }
      state[r.id] = { status: 'queued', postId: id, channel: ch.id, due: due.getTime(), at: Date.now() };
      q.push(due.getTime());
      saveState(state);
      console.log(`  OK post_id=${id} tayang ${due.toLocaleString('id-ID')}`);
    } catch (e) {
      const keep = state[r.id]?.assets;
      fail(e.message, e.final);
      if (keep && state[r.id].status === 'failed') state[r.id].assets = keep;
      saveState(state);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
  saveState(state);
  for (const [, list] of Object.entries(queued)) if (list.length >= cfg.queueLimit) soon(Math.min(...list) + 60e3);
  return { next: next ? new Date(next) : null, channels };
}
