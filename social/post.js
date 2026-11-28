#!/usr/bin/env node
// Auto-post ke Instagram (Business/Creator) & Facebook Page via Meta Graph API.
// Node 18+, tanpa dependency. Pakai: node social/post.js [--dry-run]
// Env: META_PAGE_TOKEN, FB_PAGE_ID, IG_USER_ID, (opsional) GRAPH_VERSION
const fs = require('fs');
const path = require('path');

const V = process.env.GRAPH_VERSION || 'v21.0';
const API = `https://graph.facebook.com/${V}`;
const TOKEN = process.env.META_PAGE_TOKEN;
const PAGE = process.env.FB_PAGE_ID;
const IG = process.env.IG_USER_ID;
const DRY = process.argv.includes('--dry-run');
const QUEUE = path.join(__dirname, 'queue.json');
const STATE = path.join(__dirname, 'posted.json');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const load = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);

async function g(method, endpoint, params = {}) {
  const body = new URLSearchParams({ ...params, access_token: TOKEN });
  const url = method === 'GET' ? `${API}/${endpoint}?${body}` : `${API}/${endpoint}`;
  const res = await fetch(url, method === 'GET' ? {} : { method, body });
  const json = await res.json();
  if (json.error) throw new Error(`${endpoint}: ${json.error.message}`);
  return json;
}

// ---------- Instagram ----------
async function igWait(id) {
  for (let i = 0; i < 60; i++) {
    const { status_code } = await g('GET', id, { fields: 'status_code' });
    if (status_code === 'FINISHED') return;
    if (status_code === 'ERROR' || status_code === 'EXPIRED') throw new Error(`IG container ${id} ${status_code}`);
    await sleep(5000);
  }
  throw new Error(`IG container ${id} timeout`);
}
// caption bisa string (sama semua platform) atau objek { ig, fb, default }
const cap = (p, plat) => (typeof p.caption === 'object' && p.caption ? (p.caption[plat] ?? p.caption.default ?? '') : p.caption || '');
const isVideo = (u) => /\.(mp4|mov)(\?|$)/i.test(u);

async function igPost(p) {
  const caption = cap(p, 'ig');
  const lim = await g('GET', `${IG}/content_publishing_limit`, { fields: 'quota_usage,config' });
  const d = lim.data?.[0];
  if (d && d.quota_usage >= d.config.quota_total) throw new Error(`IG kuota 24 jam habis (${d.quota_usage}/${d.config.quota_total})`);

  let c;
  if (p.type === 'carousel') {
    const children = [];
    for (const u of p.media) {
      const ch = await g('POST', `${IG}/media`, isVideo(u)
        ? { media_type: 'VIDEO', video_url: u, is_carousel_item: 'true' }
        : { image_url: u, is_carousel_item: 'true' });
      await igWait(ch.id);
      children.push(ch.id);
    }
    c = await g('POST', `${IG}/media`, { media_type: 'CAROUSEL', children: children.join(','), caption });
  } else if (p.type === 'reel') {
    c = await g('POST', `${IG}/media`, { media_type: 'REELS', video_url: p.media[0], caption, share_to_feed: 'true', ...(p.cover ? { cover_url: p.cover } : {}) });
  } else if (p.type === 'story') {
    c = await g('POST', `${IG}/media`, isVideo(p.media[0]) ? { media_type: 'STORIES', video_url: p.media[0] } : { media_type: 'STORIES', image_url: p.media[0] });
  } else if (p.type === 'image') {
    c = await g('POST', `${IG}/media`, { image_url: p.media[0], caption });
  } else throw new Error(`IG tidak mendukung type "${p.type}"`);
  await igWait(c.id);
  const pub = await g('POST', `${IG}/media_publish`, { creation_id: c.id });
  return pub.id;
}

// ---------- Facebook Page ----------
async function fbPost(p) {
  const msg = cap(p, 'fb');
  if (p.type === 'text') return (await g('POST', `${PAGE}/feed`, { message: msg, ...(p.link ? { link: p.link } : {}) })).id;
  if (p.type === 'image') return (await g('POST', `${PAGE}/photos`, { url: p.media[0], message: msg })).id;
  if (p.type === 'reel') return (await g('POST', `${PAGE}/videos`, { file_url: p.media[0], description: msg })).id;
  if (p.type === 'carousel') {
    const ids = [];
    for (const u of p.media.filter((u) => !isVideo(u))) ids.push((await g('POST', `${PAGE}/photos`, { url: u, published: 'false' })).id);
    const att = Object.fromEntries(ids.map((id, i) => [`attached_media[${i}]`, JSON.stringify({ media_fbid: id })]));
    return (await g('POST', `${PAGE}/feed`, { message: msg, ...att })).id;
  }
  if (p.type === 'story') {
    const photo = await g('POST', `${PAGE}/photos`, { url: p.media[0], published: 'false' });
    return (await g('POST', `${PAGE}/photo_stories`, { photo_id: photo.id })).post_id;
  }
  throw new Error(`FB tidak mendukung type "${p.type}"`);
}

(async () => {
  if (!DRY && (!TOKEN || !PAGE || !IG)) { console.error('Set META_PAGE_TOKEN, FB_PAGE_ID, IG_USER_ID'); process.exit(1); }
  const queue = load(QUEUE, []);
  const state = load(STATE, {});
  const now = Date.now();
  let failed = 0;

  for (const p of queue) {
    if (new Date(p.at).getTime() > now) continue;
    for (const plat of p.platforms || ['ig', 'fb']) {
      const key = `${p.id}:${plat}`;
      if (state[key]?.post_id) continue;
      if (DRY) { console.log(`[dry] ${key} ${p.type}`); continue; }
      try {
        const id = plat === 'ig' ? await igPost(p) : await fbPost(p);
        state[key] = { post_id: id, at: new Date().toISOString() };
        console.log(`OK ${key} -> ${id}`);
      } catch (e) {
        failed++;
        state[key] = { error: e.message, tries: (state[key]?.tries || 0) + 1, at: new Date().toISOString() };
        console.error(`GAGAL ${key}: ${e.message}`);
      }
      fs.writeFileSync(STATE, JSON.stringify(state, null, 2) + '\n');
    }
  }
  process.exit(failed ? 1 : 0);
})();
