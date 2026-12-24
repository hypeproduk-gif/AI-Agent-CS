import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { cfg } from './config.js';

export const IMG_EXT = ['.jpg', '.jpeg', '.png', '.webp'];
export const VID_EXT = ['.mp4', '.mov'];
export const isVideoFile = (f) => VID_EXT.includes(path.extname(f).toLowerCase());

export function hasFfmpeg() {
  return spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
}

/** Gabungkan foto jadi MP4 vertikal 1080x1920 (foto di-fit, tidak terpotong). */
export function makeSlideshow(files, outName = `slideshow-${Date.now()}.mp4`, audio = null) {
  if (!hasFfmpeg()) throw new Error('ffmpeg tidak ditemukan. Install dulu (brew install ffmpeg / apt install ffmpeg).');
  fs.mkdirSync(cfg.tmpDir, { recursive: true });
  const out = path.join(cfg.tmpDir, outName);
  const sec = String(cfg.secondsPerPhoto);
  const args = ['-y', '-loglevel', 'error'];
  files.forEach((f) => args.push('-loop', '1', '-t', sec, '-i', f));
  const total = files.length * Number(sec);
  if (audio) args.push('-stream_loop', '-1', '-i', audio); // lagu diulang kalau lebih pendek dari video
  const chains = files.map((_, i) =>
    `[${i}:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,setsar=1,fps=30,format=yuv420p[v${i}]`);
  const inputs = files.map((_, i) => `[v${i}]`).join('');
  args.push('-filter_complex', `${chains.join(';')};${inputs}concat=n=${files.length}:v=1:a=0[v]`,
    '-map', '[v]', ...(audio ? ['-map', `${files.length}:a`, '-af', `afade=t=in:d=0.3,afade=t=out:st=${Math.max(0, total - 1)}:d=1`, '-c:a', 'aac', '-b:a', '192k', '-t', String(total)] : []),
    '-c:v', 'libx264', '-preset', 'veryfast', '-movflags', '+faststart', out);
  const r = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg gagal: ' + (r.stderr || '').slice(0, 500));
  return out;
}

/**
 * Siapkan foto untuk mode photo: selalu jadi JPEG, diperkecil agar maks 1080x1920
 * (batas ukuran TikTok, kalau lebih besar: picture_size_check_failed). Orientasi EXIF otomatis dibetulkan.
 */
export function toJpeg(file) {
  if (!hasFfmpeg()) throw new Error('Mode photo butuh ffmpeg untuk mengecilkan foto ke 1080x1920.');
  fs.mkdirSync(cfg.tmpDir, { recursive: true });
  const out = path.join(cfg.tmpDir, `${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`);
  const vf = "scale='min(1080,iw)':'min(1920,ih)':force_original_aspect_ratio=decrease";
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-vf', vf, '-frames:v', '1', '-q:v', '3', out]);
  if (r.status !== 0) throw new Error('Konversi foto gagal: ' + file + ' ' + String(r.stderr || ''));
  return out;
}
