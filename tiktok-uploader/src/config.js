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
  redirectUri: e.TIKTOK_REDIRECT_URI || 'http://localhost:3000/callback',
  apiBase: e.TIKTOK_API_BASE || 'https://open.tiktokapis.com',
  authBase: e.TIKTOK_AUTH_BASE || 'https://www.tiktok.com',
  mode: (e.UPLOAD_MODE || 'video').toLowerCase(),
  publicBaseUrl: (e.PUBLIC_BASE_URL || '').replace(/\/+$/, ''),
  privacy: e.PRIVACY_LEVEL || 'SELF_ONLY',
  draft: (e.DRAFT || 'true').toLowerCase() !== 'false',
  caption: e.DEFAULT_CAPTION || '',
  hashtags: e.DEFAULT_HASHTAGS || '',
  secondsPerPhoto: Number(e.SECONDS_PER_PHOTO || 3),
  sheetUrl: e.SHEET_URL || '',
  tzOffset: e.TIMEZONE_OFFSET || '+07:00',
  stateFile: path.join(ROOT, 'state.json'),
  tokenFile: path.join(ROOT, 'tokens.json'),
  tmpDir: path.join(ROOT, '.tmp'),
};

export function requireCreds() {
  if (!cfg.clientKey || !cfg.clientSecret) {
    throw new Error('TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET belum diisi di .env');
  }
}
