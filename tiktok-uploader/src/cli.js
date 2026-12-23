#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { cfg, ROOT } from './config.js';
import { login, listAccounts, useAccount } from './auth.js';
import { publish } from './publish.js';
import { IMG_EXT, VID_EXT } from './slideshow.js';
import { tick } from './sheet.js';
import { bufferTick } from './bufferSheet.js';
import { tiktokChannels } from './buffer.js';
import { studioLogin, studioTick } from './studio.js';
import { creatorInfo, fetchStatus } from './tiktok.js';

const [cmd, ...rest] = process.argv.slice(2);
const { values: v, positionals } = parseArgs({
  args: rest, allowPositionals: true,
  options: {
    caption: { type: 'string', short: 'c' }, mode: { type: 'string', short: 'm' },
    privacy: { type: 'string' }, draft: { type: 'boolean' }, direct: { type: 'boolean' },
    url: { type: 'string' }, account: { type: 'string', short: 'a' }, dir: { type: 'string', short: 'd' },
    'per-file': { type: 'boolean' }, 'dry-run': { type: 'boolean' }, interval: { type: 'string' }, once: { type: 'boolean' },
  },
});
const draft = v.direct ? false : v.draft ? true : undefined;
const opts = { account: v.account, caption: v.caption, mode: v.mode, privacy: v.privacy, draft };

const isVid = (f) => VID_EXT.includes(path.extname(f).toLowerCase());
const isImg = (f) => IMG_EXT.includes(path.extname(f).toLowerCase()) || isVid(f);
const listImages = (dir) => fs.readdirSync(dir).filter(isImg).sort().map((f) => path.join(dir, f));

function expand(paths) {
  return paths.flatMap((p) => (fs.statSync(p).isDirectory() ? listImages(p) : [p])).filter(isImg);
}

const help = `TikTok Photo Uploader

  auth --account <nama> [--url ..] login satu akun TikTok (ulangi untuk tiap akun)
  accounts                         daftar akun yang sudah login
  whoami                           cek akun & opsi privasi yang diizinkan
  post <foto|video|folder...> [opsi]  upload satu postingan: beberapa foto (carousel) atau satu video mp4/mov
  sheet [--once] [--dry-run]       baca Google Sheet, upload tepat saat jadwal tiba (jalan terus)
  buffer [--once] [--dry-run]      baca Google Sheet, isi antrean Buffer (maks 10 post/channel), jalan terus
  buffer channels                  daftar channel TikTok di Buffer (untuk kolom akun)
  studio login -a <akun>           (tidak resmi) login manual sekali ke TikTok Studio per akun
  studio [--once] [--dry-run]      (tidak resmi) jadwalkan baris sheet lewat TikTok Studio dengan otomasi browser
  watch [--dir inbox] [opsi]       pantau folder; foto baru otomatis diupload
  status <publish_id>              cek status upload

Opsi: -c "caption"  -m video|photo  --privacy SELF_ONLY|PUBLIC_TO_EVERYONE|...
      --draft (kirim ke draft TikTok)  --direct (langsung posting)
watch: --per-file (satu foto = satu postingan)  --interval 15  --once
`;

async function runWatch() {
  const dir = path.resolve(v.dir || path.join(ROOT, 'inbox'));
  const posted = path.join(dir, '..', 'posted'), failed = path.join(dir, '..', 'failed');
  [dir, posted, failed].forEach((d) => fs.mkdirSync(d, { recursive: true }));
  const every = Number(v.interval || 15) * 1000;
  console.log(`Memantau ${dir} (tiap ${every / 1000}s). Caption: ${dir}/caption.txt atau DEFAULT_CAPTION. Ctrl+C untuk berhenti.`);

  const readCaption = (file) => {
    const side = file && file.replace(/\.[^.]+$/, '.txt');
    if (side && fs.existsSync(side)) return fs.readFileSync(side, 'utf8').trim();
    const c = path.join(dir, 'caption.txt');
    return v.caption ?? (fs.existsSync(c) ? fs.readFileSync(c, 'utf8').trim() : undefined);
  };
  const move = (files, to) => files.forEach((f) => {
    fs.renameSync(f, path.join(to, `${Date.now()}-${path.basename(f)}`));
    const side = f.replace(/\.[^.]+$/, '.txt');
    if (fs.existsSync(side)) fs.renameSync(side, path.join(to, `${Date.now()}-${path.basename(side)}`));
  });

  do {
    // hanya file yang sudah stabil (tidak berubah >5 detik) supaya tidak mengambil file yang masih dicopy
    const ready = listImages(dir).filter((f) => Date.now() - fs.statSync(f).mtimeMs > 5000);
    const vids = ready.filter(isVid), pics = ready.filter((f) => !isVid(f));
    const batches = [...vids.map((f) => [f]), ...(v['per-file'] ? pics.map((f) => [f]) : pics.length ? [pics.slice(0, 35)] : [])];
    for (const files of batches) {
      try {
        console.log(`Upload ${files.length} foto...`);
        const r = await publish(files, { ...opts, caption: readCaption(v['per-file'] ? files[0] : null) });
        console.log(`OK publish_id=${r.publishId} status=${r.status.status}`);
        move(files, posted);
      } catch (e) {
        console.error('GAGAL:', e.message);
        move(files, failed);
      }
    }
    if (v.once) break;
    await new Promise((r) => setTimeout(r, every));
  } while (true);
}

