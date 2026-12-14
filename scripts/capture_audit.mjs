/**
 * FASE 5 — audit visual.
 * Render 5 frame kunci (0 s, 3 s, 25 s, 50 s, 70 s) ke out/audit_*.png
 * memakai seek deterministik (bukan requestAnimationFrame).
 *
 *   node scripts/capture_audit.mjs [baseUrl]
 */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const BASE = process.argv[2] || 'http://127.0.0.1:8123/index.html';
const CHROME = process.env.HF_CHROME || '/opt/hf-browser/chrome-headless-shell';
const OUT = path.resolve('out');
const FRAMES = [
  [0.0, 'audit_00_thumb.png'],
  [3.0, 'audit_01_hook.png'],
  [25.0, 'audit_02_tension.png'],
  [50.0, 'audit_03_climax.png'],
  [70.0, 'audit_04_ending.png'],
];

fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: [
    '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--no-zygote', '--in-process-gpu', '--disable-gpu-sandbox',
  ],
  protocolTimeout: 180000,
});

const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(BASE, { waitUntil: 'load' });
await page.waitForFunction(() => !!window.__timelines?.['arsip-malam'], { timeout: 60000 });
await new Promise((r) => setTimeout(r, 2500));
await page.evaluate(() => document.fonts.ready);

for (const [t, name] of FRAMES) {
  await page.evaluate((tt) => {
    const tl = window.__timelines?.['arsip-malam'];
    tl.seek(tt, false);
    if (typeof window.__arsipMalam?.renderAt === 'function') window.__arsipMalam.renderAt(tt);
  }, t);
  await new Promise((r) => setTimeout(r, 140));
  await page.screenshot({ path: path.join(OUT, name) });
  console.log(`${name} @ ${t.toFixed(2)}s`);
}

console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'ERRORS: none');
await browser.close();
process.exit(errors.length ? 1 : 0);
