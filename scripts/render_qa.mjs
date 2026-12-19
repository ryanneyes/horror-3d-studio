#!/usr/bin/env node
/**
 * render_qa.mjs — Gate 5: render frame kunci (1 tengah scene + frame whip-pan)
 * ke out/qa/ untuk contact sheet audit.
 *
 * Pakai: node scripts/render_qa.mjs            (default --gl=angle)
 *        QA_GL=swiftshader node scripts/render_qa.mjs
 */
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'out', 'qa');
const GL = process.env.QA_GL ?? 'angle';
const browserArgs = process.env.REMOTION_BROWSER_EXECUTABLE
  ? ['--browser-executable', process.env.REMOTION_BROWSER_EXECUTABLE]
  : [];

const sb = JSON.parse(readFileSync(path.join(ROOT, 'storyboard.json'), 'utf-8'));
mkdirSync(OUT, { recursive: true });

const frames = [];
frames.push({ f: 0, label: 'frame0_thumbnail' });
for (const shot of sb.shots) {
  const [f0, f1] = shot.frameRange;
  const mid = Math.round((f0 + f1) / 2);
  frames.push({ f: mid, label: `${shot.shotId}_mid` });
}
// 1 frame whip-pan blur (4 frame sebelum akhir shot ke-2 — transisi penuh blur)
const whipShot = sb.shots[1];
frames.push({ f: whipShot.frameRange[1] - 4, label: 'whip_pan_blur' });

for (const { f, label } of frames) {
  const out = path.join(OUT, `${String(f).padStart(5, '0')}_${label}.png`);
  console.log(`[qa] render frame ${f} (${label}) --gl=${GL}`);
  execSync(
    `npx remotion still src/index.ts MainVideo "${out}" --frame ${f} --gl ${GL} ${browserArgs
      .map((a) => `"${a}"`)
      .join(' ')}`,
    { cwd: ROOT, stdio: 'inherit' }
  );
}
console.log(`[qa] ${frames.length} frame tersimpan di out/qa/ — lanjutkan dengan:`);
console.log('     python3 scripts/make_contact_sheet.py');
