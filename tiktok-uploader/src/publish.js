import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { cfg } from './config.js';
import { makeSlideshow, toJpeg, isVideoFile } from './slideshow.js';
import { useAccount } from './auth.js';
import { postPhotos, postVideo, waitForPublish } from './tiktok.js';

const MAX_PHOTOS = 35;

function fullCaption(caption) {
  return [caption ?? cfg.caption, cfg.hashtags].filter(Boolean).join(' ').trim();
}

/** Server statis sementara supaya TikTok bisa menarik foto (mode photo). */
function serveDir(dir, port) {
  const server = http.createServer((req, res) => {
    const f = path.join(dir, path.basename(decodeURIComponent(req.url.split('?')[0])));
    if (!fs.existsSync(f)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': f.endsWith('.webp') ? 'image/webp' : 'image/jpeg' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => server.listen(port, () => r(server)));
}

async function publishPhotoMode(files, opts) {
  if (!cfg.publicBaseUrl) throw new Error('Mode photo butuh PUBLIC_BASE_URL (URL publik yang menuju folder .tmp/serve, port 8080).');
  const dir = path.join(cfg.tmpDir, 'serve');
  fs.mkdirSync(dir, { recursive: true });
  const names = files.slice(0, MAX_PHOTOS).map((f, i) => {
    const jpg = toJpeg(f);
    const name = `${Date.now()}-${i}${path.extname(jpg).toLowerCase()}`;
    fs.copyFileSync(jpg, path.join(dir, name));
    return name;
  });
  const server = await serveDir(dir, Number(process.env.SERVE_PORT || 8080));
  try {
    const text = fullCaption(opts.caption);
    const id = await postPhotos({
      urls: names.map((n) => `${cfg.publicBaseUrl}/${n}`),
      title: text.split('\n')[0] || 'Foto', description: text,
      privacy: opts.privacy ?? cfg.privacy, draft: opts.draft ?? cfg.draft,
    });
    const status = await waitForPublish(id);
    return { publishId: id, status };
  } finally {
    server.close();
    names.forEach((n) => fs.rmSync(path.join(dir, n), { force: true }));
  }
}

async function publishVideoMode(files, opts) {
  const mp4 = makeSlideshow(files);
  try {
    const id = await postVideo({
      file: mp4, title: fullCaption(opts.caption),
      privacy: opts.privacy ?? cfg.privacy, draft: opts.draft ?? cfg.draft,
    });
    const status = await waitForPublish(id);
    return { publishId: id, status };
  } finally { fs.rmSync(mp4, { force: true }); }
}

/** Video jadi (mp4/mov) diunggah apa adanya, tanpa slideshow. */
async function publishReadyVideo(file, opts) {
  const id = await postVideo({
    file, title: fullCaption(opts.caption),
    privacy: opts.privacy ?? cfg.privacy, draft: opts.draft ?? cfg.draft,
  });
  const status = await waitForPublish(id);
  return { publishId: id, status };
}

/** Upload satu postingan: kumpulan foto (carousel/slideshow) ATAU satu file video. */
export function publish(files, opts = {}) {
  const vids = files.filter(isVideoFile);
  if (vids.length) {
    if (vids.length > 1 || vids.length !== files.length) {
      throw new Error('Satu postingan = satu video saja, atau beberapa foto. Jangan campur video dengan foto/video lain.');
    }
    useAccount(opts.account);
    return publishReadyVideo(vids[0], opts);
  }
  useAccount(opts.account);
  const mode = opts.mode ?? cfg.mode;
  return mode === 'photo' ? publishPhotoMode(files, opts) : publishVideoMode(files, opts);
}
