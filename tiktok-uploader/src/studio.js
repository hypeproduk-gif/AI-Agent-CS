import fs from 'node:fs';
import path from 'node:path';
import { cfg, ROOT } from './config.js';
import { sheetCsvUrl, parseRows, download } from './sheet.js';

/**
 * Jadwalkan lewat TikTok Studio (web) dengan otomasi browser. TIDAK resmi: tampilan Studio bisa berubah
 * dan otomasi browser melanggar ketentuan TikTok. Butuh: npm i playwright (dan Google Chrome terpasang).
 */
const UPLOAD_URL = process.env.STUDIO_UPLOAD_URL || 'https://www.tiktok.com/tiktokstudio/upload?lang=en';
const MIN_LEAD = 20 * 60e3, MAX_LEAD = 29 * 24 * 3600e3; // Studio: 15 menit sampai 30 hari ke depan
const stateFile = path.join(ROOT, 'studio-state.json');
const loadState = () => (fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {});
const saveState = (s) => fs.writeFileSync(stateFile, JSON.stringify(s, null, 2));

async function launch(account) {
  let pw;
  try { pw = await import('playwright'); } catch { throw new Error('Pasang dulu: npm i playwright'); }
  const dir = path.join(ROOT, 'studio-profile', account);
  fs.mkdirSync(dir, { recursive: true });
  return pw.chromium.launchPersistentContext(dir, {
    channel: process.env.STUDIO_BROWSER || 'chrome', headless: process.env.STUDIO_HEADLESS === 'true',
    viewport: { width: 1280, height: 900 }, locale: 'en-US',
    ignoreDefaultArgs: ['--enable-automation'], args: ['--disable-blink-features=AutomationControlled'],
  });
}

/** Buka browser agar kamu login manual sekali per akun. Tutup jendelanya kalau sudah selesai. */
export async function studioLogin(account = 'default') {
  const ctx = await launch(account);
  const page = ctx.pages()[0] || (await ctx.newPage());
  await page.goto('https://www.tiktok.com/login');
  console.log(`Login ke akun "${account}" di jendela browser, lalu tutup jendelanya.`);
  await new Promise((r) => ctx.on('close', r));
}

const anyFrame = async (page, sel, timeout = 60000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    for (const f of page.frames()) { const l = f.locator(sel).first(); if (await l.count()) return l; }
    await page.waitForTimeout(500);
  }
  throw new Error(`Elemen tidak ketemu: ${sel}`);
};
const clickText = async (page, re, what, timeout = 15000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    for (const f of page.frames()) {
      const l = f.getByText(re).first();
      if (await l.count() && await l.isVisible()) { await l.click(); return; }
    }
    await page.waitForTimeout(400);
  }
  throw new Error(`Tidak menemukan: ${what}`);
};

/** Menit di Studio berkelipatan 5: bulatkan ke atas. */
export function slot(due) {
  const d = new Date(Math.ceil(due.getTime() / 300e3) * 300e3);
  return d;
}

async function scheduleOne(page, { files, caption, due, ai, dryRun }) {
  await page.goto(UPLOAD_URL, { waitUntil: 'domcontentloaded' });
  const input = await anyFrame(page, 'input[type="file"]', 90000);
  await input.setInputFiles(files);
  const editor = await anyFrame(page, '[contenteditable="true"]', 10 * 60e3); // muncul setelah file diterima
  await editor.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type(caption, { delay: 15 });
  await page.keyboard.type(' ');
  await page.keyboard.press('Escape');

  await clickText(page, /^(Schedule|Jadwalkan)$/i, 'pilihan "Schedule"');
  const when = slot(due), p2 = (n) => String(n).padStart(2, '0');
  // tanggal
  await (await anyFrame(page, '[class*="date-picker-input"], [class*="DatePicker"] input')).click();
  const days = (await anyFrame(page, '[class*="calendar-wrapper"]')).locator('span.day.valid, [class*="day"][class*="valid"]');
  await days.filter({ hasText: new RegExp(`^${when.getDate()}$`) }).first().click();
  // jam & menit
  await (await anyFrame(page, '[class*="time-picker-input"], [class*="TimePicker"] input')).click();
  await clickText(page, new RegExp(`^${p2(when.getHours())}$`), 'jam');
  await clickText(page, new RegExp(`^${p2(when.getMinutes())}$`), 'menit');
  await page.keyboard.press('Escape');
  if (ai) { try { await clickText(page, /AI-generated content/i, 'label AI', 3000); } catch {} }

  const shot = path.join(cfg.tmpDir, `studio-form-${Date.now()}.png`);
  fs.mkdirSync(cfg.tmpDir, { recursive: true });
  await page.screenshot({ path: shot, fullPage: true });
  if (dryRun) return { shot };
  const btn = page.getByRole('button', { name: /^(Schedule|Jadwalkan)$/i }).last();
  await btn.click();
  await page.waitForFunction(() => /scheduled|dijadwalkan|Manage your posts|content/i.test(document.body.innerText + location.href), null, { timeout: 120000 });
  return { shot };
}

