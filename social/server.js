#!/usr/bin/env node
// Web dashboard autopost IG + FB. Jalankan: node social/server.js  → http://IP-VPS:8091
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ENV = path.join(__dirname, '.env');
if (fs.existsSync(ENV)) for (const l of fs.readFileSync(ENV, 'utf8').split('\n')) {
  const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}
const express = require('express');
const multer = require('multer');
const { postIG, postFB, postIGImage, postIGCarousel, postFBPhotos, igQuota, resolveAccount } = require('./lib');
const tt = require('./tiktok');

const PORT = Number(process.env.PORT || 8091);
// alamat publik dashboard (untuk link video/cover yang diambil Meta), mis. http://103.55.38.134:8091
const PUBLIC_BASE = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
const DATA = path.join(__dirname, 'data');
const UPLOADS = path.join(DATA, 'uploads');
const DB = path.join(DATA, 'posts.json');
fs.mkdirSync(UPLOADS, { recursive: true });

const load = () => (fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, 'utf8')) : []);
const save = (p) => fs.writeFileSync(DB, JSON.stringify(p, null, 2));
let posts = load();

// ---------- akun (bisa banyak Page + IG) ----------
const ACC = path.join(DATA, 'accounts.json');
let accounts = fs.existsSync(ACC) ? JSON.parse(fs.readFileSync(ACC, 'utf8')) : [];
const saveAcc = () => fs.writeFileSync(ACC, JSON.stringify(accounts, null, 2), { mode: 0o600 });
// akun dari .env otomatis jadi akun pertama
if (!accounts.length && process.env.META_PAGE_TOKEN) {
  accounts.push({ id: 'utama', token: process.env.META_PAGE_TOKEN, page_id: process.env.FB_PAGE_ID, ig_id: process.env.IG_USER_ID });
  saveAcc();
}
// ---------- akun TikTok (draft otomatis) ----------
const TTF = path.join(DATA, 'tiktok.json');
let ttAccounts = fs.existsSync(TTF) ? JSON.parse(fs.readFileSync(TTF, 'utf8')) : [];
const saveTT = () => fs.writeFileSync(TTF, JSON.stringify(ttAccounts, null, 2), { mode: 0o600 });
const ttStates = new Map();
const findAcc = (id) => accounts.find((a) => a.id === id);
const pub = ({ token, ...a }) => a;
// lengkapi nama Page / username IG
(async () => {
  for (const a of accounts) if (!a.page_name) {
    try { Object.assign(a, await resolveAccount(a.token), { id: a.id }); saveAcc(); } catch (e) { console.error(`akun ${a.id}: ${e.message}`); }
  }
})();
// postingan lama (sebelum multi-akun) → akun pertama
for (const p of posts) if (!p.account && accounts[0]) p.account = accounts[0].id;

const COVERS = path.join(DATA, 'covers');
fs.mkdirSync(COVERS, { recursive: true });
const app = express();
app.set('trust proxy', true); // di belakang Caddy (HTTPS) supaya link cover memakai https://

// cover harus bisa diambil server Meta tanpa login → disajikan publik dengan nama acak
app.use('/c', express.static(COVERS));
// video publik dengan kunci acak, hanya dipakai sebagai cadangan video_url untuk IG
// foto/video feed & carousel, publik dengan kunci acak (diambil server Meta)
app.get('/m/:key', (req, res) => {
  for (const p of posts) {
    const m = p.media?.find((x) => x.key === req.params.key);
    if (m) return res.sendFile(m.file);
  }
  res.status(404).end();
});
app.get('/v/:key.mp4', (req, res) => {
  const p = posts.find((x) => x.publicKey && x.publicKey === req.params.key);
  if (!p?.file) return res.status(404).end();
  res.sendFile(p.file);
});
// halaman legal publik (dibutuhkan pendaftaran app TikTok/Meta)
app.get('/privacy', (_, res) => res.sendFile(path.join(__dirname, 'public', 'legal', 'privacy.html')));
app.get('/terms', (_, res) => res.sendFile(path.join(__dirname, 'public', 'legal', 'terms.html')));
// ikon & manifest tanpa login (diambil HP saat membuat shortcut)
for (const f of ['manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'])
  app.get('/' + f, (_, res) => res.sendFile(path.join(__dirname, 'public', f)));

