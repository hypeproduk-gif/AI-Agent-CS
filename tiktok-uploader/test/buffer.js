import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ttbuf-'));
const jpg = path.join(work, 'a.jpg');
spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=640x480', '-frames:v', '1', jpg]);

const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
const posts = [], uploads = [];
let port;
const srv = http.createServer((req, res) => {
  const b = [];
  req.on('data', (d) => b.push(d));
  req.on('end', () => {
    const body = Buffer.concat(b);
    const j = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    if (req.url === '/sheet') {
      const rows = [];
      for (let i = 1; i <= 12; i++) rows.push(`${fmt(new Date(Date.now() + i * 3600e3))},toko1,"post ${i}, #fyp",http://127.0.0.1:${port}/img/1.jpg http://127.0.0.1:${port}/img/2.jpg`);
      rows.push(`${fmt(new Date(Date.now() + 7200e3))},@toko2,dua,http://127.0.0.1:${port}/img/1.jpg`);
      rows.push(`${fmt(new Date(Date.now() + 7200e3))},salah,ngawur,http://127.0.0.1:${port}/img/1.jpg`);
      return res.end(`jadwal,akun,caption,foto\n${rows.join('\n')}\n`);
    }
    if (req.url.startsWith('/img/')) return res.end(fs.readFileSync(jpg));
    if (req.url === '/uploads') { assert.equal(req.headers.authorization, 'Bearer KEY'); uploads.push(body.length); return j({ asset: { id: `a${uploads.length}` } }); }
    if (req.url === '/gql') {
      assert.equal(req.headers.authorization, 'Bearer KEY');
      const q = JSON.parse(body).query;
      if (q.includes('organizations')) return j({ data: { account: { organizations: [{ id: 'org1' }] } } });
      if (q.includes('channels(')) return j({ data: { channels: [
        { id: 'c1', name: 'toko1', service: 'tiktok' }, { id: 'c2', name: 'toko2', service: 'tiktok' },
        { id: 'c3', name: 'toko3', service: 'tiktok' }, { id: 'x', name: 'toko1', service: 'instagram' }] } });
      if (q.includes('createPost')) { posts.push(q); return j({ data: { createPost: { post: { id: `p${posts.length}` } } } }); }
    }
    res.statusCode = 404; res.end();
  });
});
await new Promise((r) => srv.listen(0, r)); port = srv.address().port;

fs.rmSync(path.join(root, 'buffer-state.json'), { force: true });
const env = { ...process.env, BUFFER_API_KEY: 'KEY', BUFFER_API: `http://127.0.0.1:${port}/gql`, BUFFER_UPLOAD: `http://127.0.0.1:${port}/uploads`,
  SHEET_URL: `http://127.0.0.1:${port}/sheet`, TIMEZONE_OFFSET: (() => { const o = -new Date().getTimezoneOffset(); return `${o < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(o) / 60))}:${pad(Math.abs(o) % 60)}`; })() };
const run = (...args) => new Promise((resolve) => {
  const p = spawn('node', ['src/cli.js', 'buffer', ...args], { cwd: root, env });
  let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  p.on('close', () => resolve(out));
});

const ch = await run('channels');
assert.match(ch, /toko1\tc1/); assert.doesNotMatch(ch, /\tx/, 'hanya channel TikTok');

const o1 = await run('--once'); console.log(o1);
assert.equal(posts.length, 11, '10 untuk toko1 (batas antrean) + 1 toko2');
assert.equal(posts.filter((q) => q.includes('channelId: "c1"')).length, 10);
assert.equal(posts.filter((q) => q.includes('channelId: "c2"')).length, 1);
assert.match(o1, /akun "salah" tidak cocok/);
assert.ok(posts[0].includes('post 1, #fyp') && posts[0].includes('isAiGenerated: true'));
assert.equal((posts[0].match(/image: \{id:/g) || []).length, 2, 'carousel = 2 asset gambar');

const o2 = await run('--once');
assert.equal(posts.length, 11, 'putaran kedua tidak mengirim dobel & antrean masih penuh');

// dua post toko1 sudah "tayang" -> dua slot kosong terisi
const f = path.join(root, 'buffer-state.json'); const st = JSON.parse(fs.readFileSync(f));
let n = 0; for (const v of Object.values(st)) if (v.channel === 'c1' && n < 2) { v.due = Date.now() - 1000; n++; }
fs.writeFileSync(f, JSON.stringify(st));
await run('--once');
assert.equal(posts.length, 13, 'slot kosong terisi lagi');
assert.equal(posts.filter((q) => q.includes('channelId: "c1"')).length, 12);

fs.rmSync(f, { force: true }); srv.close();
console.log('TES BUFFER LULUS');