export async function studioTick({ dryRun = false } = {}) {
  if (!cfg.sheetUrl) throw new Error('SHEET_URL belum diisi di .env');
  const res = await fetch(sheetCsvUrl(cfg.sheetUrl));
  if (!res.ok) throw new Error(`Gagal baca sheet (HTTP ${res.status})`);
  const rows = parseRows(await res.text());
  const state = loadState(), now = Date.now();
  const byAccount = {};
  for (const r of rows) {
    const st = state[r.id];
    if (['scheduled', 'gave_up', 'sending'].includes(st?.status)) continue;
    if (!r.due || !r.photos.length) continue;
    if (st?.status === 'failed' && now - st.at < 30 * 60e3) continue;
    const lead = r.due.getTime() - now;
    if (lead < MIN_LEAD) { state[r.id] = { status: 'gave_up', error: 'jadwal kurang dari 20 menit lagi / sudah lewat' }; continue; }
    if (lead > MAX_LEAD) continue; // belum masuk jendela 30 hari Studio
    (byAccount[r.akun || 'default'] ||= []).push(r);
  }
  saveState(state);
  for (const [account, list] of Object.entries(byAccount)) {
    let ctx;
    try { ctx = await launch(account); } catch (e) { console.error(e.message); continue; }
    const page = ctx.pages()[0] || (await ctx.newPage());
    for (const r of list.sort((a, b) => a.due - b.due)) {
      console.log(`Baris ${r.line} (${r.jadwal}, ${account}): ${dryRun ? 'ISI FORM saja (dry-run)' : 'jadwalkan di TikTok Studio'}`);
      fs.mkdirSync(cfg.tmpDir, { recursive: true });
      const dir = fs.mkdtempSync(path.join(cfg.tmpDir, 'studio-'));
      try {
        const files = [];
        for (const [i, u] of r.photos.entries()) files.push(await download(u, dir, i));
        if (!dryRun) { state[r.id] = { status: 'sending', at: Date.now() }; saveState(state); }
        const out = await scheduleOne(page, { files, caption: [r.caption, cfg.hashtags].filter(Boolean).join(' '), due: r.due, ai: r.ai ?? cfg.bufferAi, dryRun });
        if (!dryRun) state[r.id] = { status: 'scheduled', at: Date.now() };
        console.log(`  OK${dryRun ? ' (belum dikirim). Lihat ' + out.shot : ''}`);
      } catch (e) {
        const shot = path.join(cfg.tmpDir, `studio-error-${Date.now()}.png`);
        await page.screenshot({ path: shot, fullPage: true }).catch(() => {});
        const tries = (state[r.id]?.tries || 0) + 1;
        if (!dryRun) state[r.id] = { status: tries >= 3 ? 'gave_up' : 'failed', tries, error: e.message, at: Date.now() };
        console.error(`  GAGAL: ${e.message}\n  Screenshot: ${shot}`);
      } finally { fs.rmSync(dir, { recursive: true, force: true }); saveState(state); }
    }
    await ctx.close();
  }
}
