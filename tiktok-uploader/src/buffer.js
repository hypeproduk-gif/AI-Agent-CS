import fs from 'node:fs';
import path from 'node:path';
import { cfg } from './config.js';

/** Klien tipis untuk API Buffer (GraphQL + upload). Tanpa dependensi. */

async function post(url, body, headers) {
  const res = await fetch(url, { method: 'POST', body, headers });
  const text = await res.text();
  if (!res.ok) throw Object.assign(new Error(`Buffer HTTP ${res.status}: ${text.slice(0, 300)}`), { definite: res.status < 500 });
  return text ? JSON.parse(text) : {};
}

export async function gql(query) {
  if (!cfg.bufferKey) throw new Error('BUFFER_API_KEY belum diisi di .env');
  const out = await post(cfg.bufferApi, JSON.stringify({ query }), {
    'Content-Type': 'application/json', Authorization: `Bearer ${cfg.bufferKey}`,
  });
  if (out.errors?.length) throw Object.assign(new Error(out.errors[0].message || 'error Buffer'), { definite: true });
  return out.data;
}

const q = JSON.stringify; // string literal GraphQL

/** Semua channel TikTok di semua organisasi: [{id, name, org}] */
export async function tiktokChannels() {
  const orgs = (await gql('query { account { organizations { id } } }')).account.organizations;
  const out = [];
  for (const org of orgs) {
    const chs = (await gql(`query { channels(input: {organizationId: ${q(org.id)}}) { id name service } }`)).channels;
    for (const c of chs) if (c.service === 'tiktok') out.push({ id: c.id, name: c.name, org: org.id });
  }
  return out;
}

const bare = (s) => String(s || '').trim().replace(/^@/, '').toLowerCase();

/** Petakan nilai kolom "akun" ke channel Buffer: BUFFER_CHANNELS dulu, lalu nama channel. */
export function pickChannel(channels, akun) {
  const map = Object.fromEntries(cfg.bufferChannels.split(',').map((x) => x.split('=').map((y) => y.trim())).filter((x) => x[1]).map(([k, v]) => [bare(k), v]));
  const a = bare(akun);
  if (a && map[a]) return channels.find((c) => c.id === map[a]) || null;
  if (a) return channels.find((c) => bare(c.name) === a) || null;
  return channels.length === 1 ? channels[0] : null;
}

export async function uploadAsset(org, file) {
  const body = fs.readFileSync(file);
  const name = path.basename(file);
  const b64 = (s) => Buffer.from(s).toString('base64');
  const out = await post(cfg.bufferUpload, body, {
    Authorization: `Bearer ${cfg.bufferKey}`, 'Tus-Resumable': '1.0.0',
    'Content-Type': 'application/offset+octet-stream', 'Upload-Length': String(body.length),
    'Upload-Metadata': `filename ${b64(name)},organizationId ${b64(org)}`,
  });
  const id = (out.asset || out).id;
  if (!id) throw new Error(`Upload Buffer tidak mengembalikan ID: ${JSON.stringify(out).slice(0, 200)}`);
  return id;
}

/** Buat post terjadwal. kind: 'image' | 'video'. Mengembalikan id post. */
export async function createPost({ channel, caption, due, kind, assets, ai }) {
  const dueAt = due.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const list = assets.map((a) => `{${kind}: {id: ${q(a)}}}`).join(', ');
  const res = (await gql(`mutation { createPost(input: {
    text: ${q(caption)}, channelId: ${q(channel)}, schedulingType: automatic, mode: customScheduled, dueAt: ${q(dueAt)},
    assets: [${list}], metadata: {tiktok: {isAiGenerated: ${ai ? 'true' : 'false'}}}
  }) { ... on PostActionSuccess { post { id } } ... on MutationError { message } } }`)).createPost;
  if (!res?.post?.id) throw Object.assign(new Error(res?.message || 'Ditolak Buffer'), { definite: true });
  return res.post.id;
}
