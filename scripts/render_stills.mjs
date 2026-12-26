#!/usr/bin/env node
/**
 * render_stills.mjs — bundle once, render many stills (fast QA loop).
 *   node scripts/render_stills.mjs '[{"out":"out/x.png","frame":90,"label":"hook"}]'
 */
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';

const shots = JSON.parse(process.argv[2]);
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE ?? null;
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const composition = await selectComposition({
  serveUrl,
  id: 'HorrorMain',
  browserExecutable,
  chromiumOptions: { gl: 'swangle' },
});

for (const s of shots) {
  await renderStill({
    composition,
    serveUrl,
    output: s.out,
    frame: s.frame,
    chromiumOptions: { gl: 'swangle' },
    browserExecutable,
    concurrency: 1,
  });
  console.log('OK', s.label, s.frame, '->', s.out);
}
