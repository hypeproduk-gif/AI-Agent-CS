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
const { postIG, postFB, whoami } = require('./lib');

const PORT = Number(process.env.PORT || 8091);
const DATA = path.join(__dirname, 'data');
const UPLOADS = path.join(DATA, 'uploads');
const DB = path.join(DATA, 'posts.json');
fs.mkdirSync(UPLOADS, { recursive: true });

const load = () => (fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, 'utf8')) : []);
const save = (p) => fs.writeFileSync(DB, JSON.stringify(p, null, 2));
let posts = load();

const app = express();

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
    destination: UPLOADS,
    filename: (_, f, cb) => cb(null, `${Date.now()}-${f.originalname.replace(/[^\w.-]/g, '_')}`),
  }),
  limits: { fileSize: 1024 * 1024 * 1024 },
  fileFilter: (_, f, cb) => cb(null, /^video\//.test(f.mimetype)),
});

const view = (p) => ({ ...p, file: undefined, video: p.file ? `/media/${path.basename(p.file)}` : null });

app.get('/api/account', async (_, res) => {
  try { res.json(await whoami()); } catch (e) { res.status(500).json({ error: e.message }); }
});
app.get('/api/posts', (_, res) => res.json([...posts].sort((a, b) => b.at.localeCompare(a.at)).map(view)));

app.post('/api/posts', upload.single('video'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File video wajib diupload' });
  const b = req.body;
  const targets = [b.ig === 'on' && 'ig', b.fb === 'on' && 'fb'].filter(Boolean);
  if (!targets.length) return res.status(400).json({ error: 'Pilih minimal IG atau FB' });
  const at = b.at ? new Date(`${b.at}:00+07:00`) : new Date();
  if (isNaN(at)) return res.status(400).json({ error: 'Jadwal tidak valid' });
  const post = {
    id: crypto.randomUUID().slice(0, 8),
    name: req.file.originalname,
    file: req.file.path,
    at: at.toISOString(),
    caption: { ig: b.caption_ig || '', fb: b.caption_fb || b.caption_ig || '' },
    cover: b.cover || '',
    fbReel: b.fb_type !== 'video',
    status: Object.fromEntries(targets.map((t) => [t, { state: 'pending' }])),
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

app.delete('/api/posts/:id', (req, res) => {
  const p = posts.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).end();
  if (Object.values(p.status).some((s) => s.state === 'posting')) return res.status(409).json({ error: 'Sedang diposting' });
  posts = posts.filter((x) => x !== p);
  save(posts);
  if (p.file) fs.rm(p.file, { force: true }, () => {});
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
          s.postId = plat === 'ig'
            ? await postIG({ file: p.file, caption: p.caption.ig, cover: p.cover })
            : await postFB({ file: p.file, caption: p.caption.fb, asReel: p.fbReel });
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
    }
  } finally { busy = false; }
}
// postingan yang macet "posting" saat server mati → coba ulang
for (const p of posts) for (const s of Object.values(p.status)) if (s.state === 'posting') s.state = 'pending';
setInterval(tick, 30000);
tick();

app.listen(PORT, () => console.log(`Autopost IG+FB jalan di http://0.0.0.0:${PORT}${process.env.APP_PASSWORD ? '' : '  (PERINGATAN: APP_PASSWORD belum diisi)'}`));
