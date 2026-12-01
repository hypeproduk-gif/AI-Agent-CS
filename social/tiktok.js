// TikTok Content Posting API — "upload ke inbox" (video masuk notifikasi/draf TikTok, diselesaikan di aplikasi).
// Butuh app di developers.tiktok.com dengan Login Kit + Content Posting API, scope user.info.basic,video.upload.
const fs = require('fs');
const crypto = require('crypto');

const API = process.env.TIKTOK_API_BASE || 'https://open.tiktokapis.com/v2';
const KEY = () => process.env.TIKTOK_CLIENT_KEY;
const SECRET = () => process.env.TIKTOK_CLIENT_SECRET;
const enabled = () => !!(KEY() && SECRET());

function authUrl(redirectUri, state) {
  const q = new URLSearchParams({
    client_key: KEY(), scope: 'user.info.basic,video.upload', response_type: 'code', redirect_uri: redirectUri, state,
  });
  return `https://www.tiktok.com/v2/auth/authorize/?${q}`;
}

async function tokenRequest(params) {
  const res = await fetch(`${API}/oauth/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_key: KEY(), client_secret: SECRET(), ...params }),
  });
  const j = await res.json();
  if (j.error && j.error !== 'ok') throw new Error(`${j.error}: ${j.error_description || ''}`);
  const now = Date.now();
  return {
    open_id: j.open_id, access_token: j.access_token, refresh_token: j.refresh_token,
    expires_at: now + (j.expires_in - 60) * 1000, refresh_expires_at: now + j.refresh_expires_in * 1000,
  };
}

const exchangeCode = (code, redirectUri) => tokenRequest({ code, grant_type: 'authorization_code', redirect_uri: redirectUri });

// pastikan access token masih berlaku (24 jam), perbarui pakai refresh token (365 hari)
async function fresh(acc) {
  if (acc.expires_at > Date.now()) return acc;
  if (acc.refresh_expires_at < Date.now()) throw new Error('login TikTok kedaluwarsa, hubungkan ulang akun');
  Object.assign(acc, await tokenRequest({ grant_type: 'refresh_token', refresh_token: acc.refresh_token }));
  return acc;
}

async function api(acc, method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${acc.access_token}`, 'Content-Type': 'application/json; charset=UTF-8' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await res.json();
  if (j.error && j.error.code !== 'ok') throw new Error(`TikTok: ${j.error.code} ${j.error.message || ''}`.trim());
  return j.data;
}

async function userInfo(acc) {
  return (await api(acc, 'GET', '/user/info/?fields=open_id,display_name,avatar_url')).user;
}

// Kirim video ke inbox TikTok. Caption tidak bisa diisi lewat API ini (diisi di aplikasi).
async function uploadToInbox(acc, file) {
  await fresh(acc);
  const size = fs.statSync(file).size;
  const MB = 1024 * 1024;
  // < 64MB: satu potong. Lebih besar: potongan 10MB, sisa digabung ke potongan terakhir.
  const chunk = size <= 64 * MB ? size : 10 * MB;
  const count = size <= 64 * MB ? 1 : Math.floor(size / chunk);
  const init = await api(acc, 'POST', '/post/publish/inbox/video/init/', {
    source_info: { source: 'FILE_UPLOAD', video_size: size, chunk_size: chunk, total_chunk_count: count },
  });
  const fd = fs.openSync(file, 'r');
  try {
    for (let i = 0; i < count; i++) {
      const start = i * chunk, end = i === count - 1 ? size - 1 : start + chunk - 1;
      const buf = Buffer.alloc(end - start + 1);
      fs.readSync(fd, buf, 0, buf.length, start);
      const r = await fetch(init.upload_url, {
        method: 'PUT',
        headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(buf.length), 'Content-Range': `bytes ${start}-${end}/${size}` },
        body: buf,
      });
      if (!r.ok) throw new Error(`TikTok upload potongan ${i + 1}/${count} gagal: HTTP ${r.status} ${await r.text()}`);
    }
  } finally { fs.closeSync(fd); }
  // tunggu TikTok selesai memproses
  for (let i = 0; i < 60; i++) {
    const st = await api(acc, 'POST', '/post/publish/status/fetch/', { publish_id: init.publish_id });
    if (st.status === 'SEND_TO_USER_INBOX' || st.status === 'PUBLISH_COMPLETE') return init.publish_id;
    if (st.status === 'FAILED') throw new Error(`TikTok: ${st.fail_reason || 'gagal diproses'}`);
    await new Promise((r) => setTimeout(r, 5000));
  }
  return init.publish_id; // masih diproses, biasanya tetap masuk inbox
}

const newState = () => crypto.randomBytes(16).toString('hex');

module.exports = { enabled, authUrl, exchangeCode, fresh, userInfo, uploadToInbox, newState };