try {
  switch (cmd) {
    case 'auth': {
      const t = await login({ pasted: v.url, account: v.account || 'default' });
      console.log(`Login berhasil untuk akun "${v.account || 'default'}". open_id =`, t.open_id);
      break;
    }
    case 'accounts': console.log(listAccounts().join('\n') || '(belum ada akun login)'); break;
    case 'whoami': {
      useAccount(v.account);
      const i = await creatorInfo();
      console.log(`@${i.creator_username} (${i.creator_nickname})`);
      console.log('Privasi yang diizinkan:', i.privacy_level_options?.join(', '));
      console.log('Durasi video maks:', i.max_video_post_duration_sec, 'detik');
      break;
    }
    case 'post': {
      const files = expand(positionals);
      if (!files.length) throw new Error('Tidak ada foto (jpg/png/webp) atau video (mp4/mov) ditemukan.');
      console.log(files.some(isVid) ? `Mengupload video ${path.basename(files[0])}...` : `Mengupload ${files.length} foto (mode ${opts.mode ?? cfg.mode})...`);
      const r = await publish(files, opts);
      console.log(`Selesai. publish_id=${r.publishId} status=${r.status.status}`);
      break;
    }
    case 'sheet': {
      // Tidur sampai jadwal terdekat; sheet hanya dibaca saat jadwal tiba (plus cek ringan tiap --interval detik
      // supaya baris baru yang ditambahkan ke sheet ikut terbaca).
      const maxWait = Number(v.interval || 1800) * 1000;
      console.log(`Mode jadwal: sheet dibaca saat waktu upload tiba (cek ringan maks tiap ${maxWait / 60000} menit).`);
      do {
        let next = null;
        try { ({ next } = await tick({ dryRun: v['dry-run'], opts })); } catch (e) { console.error('Error:', e.message); if (v.once) throw e; }
        if (v.once) break;
        const wait = Math.min(maxWait, Math.max(5000, next ? next - Date.now() + 1000 : maxWait));
        console.log(next ? `Upload berikutnya: ${next.toLocaleString('id-ID')} (tidur ${Math.round(wait / 60000)} menit)` : 'Tidak ada jadwal menunggu.');
        await new Promise((r) => setTimeout(r, wait));
      } while (true);
      break;
    }
    case 'buffer': {
      if (positionals[0] === 'channels') {
        for (const c of await tiktokChannels()) console.log(`${c.name}\t${c.id}`);
        break;
      }
      const maxWait = Number(v.interval || 3600) * 1000;
      console.log(`Mode Buffer: mengisi antrean Buffer dari sheet (cek sheet maks tiap ${maxWait / 60000} menit, tidur sampai ada slot kosong).`);
      do {
        let next = null;
        try { ({ next } = await bufferTick({ dryRun: v['dry-run'] })); } catch (e) { console.error('Error:', e.message); if (v.once) throw e; }
        if (v.once) break;
        const wait = Math.min(maxWait, Math.max(5000, next ? next - Date.now() : maxWait));
        console.log(`Cek berikutnya dalam ${Math.round(wait / 60000)} menit.`);
        await new Promise((r) => setTimeout(r, wait));
      } while (true);
      break;
    }
    case 'studio': {
      if (positionals[0] === 'login') { await studioLogin(v.account || 'default'); break; }
      const every = Number(v.interval || 3600) * 1000;
      do {
        try { await studioTick({ dryRun: v['dry-run'] }); } catch (e) { console.error('Error:', e.message); if (v.once) throw e; }
        if (v.once) break;
        await new Promise((r) => setTimeout(r, every));
      } while (true);
      break;
    }
    case 'watch': await runWatch(); break;
    case 'status': console.log(await fetchStatus(positionals[0])); break;
    default: console.log(help);
  }
} catch (e) {
  console.error('Error:', e.message);
  process.exit(1);
}
