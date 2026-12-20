import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ttsheet-'));
const jpg = path.join(work, 'a.jpg');
spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=640x480', '-frames:v', '1', jpg]);

const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
const past = new Date(Date.now() - 3600e3), future = new Date(Date.now() + 86400e3);
const calls = [], auths = [];
let port;
const srv = http.createServer((req, res) => {
  const b = [];
  req.on('data', (d) => b.push(d));
  req.on('end', () => {
    calls.push(req.url); if (req.url.includes('video/init')) auths.push(req.headers.authorization);
    const j = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    if (req.url.startsWith('/sheet')) {
      return res.end(`jadwal,akun,caption,foto\n${fmt(past)},toko1,"Halo, dunia #fyp","http://127.0.0.1:${port}/img/1.jpg, http://127.0.0.1:${port}/img/2.jpg"\n${fmt(past)},toko2,kedua,http://127.0.0.1:${port}/img/1.jpg\n${fmt(future)},toko1,nanti,http://127.0.0.1:${port}/img/1.jpg\n`);
    }
    if (req.url.startsWith('/img/')) return res.end(fs.readFileSync(jpg));
    if (req.url.includes('video/init')) return j({ data: { publish_id: 'p9', upload_url: `http://127.0.0.1:${port}/upload` }, error: { code: 'ok' } });
    if (req.url === '/upload') { res.statusCode = 201; return res.end(); }
    if (req.url.includes('status/fetch')) return j({ data: { status: 'SEND_TO_USER_INBOX' }, error: { code: 'ok' } });
    res.statusCode = 404; res.end();
  });
});
await new Promise((r) => srv.listen(0, r)); port = srv.address().port;

fs.writeFileSync(path.join(root, 'tokens.json'), JSON.stringify({ toko1: { access_token: 'T1', refresh_token: 'y', expires_at: Date.now() + 3600e3 }, toko2: { access_token: 'T2', refresh_token: 'y', expires_at: Date.now() + 3600e3 } }));
fs.rmSync(path.join(root, 'state.json'), { force: true });
const env = { ...process.env, TIKTOK_CLIENT_KEY: 'k', TIKTOK_CLIENT_SECRET: 's', TIKTOK_API_BASE: `http://127.0.0.1:${port}`, SHEET_URL: `http://127.0.0.1:${port}/sheet`, SECONDS_PER_PHOTO: '1', TIMEZONE_OFFSET: (() => { const o = -new Date().getTimezoneOffset(); return `${o < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(o) / 60))}:${pad(Math.abs(o) % 60)}`; })() };
const run = () => new Promise((resolve) => {
  const p = spawn('node', ['src/cli.js', 'sheet', '--once', '--draft'], { cwd: root, env });
  let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  p.on('close', () => resolve(out));
});
const o1 = await run(); console.log(o1);
assert.match(o1, /OK publish_id=p9/);
assert.equal(calls.filter((c) => c.includes('video/init')).length, 2, 'hanya baris yang jatuh tempo diupload');
assert.deepEqual(auths.sort(), ['Bearer T1', 'Bearer T2'], 'tiap akun pakai token sendiri');
const o2 = await run(); // jalan lagi: tidak boleh upload ulang
assert.equal(calls.filter((c) => c.includes('video/init')).length, 2, 'tidak boleh dobel posting');
fs.rmSync(path.join(root, 'tokens.json'), { force: true }); fs.rmSync(path.join(root, 'state.json'), { force: true });
srv.close();
console.log('TES SHEET LULUS');
