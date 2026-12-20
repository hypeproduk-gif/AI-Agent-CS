import fs from 'node:fs';
import { cfg } from './config.js';
import { getAccessToken } from './auth.js';

async function api(path, body) {
  const token = await getAccessToken();
  const res = await fetch(cfg.apiBase + path, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify(body || {}),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || (j.error && j.error.code !== 'ok')) {
    throw new Error(`TikTok API ${path}: ${j.error?.code || res.status} - ${j.error?.message || ''}`);
  }
  return j.data || {};
}

export const creatorInfo = () => api('/v2/post/publish/creator_info/query/');

export const fetchStatus = (publishId) => api('/v2/post/publish/status/fetch/', { publish_id: publishId });

/** Photo carousel (hanya JPEG/WEBP, maks 35, via PULL_FROM_URL). */
export async function postPhotos({ urls, title, description, privacy, draft }) {
  const body = {
    post_mode: draft ? 'MEDIA_UPLOAD' : 'DIRECT_POST',
    media_type: 'PHOTO',
    source_info: { source: 'PULL_FROM_URL', photo_cover_index: 0, photo_images: urls },
    post_info: { title: title.slice(0, 90), description: description.slice(0, 4000) },
  };
  if (!draft) {
    body.post_info.privacy_level = privacy;
    body.post_info.disable_comment = false;
    body.post_info.auto_add_music = true;
  }
  const d = await api('/v2/post/publish/content/init/', body);
  return d.publish_id;
}

/** Video via FILE_UPLOAD berpotongan (chunk). */
export async function postVideo({ file, title, privacy, draft }) {
  const size = fs.statSync(file).size;
  const MB = 1024 * 1024;
  let chunk = size, count = 1;
  if (size > 64 * MB) { chunk = 32 * MB; count = Math.floor(size / chunk); } // chunk terakhir menampung sisa

  const init = {
    source_info: { source: 'FILE_UPLOAD', video_size: size, chunk_size: chunk, total_chunk_count: count },
  };
  let path = '/v2/post/publish/inbox/video/init/';
  if (!draft) {
    path = '/v2/post/publish/video/init/';
    init.post_info = { title: title.slice(0, 2200), privacy_level: privacy, disable_comment: false };
  }
  const { publish_id, upload_url } = await api(path, init);

  const fd = fs.openSync(file, 'r');
  try {
    for (let i = 0; i < count; i++) {
      const start = i * chunk;
      const end = i === count - 1 ? size - 1 : start + chunk - 1;
      const buf = Buffer.alloc(end - start + 1);
      fs.readSync(fd, buf, 0, buf.length, start);
      const res = await fetch(upload_url, {
        method: 'PUT',
        headers: {
          'Content-Type': file.toLowerCase().endsWith('.mov') ? 'video/quicktime' : 'video/mp4',
          'Content-Length': String(buf.length),
          'Content-Range': `bytes ${start}-${end}/${size}`,
        },
        body: buf,
      });
      if (![200, 201, 206].includes(res.status)) throw new Error(`Upload chunk ${i + 1}/${count} gagal: HTTP ${res.status}`);
    }
  } finally { fs.closeSync(fd); }
  return publish_id;
}

export async function waitForPublish(publishId, { tries = 40, delayMs = 3000 } = {}) {
  for (let i = 0; i < tries; i++) {
    const s = await fetchStatus(publishId);
    if (s.status === 'PUBLISH_COMPLETE' || s.status === 'SEND_TO_USER_INBOX') return s;
    if (s.status === 'FAILED') throw new Error(`TikTok gagal memproses: ${s.fail_reason || 'unknown'}`);
    await new Promise((r) => setTimeout(r, delayMs));
  }
  throw new Error('Timeout menunggu status publish');
}
