// Fungsi Graph API bersama: posting video ke IG Reels & Facebook Page.
const fs = require('fs');
const path = require('path');

const V = () => process.env.GRAPH_VERSION || 'v21.0';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function graph(token, method, endpoint, params = {}) {
  const body = new URLSearchParams({ ...params, access_token: token });
  const base = `${process.env.GRAPH_BASE || 'https://graph.facebook.com'}/${V()}/${endpoint}`;
  const res = await fetch(method === 'GET' ? `${base}?${body}` : base, method === 'GET' ? {} : { method, body });
  const json = await res.json();
  if (json.error) throw new Error(json.error.error_user_msg || json.error.message);
  return json;
}

async function rupload(token, url, file) {
  const buf = fs.readFileSync(file);
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `OAuth ${token}`, offset: '0', file_size: String(buf.length) },
    body: buf,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error || json.success === false) throw new Error(`upload gagal: ${JSON.stringify(json)}`);
}

async function igQuota(acc) {
  const d = (await graph(acc.token, 'GET', `${acc.ig_id}/content_publishing_limit`, { fields: 'quota_usage,config' })).data?.[0];
  return d ? { used: d.quota_usage, total: d.config.quota_total } : null;
}

async function postIG(acc, { file, caption, cover, videoUrl }) {
  const IG = acc.ig_id, T = acc.token;
  const q = await igQuota(acc);
  if (q && q.used >= q.total) throw new Error(`kuota IG 24 jam habis (${q.used}/${q.total})`);
  const base = { media_type: 'REELS', caption, share_to_feed: 'true', ...(cover ? { cover_url: cover } : {}) };
  let ct;
  if (videoUrl) ct = await graph(T, 'POST', `${IG}/media`, { ...base, video_url: videoUrl });
  else {
    ct = await graph(T, 'POST', `${IG}/media`, { ...base, upload_type: 'resumable' });
    await rupload(T, ct.uri || `https://rupload.facebook.com/ig-api-upload/${V()}/${ct.id}`, file);
  }
  for (let i = 0; i < 180; i++) {
    const { status_code, status } = await graph(T, 'GET', ct.id, { fields: 'status_code,status' });
    if (status_code === 'FINISHED') return (await graph(T, 'POST', `${IG}/media_publish`, { creation_id: ct.id })).id;
    if (status_code === 'ERROR' || status_code === 'EXPIRED') throw new Error(`IG: ${status}`);
    await sleep(5000);
  }
  throw new Error('IG: proses video timeout');
}

async function postFB(acc, { file, caption, asReel }) {
  const PAGE = acc.page_id, T = acc.token;
  if (asReel) {
    const st = await graph(T, 'POST', `${PAGE}/video_reels`, { upload_phase: 'start' });
    await rupload(T, st.upload_url, file);
    await graph(T, 'POST', `${PAGE}/video_reels`, { upload_phase: 'finish', video_id: st.video_id, description: caption, video_state: 'PUBLISHED' });
    return st.video_id;
  }
  const fd = new FormData();
  fd.append('description', caption);
  fd.append('access_token', T);
  fd.append('source', new Blob([fs.readFileSync(file)]), path.basename(file));
  const json = await (await fetch(`https://graph-video.facebook.com/${V()}/${PAGE}/videos`, { method: 'POST', body: fd })).json();
  if (json.error) throw new Error(json.error.message);
  return json.id;
}

// tunggu container IG selesai diproses
async function igWait(T, id) {
  for (let i = 0; i < 180; i++) {
    const { status_code, status } = await graph(T, 'GET', id, { fields: 'status_code,status' });
    if (status_code === 'FINISHED') return;
    if (status_code === 'ERROR' || status_code === 'EXPIRED') throw new Error(`IG: ${status}`);
    await sleep(3000);
  }
  throw new Error('IG: proses media timeout');
}

// Feed 1 foto (IG hanya menerima JPEG lewat API)
async function postIGImage(acc, { imageUrl, caption }) {
  const IG = acc.ig_id, T = acc.token;
  const q = await igQuota(acc);
  if (q && q.used >= q.total) throw new Error(`kuota IG 24 jam habis (${q.used}/${q.total})`);
  const ct = await graph(T, 'POST', `${IG}/media`, { image_url: imageUrl, caption });
  await igWait(T, ct.id);
  return (await graph(T, 'POST', `${IG}/media_publish`, { creation_id: ct.id })).id;
}

// Carousel 2–10 item, foto (JPEG) dan/atau video
async function postIGCarousel(acc, { items, caption }) {
  const IG = acc.ig_id, T = acc.token;
  const q = await igQuota(acc);
  if (q && q.used >= q.total) throw new Error(`kuota IG 24 jam habis (${q.used}/${q.total})`);
  const children = [];
  for (const it of items) {
    const ch = await graph(T, 'POST', `${IG}/media`, it.kind === 'video'
      ? { media_type: 'VIDEO', video_url: it.url, is_carousel_item: 'true' }
      : { image_url: it.url, is_carousel_item: 'true' });
    children.push(ch.id);
  }
  for (const id of children) await igWait(T, id);
  const ct = await graph(T, 'POST', `${IG}/media`, { media_type: 'CAROUSEL', children: children.join(','), caption });
  await igWait(T, ct.id);
  return (await graph(T, 'POST', `${IG}/media_publish`, { creation_id: ct.id })).id;
}

// FB: 1 foto, atau beberapa foto dalam satu postingan (video di carousel dilewati)
async function postFBPhotos(acc, { urls, caption }) {
  const PAGE = acc.page_id, T = acc.token;
  if (urls.length === 1) return (await graph(T, 'POST', `${PAGE}/photos`, { url: urls[0], message: caption })).post_id;
  const ids = [];
  for (const u of urls) ids.push((await graph(T, 'POST', `${PAGE}/photos`, { url: u, published: 'false' })).id);
  const att = Object.fromEntries(ids.map((id, i) => [`attached_media[${i}]`, JSON.stringify({ media_fbid: id })]));
  return (await graph(T, 'POST', `${PAGE}/feed`, { message: caption, ...att })).id;
}

// token Page → info Page + IG yang tertaut
async function resolveAccount(token) {
  const page = await graph(token, 'GET', 'me', { fields: 'id,name,instagram_business_account{id,username}' });
  const ig = page.instagram_business_account;
  return { page_id: page.id, page_name: page.name, ig_id: ig?.id || null, ig_username: ig?.username || null, token };
}

module.exports = { graph, postIG, postFB, postIGImage, postIGCarousel, postFBPhotos, igQuota, resolveAccount };
