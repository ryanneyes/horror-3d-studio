// Chibi side-view & mini top-down, digambar prosedural lalu diberi outline tinta 1px + outline putih stiker 1px.
import { cv, cache, R, rr, ell, C, fl, hash, pick, line } from './core.mjs';
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const shade = (c, k) => '#' + hex(c).map(v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))).toString(16).padStart(2, '0')).join('');
export function outline(g, cols = [C.ink, C.white]) {
  const { width: w, height: h } = g.canvas, im = g.getImageData(0, 0, w, h), d = new Uint32Array(im.data.buffer);
  for (const c of cols) { const [r, gg, b] = hex(c), v = (255 << 24 | b << 16 | gg << 8 | r) >>> 0, s = d.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (s[i] >>> 24) continue; if ((x && s[i - 1] >>> 24) || (x < w - 1 && s[i + 1] >>> 24) || (y && s[i - w] >>> 24) || (y < h - 1 && s[i + w] >>> 24) || (c !== C.ink && ((x && y && s[i - w - 1] >>> 24) || (x < w - 1 && y && s[i - w + 1] >>> 24) || (x && y < h - 1 && s[i + w - 1] >>> 24) || (x < w - 1 && y < h - 1 && s[i + w + 1] >>> 24)))) d[i] = v; } }
  g.putImageData(im, 0, 0); return g.canvas;
}
const SK = ['#f2c29a', '#e0a577', '#c98a5b', '#a86c43'];
export const CAST = {
  hendro: { n: 'PAK KADIS HENDRO', skin: SK[1], hs: 'bald', hair: '#a9a9b8', top: 'suit', c1: '#2c3a78', c2: '#e5484d', fat: 1, st: 1 },
  konsultan: { n: 'KONSULTAN JAYA ABADI', skin: SK[0], hs: 'slick', hair: '#2a2233', top: 'suit', c1: '#6b4bb8', c2: '#ffc93c', gl: 1 },
  raka: { n: 'RAKA', skin: SK[1], hs: 'messy', hair: '#2b2030', top: 'hoodie', c1: '#1fa7a0', c2: '#ffffff', pants: '#3b4468', bag: 1 },
  rakabatik: { n: 'RAKA', skin: SK[1], hs: 'messy', hair: '#2b2030', top: 'batik', c1: '#8a4b22', c2: '#ffc93c', pants: '#3b4468', bag: 1 },
  sari: { n: 'BU SARI', skin: SK[1], hs: 'hijab', hair: '#ff7fa5', top: 'apron', c1: '#b24a8a', c2: '#fff1d6', pants: '#7a2f63' },
  host: { n: 'KETUA AUDIT', skin: SK[0], hs: 'bob', hair: '#4a2430', top: 'suit', c1: '#b8323f', c2: '#fff1d6', gl: 1 },
  warga1: { n: 'WARGA', skin: SK[2], hs: 'cap', hair: '#e5a13a', top: 'shirt', c1: '#e9e3d0', c2: '#4fc95a', pants: '#6b4b8a' },
  pakrt: { n: 'PAK RT', skin: SK[2], hs: 'short', hair: '#6a6a7a', top: 'vest', c1: '#e98a2d', c2: '#ffe08a', pants: '#4a5068', st: 1 },
  wartawan: { n: 'WARTAWAN', skin: SK[1], hs: 'cap', hair: '#3a7bd5', top: 'vest', c1: '#7a7f55', c2: '#e9e3d0', pants: '#3b4468' },
  nelayan: { n: 'NELAYAN', skin: SK[3], hs: 'cone', hair: '#dcb35a', top: 'shirt', c1: '#5aa0d8', c2: '#ffffff', pants: '#38425e' },
  cilok: { n: 'ABANG CILOK', skin: SK[2], hs: 'cap', hair: '#e5484d', top: 'apron', c1: '#c94f2e', c2: '#f6e3b4', pants: '#3a3f50' },
  motivator: { n: 'PEJABAT MOTIVATOR', skin: SK[0], hs: 'slick', hair: '#2a2233', top: 'suit', c1: '#7b2d8b', c2: '#ffc93c', gl: 1, fat: 1 },
  petani: { n: 'PAK TANI SINGKONG', skin: SK[3], hs: 'cone', hair: '#dcb35a', top: 'shirt', c1: '#4f9a4a', c2: '#ffffff', pants: '#6b4b2f' },
  bucireng: { n: 'BU CIRENG', skin: SK[1], hs: 'hijab', hair: '#ff9540', top: 'apron', c1: '#d96a1e', c2: '#fff1d6', pants: '#7a3a12' },
  bima: { n: 'BIMA', skin: SK[1], hs: 'messy', hair: '#241a20', top: 'jaket', c1: '#2f7fd0', c2: '#ffffff', pants: '#3b3f58', bag: 1 },
  ibu: { n: 'IBU', skin: SK[1], hs: 'hijab', hair: '#8a5aa8', top: 'apron', c1: '#8a4bb8', c2: '#ffe3f0', pants: '#5b3a7a' },
  ayah: { n: 'AYAH', skin: SK[3], hs: 'cone', hair: '#dcb35a', top: 'shirt', c1: '#7a5a35', c2: '#ffffff', pants: '#4a3a28', st: 1 },
  guru: { n: 'BU GURU', skin: SK[0], hs: 'bun', hair: '#3a2430', top: 'batik', c1: '#b8325a', c2: '#ffc93c', pants: '#6b2a3a' },
  teknisi: { n: 'TEKNISI', skin: SK[2], hs: 'cap', hair: '#ff7a1a', top: 'vest', c1: '#ff7a1a', c2: '#ffe08a', pants: '#3a3f50' },
  pejabat: { n: 'PAK KADIS', skin: SK[0], hs: 'slick', hair: '#8d8d9d', top: 'suit', c1: '#3a3f66', c2: '#e5484d', gl: 1, fat: 1 },
  nelayan2: { n: 'NELAYAN', skin: SK[3], hs: 'topi', hair: '#c9a24a', top: 'shirt', c1: '#3aa0a0', c2: '#ffffff', pants: '#2f4a5e', st: 1 },
  petani2: { n: 'PETANI', skin: SK[3], hs: 'topi', hair: '#e0c060', top: 'shirt', c1: '#5f9a3a', c2: '#ffffff', pants: '#5a4632' },
  pedagang: { n: 'PEDAGANG', skin: SK[2], hs: 'hijab', hair: '#2f8a9a', top: 'apron', c1: '#2f9a8a', c2: '#fff1d6', pants: '#7a3a2f' },
  sepupu: { n: 'SEPU', skin: SK[0], hs: 'panjang', hair: '#2a1c28', top: 'hoodie', c1: '#e5484d', c2: '#ffffff', pants: '#2f3a5e', bag: 1 },
  anak1: { n: 'SISWA', skin: SK[1], hs: 'short', hair: '#241a20', top: 'seragam', c1: '#f2f2f2', c2: '#e5484d', pants: '#b8323f' },
  anak2: { n: 'SISWI', skin: SK[2], hs: 'panjang', hair: '#3a2430', top: 'seragam2', c1: '#f2f2f2', c2: '#e5484d', pants: '#b8323f' },
  nenek: { n: 'NENEK', skin: SK[2], hs: 'bun', hair: '#b9bfdc', top: 'batik', c1: '#7a5aa8', c2: '#ffc93c', pants: '#5b4a6b', st: 1 },
  ojol: { n: 'OJOL', skin: SK[2], hs: 'cap', hair: '#2fa84f', top: 'jaket', c1: '#2fa84f', c2: '#ffffff', pants: '#3b3f50' },
  kameramen: { n: 'KAMERAMEN', skin: SK[1], hs: 'cap', hair: '#3a3f50', top: 'vest', c1: '#3a3f50', c2: '#cfd3e3', pants: '#2f3448' },
  koki: { n: 'PAK ROSO', skin: SK[2], hs: 'koki', hair: '#ffffff', top: 'apron', c1: '#e9e3d0', c2: '#ffffff', pants: '#4a4f68' },
  peternak: { n: 'PAK JAGO', skin: SK[3], hs: 'topi', hair: '#c9a24a', top: 'shirt', c1: '#d8b45a', c2: '#ffffff', pants: '#6b4a2f' },
  sopir: { n: 'SOPIR DEDI', skin: SK[1], hs: 'cap', hair: '#ff7a1a', top: 'seragam', c1: '#d8d3c3', c2: '#2f7ab8', pants: '#3a3f50' },
  pengawas: { n: 'BU AWASI', skin: SK[0], hs: 'bun', hair: '#2a2233', top: 'suit', c1: '#5b4a86', c2: '#ffc93c', pants: '#3a2f4a', gl: 1 },
};
for (let i = 0; i < 14; i++) CAST['p' + i] = { skin: SK[i % 4], hs: ['short', 'slick', 'bald', 'bob', 'hijab', 'bun', 'short'][i % 7], hair: i % 7 === 4 ? pick(['#5aa0d8', '#8fd18a', '#e8c15a'], i) : pick(['#2a2233', '#4a2f28', '#77778a'], i, 3), top: i % 5 === 3 ? 'batik' : 'suit', c1: pick(['#3b4a86', '#4a4f68', '#5b3a5e', '#2f6070', '#7a4032'], i, 5), c2: pick(['#e5484d', '#ffc93c', '#4fc95a', '#3ad6d0'], i, 7), gl: i % 4 === 1, fat: i % 3 === 0, st: i % 6 === 2 };
for (let i = 0; i < 12; i++) CAST['w' + i] = { skin: SK[(i + 1) % 4], hs: ['short', 'hijab', 'cap', 'bun', 'messy', 'bob'][i % 6], hair: i % 6 === 1 ? pick(['#ffb14a', '#7fd4f5', '#c79bff'], i) : i % 6 === 2 ? pick(['#e5484d', '#3a7bd5'], i) : pick(['#2a2233', '#4a2f28', '#77778a'], i, 9), top: pick(['shirt', 'shirt', 'batik', 'hoodie'], i, 2), c1: pick(['#ff9540', '#4fc95a', '#5aa0d8', '#ffd45a', '#e06a8c', '#e9e3d0'], i, 4), c2: '#ffffff', pants: pick(['#3b4468', '#6b4b8a', '#5a4632'], i, 6) };
export const CW = 80, CH = 100, FX = 40, FY = 95;
function draw(p, pose, st, mouth, blink, item) {
  const g = cv(CW, CH); g.translate(4, 5);
  const c1 = p.c1, d1 = shade(c1, -.28), l1 = shade(c1, .2), sk = p.skin, ds = shade(sk, -.18), pt = p.pants || shade(c1, -.4), fat = p.fat ? 3 : 0, by = st % 2, cx = 36;
  // kaki
  const lift = pose === 'walk' ? (st % 4) : -1; for (const [i, x] of [[0, 27], [1, 38]]) { const u = lift === (i ? 1 : 3) ? 3 : 0; R(g, pt, x, 76 - u, 8, 10); R(g, '#241c30', x - 1, 85 - u, 10, 4); R(g, '#4a3f58', x, 85 - u, 4, 1); }
  // badan
  const bx = 22 - fat, bw = 28 + fat * 2; rr(g, c1, bx, 53 + by, bw, 26 - by, 5); R(g, d1, bx + bw - 6, 57 + by, 5, 20 - by); R(g, l1, bx + 2, 57 + by, 2, 14);
  if (p.top === 'suit') { for (let i = 0; i < 10; i++) R(g, '#ffffff', cx - 6 + i * .6, 53 + by + i, 12 - i * 1.2, 1); R(g, p.c2, cx - 1, 55 + by, 3, 12); R(g, p.c2, cx - 2, 63 + by, 5, 4); R(g, d1, cx - 1, 68 + by, 1, 9); R(g, C.gold, bx + 5, 61 + by, 3, 3); }
  if (p.top === 'hoodie') { rr(g, d1, 24, 51 + by, 24, 7, 3); R(g, '#f3f3f3', 32, 56 + by, 1, 8); R(g, '#f3f3f3', 40, 56 + by, 1, 7); rr(g, d1, 28, 68 + by, 17, 8, 2); }
  if (p.top === 'batik') for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { const X = bx + 3 + x * 5 + (y % 2) * 2, Y = 56 + by + y * 4; if (X < bx + bw - 3) { R(g, p.c2, X, Y, 2, 1); R(g, shade(c1, .45), X, Y + 1, 1, 1); } }
  if (p.top === 'apron') { rr(g, p.c2, 27, 58 + by, 18, 21 - by, 2); R(g, '#e0b98a', 31, 67 + by, 10, 6); R(g, p.c2, 28, 53 + by, 2, 6); R(g, p.c2, 42, 53 + by, 2, 6); }
  if (p.top === 'vest') { R(g, p.c2, bx + 5, 54 + by, 3, 24); R(g, p.c2, bx + bw - 9, 54 + by, 3, 24); R(g, '#fff', 33, 53 + by, 6, 25); }
  if (p.top === 'shirt') { R(g, shade(c1, -.15), 33, 54 + by, 6, 3); R(g, p.c2, bx + 3, 64 + by, bw - 6, 3); }
  if (p.top === 'jaket') { R(g, '#ffffff', cx, 54 + by, 2, 24 - by); R(g, p.c2, bx + 3, 66 + by, bw - 6, 2); R(g, shade(c1, .35), bx + 3, 58 + by, 4, 3); R(g, shade(c1, .35), bx + bw - 7, 58 + by, 4, 3); }
  if (p.top === 'tenun') { for (let i = 0; i < 5; i++) R(g, i % 2 ? p.c2 : shade(c1, .3), bx + 1, 57 + by + i * 4, bw - 2, 2); for (let i = 0; i < 6; i++) R(g, p.c2, bx + 3 + i * 4, 76 + by, 1, 3); }
  if (p.top === 'seragam' || p.top === 'seragam2') { R(g, p.c2, cx - 3, 56 + by, 6, 5); R(g, p.c2, bx + 1, 74 + by, bw - 2, 5); if (p.top === 'seragam2') R(g, p.c2, bx - 1, 79 + by, bw + 2, 6); }
  // kepala
  const hy = by; rr(g, sk, 18, 20 + hy, 36, 33, 11); R(g, ds, 26, 51 + hy, 20, 2); rr(g, sk, 15, 34 + hy, 5, 8, 2); rr(g, sk, 52, 34 + hy, 5, 8, 2); R(g, ds, 17, 37 + hy, 1, 3); R(g, ds, 54, 37 + hy, 1, 3);
  const h = p.hair, dh = shade(h, -.3), lh = shade(h, .28);
  if (p.hs === 'bald') { R(g, h, 17, 28 + hy, 4, 12); R(g, h, 51, 28 + hy, 4, 12); R(g, shade(sk, .45), 27, 22 + hy, 8, 2); R(g, shade(sk, .45), 25, 24 + hy, 3, 2); }
  if (['short', 'slick', 'messy', 'bun', 'bob'].includes(p.hs)) {
    if (p.hs === 'bun') { ell(g, h, 36, 12 + hy, 8, 7); R(g, lh, 32, 8 + hy, 4, 2); } rr(g, h, 16, 14 + hy, 40, 16, 9); R(g, h, 16, 24 + hy, 5, p.hs === 'bob' ? 28 : 12); R(g, h, 51, 24 + hy, 5, p.hs === 'bob' ? 28 : 12);
    if (p.hs === 'slick') { R(g, lh, 24, 17 + hy, 20, 2); R(g, lh, 21, 20 + hy, 8, 1); } else { for (let i = 0; i < 6; i++) R(g, h, 20 + i * 6, 29 + hy, 4, i % 2 ? 3 : 5); R(g, lh, 24, 18 + hy, 10, 2); R(g, dh, 44, 22 + hy, 9, 2); }
    if (p.hs === 'messy') { for (const [x, y, w, l] of [[14, 17, 5, 7], [20, 9, 5, 8], [28, 7, 6, 9], [37, 9, 5, 8], [46, 10, 5, 8], [53, 18, 5, 6]]) R(g, h, x, y + hy, w, l); R(g, lh, 30, 10 + hy, 2, 4); }
  }
  if (p.hs === 'cap') { rr(g, h, 16, 13 + hy, 40, 16, 8); R(g, dh, 16, 27 + hy, 44, 4); R(g, lh, 23, 17 + hy, 10, 2); R(g, '#3a2d2a', 17, 31 + hy, 3, 6); R(g, '#3a2d2a', 52, 31 + hy, 3, 6); }
  if (p.hs === 'cone') { for (let i = 0; i < 18; i++) R(g, i % 4 === 3 ? dh : h, 36 - i * 1.6 - 1, 11 + i + hy, i * 3.2 + 2, 1); }
  if (p.hs === 'topi') { for (let i = 0; i < 7; i++) R(g, i % 3 === 2 ? dh : h, 36 - i * 3 - 1, 10 + i + hy, i * 6 + 2, 1); R(g, dh, 12, 18 + hy, 48, 3); }
  if (p.hs === 'koki') { rr(g, '#ffffff', 20, 1 + hy, 32, 13, 5); ell(g, '#ffffff', 27, 3 + hy, 8, 6); ell(g, '#ffffff', 45, 3 + hy, 8, 6); R(g, '#e8e4da', 18, 12 + hy, 36, 4); }
  if (p.hs === 'panjang') { rr(g, h, 13, 12 + hy, 46, 52, 14); rr(g, sk, 19, 20 + hy, 34, 33, 11); R(g, h, 13, 12 + hy, 8, 40); R(g, h, 51, 12 + hy, 8, 40); rr(g, h, 16, 14 + hy, 40, 10, 6); }
  if (p.hs === 'hijab') { rr(g, h, 14, 13 + hy, 44, 44, 16); rr(g, dh, 17, 49 + hy, 38, 12, 5); rr(g, h, 19, 48 + hy, 34, 10, 5); rr(g, sk, 21, 23 + hy, 30, 28, 11); R(g, lh, 24, 16 + hy, 12, 2); R(g, dh, 50, 22 + hy, 2, 24); }
  // wajah
  const ey = 35 + hy; if (blink) { R(g, C.ink, 26, ey + 4, 6, 1); R(g, C.ink, 41, ey + 4, 6, 1); } else for (const x of [27, 42]) { rr(g, C.ink, x, ey, 5, 8, 1); R(g, '#fff', x + 1, ey + 1, 2, 2); R(g, '#fff', x + 3, ey + 5, 1, 1); }
  if (p.bag) { R(g, shade(sk, -.3), 27, ey + 9, 5, 1); R(g, shade(sk, -.3), 42, ey + 9, 5, 1); }
  const ang = pose === 'panic' || pose === 'angry'; R(g, p.hs === 'hijab' ? '#4a2f28' : dh, 26, ey - 4 + (ang ? 1 : 0), 6, 2); R(g, p.hs === 'hijab' ? '#4a2f28' : dh, 42, ey - 4 + (ang ? 1 : 0), 6, 2); if (pose === 'angry') { R(g, C.ink, 30, ey - 2, 2, 1); R(g, C.ink, 42, ey - 2, 2, 1); }
  R(g, '#ff9b8f', 22, ey + 9, 4, 2); R(g, '#ff9b8f', 47, ey + 9, 4, 2);
  if (p.gl) { for (const x of [24, 39]) { R(g, C.ink, x, ey - 1, 10, 1); R(g, C.ink, x, ey + 9, 10, 1); R(g, C.ink, x - 1, ey, 1, 9); R(g, C.ink, x + 10, ey, 1, 9); } R(g, C.ink, 35, ey + 3, 4, 1); }
  if (p.st) R(g, p.hs === 'bald' ? '#8d8d9d' : dh, 30, ey + 10, 13, 3);
  const my = ey + (p.st ? 13 : 11); if (mouth === 1) { R(g, '#5b1626', 33, my, 7, 3); } else if (mouth === 2) { rr(g, '#5b1626', 32, my, 9, 5, 2); R(g, '#ff7d86', 34, my + 3, 5, 1); } else R(g, '#7a3030', 33, my + 1, 7, 1);
  if (pose === 'panic') { R(g, '#8fe0ff', 54, 22 + (st % 3) * 2, 3, 5); R(g, '#8fe0ff', 12, 26 + (st % 2) * 3, 3, 4); }
  // lengan
  const arm = (side, a) => { const L = side < 0, x = L ? bx - 6 : bx + bw - 1, col = L ? c1 : d1; if (a === 'down') { rr(g, col, x, 55 + by, 7, 17, 3); rr(g, sk, x + 1, 70 + by, 6, 5, 2); } if (a === 'up') { rr(g, col, x - (L ? 1 : -1), 41 + by, 7, 18, 3); rr(g, sk, x - (L ? 1 : -1), 36 + by, 7, 6, 2); } if (a === 'mid') { rr(g, col, L ? x - 5 : x + 1, 57 + by, 12, 7, 3); rr(g, sk, L ? x - 9 : x + 11, 57 + by, 6, 6, 2); } if (a === 'in') { rr(g, col, L ? x + 1 : x - 9, 63 + by, 15, 7, 3); rr(g, sk, L ? x + 14 : x - 13, 64 + by, 6, 5, 2); } };
  let A = { idle: ['down', 'down'], walk: ['down', 'down'], talk: st % 4 < 2 ? ['down', 'mid'] : ['down', 'up'], up: ['up', 'up'], cheer: st % 2 ? ['up', 'up'] : ['mid', 'mid'], panic: st % 2 ? ['up', 'up'] : ['up', 'mid'], angry: st % 2 ? ['down', 'up'] : ['down', 'mid'], type: ['in', 'in'], hold: ['down', 'mid'], hug: ['in', 'in'], phone: ['down', 'in'] }[pose] || ['down', 'down'];
  if (item === 'tabung') { rr(g, '#3fae4e', 24, 58, 22, 24, 6); R(g, '#7ddc86', 27, 62, 3, 14); R(g, '#2b7d39', 42, 62, 3, 16); R(g, '#e9e9e9', 31, 52, 9, 7); R(g, '#2b7d39', 28, 54, 3, 5); R(g, '#2b7d39', 40, 54, 3, 5); }
  arm(-1, A[0]); arm(1, A[1]);
  const hx = bx + bw + (A[1] === 'mid' ? 12 : A[1] === 'up' ? 2 : 1), hY = A[1] === 'mid' ? 56 : A[1] === 'up' ? 34 : 70;
  if (item === 'map') { R(g, C.dred, hx - 3, hY - 10, 15, 13); R(g, C.red, hx - 3, hY - 8, 14, 11); R(g, '#fff', hx, hY - 5, 7, 2); }
  if (item === 'koper') { R(g, '#5a3a20', hx - 5, 74, 15, 11); R(g, C.gold, hx + 1, 78, 3, 2); R(g, '#2c1c12', hx - 1, 71, 7, 3); }
  if (item === 'mic') { R(g, '#30364d', hx - 1, hY - 6, 3, 9); ell(g, '#8d93ad', hx + .5, hY - 8, 3.5, 3.5); }
  if (item === 'hp') { rr(g, '#20253d', hx - 16, 58, 8, 13, 1); R(g, C.cyan, hx - 15, 60, 6, 9); }
  if (item === 'pack') { rr(g, '#c7633a', bx - 9, 55, 9, 20, 3); R(g, '#8f3f22', bx - 8, 62, 7, 2); }
  if (item === 'surat') { R(g, '#fff', hx - 2, hY - 8, 15, 11); line(g, C.lgrey, hx - 2, hY - 8, hx + 5, hY - 2); line(g, C.lgrey, hx + 12, hY - 8, hx + 5, hY - 2); R(g, C.red, hx + 4, hY - 4, 3, 3); }
  if (item === 'cilok') { line(g, '#c98d4a', hx - 7, hY + 3, hx + 11, hY - 13, 2); ell(g, '#f6e3b4', hx + 1, hY - 5, 4, 4); ell(g, '#eec27f', hx + 6, hY - 9, 4, 4); ell(g, '#e8b06a', hx + 11, hY - 13, 4, 4); }
  if (item === 'timbangan') { R(g, '#c78a1b', hx + 3, hY - 14, 3, 20); line(g, '#c78a1b', hx - 8, hY - 14, hx + 14, hY - 14, 2); line(g, '#8a6a10', hx - 8, hY - 14, hx - 9, hY - 6, 1); line(g, '#8a6a10', hx + 14, hY - 14, hx + 15, hY - 6, 1); ell(g, '#ffc93c', hx - 9, hY - 4, 6, 3); ell(g, '#ffc93c', hx + 15, hY - 4, 6, 3); ell(g, '#f6e3b4', hx - 9, hY - 7, 3, 3); }
  if (item === 'karung') { rr(g, '#c9b48a', hx - 5, hY - 2, 17, 16, 4); R(g, '#a8905e', hx - 2, hY - 6, 11, 5); R(g, '#8d6a28', hx + 1, hY - 3, 11, 2); R(g, '#fff6e0', hx + 1, hY + 3, 11, 6); }
  if (item === 'cabai') { for (let i = 0; i < 4; i++) { ell(g, '#e5484d', hx + 2, hY - 4 + i * 6, 3, 4); R(g, '#2b8a47', hx + 1, hY - 8 + i * 6, 3, 2); } }
  if (item === 'antena') { line(g, '#8b8fa8', hx, hY + 2, hx + 2, hY - 20, 2); line(g, '#5a6076', hx - 8, hY - 16, hx + 12, hY - 16, 1); line(g, '#5a6076', hx - 5, hY - 9, hx + 9, hY - 9, 1); ell(g, '#c7ccd8', hx + 2, hY - 22, 3, 4); }
  if (item === 'gayung') { line(g, '#8b8fa8', hx, hY, hx + 3, hY - 14, 2); R(g, '#3ad6d0', hx - 4, hY - 20, 14, 7); R(g, '#8fe8e4', hx - 3, hY - 19, 12, 2); line(g, '#5a6076', hx + 3, hY - 20, hx + 3, hY - 27, 1); }
  if (item === 'kamera') { rr(g, '#20253d', hx - 6, hY - 9, 24, 14, 2); ell(g, '#8fe8e4', hx + 6, hY - 2, 5, 5); ell(g, C.ink, hx + 6, hY - 2, 3, 3); R(g, C.red, hx - 3, hY - 11, 4, 3); }
  if (item === 'payung') { line(g, C.ink, hx, hY + 4, hx, hY - 14, 2); ell(g, '#e5484d', hx, hY - 15, 15, 7); R(g, '#a62c3c', hx - 15, hY - 15, 30, 2); }
  if (item === 'tongkat') { line(g, '#8a6a4a', hx + 2, hY + 14, hx + 8, hY - 16, 2); ell(g, '#8a6a4a', hx + 8, hY - 17, 3, 3); }
  if (item === 'buku') { R(g, '#b8323f', hx - 4, hY - 10, 16, 13); R(g, '#fff', hx - 2, hY - 8, 12, 9); R(g, C.grey, hx, hY - 5, 8, 1); R(g, C.grey, hx, hY - 2, 8, 1); }
  if (item === 'centong') { line(g, '#8b8fa8', hx, hY + 2, hx + 2, hY - 16, 2); ell(g, '#c7ccd8', hx - 2, hY - 18, 7, 4); ell(g, '#f6e3b4', hx - 2, hY - 19, 5, 2); }
  if (item === 'rantang') { R(g, '#c7ccd8', hx - 6, hY - 16, 16, 5); R(g, '#9aa0b5', hx - 5, hY - 11, 14, 5); R(g, '#c7ccd8', hx - 6, hY - 6, 16, 5); line(g, '#8b8fa8', hx + 2, hY - 16, hx + 2, hY - 21, 2); ell(g, '#8b8fa8', hx + 2, hY - 22, 4, 3); }
  if (item === 'papan') { R(g, '#a8733f', hx - 4, hY - 14, 15, 19); R(g, '#ffffff', hx - 2, hY - 12, 11, 15); R(g, '#8b8fa8', hx, hY - 9, 7, 1); R(g, '#8b8fa8', hx, hY - 6, 7, 1); R(g, '#c9a24a', hx + 1, hY - 15, 5, 3); }
  if (item === 'ember') { R(g, '#d8b45a', hx - 5, hY - 8, 16, 11); R(g, '#b8933f', hx - 5, hY - 8, 16, 3); line(g, '#8b8fa8', hx - 5, hY - 8, hx + 2, hY - 14, 1); }
  if (item === 'uang') { for (let i = 0; i < 3; i++) { R(g, i === 1 ? '#7ddc86' : '#4fc95a', hx - 4 + i * 5, hY - 2 - i * 2, 12, 6); R(g, '#d8ffe0', hx - 2 + i * 5, hY - i * 2, 5, 3); } }
  return outline(g);
}
export const chibi = (id, pose = 'idle', st = 0, mouth = 0, blink = 0, item = '', v = null) => cache(`c|${id}|${pose}|${st % 12}|${mouth}|${blink}|${item}|${v ? JSON.stringify(v) : ''}`, () => draw(v ? { ...CAST[id], ...v } : CAST[id], pose, st % 12, mouth, blink, item));
/** Agen mini 14x20 (kaki di y=18). dir: 0 depan, 1 belakang */
export const mini = (id, st = 0, dir = 0, item = '') => cache(`m|${id}|${st}|${dir}|${item}`, () => {
  const p = CAST[id], g = cv(18, 22), sk = p.skin; const u = st === 1 ? 1 : 0, v = st === 2 ? 1 : 0, pt = p.pants || shade(p.c1, -.4);
  R(g, pt, 6, 15, 2, 4 - u); R(g, pt, 10, 15, 2, 4 - v); rr(g, p.c1, 5, 9, 8, 7, 1); if (!dir && p.top === 'suit') { R(g, '#fff', 8, 9, 2, 2); R(g, p.c2, 8, 11, 2, 3); } if (p.top === 'apron' && !dir) R(g, p.c2, 7, 11, 4, 5);
  R(g, sk, 4, 11, 1, 3); R(g, sk, 13, 11, 1, 3); rr(g, sk, 4, 3, 10, 7, 2); const h = p.hair; if (p.hs === 'bald') { R(g, h, 4, 5, 1, 3); R(g, h, 13, 5, 1, 3); if (dir) R(g, h, 5, 6, 8, 2); } else if (p.hs === 'hijab') { rr(g, h, 3, 2, 12, 9, 3); if (!dir) rr(g, sk, 6, 4, 6, 5, 1); } else { rr(g, h, 4, 2, 10, dir ? 7 : 3, 1); R(g, h, 4, 4, 1, 3); R(g, h, 13, 4, 1, 3); }
  if (!dir) { R(g, C.ink, 7, 6, 1, 2); R(g, C.ink, 10, 6, 1, 2); } if (item === 'map') { R(g, C.red, 11, 11, 6, 5); R(g, '#fff', 12, 12, 3, 1); } if (item === 'tabung') { rr(g, '#3fae4e', 11, 12, 5, 6, 1); R(g, '#e9e9e9', 12, 11, 3, 1); } return outline(g);
});
export const tabung = () => cache('tabung', () => { const g = cv(24, 30); rr(g, '#3fae4e', 3, 8, 18, 18, 5); R(g, '#7ddc86', 6, 12, 3, 10); R(g, '#2b7d39', 17, 11, 3, 13); R(g, '#e9e9e9', 9, 4, 6, 5); R(g, '#2b7d39', 5, 5, 3, 5); R(g, '#2b7d39', 16, 5, 3, 5); R(g, '#fff', 9, 14, 7, 5); R(g, '#2b7d39', 5, 26, 14, 2); return outline(g); });
