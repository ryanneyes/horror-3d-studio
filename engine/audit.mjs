// Lembar kontak semua adegan (QA) + 8 frame audit kunci. node engine/audit.mjs [--all]
import fs from 'node:fs'; import path from 'node:path'; import { frame, chapters } from './render.mjs'; import { ROOT, cv } from './core.mjs';
const KEY = [[1, 2, .3], [2, 7, .75], [3, 4, .62], [4, 3, .55], [5, 3, .72], [6, 0, .7], [7, 4, .8], [8, 7, .45]];   // [chapter, adegan, posisi 0..1]
fs.mkdirSync(path.join(ROOT, 'renders'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'renders/thumbnail.png'), frame(chapters[0], 0).toBuffer('image/png'));
const at = (c, s, u) => { const ch = chapters[c - 1], q = ch.scenes[s]; return frame(ch, Math.floor(q.start + (q.end - q.start) * u)); };
KEY.forEach(([c, s, u], i) => fs.writeFileSync(path.join(ROOT, `renders/audit_ch0${i + 1}.png`), at(c, s, u).toBuffer('image/png')));
if (process.argv.includes('--all')) for (const ch of chapters) { const g = cv(960 * 2, 540 * 4); g.imageSmoothingEnabled = true; ch.scenes.forEach((s, i) => g.drawImage(at(ch.id, i, +(process.argv.at(-1)) || .62), (i % 2) * 960, Math.floor(i / 2) * 540, 960, 540)); fs.mkdirSync('/tmp/qa', { recursive: true }); fs.writeFileSync(`/tmp/qa/ch${ch.id}.png`, g.canvas.toBuffer('image/png')); }
