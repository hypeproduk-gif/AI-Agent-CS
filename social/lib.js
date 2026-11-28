// Fungsi Graph API bersama: posting video ke IG Reels & Facebook Page.
const fs = require('fs');
const path = require('path');

const V = () => process.env.GRAPH_VERSION || 'v21.0';
const TOKEN = () => process.env.META_PAGE_TOKEN;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function graph(method, endpoint, params = {}) {
  const body = new URLSearchParams({ ...params, access_token: TOKEN() });
  const base = `https://graph.facebook.com/${V()}/${endpoint}`;
  const res = await fetch(method === 'GET' ? `${base}?${body}` : base, method === 'GET' ? {} : { method, body });
  const json = await res.json();
  if (json.error) throw new Error(json.error.error_user_msg || json.error.message);
  return json;
}

async function rupload(url, file) {
  const buf = fs.readFileSync(file);
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `OAuth ${TOKEN()}`, offset: '0', file_size: String(buf.length) },
    body: buf,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error || json.success === false) throw new Error(`upload gagal: ${JSON.stringify(json)}`);
}

async function igQuota() {
  const d = (await graph('GET', `${process.env.IG_USER_ID}/content_publishing_limit`, { fields: 'quota_usage,config' })).data?.[0];
  return d ? { used: d.quota_usage, total: d.config.quota_total } : null;
}

async function postIG({ file, caption, cover }) {
  const IG = process.env.IG_USER_ID;
  const q = await igQuota();
  if (q && q.used >= q.total) throw new Error(`kuota IG 24 jam habis (${q.used}/${q.total})`);
  const ct = await graph('POST', `${IG}/media`, {
    media_type: 'REELS', upload_type: 'resumable', caption, share_to_feed: 'true', ...(cover ? { cover_url: cover } : {}),
  });
  await rupload(ct.uri || `https://rupload.facebook.com/ig-api-upload/${V()}/${ct.id}`, file);
  for (let i = 0; i < 180; i++) {
    const { status_code, status } = await graph('GET', ct.id, { fields: 'status_code,status' });
    if (status_code === 'FINISHED') return (await graph('POST', `${IG}/media_publish`, { creation_id: ct.id })).id;
    if (status_code === 'ERROR' || status_code === 'EXPIRED') throw new Error(`IG: ${status}`);
    await sleep(5000);
  }
  throw new Error('IG: proses video timeout');
}

async function postFB({ file, caption, asReel }) {
  const PAGE = process.env.FB_PAGE_ID;
  if (asReel) {
    const st = await graph('POST', `${PAGE}/video_reels`, { upload_phase: 'start' });
    await rupload(st.upload_url, file);
    await graph('POST', `${PAGE}/video_reels`, { upload_phase: 'finish', video_id: st.video_id, description: caption, video_state: 'PUBLISHED' });
    return st.video_id;
  }
  const fd = new FormData();
  fd.append('description', caption);
  fd.append('access_token', TOKEN());
  fd.append('source', new Blob([fs.readFileSync(file)]), path.basename(file));
  const json = await (await fetch(`https://graph-video.facebook.com/${V()}/${PAGE}/videos`, { method: 'POST', body: fd })).json();
  if (json.error) throw new Error(json.error.message);
  return json.id;
}

async function whoami() {
  const [page, ig] = await Promise.all([
    graph('GET', process.env.FB_PAGE_ID, { fields: 'name' }),
    graph('GET', process.env.IG_USER_ID, { fields: 'username' }),
  ]);
  return { page: page.name, ig: ig.username, quota: await igQuota().catch(() => null) };
}

module.exports = { graph, postIG, postFB, whoami, igQuota };
