// Kota isometrik 2:1 (depth = x+y, pola isometric-city) dan peta kepulauan.
import { cv, cache, R, rr, ell, line, C, fl, hash, pick, W, H, lerp, clamp, seg, smooth, back } from './core.mjs';
import { mini, shade, tabung, outline } from './sprites.mjs';
const N = 26, OX = N * 16 + 20, OY = 90, GW = N * 32 + 40, GH = N * 16 + 160;
export const iso = (x, y) => [OX + (x - y) * 16, OY + (x + y) * 8];
const road = (x, y) => (x === 4 || x === 11 || x === 18) && x < 20 || ((y === 5 || y === 12 || y === 19) && x < 19);
const kind = (x, y) => x >= 21 ? 'w' : x >= 19 ? 's' : road(x, y) ? 'r' : 'g';
function tile(g, sx, sy, c, d) { for (let i = 0; i < 8; i++) R(g, c, sx - 2 - i * 2 + (i ? 0 : 0), sy + i, 4 + i * 4, 1); for (let i = 0; i < 8; i++) R(g, c, sx - 16 + i * 2, sy + 8 + i, 32 - i * 4, 1); if (d) d(); }
/** Balok iso; F = sudut depan bawah, A/B = lebar piksel muka kiri/kanan */
export function box(g, Fx, Fy, A, B, h, col, win) {
  const l = col, r = shade(col, -.22), t = shade(col, .28); Fx = Math.round(Fx); Fy = Math.round(Fy);
  for (let x = -A; x < B; x++) { const lo = Fy - fl(Math.abs(x < 0 ? -x - 1 : x) / 2) - h, up = x <= B - A ? Fy - h - fl(A / 2) - fl((x + A) / 2) : Fy - h - fl(B / 2) - fl((B - x) / 2); R(g, t, Fx + x, up, 1, lo - up); }
  for (let i = 0; i < A; i++) R(g, l, Fx - 1 - i, Fy - fl(i / 2) - h, 1, h); for (let i = 0; i < B; i++) R(g, r, Fx + i, Fy - fl(i / 2) - h, 1, h);
  R(g, shade(col, .45), Fx - 1, Fy - h, 1, h);
  if (win) { const { c = '#ffe9a0', gy = 9, gx = 8, s = 1 } = win; for (let y = h - 6; y > 5; y -= gy) { for (let i = 4; i < A - 4; i += gx) { const on = hash(i, y, s) > .35; for (let k = 0; k < 4; k++) R(g, on ? c : '#4a5a86', Fx - 1 - i - k, Fy - fl((i + k) / 2) - y, 1, 5); } for (let i = 4; i < B - 4; i += gx) { const on = hash(i, y, s + 9) > .45; for (let k = 0; k < 4; k++) R(g, on ? shade(c, -.12) : '#3a4872', Fx + i + k, Fy - fl((i + k) / 2) - y, 1, 5); } } }
}
const B = [];   // daftar bangunan
const add = (x, y, a, b, h, c, o = {}) => B.push({ x, y, a, b, h, c, ...o });
add(5, 7, 5, 4, 62, '#d8d2ec', { win: {}, name: 'KEMENTERIAN SEREMONIAL', top: 1 }); add(12, 0, 4, 4, 92, '#f0b25a', { win: { c: '#fff4c0' }, name: 'HOTEL BINTANG 5', star: 1 }); add(6, 1, 3, 3, 46, '#8fb7e8', { win: {}, name: 'DEWAN AKRONIM' });
add(13, 14, 2, 2, 20, '#e88f6a', { win: { gx: 9 }, name: 'KOSAN RAKA', kos: 1 }); add(16, 15, 2, 2, 12, '#ffd45a', { name: 'WARUNG BU SARI', war: 1 }); add(12, 7, 3, 3, 34, '#b5a0e0', { win: {}, name: 'KANTOR PAGAR' }); add(0, 7, 3, 3, 38, '#8fd1c8', { win: {} }); add(0, 1, 3, 3, 30, '#e0a0a8', { win: {} });
for (const [x, y] of [[5, 14], [8, 13], [5, 17], [8, 16], [0, 14], [2, 16], [13, 21], [16, 21], [6, 21], [9, 21], [16, 7], [16, 10], [0, 21], [16, 1], [16, 3]]) add(x, y, 2, 2, 12 + fl(hash(x, y) * 10), pick(['#f0e2c0', '#e9b7a0', '#b8dba0', '#a8cdea', '#e6c0e0'], x, y, 3), { roof: pick(['#c9553f', '#3f7fc9', '#4f9a55'], x, y, 5), win: { gy: 20 } });
const ground = () => cache('ground', () => {
  const g = cv(GW, GH);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [sx, sy] = iso(x, y), k = kind(x, y); tile(g, sx, sy, k === 'w' ? (hash(x, y) > .5 ? '#2f8fd0' : '#3499da') : k === 's' ? (hash(x, y) > .5 ? '#f0d690' : '#e9cc80') : k === 'r' ? '#5b6078' : (x + y) % 2 ? '#7cc65f' : '#74bd58');
    if (k === 'g') for (let i = 0; i < 4; i++) if (hash(x, y, i) > .5) R(g, hash(x, y, i + 9) > .8 ? '#fff2a0' : '#5da648', sx - 8 + fl(hash(x, y, i + 1) * 16), sy + 4 + fl(hash(x, y, i + 2) * 8), 2, 1);
    if (k === 'r') { const v = x === 4 || x === 11 || x === 18, hz = y === 5 || y === 12 || y === 19; if (v !== hz) for (let i = 0; i < 4; i++) R(g, '#f4e9b0', sx + (v ? 2 - i * 2 : -4 + i * 2) + (v ? 0 : 0), sy + 6 + i, 2, 1); }
    if (x === 21) for (let i = 0; i < 16; i++) R(g, '#e8fbff', sx - i, sy + fl(i / 2), 2, 1);
  } return g.canvas;
});
const bspr = b => cache('b' + b.x + '_' + b.y, () => {
  const w = (b.a + b.b) * 16 + 24, h = (b.a + b.b) * 8 + b.h + 50, g = cv(w, h), Fx = b.a * 16 + 12, Fy = h - 6; const A = b.a * 16 - 6, D = b.b * 16 - 6;
  box(g, Fx, Fy - 3, A, D, b.h, b.c, b.win);
  if (b.roof) { for (let i = 0; i < 6; i++) box(g, Fx, Fy - 3 - b.h - i * 2 - i, A + 2 - i * 4, D + 2 - i * 4, 3, b.roof); }
  if (b.top) { box(g, Fx, Fy - 3 - b.h - 12, A - 24, D - 24, 14, '#f3eefc', { gy: 20 }); const y = Fy - b.h - 60; R(g, '#8d93ad', Fx - 4, y - 4, 2, 34); }
  if (b.star) { box(g, Fx, Fy - 3 - b.h - 10, A - 30, D - 30, 10, '#ffd98a'); }
  if (b.war) { for (let i = 0; i < A; i++) R(g, fl(i / 5) % 2 ? '#fff' : C.red, Fx - 2 - i, Fy - fl(i / 2) - 14, 1, 7); for (let i = 0; i < D; i++) R(g, fl(i / 5) % 2 ? '#e8dada' : C.dred, Fx + i, Fy - fl(i / 2) - 14, 1, 7); }
  if (b.kos) { R(g, '#6b4b2a', Fx - 18, Fy - 8 - 14, 7, 11); R(g, '#8d93ad', Fx + 6, Fy - 48, 1, 16); R(g, '#8d93ad', Fx + 2, Fy - 46, 9, 1); }
  return outline(g, [C.ink]);
});
const tree = i => cache('tr' + i, () => { const g = cv(22, 30); R(g, C.brown, 10, 20, 3, 8); ell(g, '#2f8a48', 11, 13, 8, 9); ell(g, '#4fb45c', 9, 11, 5, 5); if (i) R(g, C.red, 14, 14, 2, 2); return outline(g, [C.ink]); });
function car(g, x, y, ax, c, moto) { if (moto) { box(g, x, y, ax ? 7 : 3, ax ? 3 : 7, 3, '#30364d'); R(g, c, x - 2, y - 11, 5, 5); R(g, C.white, x - 2, y - 14, 5, 3); return; } box(g, x, y, ax ? 14 : 8, ax ? 8 : 14, 5, c); box(g, x + (ax ? -3 : 3), y - 7, ax ? 8 : 6, ax ? 6 : 8, 4, '#dff3ff'); R(g, C.ink, x - (ax ? 11 : 6), y - 3, 3, 3); R(g, C.ink, x + (ax ? 4 : 9), y - 4, 3, 3); }
export const FOCUS = { dinas: [8, 9], hotel: [12, 5], kos: [15, 15], gas: [14, 14], coast: [19, 12] };
export function city(X) {
  const { G, t, p } = X, g = G.w, [fx, fy] = iso(...FOCUS[p.focus || 'dinas']), pan = Math.sin(t * .12) * 26; let cx = Math.round(clamp(fx - 320 + pan + (p.focus === 'coast' ? -10 : 0), 0, GW - W)), cy = Math.round(clamp(fy - 200 + (p.cy || 0), 0, GH - H));
  R(g, '#2f8fd0', 0, 0, W, H); G.push(-cx, -cy); g.drawImage(ground(), 0, 0);
  const st = fl(t * 8);
  for (let i = 0; i < 60; i++) { const x = 21 + hash(i, 1) * 5, y = hash(i, 2) * N, [sx, sy] = iso(x, y); if ((st + i * 3) % 17 < 6) R(g, '#aee6ff', sx + (st % 4), sy, 5, 1); }
  const Q = B.map(b => ({ d: b.x + b.y + (b.a + b.b) / 2, f: () => { const s = bspr(b), [sx, sy] = iso(b.x + b.a, b.y + b.b); g.drawImage(s, sx - b.a * 16 - 12, sy - s.height + 6); if (b.top) { const fx = sx - 4, fyy = sy - b.h - 64; for (let i = 0; i < 14; i++) R(g, i < 99 ? C.gold : 0, fx + 2 + i, fyy + Math.round(Math.sin(t * 5 + i * .6)), 1, 8); } } }));
  for (let y = 0; y < N; y++) for (let x = 0; x < 19; x++) if (kind(x, y) === 'g' && hash(x, y, 7) > .8 && !B.some(b => x >= b.x - 0 && x < b.x + b.a && y >= b.y && y < b.y + b.b)) Q.push({ d: x + y + 1, f: () => { const [sx, sy] = iso(x + .5, y + .5); g.drawImage(tree(hash(x, y, 8) > .7 ? 1 : 0), sx - 11, sy - 25); } });
  for (let i = 0; i < 16; i++) { const ax = i % 2, sp = (1.2 + hash(i) * 1.2) * (hash(i, 3) > .5 ? 1 : -1), rd = [[4, 11, 18], [5, 12, 19]][ax][i % 3]; if (p.gas && ax && rd === 12) continue; const L = ax ? 19 : N, u = ((hash(i, 5) * L + t * sp) % L + L) % L, lane = rd + (sp > 0 ? .75 : .35), [x, y] = ax ? [u, lane] : [lane, u], [sx, sy] = iso(x, y); Q.push({ d: x + y + .2, f: () => car(g, sx, sy, ax, pick(['#e5484d', '#ffc93c', '#5aa0d8', '#ffffff', '#4fc95a'], i, 2), i % 3 === 0) }); }
  for (let i = 0; i < 22; i++) { const L = 18, sp = .35 + hash(i, 6) * .3, u = (hash(i, 4) * L + t * sp) % L, r = [4, 11, 18, 5, 12, 19][i % 6], ax = i % 6 > 2, [x, y] = ax ? [u, r + 1.1] : [r + 1.1, u], [sx, sy] = iso(x, y); Q.push({ d: x + y, f: () => g.drawImage(mini('w' + i % 12, 1 + (fl(t * 6 + i) % 2)), sx - 9, sy - 18) }); }
  if (p.gas) for (let i = 0; i < 46; i++) { const u = 17.6 - i * .38 - (t * .12 % .38), [sx, sy] = iso(u, 13.0 + (i % 3 === 1 ? .12 : 0)); if (u > 0) Q.push({ d: u + 13.2, f: () => { g.drawImage(mini('w' + (i * 5) % 12, fl(t * 4 + i) % 5 === 0 ? 1 : 0, 0, i % 2 ? 'tabung' : ''), sx - 9, sy - 19 - (hash(i, fl(t * 3)) > .93 ? 3 : 0)); } }); }
  if (p.fence) { const n = 78, grow = p.bongkar ? n : fl(lerp(20, n, seg(t, 0, X.d * .8))), gone = p.bongkar ? seg(t, 1, X.d - 4) * n * 1.02 : 0; for (let i = fl(gone); i < grow; i++) { const gy = .5 + i * .32, gx = 22.2 + (i % 13 === 0 ? .2 : 0), [sx, sy] = iso(gx, gy); Q.push({ d: gx + gy, f: () => { const h = 24 + fl(hash(i, 3) * 6); R(g, C.ink, sx - 2, sy - h - 1, 5, h + 4); R(g, i % 2 ? '#d9b45a' : '#c69a42', sx - 1, sy - h, 3, h + 2); R(g, '#8d6a28', sx - 1, sy - h + 8, 3, 1); R(g, '#f3dc94', sx - 1, sy - h, 1, h); if (i % 3 === 0) { R(g, '#a97f35', sx - 6, sy - 14, 12, 2); } } }); }
    for (let k = 0; k < 3; k++) { const [sx, sy] = iso(24 + k * .4, (k * 7 + 3 + t * .35 * (k + 1)) % 22); Q.push({ d: 60, f: () => { const b = Math.round(Math.sin(t * 2 + k)); for (let i = 0; i < 6; i++) R(g, i < 2 ? '#fff' : C.brown, sx - 13 + i, sy - 6 + i + b, 26 - i * 2, 1); g.drawImage(mini('nelayan', 0), sx - 9, sy - 24 + b); } }); } }
  Q.sort((a, b) => a.d - b.d); for (const q of Q) q.f();
  const vis = B.filter(b => b.name).map(b => { const [sx, sy] = iso(b.x + b.a / 2 + .5, b.y + b.b / 2 + .5); return [b, sx, sy - b.h - (b.top ? 46 : b.star ? 26 : 20)]; }).filter(([, x, y]) => x - cx > 60 && x - cx < 580 && y - cy > 66 && y - cy < 290 && !(x - cx < 240 && y - cy < 76));
  const taken = []; for (const [b, sx, sy] of vis) { const w = b.name.length * 4 + 8; let y = sy, k = 0; while (k++ < 5 && taken.some(([a, c, q]) => Math.abs(a - sx) < w + q && Math.abs(c - y) < 19)) y -= 19; if (y - cy < 66 && sx - w - cx < 190) continue; taken.push([sx, y, w]); X.plate(b.name, sx, y, b.kos ? 'cyan' : b.war ? 'gold' : 'dark'); }
  if (p.notif) for (let i = 0; i < 9; i++) { const a = (t * 1.1 + i * 1.37) % 5, [sx, sy] = iso(5 + hash(i, 1) * 13, 13 + hash(i, 2) * 8); if (a < 1.6) { const y = sy - 30 - a * 12; G.hi(h => { h.globalAlpha = clamp((1.6 - a) * 3); rr(h, C.ink, sx - 34, y - 1, 68, 13, 3); rr(h, C.cyan, sx - 33, y, 66, 11, 2); }); G.text('+1 LAPORAN', sx, y + 1, { f: 'skb', s: 7, c: C.ink, a: 'c', al: clamp((1.6 - a) * 3) }); } }
  G.pop();
}
// ---------- peta ----------
const MW = 1280, MH = 600;
export const ISL = [['PULAU INDUK RAPAT', 330, 210, 120, 70], ['PULAU KOSAN', 505, 330, 70, 42], ['PULAU STEMPEL', 160, 350, 78, 46], ['PULAU LEMPER', 560, 120, 62, 36], ['TELUK DISPOSISI', 760, 300, 110, 62], ['PULAU NOTULEN', 420, 470, 66, 36], ['PULAU MATERAI', 860, 120, 54, 32], ['PULAU FOTOKOPI', 120, 130, 60, 36], ['PULAU TETANGGA', 1120, 200, 96, 80]];
const vn = (x, y, s) => { const X = fl(x), Y = fl(y), u = smooth(x - X), v = smooth(y - Y); return lerp(lerp(hash(X, Y, s), hash(X + 1, Y, s), u), lerp(hash(X, Y + 1, s), hash(X + 1, Y + 1, s), u), v); };
const mapbg = () => cache('map', () => {
  const g = cv(MW, MH), im = g.createImageData(MW, MH), d = im.data; const col = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), PAL = ['#1f6fb8', '#2782cc', '#3aa0de', '#7fd8ee', '#f3dc9a', '#8bd068', '#6cba55', '#3f9450', '#9a8a78', '#e9e6ee'].map(col);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { let m = -9; for (const [, ix, iy, rx, ry] of ISL) m = Math.max(m, 1 - Math.hypot((x - ix) / rx, (y - iy) / ry)); m += (vn(x / 22, y / 22, 1) - .5) * .55 + (vn(x / 8, y / 8, 2) - .5) * .22; const dn = (vn(x / 30, y / 18, 5) + ((x + y) % 2) * .06); let c = m < -.42 ? (dn > .55 ? 1 : 0) : m < -.16 ? 2 : m < -.04 ? 3 : m < .06 ? 4 : m < .4 ? (hash(x, y) > .9 ? 6 : 5) : m < .62 ? ((x + fl(y / 2)) % 3 ? 6 : 7) : m < .8 ? ((x + y) % 2 ? 8 : 7) : 9; if (m > -.055 && m < -.03) c = 9; const k = (y * MW + x) * 4, P = PAL[c]; d[k] = P[0]; d[k + 1] = P[1]; d[k + 2] = P[2]; d[k + 3] = 255; }
  g.putImageData(im, 0, 0);
  ISL.forEach(([n, ix, iy, rx, ry], k) => { for (let i = 0; i < (k === 8 ? 16 : 9); i++) { const x = ix + (hash(k, i) - .5) * rx * 1.05, y = iy + (hash(k, i, 2) - .5) * ry * .8 + 6, h = k === 8 ? 10 + hash(i, k, 4) * 22 : 5 + hash(i, k, 4) * 8; box(g, x, y, 6, 6, fl(h), k === 8 ? pick(['#cfe8ff', '#a0c8f0', '#e8f4ff'], i) : pick(['#fff1d6', '#ffcfb0', '#d8e8ff'], i, k)); if (k !== 8) box(g, x, y - fl(h), 7, 7, 2, '#c9553f'); } for (let i = 0; i < 12; i++) { const x = ix + (hash(k, i, 6) - .5) * rx * 1.2, y = iy + (hash(k, i, 7) - .5) * ry; ell(g, '#2f7f42', x, y, 4, 4); ell(g, '#4aa656', x - 1, y - 1, 2, 2); } });
  return g.canvas;
});
export function map(X) {
  const { G, t, p } = X, g = G.w, u = smooth(seg(t, 0, X.d)), cx = Math.round(lerp(p.from[0], p.to[0], u)), cy = Math.round(lerp(p.from[1], p.to[1], u)); G.push(-cx, -cy); g.drawImage(mapbg(), 0, 0); const st = fl(t * 6);
  for (let i = 0; i < 90; i++) { const x = hash(i, 1) * MW, y = hash(i, 2) * MH; if ((st + i * 5) % 23 < 6 && !ISL.some(([, a, b, c, d]) => Math.hypot((x - a) / c, (y - b) / d) < 1.4)) { R(g, '#8fdcf5', x, y, 7, 1); R(g, '#8fdcf5', x + 3, y + 1, 7, 1); } }
  const link = (a, b, k, ok) => { const [, ax, ay] = ISL[a], [, bx, by] = ISL[b], n = 34; for (let i = 0; i <= n; i++) { const v = i / n, x = lerp(ax, bx, v), y = lerp(ay, by, v) - Math.sin(v * Math.PI) * 34; if ((i + st + k) % 4 < 2 && (ok || hash(k, st >> 2) > .5)) { R(g, C.ink, x - 1, y - 1, 4, 4); R(g, ok ? C.cyan : C.red, x, y, 2, 2); } } };
  link(0, 1, 0, 1); link(0, 2, 1, 0); link(0, 3, 2, 0); link(1, 4, 3, 1); link(2, 7, 4, 0); link(1, 5, 5, 1); link(4, 6, 6, 0);
  const boat = (x, y, c, s) => { const b = Math.round(Math.sin(t * 3 + s)); for (let i = 1; i < 6; i++) R(g, 'rgba(255,255,255,.6)', x - 12 - i * 5, y + (i % 2), 3, 1); R(g, C.ink, x - 11, y - 3 + b, 22, 7); R(g, c, x - 10, y - 2 + b, 20, 3); R(g, shade(c, -.3), x - 8, y + 1 + b, 16, 2); R(g, '#fff', x - 1, y - 14 + b, 9, 11); R(g, C.brown, x - 2, y - 16 + b, 1, 14); };
  for (let i = 0; i < 6; i++) boat((hash(i, 3) * MW + t * (6 + i)) % MW, 60 + hash(i, 4) * 480, pick([C.red, C.gold, '#fff'], i), i);
  if (p.exodus) for (let i = 0; i < 16; i++) { const v = (t * .07 + i / 16) % 1, x = lerp(700, 1040, v), y = lerp(270, 215, v) + Math.sin(i * 2.1) * 34; boat(x, y, pick([C.orange, C.gold, C.pink, C.cyan], i, 3), i); g.drawImage(mini('w' + i % 12), x - 16, y - 20 + Math.round(Math.sin(t * 3 + i))); }
  if (p.fence) { const n = fl(lerp(8, 44, seg(t, .5, X.d * .9))); for (let i = 0; i < n; i++) { const a = -.5 + i * .052, x = 760 + Math.cos(a) * 138, y = 305 + Math.sin(a) * 84; R(g, C.ink, x - 1, y - 10, 5, 13); R(g, '#e2bd62', x, y - 9, 3, 11); } }
  for (const [n, ix, iy, rx, ry] of ISL) if (ix - cx > 60 && ix - cx < 590 && iy + ry - cy < 300 && !(ix - cx < 260 && iy + ry * .55 - cy < 76)) X.plate(n, ix, iy + ry * .55, n === 'PULAU TETANGGA' ? 'gold' : n === 'PULAU KOSAN' ? 'cyan' : 'dark');
  G.pop();
  for (let i = 0; i < 5; i++) { const x = ((hash(i, 8) * 900 + t * (7 + i * 2)) % 900) - 130, y = 60 + hash(i, 9) * 230; g.globalAlpha = .16; ell(g, '#0a2a50', x + 20, y + 50, 44, 9); g.globalAlpha = .82; ell(g, '#fff', x, y, 30, 9); ell(g, '#fff', x + 22, y - 5, 24, 11); ell(g, '#fff', x + 46, y + 1, 26, 8); ell(g, '#dfefff', x + 20, y + 6, 40, 4); g.globalAlpha = 1; }
}
