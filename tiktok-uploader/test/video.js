// Tes: file video jadi (mp4/mov) diunggah apa adanya; campuran video+foto ditolak
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { spawnSync, spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const seen = { init: null, types: [], size: 0 };
const srv = http.createServer((req, res) => {
  let body = [];
  req.on('data', (d) => body.push(d));
  req.on('end', () => {
    body = Buffer.concat(body);
    const send = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    if (req.url === '/v2/post/publish/video/init/') {
      seen.init = JSON.parse(body);
      return send({ data: { publish_id: 'v1', upload_url: `http://127.0.0.1:${srv.address().port}/upload` }, error: { code: 'ok' } });
    }
    if (req.url === '/upload') { seen.types.push(req.headers['content-type']); seen.size += body.length; res.statusCode = 201; return res.end(); }
    if (req.url === '/v2/post/publish/status/fetch/') return send({ data: { status: 'PUBLISH_COMPLETE' }, error: { code: 'ok' } });
    res.statusCode = 404; res.end('{}');
  });
});
await new Promise((r) => srv.listen(0, r));

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ttvid-'));
const mov = path.join(work, 'klip.mov'), jpg = path.join(work, 'a.jpg');
spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=size=320x240:rate=10', '-t', '1', '-pix_fmt', 'yuv420p', mov]);
spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=200x200', '-frames:v', '1', jpg]);

const tokenFile = path.join(root, 'tokens.json');
fs.writeFileSync(tokenFile, JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: Date.now() + 3600e3 }));
const run = (args) => new Promise((resolve) => {
  const p = spawn('node', ['src/cli.js', 'post', ...args, '--direct', '--privacy', 'SELF_ONLY'], {
    cwd: root,
    env: { ...process.env, TIKTOK_CLIENT_KEY: 'k', TIKTOK_CLIENT_SECRET: 's', TIKTOK_API_BASE: `http://127.0.0.1:${srv.address().port}` },
  });
  let stdout = '', stderr = '';
  p.stdout.on('data', (d) => (stdout += d)); p.stderr.on('data', (d) => (stderr += d));
  p.on('close', (status) => resolve({ status, stdout, stderr }));
});

const ok = await run([mov, '-c', 'tes video']);
const mixed = await run([mov, jpg]);
fs.rmSync(tokenFile, { force: true });
srv.close();

assert.equal(ok.status, 0, ok.stderr);
assert.match(ok.stdout, /Mengupload video klip\.mov/);
assert.match(ok.stdout, /status=PUBLISH_COMPLETE/);
assert.equal(seen.init.post_info.privacy_level, 'SELF_ONLY');
assert.equal(seen.init.source_info.video_size, fs.statSync(mov).size);
assert.deepEqual(seen.types, ['video/quicktime']);
assert.equal(seen.size, fs.statSync(mov).size);
assert.notEqual(mixed.status, 0);
assert.match(mixed.stderr, /jangan campur/i);
console.log('TES VIDEO LULUS');