// login sederhana (Basic Auth) — wajib karena dashboard terbuka di IP publik
app.use((req, res, next) => {
  const pass = process.env.APP_PASSWORD;
  if (!pass) return next();
  const [, b64] = (req.headers.authorization || '').split(' ');
  const [, given] = Buffer.from(b64 || '', 'base64').toString().split(':');
  const ok = given && crypto.timingSafeEqual(crypto.createHash('sha256').update(given).digest(), crypto.createHash('sha256').update(pass).digest());
  if (ok) return next();
  res.set('WWW-Authenticate', 'Basic realm="autopost"').status(401).send('Login dulu');
});

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/media', express.static(UPLOADS));

const upload = multer({
  storage: multer.diskStorage({
    destination: (_, f, cb) => cb(null, f.fieldname === 'cover_file' ? COVERS : UPLOADS),
    filename: (_, f, cb) => cb(null, f.fieldname === 'cover_file'
      ? `${crypto.randomUUID()}${path.extname(f.originalname).toLowerCase() || '.jpg'}`
      : `${Date.now()}-${f.originalname.replace(/[^\w.-]/g, '_')}`),
  }),
  limits: { fileSize: 1024 * 1024 * 1024 },
  fileFilter: (_, f, cb) => cb(null, f.fieldname === 'video' ? /^video\//.test(f.mimetype) : f.fieldname === 'media' ? /^(video\/|image\/(jpeg|png))/.test(f.mimetype) : /^image\/(jpeg|png)$/.test(f.mimetype)),
});

const view = (p) => {
  const a = findAcc(p.account);
  return { ...p, file: undefined, coverFile: undefined,
    media: p.media?.map((m) => ({ kind: m.kind, name: m.name, url: `/m/${m.key}` })), video: p.file ? `/media/${path.basename(p.file)}` : null, accountName: a ? (a.ig_username ? '@' + a.ig_username : a.page_name || 'Page ' + a.page_id) : p.account ? '(akun dihapus)' : 'TikTok' };
};

const ttRedirect = (req) => `${PUBLIC_BASE || `${req.protocol}://${req.get('host')}`}/tiktok/callback`;
app.get('/api/tiktok', (_, res) => res.json({
  enabled: tt.enabled(), https: /^https:/.test(PUBLIC_BASE),
  accounts: ttAccounts.map((a) => ({ open_id: a.open_id, name: a.name, expired: a.refresh_expires_at < Date.now() })),
}));
app.get('/tiktok/connect', (req, res) => {
  if (!tt.enabled()) return res.status(400).send('Isi TIKTOK_CLIENT_KEY dan TIKTOK_CLIENT_SECRET di .env dulu.');
  const state = tt.newState();
  ttStates.set(state, Date.now());
  res.redirect(tt.authUrl(ttRedirect(req), state));
});
app.get('/tiktok/callback', async (req, res) => {
  try {
    if (req.query.error) throw new Error(`${req.query.error}: ${req.query.error_description || ''}`);
    if (!ttStates.delete(String(req.query.state))) throw new Error('state tidak cocok, ulangi dari dashboard');
    const acc = await tt.exchangeCode(String(req.query.code), ttRedirect(req));
    const u = await tt.userInfo(acc).catch(() => ({}));
    acc.name = u.display_name || acc.open_id;
    ttAccounts = ttAccounts.filter((a) => a.open_id !== acc.open_id).concat(acc);
    saveTT();
    res.redirect('/?tiktok=ok');
  } catch (e) {
    res.status(400).send(`Gagal menghubungkan TikTok: ${e.message}<br><a href="/">Kembali</a>`);
  }
});
app.delete('/api/tiktok/:openId', (req, res) => {
  ttAccounts = ttAccounts.filter((a) => a.open_id !== req.params.openId);
  saveTT();
  res.json({ ok: true });
});

app.get('/api/accounts', async (_, res) => {
  res.json(await Promise.all(accounts.map(async (a) => ({
    ...pub(a), quota: a.ig_id ? await igQuota(a).catch((e) => ({ error: e.message })) : null,
  }))));
});
app.post('/api/accounts', async (req, res) => {
  try {
    const token = String(req.body.token || '').trim();
    if (!token) return res.status(400).json({ error: 'Token Page wajib diisi' });
    const info = await resolveAccount(token);
    const old = accounts.find((a) => a.page_id === info.page_id);
    if (old) Object.assign(old, info, { id: old.id });
    else accounts.push({ id: crypto.randomUUID().slice(0, 8), ...info });
    saveAcc();
    res.json(pub(old || accounts.at(-1)));
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.delete('/api/accounts/:id', (req, res) => {
  if (posts.some((p) => p.account === req.params.id && Object.values(p.status).some((s) => s.state === 'pending' || s.state === 'posting')))
    return res.status(409).json({ error: 'Masih ada postingan terjadwal di akun ini' });
  accounts = accounts.filter((a) => a.id !== req.params.id);
  saveAcc();
  res.json({ ok: true });
});
app.get('/api/posts', (_, res) => res.json([...posts].sort((a, b) => b.at.localeCompare(a.at)).map(view)));

// link Dropbox / Google Drive → link file langsung
function directLink(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (/dropbox\.com/.test(u)) { const x = new URL(u); x.searchParams.delete('dl'); x.searchParams.set('raw', '1'); return x.toString(); }
  const g = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*id=)([\w-]+)/);
  if (g) return `https://drive.google.com/uc?export=download&id=${g[1]}`;
  return u;
}

// Feed (1 foto) / Carousel (2–10 foto/video) untuk IG + FB
function createFeedPost(req, res, type) {
  const files = req.files?.media || [];
  const cleanup = () => files.concat(req.files?.cover_file || [], req.files?.video || []).forEach((f) => fs.rm(f.path, () => {}));
  const b = req.body;
  const acc = accounts.find((a) => a.id === b.account);
  if (!acc) { cleanup(); return res.status(400).json({ error: 'Pilih akun IG/FB dulu' }); }
  if (type === 'image' && files.length !== 1) { cleanup(); return res.status(400).json({ error: 'Feed butuh tepat 1 foto' }); }
  if (type === 'carousel' && (files.length < 2 || files.length > 10)) { cleanup(); return res.status(400).json({ error: 'Carousel butuh 2–10 file' }); }
  if (type === 'image' && !/^image\//.test(files[0].mimetype)) { cleanup(); return res.status(400).json({ error: 'Feed hanya untuk foto (untuk video pakai Reels)' }); }
  const targets = [b.ig === 'on' && acc.ig_id && 'ig', b.fb === 'on' && 'fb'].filter(Boolean);
  if (!targets.length) { cleanup(); return res.status(400).json({ error: 'Pilih minimal IG atau FB' }); }
  if (targets.includes('ig') && files.some((f) => f.mimetype === 'image/png')) { cleanup(); return res.status(400).json({ error: 'Instagram hanya menerima foto JPG. Simpan ulang foto PNG sebagai JPG.' }); }
  if (!PUBLIC_BASE) { cleanup(); return res.status(400).json({ error: 'Isi PUBLIC_URL di .env dulu (dibutuhkan untuk feed/carousel)' }); }
  const at = b.at ? new Date(`${b.at}:00+07:00`) : new Date();
  if (isNaN(at)) { cleanup(); return res.status(400).json({ error: 'Jadwal tidak valid' }); }
  for (const f of req.files?.cover_file || []) fs.rm(f.path, () => {});
  const post = {
    id: crypto.randomUUID().slice(0, 8),
    type,
    account: acc.id,
    name: files.length > 1 ? `${files.length} file · ${files[0].originalname}` : files[0].originalname,
    media: files.map((f) => ({
      file: f.path, name: f.originalname, kind: /^video\//.test(f.mimetype) ? 'video' : 'image',
      key: crypto.randomUUID() + (path.extname(f.originalname).toLowerCase() || (/^video/.test(f.mimetype) ? '.mp4' : '.jpg')),
    })),
    at: at.toISOString(),
    caption: { ig: b.caption_ig || '', fb: b.caption_fb || b.caption_ig || '' },
    status: Object.fromEntries(targets.map((t) => [t, { state: 'pending' }])),
    created: new Date().toISOString(),
  };
  posts.push(post);
  save(posts);
  res.json(view(post));
  tick();
}

app.post('/api/posts', upload.fields([{ name: 'video', maxCount: 1 }, { name: 'cover_file', maxCount: 1 }, { name: 'media', maxCount: 10 }]), (req, res) => {
  const type = ['image', 'carousel'].includes(req.body.post_type) ? req.body.post_type : 'reel';
  if (type !== 'reel') return createFeedPost(req, res, type);
  req.file = req.files?.video?.[0];
  const coverFile = req.files?.cover_file?.[0];
  if (!req.file) { if (coverFile) fs.rm(coverFile.path, () => {}); return res.status(400).json({ error: 'File video wajib diupload' }); }
  const b = req.body;
  const acc = accounts.find((a) => a.id === b.account);
  const targets = acc ? [(b.ig === 'on' || b.ig_manual === 'on') && acc.ig_id && 'ig', b.fb === 'on' && 'fb'].filter(Boolean) : [];
  if (!acc && (b.ig === 'on' || b.fb === 'on' || b.ig_manual === 'on')) return res.status(400).json({ error: 'Pilih akun IG/FB dulu' });
  const shopee = b.shopee === 'on', tiktok = b.tiktok === 'on';
  if (!targets.length && !shopee && !tiktok) return res.status(400).json({ error: 'Pilih minimal IG, FB, Shopee, atau TikTok' });
  const at = b.at ? new Date(`${b.at}:00+07:00`) : new Date();
  if (isNaN(at)) return res.status(400).json({ error: 'Jadwal tidak valid' });
  const post = {
    id: crypto.randomUUID().slice(0, 8),
    account: acc?.id,
    name: req.file.originalname,
    file: req.file.path,
    at: at.toISOString(),
    caption: { ig: b.caption_ig || '', fb: b.caption_fb || b.caption_ig || '', shopee: b.caption_shopee || '', tiktok: b.caption_tiktok || '' },
    shopee: shopee ? { done: false } : undefined,
    tiktok: tiktok ? (ttAccounts.some((a) => a.open_id === b.tiktok_account)
      ? { done: false, auto: b.tiktok_account, state: 'pending' }
      : { done: false }) : undefined,
    cover: coverFile ? `${req.protocol}://${req.get('host')}/c/${path.basename(coverFile.path)}` : directLink(b.cover),
    coverFile: coverFile?.path,
    fbReel: b.fb_type !== 'video',
    status: Object.fromEntries(targets.map((t) => [t, { state: t === 'ig' && b.ig_manual === 'on' ? 'manual' : 'pending' }])),
    created: new Date().toISOString(),
  };
  posts.push(post);
  save(posts);
  res.json(view(post));
  tick();
});

app.patch('/api/posts/:id', (req, res) => {
  const p = posts.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).end();
  const { caption_ig, caption_fb, at } = req.body;
  if (caption_ig !== undefined) p.caption.ig = caption_ig;
  if (caption_fb !== undefined) p.caption.fb = caption_fb;
  if (at) p.at = new Date(`${at}:00+07:00`).toISOString();
  save(posts);
  res.json(view(p));
});

app.post('/api/posts/:id/retry', (req, res) => {
  const p = posts.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).end();
  for (const s of Object.values(p.status)) if (s.state === 'error') Object.assign(s, { state: 'pending', error: undefined });
  save(posts);
  res.json(view(p));
  tick();
});

app.post('/api/posts/:id/now', (req, res) => {
  const p = posts.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).end();
  p.at = new Date().toISOString();
  save(posts);
  res.json(view(p));
  tick();
});

