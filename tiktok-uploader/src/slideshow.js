import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { cfg } from './config.js';

export const IMG_EXT = ['.jpg', '.jpeg', '.png', '.webp'];

export function hasFfmpeg() {
  return spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
}

/** Gabungkan foto jadi MP4 vertikal 1080x1920 (foto di-fit, tidak terpotong). */
export function makeSlideshow(files, outName = `slideshow-${Date.now()}.mp4`) {
  if (!hasFfmpeg()) throw new Error('ffmpeg tidak ditemukan. Install dulu (brew install ffmpeg / apt install ffmpeg).');
  fs.mkdirSync(cfg.tmpDir, { recursive: true });
  const out = path.join(cfg.tmpDir, outName);
  const sec = String(cfg.secondsPerPhoto);
  const args = ['-y', '-loglevel', 'error'];
  files.forEach((f) => args.push('-loop', '1', '-t', sec, '-i', f));
  const chains = files.map((_, i) =>
    `[${i}:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,setsar=1,fps=30,format=yuv420p[v${i}]`);
  const inputs = files.map((_, i) => `[v${i}]`).join('');
  args.push('-filter_complex', `${chains.join(';')};${inputs}concat=n=${files.length}:v=1:a=0[v]`,
    '-map', '[v]', '-c:v', 'libx264', '-preset', 'veryfast', '-movflags', '+faststart', out);
  const r = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg gagal: ' + (r.stderr || '').slice(0, 500));
  return out;
}

/** PNG -> JPEG (TikTok photo mode hanya terima JPEG/WEBP). */
export function toJpeg(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext !== '.png') return file;
  if (!hasFfmpeg()) throw new Error('Mode photo hanya menerima JPEG/WEBP; install ffmpeg untuk konversi PNG otomatis.');
  fs.mkdirSync(cfg.tmpDir, { recursive: true });
  const out = path.join(cfg.tmpDir, path.basename(file, ext) + '.jpg');
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-q:v', '2', out]);
  if (r.status !== 0) throw new Error('Konversi PNG gagal: ' + file);
  return out;
}
