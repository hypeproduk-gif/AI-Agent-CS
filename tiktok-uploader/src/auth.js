import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { cfg, requireCreds } from './config.js';

const SCOPES = 'user.info.basic,video.publish,video.upload';

async function tokenRequest(params) {
  const res = await fetch(`${cfg.apiBase}/v2/oauth/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_key: cfg.clientKey, client_secret: cfg.clientSecret, ...params }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) {
    throw new Error(`Token error: ${j.error || res.status} ${j.error_description || ''}`.trim());
  }
  const now = Date.now();
  return {
    access_token: j.access_token,
    refresh_token: j.refresh_token,
    open_id: j.open_id,
    scope: j.scope,
    expires_at: now + (j.expires_in - 60) * 1000,
    refresh_expires_at: now + (j.refresh_expires_in || 0) * 1000,
  };
}

// tokens.json: { "akun1": {...token}, "akun2": {...} }  (format lama satu-akun otomatis jadi "default")
function loadAll() {
  if (!fs.existsSync(cfg.tokenFile)) return {};
  const j = JSON.parse(fs.readFileSync(cfg.tokenFile, 'utf8'));
  return j.access_token ? { default: j } : j;
}
function save(account, t) {
  const all = loadAll(); all[account] = t;
  fs.writeFileSync(cfg.tokenFile, JSON.stringify(all, null, 2), { mode: 0o600 });
  return t;
}
export const listAccounts = () => Object.keys(loadAll());

// Akun yang sedang dipakai. Upload berjalan berurutan, jadi variabel sederhana ini aman.
let current = 'default';
export const useAccount = (name) => { current = name || 'default'; };

export async function getAccessToken() {
  requireCreds();
  const all = loadAll();
  let t = all[current];
  if (!t) {
    const have = Object.keys(all).join(', ') || '(belum ada)';
    throw new Error(`Akun "${current}" belum login. Jalankan: node src/cli.js auth --account ${current}  (akun tersedia: ${have})`);
  }
  if (Date.now() >= t.expires_at) {
    t = save(current, await tokenRequest({ grant_type: 'refresh_token', refresh_token: t.refresh_token }));
  }
  return t.access_token;
}

// TikTok memakai SHA256 yang di-encode HEX (bukan base64url) untuk code_challenge
const sha256hex = (s) => crypto.createHash('sha256').update(s).digest('hex');

const pkceFile = path.join(cfg.tmpDir, 'pkce.json');

export async function login({ pasted, account = 'default' } = {}) {
  requireCreds();
  current = account;
  let verifier = crypto.randomBytes(48).toString('base64url');
  if (pasted) {
    // lanjutkan login yang dimulai sebelumnya: verifier harus sama
    if (!fs.existsSync(pkceFile)) throw new Error('Jalankan "auth" tanpa --url dulu untuk membuat link login.');
    verifier = JSON.parse(fs.readFileSync(pkceFile, 'utf8')).verifier;
  } else {
    fs.mkdirSync(cfg.tmpDir, { recursive: true });
    fs.writeFileSync(pkceFile, JSON.stringify({ verifier }), { mode: 0o600 });
  }
  const state = crypto.randomBytes(8).toString('hex');
  const url = new URL(`${cfg.authBase}/v2/auth/authorize/`);
  url.search = new URLSearchParams({
    client_key: cfg.clientKey, scope: SCOPES, response_type: 'code',
    redirect_uri: cfg.redirectUri, state,
    code_challenge: sha256hex(verifier), code_challenge_method: 'S256',
  }).toString();

  if (!pasted) console.log('\nBuka link ini di browser lalu izinkan akses:\n\n' + url + '\n');

  const code = await new Promise((resolve, reject) => {
    const r = new URL(cfg.redirectUri);
    const isLocal = !pasted && ['localhost', '127.0.0.1'].includes(r.hostname);
    let server;
    const done = (c) => { server?.close(); resolve(c); };
    if (isLocal) {
      server = http.createServer((req, res) => {
        const u = new URL(req.url, cfg.redirectUri);
        if (u.pathname !== r.pathname) { res.writeHead(404).end(); return; }
        const c = u.searchParams.get('code');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(c ? '<h3>Berhasil login. Tutup tab ini dan kembali ke terminal.</h3>' : '<h3>Gagal: kode tidak ada.</h3>');
        c ? done(decodeURIComponent(c)) : reject(new Error(u.searchParams.get('error_description') || 'Login dibatalkan'));
      }).listen(Number(r.port) || 80, '127.0.0.1');
      console.log(`Menunggu callback di ${cfg.redirectUri} ...`);
    } else {
      if (!pasted) {
        console.log('Redirect URI bukan localhost. Setelah izinkan, salin URL tujuan redirect lalu jalankan:\n  node src/cli.js auth --url "<URL redirect>"');
        process.exit(0);
      }
    }
    if (pasted) {
      const c = new URL(pasted).searchParams.get('code');
      c ? done(c) : reject(new Error('URL tidak mengandung ?code='));
    }
  });

  return save(account, await tokenRequest({
    code, grant_type: 'authorization_code', redirect_uri: cfg.redirectUri, code_verifier: verifier,
  }));
}
