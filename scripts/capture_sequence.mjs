/**
 * scripts/capture_sequence.mjs — render deterministik: halaman → deret JPEG → MP4.
 *
 * Latar belakang: `npx hyperframes render` memakai jalur screenshot + encoder
 * streaming. Di mesin tanpa GPU (SwiftShader) compositor bisa mati setelah
 * ribuan frame sehingga ekor video jadi hitam, dan pipe encoder memperlambat
 * capture (1,0 fps). Skrip ini:
 *   · menangkap per frame dengan JPEG (≈3,6 fps, PNG 4× lebih lambat),
 *   · menyimpan deret frame ke disk sehingga bisa di-resume,
 *   · me-restart Chrome tiap N frame (menghindari degradasi halaman panjang),
 *   · mendeteksi frame hitam (ukuran file kecil) lalu menangkap ulang,
 *   · meng-encode satu kali dengan ffmpeg + audio master.
 *
 *   node scripts/capture_sequence.mjs --out renders/kamar-07.mp4
 *   node scripts/capture_sequence.mjs --from 87.8 --to 92.7 --out /tmp/tail.mp4
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const BASE = arg('url', 'http://127.0.0.1:8123/index.html');
const DIR = arg('dir', '/tmp/frames');
const OUT = arg('out', 'renders/kamar-07.mp4');
const AUDIO = arg('audio', 'public/audio/horror_master_mix.mp3');
const FROM = Number(arg('from', '0'));
const TO = Number(arg('to', '92.61'));
const FPS = Number(arg('fps', '30'));
const CHUNK = Number(arg('chunk', '600'));
const CRF = arg('crf', '23');
const QUALITY = Number(arg('quality', '95'));
const CHROME = process.env.HF_CHROME || '/opt/hf-browser/chrome-headless-shell';
const FFMPEG = process.env.HF_FFMPEG || '/opt/hf-bin/ffmpeg';
const BLACK_BYTES = Number(arg('black-bytes', '12000'));

const LAUNCH_ARGS = [
  '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
  '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--no-zygote', '--in-process-gpu', '--disable-gpu-sandbox',
  '--font-render-hinting=none', '--hide-scrollbars',
];

const first = Math.round(FROM * FPS);
const last = Math.round(TO * FPS);
const total = last - first;
const framePath = (i) => path.join(DIR, `frame_${String(i).padStart(5, '0')}.jpg`);

fs.mkdirSync(DIR, { recursive: true });
fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });

const seek = (page, t) => page.evaluate((tt) => {
  const tl = window.__timelines['arsip-malam'];
  tl.seek(tt, false);
  if (typeof window.__arsipMalam?.renderAt === 'function') window.__arsipMalam.renderAt(tt);
}, t);

async function launch() {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: LAUNCH_ARGS,
    protocolTimeout: 300000,
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 },
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(BASE, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => !!window.__timelines?.['arsip-malam'], { timeout: 120000 });
  await new Promise((r) => setTimeout(r, 2200));
  return { browser, page, errors };
}

const t0 = Date.now();
let done = 0;

for (let i = first; i < last; i += 1) {
  if (fs.existsSync(framePath(i - first)) && fs.statSync(framePath(i - first)).size > BLACK_BYTES) {
    done += 1;
    continue;
  }
}

let cursor = first;
while (cursor < last) {
  let session = null;
  try {
    session = await launch();
    const chunkEnd = Math.min(last, cursor + CHUNK);
    for (let i = cursor; i < chunkEnd; i += 1) {
      const file = framePath(i - first);
      if (fs.existsSync(file) && fs.statSync(file).size > BLACK_BYTES) { done += 1; continue; }

      let attempts = 0;
      for (;;) {
        await seek(session.page, i / FPS);
        const buf = await session.page.screenshot({ type: 'jpeg', quality: QUALITY, optimizeForSpeed: true });
        if (buf.length > BLACK_BYTES) {
          fs.writeFileSync(file, buf);
          done += 1;
          break;
        }
        attempts += 1;
        if (attempts > 3) throw new Error(`frame ${i} hitam setelah ${attempts} percobaan`);
        await session.browser.close();
        session = await launch();
      }

      if (done % 30 === 0) {
        const el = (Date.now() - t0) / 1000;
        const fps = done / el;
        process.stdout.write(`\r  ${done}/${total} frame · ${fps.toFixed(2)} fps · sisa ~${((total - done) / fps / 60).toFixed(1)} mnt   `);
      }
    }
    cursor = chunkEnd;
    if (session.errors.length) console.warn(`\n  [chunk] page errors: ${session.errors.slice(0, 2).join(' | ')}`);
  } catch (err) {
    console.warn(`\n  ! ${err.message} — restart dari frame ${cursor}`);
  } finally {
    if (session) await session.browser.close().catch(() => {});
  }
}

console.log(`\n  ✔ ${total} frame dalam ${((Date.now() - t0) / 60000).toFixed(1)} menit`);

const encodeArgs = [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-framerate', String(FPS), '-i', path.join(DIR, 'frame_%05d.jpg'),
  '-i', AUDIO,
  '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', CRF, '-pix_fmt', 'yuv420p',
  '-profile:v', 'high', '-level', '4.1', '-r', String(FPS),
  '-af', 'apad', '-shortest', '-c:a', 'aac', '-b:a', '192k',
  '-movflags', '+faststart', OUT,
];
console.log('  → encode', OUT);
execFileSync(FFMPEG, encodeArgs, { stdio: 'inherit' });
console.log('  ✔ selesai:', OUT);
