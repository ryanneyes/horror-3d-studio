/**
 * scripts/render_frames.mjs — capture deterministik frame-per-frame ke MP4.
 *
 * Dipakai ketika `npx hyperframes render` bermasalah di mesin tanpa GPU (compositor
 * software bisa "mati" setelah ribuan frame → ekor video jadi hitam). Skrip ini
 * memotong komposisi menjadi beberapa chunk, dan SETIAP chunk memakai proses Chrome
 * baru, sehingga tidak ada halaman yang berjalan terlalu lama.
 *
 *   node scripts/render_frames.mjs --from 0 --to 92.61 --out /tmp/chunks
 *
 * Hasil: <out>/chunk_000.mp4, chunk_001.mp4, ... (H.264, 30 fps, tanpa audio).
 * Gabungkan dengan scripts/mux_master.sh.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const BASE = arg('url', 'http://127.0.0.1:8123/index.html');
const OUT = arg('out', '/tmp/chunks');
const FROM = Number(arg('from', '0'));
const TO = Number(arg('to', '92.61'));
const FPS = Number(arg('fps', '30'));
const CHUNK = Number(arg('chunk-frames', '240'));
const CRF = arg('crf', '26');
const CODEC = arg('codec', 'jpeg'); // jpeg | png
const PRESET = arg('preset', 'veryfast');
const CHROME = process.env.HF_CHROME || '/opt/hf-browser/chrome-headless-shell';
const FFMPEG = process.env.HF_FFMPEG || '/opt/hf-bin/ffmpeg';

const LAUNCH_ARGS = [
  '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
  '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--no-zygote', '--in-process-gpu', '--disable-gpu-sandbox',
  '--font-render-hinting=none', '--hide-scrollbars',
];

fs.mkdirSync(OUT, { recursive: true });

const firstFrame = Math.round(FROM * FPS);
const lastFrame = Math.min(Math.round(TO * FPS), firstFrame + Math.round(TO * FPS));
const totalFrames = lastFrame - firstFrame;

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
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(BASE, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => !!window.__timelines?.['arsip-malam'], { timeout: 90000 });
  await new Promise((r) => setTimeout(r, 2200));
  return { browser, page, errors };
}

const seek = (page, t) => page.evaluate((tt) => {
  const tl = window.__timelines['arsip-malam'];
  tl.seek(tt, false);
  if (typeof window.__arsipMalam?.renderAt === 'function') window.__arsipMalam.renderAt(tt);
}, t);

function startEncoder(file) {
  const proc = spawn(FFMPEG, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'image2pipe', '-framerate', String(FPS), '-vcodec', CODEC === 'png' ? 'png' : 'mjpeg', '-i', '-',
    '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', PRESET, '-crf', String(CRF),
    '-r', String(FPS), '-g', '60', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file,
  ], { stdio: ['pipe', 'ignore', 'inherit'] });
  const done = new Promise((resolve, reject) => {
    proc.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`))));
  });
  return { proc, done };
}

const t0 = Date.now();
let framesWritten = 0;
const chunkCount = Math.ceil(totalFrames / CHUNK);

for (let c = 0; c < chunkCount; c += 1) {
  const startF = firstFrame + c * CHUNK;
  const endF = Math.min(startF + CHUNK, lastFrame);
  const file = path.join(OUT, `chunk_${String(c).padStart(3, '0')}.mp4`);
  const { browser, page, errors } = await launch();
  const { proc, done } = startEncoder(file);

  for (let f = startF; f < endF; f += 1) {
    await seek(page, f / FPS);
    const shot = CODEC === 'png'
      ? await page.screenshot({ type: 'png', optimizeForSpeed: true })
      : await page.screenshot({ type: 'jpeg', quality: 94, optimizeForSpeed: true });
    framesWritten += 1;
    if (!proc.stdin.write(shot)) {
      await new Promise((r) => proc.stdin.once('drain', r));
    }
    if (framesWritten % 60 === 0) {
      const el = (Date.now() - t0) / 1000;
      const fps = framesWritten / el;
      process.stdout.write(`\r  ${framesWritten}/${totalFrames} frame · ${fps.toFixed(2)} fps · sisa ~${((totalFrames - framesWritten) / fps / 60).toFixed(1)} mnt   `);
    }
  }

  proc.stdin.end();
  await done;
  if (errors.length) console.warn(`\n  [chunk ${c}] page errors:`, errors.slice(0, 3).join(' | '));
  await browser.close();
  console.log(`\n  ✔ ${path.basename(file)}  frame ${startF}–${endF - 1}`);
}

console.log(`\nselesai: ${framesWritten} frame dalam ${((Date.now() - t0) / 60000).toFixed(1)} menit`);
