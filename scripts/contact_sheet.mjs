#!/usr/bin/env node
/**
 * contact_sheet.mjs — render N frames at reduced scale and tile them into one
 * PNG so a whole timeline can be reviewed in a single look.
 *
 *   node scripts/contact_sheet.mjs --frames 0,90,330,450,750,960,1400,1520,1960,2300 --scale 0.22
 */
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';

const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : dflt;
};
const frames = arg('frames', '0,90,330,450,750,960,1400,1520,1960,2300').split(',').map(Number);
const scale = Number(arg('scale', '0.22'));
const out = arg('out', 'out/contact_sheet.png');
const cols = Number(arg('cols', '5'));
const FF = existsSync('/home/user/bin/ffmpeg') ? '/home/user/bin/ffmpeg' : 'ffmpeg';

const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE ?? null;
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const composition = await selectComposition({ serveUrl, id: 'HorrorMain', browserExecutable, chromiumOptions: { gl: 'swangle' } });

mkdirSync('out/sheet', { recursive: true });
const files = [];
for (const f of frames) {
  const file = path.resolve(`out/sheet/f${String(f).padStart(4, '0')}.png`);
  await renderStill({ composition, serveUrl, output: file, frame: f, scale, chromiumOptions: { gl: 'swangle' }, browserExecutable, concurrency: 1 });
  files.push(file);
  console.log('rendered', f);
}

// tile with ffmpeg; label each cell with its frame number
const w = Math.round(composition.width * scale);
const h = Math.round(composition.height * scale);
const rows = Math.ceil(files.length / cols);
const inputs = files.flatMap((f) => ['-i', f]);
const chains = files.map((_, i) => `[${i}:v]scale=${w}:${h},drawtext=text='${frames[i]}':x=10:y=10:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6[v${i}]`);
const pad = Array.from({ length: rows * cols - files.length }, (_, i) => `color=black:s=${w}x${h}:d=1[pad${i}]`);
const order = [...files.map((_, i) => `[v${i}]`), ...Array.from({ length: rows * cols - files.length }, (_, i) => `[pad${i}]`)].join('');
const layout = Array.from({ length: rows * cols }, (_, i) => `${(i % cols) * w}_${Math.floor(i / cols) * h}`).join('|');
const filter = [...chains, ...pad, `${order}xstack=inputs=${rows * cols}:layout=${layout}:fill=black[out]`].join(';');

execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', filter, '-map', '[out]', '-frames:v', '1', out]);
console.log('contact sheet ->', out, `${w}x${h} x ${files.length}`);