app.post('/api/posts/:id/manual-done', (req, res) => {
  const p = posts.find((x) => x.id === req.params.id);
  if (!p?.status.ig) return res.status(404).end();
  Object.assign(p.status.ig, { state: 'done', doneAt: new Date().toISOString(), manual: true });
  save(posts);
  res.json(view(p));
});

// pasang / ganti cover di posting yang sudah ada
app.post('/api/posts/:id/cover', upload.single('cover_file'), (req, res) => {
  const p = posts.find((x) => x.id === req.params.id);
  if (!p || !req.file) { if (req.file) fs.rm(req.file.path, () => {}); return res.status(400).json({ error: 'Pilih file JPG/PNG' }); }
  if (p.coverFile) fs.rm(p.coverFile, { force: true }, () => {});
  p.coverFile = req.file.path;
  p.cover = `${PUBLIC_BASE || `${req.protocol}://${req.get('host')}`}/c/${path.basename(req.file.path)}`;
  save(posts);
  res.json(view(p));
});

// cek status kiriman TikTok langsung ke TikTok (untuk diagnosa)
app.get('/api/posts/:id/tiktok-status', async (req, res) => {
  const p = posts.find((x) => x.id === req.params.id);
  const acc = p?.tiktok && ttAccounts.find((a) => a.open_id === p.tiktok.auto);
  if (!acc || !p.tiktok.publishId) return res.status(404).json({ error: 'belum ada kiriman TikTok' });
  try {
    const st = await tt.fetchStatus(acc, p.tiktok.publishId);
    saveTT();
    res.json({ account: acc.name, scope: acc.scope, publishId: p.tiktok.publishId, ...st });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// platform manual (Shopee / TikTok): tandai belum / sudah
app.post('/api/posts/:id/:k(shopee|tiktok)', (req, res) => {
  const p = posts.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).end();
  const k = req.params.k, prev = p[k] || {};
  p[k] = { ...prev, done: req.body.done !== false, doneAt: new Date().toISOString() };
  if (k === 'tiktok' && req.body.auto !== undefined) {
    if (req.body.auto && ttAccounts.some((a) => a.open_id === req.body.auto)) Object.assign(p.tiktok, { auto: req.body.auto, state: 'pending', error: undefined });
    else { delete p.tiktok.auto; delete p.tiktok.state; }
  }
  if (k === 'tiktok' && req.body.retry && p.tiktok.auto) Object.assign(p.tiktok, { state: 'pending', error: undefined });
  save(posts);
  res.json(view(p));
});

app.delete('/api/posts/:id', (req, res) => {
  const p = posts.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).end();
  if (Object.values(p.status).some((s) => s.state === 'posting') || p.tiktok?.state === 'posting') return res.status(409).json({ error: 'Sedang diposting' });
  posts = posts.filter((x) => x !== p);
  save(posts);
  if (p.file) fs.rm(p.file, { force: true }, () => {});
  if (p.coverFile) fs.rm(p.coverFile, { force: true }, () => {});
  for (const m of p.media || []) fs.rm(m.file, { force: true }, () => {});
  res.json({ ok: true });
});

// ---------- penjadwal ----------
let busy = false;
async function tick() {
  if (busy) return;
  busy = true;
  try {
    for (const p of posts) {
      if (new Date(p.at) > new Date()) continue;
      for (const [plat, s] of Object.entries(p.status)) {
        if (s.state !== 'pending') continue;
        s.state = 'posting'; save(posts);
        try {
          const acc = accounts.find((a) => a.id === p.account);
          if (!acc) throw new Error('akun sudah dihapus');
          if (p.type === 'image' || p.type === 'carousel') {
            const items = p.media.map((m) => ({ kind: m.kind, url: `${PUBLIC_BASE}/m/${m.key}` }));
            if (plat === 'ig') {
              s.postId = p.type === 'image'
                ? await postIGImage(acc, { imageUrl: items[0].url, caption: p.caption.ig })
                : await postIGCarousel(acc, { items, caption: p.caption.ig });
            } else {
              const photos = items.filter((i) => i.kind === 'image').map((i) => i.url);
              if (!photos.length) throw new Error('Facebook: carousel tanpa foto tidak didukung');
              s.postId = await postFBPhotos(acc, { urls: photos, caption: p.caption.fb });
              if (photos.length < items.length) s.note = 'video di carousel dilewati (FB hanya foto)';
            }
          } else if (plat === 'ig') {
            // urutan percobaan: upload langsung + cover → upload langsung tanpa cover → link video tanpa cover
            const link = PUBLIC_BASE && `${PUBLIC_BASE}/v/${(p.publicKey ||= crypto.randomUUID())}.mp4`;
            const tries = [
              p.cover && ['upload + cover', { cover: p.cover }],
              link && p.cover && ['link video + cover', { videoUrl: link, cover: p.cover }],
              link && ['link video', { videoUrl: link }],
              ['upload tanpa cover', {}],
            ].filter(Boolean);
            const errs = [];
            for (const [label, opt] of tries) {
              try {
                s.postId = await postIG(acc, { file: p.file, caption: p.caption.ig, ...opt });
                if (errs.length) s.note = `berhasil lewat "${label}"` + (opt.cover ? '' : p.cover ? ', cover dilewati' : '');
                break;
              } catch (e) {
                errs.push(`${label}: ${e.message}`);
                console.error(`… ${p.id} ig gagal (${label}): ${e.message}`);
              }
            }
            if (!s.postId || errs.length === tries.length) { s.postId = undefined; throw new Error(errs.join(' | ')); }
          } else s.postId = await postFB(acc, { file: p.file, caption: p.caption.fb, asReel: p.fbReel });
          s.state = 'done';
          s.doneAt = new Date().toISOString();
          console.log(`✔ ${p.id} ${plat} ${s.postId}`);
        } catch (e) {
          s.state = 'error';
          s.error = e.message;
          console.error(`✘ ${p.id} ${plat}: ${e.message}`);
        }
        save(posts);
      }
      // TikTok: kirim ke inbox/draf
      const t = p.tiktok;
      if (t?.auto && t.state === 'pending') {
        t.state = 'posting'; save(posts);
        try {
          const acc = ttAccounts.find((a) => a.open_id === t.auto);
          if (!acc) throw new Error('akun TikTok sudah diputus');
          const caption = p.caption.tiktok || p.caption.ig || '';
          let mode = 'draft';
          if (tt.canDirect(acc)) {
            try {
              t.publishId = await tt.directPost(acc, p.file, caption);
              mode = 'posted';
            } catch (e) {
              if (!tt.isNotPublicError(e)) throw e;
              console.error(`… ${p.id} tiktok belum boleh posting publik (${e.message})`);
              // app belum diaudit: posting private (caption ikut) kalau diizinkan, lalu ubah ke publik di aplikasi
              if (process.env.TIKTOK_UNAUDITED_MODE === 'private') {
                t.publishId = await tt.directPost(acc, p.file, caption, 'SELF_ONLY');
                mode = 'private';
              }
            }
          }
          if (mode === 'draft') t.publishId = await tt.uploadToInbox(acc, p.file);
          saveTT(); // token mungkin diperbarui
          Object.assign(t, { state: { posted: 'posted', private: 'private', draft: 'sent' }[mode], sentAt: new Date().toISOString(), error: undefined, done: mode !== 'draft' || t.done });
          console.log(`✔ ${p.id} tiktok ${mode} ${t.publishId}`);
        } catch (e) {
          Object.assign(t, { state: 'error', error: e.message });
          console.error(`✘ ${p.id} tiktok: ${e.message}`);
        }
        save(posts);
      }
    }
  } finally { busy = false; }
}
// postingan yang macet "posting" saat server mati → coba ulang
for (const p of posts) {
  for (const s of Object.values(p.status)) if (s.state === 'posting') s.state = 'pending';
  if (p.tiktok?.state === 'posting') p.tiktok.state = 'pending';
}
setInterval(tick, 30000);
tick();

app.listen(PORT, () => console.log(`Autopost IG+FB jalan di http://0.0.0.0:${PORT}${process.env.APP_PASSWORD ? '' : '  (PERINGATAN: APP_PASSWORD belum diisi)'}`));
