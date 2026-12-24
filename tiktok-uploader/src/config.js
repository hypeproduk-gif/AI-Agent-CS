import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// .env loader minimal (tanpa dependensi)
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const e = process.env;
export const cfg = {
  clientKey: e.TIKTOK_CLIENT_KEY || '',
  clientSecret: e.TIKTOK_CLIENT_SECRET || '',
  redirectUri: e.TIKTOK_REDIRECT_URI || 'http://127.0.0.1:3000/callback',
  apiBase: e.TIKTOK_API_BASE || 'https://open.tiktokapis.com',
  authBase: e.TIKTOK_AUTH_BASE || 'https://www.tiktok.com',
  mode: (e.UPLOAD_MODE || 'video').toLowerCase(),
  publicBaseUrl: (e.PUBLIC_BASE_URL || '').replace(/\/+$/, ''),
  privacy: e.PRIVACY_LEVEL || 'SELF_ONLY',
  draft: (e.DRAFT || 'true').toLowerCase() !== 'false',
  caption: e.DEFAULT_CAPTION || '',
  hashtags: e.DEFAULT_HASHTAGS || '',
  musicDir: path.join(ROOT, 'music'),
  musicDefault: (e.MUSIC_DEFAULT || '').trim(),
  secondsPerPhoto: Number(e.SECONDS_PER_PHOTO || 3),
  sheetUrl: e.SHEET_URL || '',
  tzOffset: e.TIMEZONE_OFFSET || '+07:00',
  bufferKey: e.BUFFER_API_KEY || '',
  bufferApi: e.BUFFER_API || 'https://api.buffer.com',
  bufferUpload: e.BUFFER_UPLOAD || 'https://uploads.buffer.com/uploads',
  bufferChannels: e.BUFFER_CHANNELS || '', // "toko1=<channelId>,toko2=<channelId>" (opsional)
  queueLimit: Number(e.BUFFER_QUEUE_LIMIT || 10),
  bufferAi: (e.BUFFER_AI_GENERATED || 'true').toLowerCase() !== 'false',
  bufferStateFile: path.join(ROOT, 'buffer-state.json'),
  stateFile: path.join(ROOT, 'state.json'),
  tokenFile: path.join(ROOT, 'tokens.json'),
  tmpDir: path.join(ROOT, '.tmp'),
};

export function requireCreds() {
  if (!cfg.clientKey || !cfg.clientSecret) {
    throw new Error('TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET belum diisi di .env');
  }
}
