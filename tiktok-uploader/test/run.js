// Tes end-to-end dengan server TikTok tiruan (tanpa akses internet / akun asli)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { spawnSync, spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const log = [];
let chunks = [];
const srv = http.createServer((req, res) => {
  let body = [];
  req.on('data', (d) => body.push(d));
  req.on('end', () => {
    body = Buffer.concat(body);
    const send = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    log.push(`${req.method} ${req.url}`);
    const u = req.url;
    if (u === '/v2/post/publish/inbox/video/init/' || u === '/v2/post/publish/video/init/') {
      const j = JSON.parse(body);
      assert.equal(j.source_info.source, 'FILE_UPLOAD');
      return send({ data: { publish_id: 'pub1', upload_url: `http://127.0.0.1:${srv.address().port}/upload` }, error: { code: 'ok' } });
    }
    if (u === '/upload') { chunks.push({ range: req.headers['content-range'], len: body.length }); res.statusCode = 201; return res.end(); }
    if (u === '/v2/post/publish/status/fetch/') return send({ data: { status: u && log.filter((l) => l.includes('status')).length > 1 ? 'SEND_TO_USER_INBOX' : 'PROCESSING_UPLOAD' }, error: { code: 'ok' } });
    res.statusCode = 404; res.end('{}');
  });
});
await new Promise((r) => srv.listen(0, r));

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ttup-'));
const imgs = [1, 2, 3].map((i) => {
  const f = path.join(work, `p${i}.jpg`);
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `color=c=${['red', 'green', 'blue'][i - 1]}:s=800x600`, '-frames:v', '1', f]);
  return f;
});

// token palsu (belum kedaluwarsa)
const tokenFile = path.join(root, 'tokens.json');
fs.writeFileSync(tokenFile, JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: Date.now() + 3600e3 }));

// spawn async: spawnSync akan memblokir server tiruan di proses yang sama
const r = await new Promise((resolve) => {
  const p = spawn('node', ['src/cli.js', 'post', ...imgs, '-c', 'tes #fyp', '--draft'], {
    cwd: root,
    env: { ...process.env, TIKTOK_CLIENT_KEY: 'k', TIKTOK_CLIENT_SECRET: 's', TIKTOK_API_BASE: `http://127.0.0.1:${srv.address().port}`, SECONDS_PER_PHOTO: '1' },
  });
  let stdout = '', stderr = '';
  p.stdout.on('data', (d) => (stdout += d)); p.stderr.on('data', (d) => (stderr += d));
  p.on('close', (status) => resolve({ status, stdout, stderr }));
});
fs.rmSync(tokenFile, { force: true });
srv.close();
console.log(r.stdout, r.stderr);
assert.equal(r.status, 0);
assert.match(r.stdout, /status=SEND_TO_USER_INBOX/);
assert.ok(log.includes('POST /v2/post/publish/inbox/video/init/'));
assert.equal(chunks.length, 1);
assert.match(chunks[0].range, /^bytes 0-\d+\/\d+$/);
console.log('SEMUA TES LULUS', log, chunks);
