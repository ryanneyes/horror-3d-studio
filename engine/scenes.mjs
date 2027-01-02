// Semua adegan side-view, swarm, dan layar UI.
import { cv, cache, R, rr, ell, line, panel, C, fl, hash, pick, W, H, lerp, clamp, seg, smooth, back, tw, wrap } from './core.mjs';
import { mini, shade, tabung, outline, chibi, CAST, FX, FY } from './sprites.mjs';
import { city, map, box } from './iso.mjs';
import { smoke, fire, confetti, sparks, glitch } from './fx.mjs';
// ---------- RAPAT ----------
const lemper = (g, x, y) => { R(g, C.ink, x - 1, y - 1, 13, 7); R(g, '#4f9a4a', x, y, 11, 5); R(g, '#86cc72', x + 1, y + 1, 9, 1); R(g, '#d8b46a', x, y + 1, 2, 3); R(g, '#d8b46a', x + 9, y + 1, 2, 3); };
const rapatBg = () => cache('rapat', () => { const g = cv(W, H); R(g, '#7a4f3a', 0, 0, W, 214); for (let i = 0; i < 17; i++) { R(g, '#69412f', i * 40, 0, 2, 214); R(g, '#8a5c45', i * 40 + 2, 0, 1, 214); R(g, '#69412f', i * 40 + 8, 118, 26, 70); R(g, '#8f624a', i * 40 + 9, 119, 24, 68); } R(g, '#51301f', 0, 200, W, 14); R(g, '#a5714f', 0, 200, W, 2); R(g, '#b03a48', 0, 214, W, 146); for (let i = 0; i < 90; i++) R(g, '#c04a58', hash(i, 1) * W, 216 + hash(i, 2) * 140, 8, 1); for (const x of [36, 548]) { R(g, C.ink, x, 66, 58, 74); R(g, '#d8b46a', x + 1, 67, 56, 72); R(g, '#8fd0f0', x + 5, 71, 48, 64); R(g, '#c8ecff', x + 5, 71, 48, 20); for (let k = 0; k < 6; k++) { const h = 20 + hash(k, x) * 22; R(g, '#4d79b0', x + 5 + k * 8, 135 - h, 8, h); } R(g, '#d8b46a', x + 27, 71, 3, 64); } return g.canvas; });
const SCREENS = {
  agenda(X, x, y, w, h) { X.G.text('AGENDA:', x + w / 2, y + 16, { a: 'c', s: 16, c: C.gold }); X.G.text('BIKIN AGENDA', x + w / 2, y + 48, { a: 'c', s: 16 }); },
  snack(X, x, y, w, h) { const { G, t } = X, g = G.w, u = smooth(seg(X.since(2), .3, 3)); G.text('VOTING SNACK', x + w / 2, y + 8, { a: 'c', s: 16, c: C.gold }); for (const [i, n, v, c] of [[0, 'LEMPER', 51, C.green], [1, 'RISOLES', 49, C.orange]]) { const yy = y + 34 + i * 26; G.text(n, x + 12, yy + 4, { f: 'skb', s: 12 }); R(g, '#3a4270', x + 74, yy, 128, 18); R(g, c, x + 74, yy, 128 * v / 60 * u, 18); G.text(fl(v * u) + '%', x + w - 10, yy + 5, { s: 8, a: 'r' }); } },
  font(X, x, y, w, h) { const { G, t } = X, k = fl(t / 1.1) % 4; G.text('KOP SURAT RESMI', x + w / 2, y + 26, { a: 'c', f: ['ps', 'px', 'vt', 'pj'][k], s: [12, 20, 26, 18][k] }); G.text('FONT KE-' + (37 + k), x + w / 2, y + 62, { a: 'c', s: 8, c: C.gold }); },
  tanya(X, x, y, w, h) { const { G, t } = X; G.text('NAMA APLIKASI:', x + w / 2, y + 14, { a: 'c', s: 12, c: C.gold }); G.text('????????'.slice(0, 1 + fl(t * 4) % 8), x + w / 2, y + 42, { a: 'c', s: 24, c: C.white }); },
  warna(X, x, y, w, h) { const { G, t } = X, g = G.w; const cs = ['#5aa0d8', '#e5484d', '#9a9ca8']; ['TERLALU DINGIN', 'TERLALU BERANI', 'OPTIMIS'].forEach((n, i) => { const X0 = x + 10 + i * 74; rr(g, C.ink, X0 - 1, y + 9, 66, 48, 4); rr(g, cs[i], X0, y + 10, 64, 46, 4); R(g, shade(cs[i], .3), X0 + 4, y + 13, 56, 3); G.text(n, X0 + 32, y + 62, { a: 'c', f: 'sk', s: 7, c: i === 2 ? C.gold : C.lgrey }); if (i < 2 && X.t > 2 + i * 1.5) G.text('X', X0 + 32, y + 20, { a: 'c', s: 24, c: C.white, o: C.red }); if (i === 2 && X.t > 5) G.text('OK', X0 + 32, y + 24, { a: 'c', s: 16, o: C.dgreen }); }); },
  error(X, x, y, w, h) { const { G, t } = X; if (fl(t * 3) % 2) R(G.w, '#701c2c', x, y, w, h); G.text('503', x + w / 2, y + 12, { a: 'c', s: 32, c: C.red, o: C.white, ow: 1 }); G.text('BUKAN SERVER KAMI', x + w / 2, y + 60, { a: 'c', s: 8 }); },
  brankas(X, x, y, w, h) { const { G } = X, g = G.w; G.text('SISA ANGGARAN', x + w / 2, y + 8, { a: 'c', s: 12, c: C.gold }); G.text('Rp 4 M', x + w / 2, y + 28, { a: 'c', s: 24, c: C.red }); lemper(g, x + 92, y + 66); G.text('+1', x + 108, y + 65, { s: 8 }); },
  jilid2(X, x, y, w, h) { const { G, t } = X; G.text('JILID 2', x + w / 2, y + 12, { a: 'c', s: 24, c: C.gold }); G.text('Rp 250 MILIAR', x + w / 2, y + 46, { a: 'c', s: 12 }); G.text('*UNTUK INTEGRASI', x + w / 2, y + 66, { a: 'c', f: 'sk', s: 8, c: C.lgrey }); },
};
function rapat(X) {
  const { G, t, p } = X, g = G.w, st = fl(t * 6), panic = p.mood === 'panic'; g.drawImage(rapatBg(), 0, 0);
  const sx = 206, sy = 70, sw = 228, sh = 84; R(g, C.ink, sx - 4, sy - 4, sw + 8, sh + 8); R(g, '#8d93ad', sx - 3, sy - 3, sw + 6, sh + 6); R(g, '#1b2250', sx, sy, sw, sh); for (let i = 0; i < sh; i += 4) R(g, '#222a5e', sx, sy + i, sw, 1);
  (SCREENS[p.screen || 'agenda'])(X, sx, sy, sw, sh);
  if (!X.sub) { panel(g, 204, 36, 232, 24, 'gold'); G.text(p.title, 320, 44, { a: 'c', s: 8, c: C.gold }); }
  const crowd = (y, n, off, k) => { for (let i = 0; i < n; i++) { const id = 'p' + (i * 5 + k * 3) % 14, x = off + i * 44, h = hash(i, k), s = st + fl(h * 9), jump = panic && s % 4 < 2 ? 3 : 0; if (x > 214 && x < 426 && k === 0) continue; g.drawImage(chibi(id, panic ? 'panic' : (h > .75 && s % 24 < 12 ? 'talk' : 'idle'), panic ? s : fl(s / 2) % 4, h > .55 && s % 5 < 2 ? 1 : 0, s % 31 === 0 ? 1 : 0, h < .28 ? 'map' : ''), x - FX, y - FY - jump); } };
  crowd(232, 15, 12, 0); crowd(262, 15, -8, 1);
  X.actor(p.who?.[0] || 'hendro', 258, 270, { pose: panic ? 'panic' : 'idle', item: p.items?.[0] || '' }); X.actor(p.who?.[1] || 'konsultan', 392, 270, { pose: panic ? 'panic' : 'idle', item: p.items?.[1] || '' });
  R(g, C.ink, 0, 247, W, 5); R(g, '#d99a5b', 0, 248, W, 14); R(g, '#efba7c', 0, 248, W, 3); R(g, '#8a5230', 0, 262, W, 50); R(g, '#6f3f24', 0, 262, W, 4); for (let i = 0; i < 16; i++) { R(g, '#9c6039', i * 42 + 6, 270, 30, 34); R(g, '#7a4829', i * 42 + 8, 272, 26, 30); }
  for (let i = 0; i < 16; i++) { const x = 14 + i * 41, k = i % 4; if (k === 0) { ell(g, '#fff', x + 5, 252, 12, 4); lemper(g, x, 246); } else if (k === 1) { R(g, '#fff', x, 246, 12, 8); R(g, C.lgrey, x + 1, 248, 9, 1); R(g, C.lgrey, x + 1, 250, 7, 1); } else if (k === 2) { R(g, '#bfe9ff', x + 3, 240, 5, 12); R(g, C.cyan, x + 3, 238, 5, 2); } else { R(g, C.dred, x, 244, 15, 9); R(g, C.red, x, 246, 14, 7); } }
  for (let i = 0; i < 9; i++) { const x = 30 + i * 72; g.drawImage(chibi('p' + (i * 3 + 2) % 14, 'idle', fl(st / 3) % 4), x - FX, 372 - FY + 34); }
}
// ---------- KOSAN ----------
const kosBg = day => cache('kos' + day, () => { const g = cv(W, H); R(g, day ? '#6f9ea8' : '#3f4a7a', 0, 0, W, 232); for (let i = 0; i < 60; i++) R(g, day ? '#7daab4' : '#475287', hash(i, 1) * W, hash(i, 2) * 230, 14, 2); for (let i = 0; i < 9; i++) { R(g, '#2f3862', 60 + hash(i, 4) * 500, 10 + hash(i, 5) * 80, 1, 12 + hash(i, 6) * 20); } R(g, '#2c3560', 0, 226, W, 6); R(g, '#a0714a', 0, 232, W, 128); for (let i = 0; i < 9; i++) { R(g, '#8a5e3b', 0, 232 + i * 15, W, 1); for (let k = 0; k < 8; k++) R(g, '#8a5e3b', (k * 90 + i * 37) % W, 232 + i * 15, 1, 15); }
  R(g, C.ink, 196, 62, 92, 76); R(g, '#c98d4a', 198, 64, 88, 72); R(g, day ? '#a8e4ff' : '#141a44', 202, 68, 80, 64); if (!day) { ell(g, '#ffeeb0', 262, 84, 8, 8); ell(g, '#141a44', 258, 82, 7, 7); for (let i = 0; i < 16; i++) R(g, '#fff', 204 + hash(i, 8) * 74, 70 + hash(i, 9) * 34, 1, 1); } for (let i = 0; i < 8; i++) { const h = 12 + hash(i, 3) * 26; R(g, day ? '#6a9fc4' : '#262f66', 202 + i * 10, 132 - h, 10, h); for (let k = 0; k < 4; k++) if (hash(i, k, 7) > .4) R(g, '#ffd86a', 204 + i * 10 + (k % 2) * 4, 134 - h + fl(k / 2) * 6, 2, 2); } R(g, '#c98d4a', 241, 68, 3, 64); R(g, '#c98d4a', 202, 98, 80, 3);
  const po = (x, y, w, h, c) => { R(g, C.ink, x - 1, y - 1, w + 2, h + 2); R(g, c, x, y, w, h); }; po(420, 62, 44, 56, '#ffcf5a'); ell(g, '#e5484d', 442, 84, 13, 13); R(g, C.ink, 426, 106, 32, 3); po(474, 74, 34, 44, '#8fe0c8'); for (let i = 0; i < 4; i++) R(g, '#2b8a47', 479, 82 + i * 8, 24 - i * 4, 3);
  R(g, '#d9d9e8', 60, 78, 128, 1); for (const [x, c, w] of [[70, '#e5484d', 18], [98, '#fff', 20], [130, '#5aa0d8', 18], [158, '#ffc93c', 14]]) { R(g, C.ink, x - 1, 77, w + 2, 30); R(g, c, x, 78, w, 28); R(g, shade(c, -.2), x + w - 4, 80, 3, 26); }
  // kasur
  R(g, C.ink, 26, 226, 156, 60); R(g, '#7a4f2f', 28, 252, 152, 32); R(g, '#20182c', 34, 260, 140, 24); R(g, '#e8e4f4', 28, 228, 152, 26); R(g, '#5a8fd0', 74, 226, 106, 26); for (let i = 0; i < 6; i++) R(g, '#7db0ea', 80 + i * 17, 228, 8, 22); R(g, '#fff', 34, 218, 34, 14); R(g, C.lgrey, 34, 229, 34, 3);
  return g.canvas; });
export function fan(g, x, y, t, on) { R(g, C.ink, x - 3, y + 12, 6, 42); R(g, '#b9bfdc', x - 2, y + 12, 4, 42); R(g, C.ink, x - 14, y + 53, 28, 6); R(g, '#8b8fa8', x - 13, y + 54, 26, 4); const dx = on ? Math.round(Math.sin(t * 1.4) * 5) : 0; ell(g, C.ink, x + dx, y, 20, 20); ell(g, '#dfe6f8', x + dx, y, 19, 19); ell(g, '#6b7396', x + dx, y, 17, 17); const a = on ? fl(t * 24) * .9 : .4; for (let k = 0; k < 3; k++) { const b = a + k * 2.094; for (let r = 3; r < 15; r++) { ell(g, on ? '#9fe8e4' : '#5fc4c0', x + dx + Math.cos(b + r * .04) * r, y + Math.sin(b + r * .04) * r, 3, 3); } } ell(g, C.ink, x + dx, y, 4, 4); ell(g, C.red, x + dx, y, 3, 3); for (let k = 0; k < 8; k++) R(g, '#dfe6f8', x + dx + Math.cos(k * .785) * 17 - 1, y + Math.sin(k * .785) * 17 - 1, 2, 2); if (on) for (let i = 0; i < 4; i++) { const u = (t * 1.6 + i * .25) % 1; g.globalAlpha = 1 - u; R(g, '#e8fbff', x - 26 - u * 46, y - 10 + i * 7, 14, 1); g.globalAlpha = 1; } }
function kosan(X) {
  const { G, t, p } = X, g = G.w, m = p.mode, day = m === 'knock' ? 1 : 0, st = fl(t * 12); g.drawImage(kosBg(day), 0, 0); const stop = m === 'end' && X.since(X.L.length - 1) > .2;
  if (!day) { R(g, C.ink, 319, 0, 2, 40); ell(g, '#ffe9a0', 320, 44, 6, 6); g.globalAlpha = .09; for (let i = 0; i < 10; i++) ell(g, '#ffe9a0', 320, 110, 60 + i * 16, 60 + i * 12); g.globalAlpha = 1; }
  if (m !== 'code' || X.day > 45) for (let i = 0; i < 3; i++) { rr(g, '#3c4468', 44 + i * 42, 266, 36, 12, 1); for (let k = 0; k < 4; k++) R(g, (st + i * 3 + k * 5) % 11 < 6 ? C.green : '#1d5a34', 48 + i * 42 + k * 5, 270, 3, 3); R(g, (st + i) % 9 < 3 ? C.gold : '#6a5420', 72 + i * 42, 270, 3, 3); }
  fan(g, 224, 184, t, !stop);
  const work = m === 'code' || m === 'deploy'; X.actor(p.who || 'raka', 336, 296, { pose: work ? 'type' : m === 'knock' ? 'panic' : 'idle', stp: work ? fl(t * 12) : null, item: m === 'end' ? '' : (p.item || '') });
  // meja
  R(g, C.ink, 262, 258, 190, 5); R(g, '#c98d4a', 263, 259, 188, 11); R(g, '#e8b272', 263, 259, 188, 2); R(g, '#8a5a30', 270, 270, 8, 40); R(g, '#8a5a30', 436, 270, 8, 40);
  if (m === 'end') { panel(g, 366, 224, 50, 36, 'paper'); G.text('KONTRAK', 391, 230, { f: 'skb', s: 7, c: C.dbrown, a: 'c' }); R(g, C.dred, 374, 243, 32, 2); R(g, C.dred, 374, 249, 22, 2); panel(g, 418, 238, 70, 20, 'cyan'); G.text('TIKET PERAHU', 453, 244, { f: 'skb', s: 7, a: 'c' }); }
  else if (m === 'hitung') { R(g, C.ink, 366, 252, 34, 6); R(g, '#c78a1b', 382, 222, 3, 32); line(g, '#ffc93c', 362, 224, 404, 220, 2); ell(g, '#ffc93c', 362, 232, 10, 4); ell(g, '#ffc93c', 404, 228, 10, 4); for (let i = 0; i < 5; i++) ell(g, C.gold, 354 + i * 10, 260, 4, 3); for (let i = 0; i < 3; i++) R(g, '#4fc95a', 398 + i * 6, 248 - i * 3, 14, 7); rr(g, '#c9b48a', 412, 240, 26, 22, 3); R(g, '#a8905e', 418, 234, 14, 5); }
  else { R(g, C.ink, 352, 228, 60, 32); R(g, '#8d93ad', 353, 229, 58, 30); R(g, '#b9bfdc', 353, 229, 58, 2); ell(g, '#dfe6f8', 382, 244, 5, 4); R(g, C.ink, 344, 256, 76, 4); }
  R(g, C.ink, 284, 243, 14, 17); R(g, '#fff', 285, 244, 12, 15); R(g, C.red, 285, 248, 12, 4); if (m !== 'end') for (let i = 0; i < 3; i++) R(g, 'rgba(255,255,255,.7)', 288 + i * 3 + Math.sin(t * 3 + i) * 1.5, 240 - ((t * 9 + i * 5) % 14), 1, 4);
  if (work) { panel(g, 430, 124, 194, 40 + 9 * 6, 'black'); const code = m === 'deploy' ? ['$ git push kasur main', '> build........ OK', '> tes 1/1...... OK', '> server: /bawah/kasur', '> LAPOR.IN v0.1 LIVE!'] : ['function lapor(foto) {', '  simpan(foto);', '  kirim(PakRT);', '  return "beres";', '} // tanpa rapat']; let n = fl(t * 15); code.forEach((s, i) => { const k = clamp(n, 0, s.length); n -= s.length; if (k > 0) G.text(s.slice(0, k) + (k < s.length && st % 6 < 3 ? '_' : ''), 438, 132 + i * 15, { f: 'vt', s: 16, c: i === 4 && m === 'deploy' ? C.gold : i % 2 ? C.cyan : '#a8f0a0' }); });
    for (let i = 0; i < 5; i++) { const u = (t * .7 + i * .2) % 1; G.text(pick(['{}', '</>', '01', ';', '()'], i), 372 + Math.sin(i * 9) * 26, 224 - u * 40, { f: 'vt', s: 14, c: C.cyan, al: 1 - u }); } }
  if (m === 'knock') { R(g, C.ink, 558, 96, 72, 204); R(g, '#8a5a30', 560, 98, 68, 202); R(g, '#ffe9b8', 566, 104, 58, 196); for (let i = 0; i < 6; i++) X.crowd('p' + i, 548 + (i % 3) * 26, 268 + fl(i / 3) * 22, i, 'talk'); X.actor('hendro', 500, 304, {}); X.actor('konsultan', 446, 312, { item: 'koper' }); X.plate('23 ORANG / KAPASITAS 3', 540, 84, 'red'); }
}
// ---------- PANGGUNG ----------
const stBg = () => cache('stage', () => { const g = cv(W, H); R(g, '#2a1840', 0, 0, W, H); for (let i = 0; i < 40; i++) { const x = i * 16; R(g, '#8d2246', x, 0, 16, 236); R(g, '#a92f56', x + 3, 0, 5, 236); R(g, '#6d1836', x + 12, 0, 4, 236); } for (let i = 0; i < 27; i++) { ell(g, '#c9a02c', i * 25, 0, 14, 16); ell(g, C.gold, i * 25, 0, 13, 13); } R(g, '#c98d4a', 0, 236, W, 40); R(g, '#efba7c', 0, 236, W, 3); for (let i = 0; i < 12; i++) R(g, '#a8713a', i * 56, 239, 1, 37); R(g, '#6d4022', 0, 276, W, 84); return g.canvas; });
const SCR = {
  nama(X, x, y, w, h) { const { G, t } = X, u = back(seg(t, .3, 1)); G.text('NAMA RESMI', x + w / 2, y + 12, { a: 'c', s: 12, c: C.gold }); G.text('SI PALING', x + w / 2, y + 40, { a: 'c', s: 24 * u | 0 || 1 }); G.text('SINERGI', x + w / 2, y + 74, { a: 'c', s: 32 * u | 0 || 1, c: C.cyan }); G.text('Sistem Informasi Pelayanan Aspirasi Lintas Instansi...', x + w / 2, y + 116, { a: 'c', f: 'sk', s: 8, c: C.lgrey }); G.text('(lanjut hal. 2 dari 4)', x + w / 2, y + 128, { a: 'c', f: 'sk', s: 8, c: C.lgrey }); },
  trailer(X, x, y, w, h) { const { G, t } = X, g = G.w; for (let i = 0; i < 14; i++) R(g, ['#1a1036', '#3a1a50', '#6a2558', '#a83a50', '#e06a40', '#ffb04a'][fl(i / 2.4)], x, y + i * 10, w, 10); ell(g, '#ffe28a', x + w / 2, y + 100, 34, 34); for (let i = 0; i < 24; i++) R(g, '#1a1036', x + i * 13, y + 140 - 14 - hash(i, 2) * 34, 12, 60); const ex = x + w / 2 + Math.sin(t) * 70, ey = y + 50 + Math.sin(t * 2) * 8, f = Math.sin(t * 9) * 12; for (let i = 0; i < 26; i++) { R(g, C.ink, ex - i, ey - f * i / 26, 1, 5); R(g, C.ink, ex + i, ey - f * i / 26, 1, 5); } R(g, C.ink, ex - 5, ey - 1, 10, 12); R(g, C.gold, ex + 3, ey + 1, 5, 2); R(g, '#000', x, y, w, 12); R(g, '#000', x, y + h - 12, w, 12); G.text(t < 5.5 ? 'SATU APLIKASI...' : 'AKAN DATANG', x + w / 2, y + 72, { a: 'c', s: 16, o: C.ink }); G.text('4K', x + w - 8, y + 16, { a: 'r', s: 8, c: C.gold, o: C.ink }); },
  soon(X, x, y, w, h) { const { G, t } = X; G.text('COMING', x + w / 2, y + 34, { a: 'c', s: 24, c: C.gold }); G.text('SOON', x + w / 2, y + 68, { a: 'c', s: 24, c: C.gold }); G.text('SEJAK HARI KE-70', x + w / 2, y + 108, { a: 'c', s: 8 }); },
  pers(X, x, y, w, h) { const { G, t } = X, g = G.w; R(g, '#5fb8e8', x, y, w, 70); R(g, '#2f8fd0', x, y + 70, w, h - 70); for (let i = 0; i < 26; i++) { R(g, C.ink, x + 4 + i * 11, y + 46, 6, 58); R(g, '#d9b45a', x + 5 + i * 11, y + 47, 4, 56); } R(g, '#a97f35', x, y + 66, w, 4); G.text('PAGAR? / LAUT?', x + w / 2, y + 14, { a: 'c', s: 16, o: C.ink }); G.text('KONFERENSI PERS KE-3', x + w / 2, y + 118, { a: 'c', s: 8, o: C.ink }); },
  klarif(X, x, y, w, h) { const { G } = X; G.text('KLARIFIKASI', x + w / 2, y + 10, { a: 'c', s: 16, c: C.gold }); ['1. TIDAK GOSONG, SEMANGAT', '2. BUKAN SERVER KAMI', '3. ABAIKAN NO. 2', '4. (SEDANG DIRAPATKAN)'].forEach((s, i) => { const on = [X.since(0) > 2, X.since(1) > .5, X.since(1) > 3.6, X.since(2) > 0][i]; if (on) { G.text(s, x + 14, y + 42 + i * 24, { s: 8, c: i === 3 ? C.orange : C.white }); if (i === 1 && X.since(1) > 4.4) line(G.w, C.red, x + 12, y + 69, x + 190, y + 69, 2); } }); },
  satgas(X, x, y, w, h) { const { G, t } = X, g = G.w; R(g, '#8fd8ff', x, y, w, h); R(g, '#e9f6ff', x, y + 96, w, 44); for (let i = 0; i < 9; i++) { const X0 = x + 10 + i * 33, H0 = 30 + hash(i, 4) * 50; R(g, ['#c7b4e8', '#ffd0b0', '#b0e0d0'][i % 3], X0, y + 100 - H0, 26, H0); for (let k = 0; k < 6; k++) R(g, '#fff', X0 + 4 + (k % 3) * 7, y + 106 - H0 + fl(k / 3) * 10, 4, 5); } G.text('SATGAS ANTI KABUR', x + w / 2, y + 10, { a: 'c', s: 16, o: C.ink }); G.text('STUDI BANDING: LUAR NEGERI', x + w / 2, y + 114, { a: 'c', s: 8, c: C.ink }); const px = x - 40 + (t * 45) % (w + 80); R(g, '#fff', px, y + 40, 34, 8); R(g, C.red, px, y + 34, 7, 7); R(g, C.lgrey, px + 12, y + 46, 12, 5); },
  audit(X, x, y, w, h) { const { G, t } = X, g = G.w; G.text('SIDANG AUDIT', x + w / 2, y + 14, { a: 'c', s: 16, c: C.gold }); G.text('TERBUKA', x + w / 2, y + 40, { a: 'c', s: 24 }); R(g, C.red, x + 104, y + 88, 90, 18); if (fl(t * 2) % 2) R(g, '#fff', x + 110, y + 94, 6, 6); G.text('LIVE', x + 160, y + 93, { a: 'c', s: 8 }); G.text('9 PULAU MENONTON', x + w / 2, y + 118, { a: 'c', s: 8, c: C.cyan }); },
  ppt(X, x, y, w, h) { const { G, t } = X, g = G.w, u = smooth(seg(t, .6, 3)); R(g, '#f4f6ff', x, y, w, h); R(g, '#3f6fd0', x, y, w, 20); G.text('HALAMAN 1 DARI 214', x + 8, y + 6, { s: 8 }); G.text((99.9 * u).toFixed(1).replace('.', ',') + '%', x + w / 2, y + 34, { a: 'c', s: 40, c: C.dgreen }); G.text('SISTEM BERJALAN LANCAR', x + w / 2, y + 84, { a: 'c', s: 12, c: C.ink }); G.text('*di slide ini', x + w / 2, y + 106, { a: 'c', f: 'pj', s: 10, c: C.red }); for (let i = 0; i < 5; i++) R(g, [C.green, C.cyan][i % 2], x + 8 + i * 8, y + 142 - 6 - i * 6 * u, 6, 6 + i * 6 * u); },
  saksi(X, x, y, w, h) { const { G } = X; G.text('SAKSI', x + w / 2, y + 12, { a: 'c', s: 12, c: C.gold }); G.text('KONSULTAN', x + w / 2, y + 34, { a: 'c', s: 24 }); G.text('TARIF: Rp 90 JUTA', x + w / 2, y + 72, { a: 'c', s: 12, c: C.green }); G.text('per duduk', x + w / 2, y + 90, { a: 'c', f: 'sk', s: 8 }); if (X.since(2) > 1) G.text('SARAN: +1 KONSULTAN', x + w / 2, y + 114, { a: 'c', s: 12, c: C.red }); },
  raka(X, x, y, w, h) { const { G, t } = X; G.text('TIM MAGANG', x + w / 2, y + 12, { a: 'c', s: 16, c: C.cyan }); G.text(X.since(1) > 3 ? '1,5' : X.since(1) > 1.6 ? '1' : '?', x + w / 2, y + 44, { a: 'c', s: 48 }); G.text('ORANG (TERMASUK KIPAS)', x + w / 2, y + 112, { a: 'c', s: 8, c: C.gold, al: X.since(1) > 3 ? 1 : 0 }); },
  menang(X, x, y, w, h) { const { G, t } = X, g = G.w; for (let i = 0; i < 16; i++) { const a = i * .3927 + t * .3; line(g, i % 2 ? '#33407e' : '#28336c', x + w / 2, y + 70, x + w / 2 + Math.cos(a) * 170, y + 70 + Math.sin(a) * 90, 12); } G.text('PEMENANG', x + w / 2, y + 18, { a: 'c', s: 16, c: C.gold, o: C.ink }); G.text('TIM', x + w / 2, y + 48, { a: 'c', s: 24, o: C.ink }); G.text('MAGANG', x + w / 2, y + 80, { a: 'c', s: 32, c: C.cyan, o: C.ink }); },
  jilid2(X, x, y, w, h) { const { G, t } = X; if (X.since(1) < 0) { G.text('...', x + w / 2, y + 60, { a: 'c', s: 24 }); return; } const u = back(seg(X.since(1), .2, .8)); G.text('APLIKASI', x + w / 2, y + 12, { a: 'c', s: 16 }); G.text('JILID 2', x + w / 2, y + 40, { a: 'c', s: 36 * u | 0 || 1, c: C.gold }); G.text('Rp 250 MILIAR', x + w / 2, y + 92, { a: 'c', s: 16, c: C.red }); G.text('UNTUK INTEGRASI', x + w / 2, y + 118, { a: 'c', s: 8 }); },
  harga(X, x, y, w, h) { const { G, t } = X, g = G.w; G.text('PAPAN HARGA PERACIAN', x + w / 2, y + 10, { a: 'c', s: 16, c: C.gold }); [['TAPIOKA 1 KG', 'Rp23.000', '+187%', C.red], ['KARUNG 25 KG', 'Rp575.000', '+219%', C.gold], ['CABAI KERITING', 'Rp110.000', '+57%', C.orange]].forEach(([n, v, p, c], i) => { const yy = y + 42 + i * 34; G.text(n, x + 14, yy, { s: 12 }); G.text(v, x + w - 12, yy, { s: 12, a: 'r', c: fl(t * 2 + i) % 2 ? c : '#ffffff' }); G.text(p, x + w - 12, yy + 15, { f: 'skb', s: 8, a: 'r', c: C.red }); R(g, '#26305e', x + 12, yy + 26, w - 24, 2); ell(g, C.red, x + 20 + (fl(t * 3) % 10), yy + 22, 3, 3); }); G.text('*per 1 kg. sabar ya.', x + w - 12, y + h - 16, { f: 'pj', s: 8, a: 'r', c: C.lgrey }); },
  sabar(X, x, y, w, h) { const { G, t } = X, u = back(seg(t, .3, 1)); G.text('SENYUM IKHLAS', x + w / 2, y + 26, { a: 'c', s: 20 * u | 0 || 1, c: C.gold }); G.text('DEMI PETANI SINGKONG', x + w / 2, y + 58, { a: 'c', s: 13 }); G.text('*modal naik? anggap rezeki petani', x + w / 2, y + 86, { a: 'c', f: 'pj', s: 9, c: C.red }); G.text('— PEJABAT MOTIVATOR —', x + w / 2, y + 104, { a: 'c', f: 'skb', s: 8, c: C.lgrey }); },
  timbang(X, x, y, w, h) { const { G, t } = X, g = G.w, cx = x + w / 2, tilt = Math.round(Math.sin(t * .9) * 7); G.text('TIMBANGAN EMAS RESMI', cx, y + 8, { a: 'c', s: 12, c: C.gold }); R(g, '#c78a1b', cx - 2, y + 34, 4, 84); R(g, '#8a6a10', cx - 22, y + 116, 44, 6); const lx = cx - 92, rx = cx + 92, ly = y + 40 - tilt, ry = y + 40 + tilt; line(g, '#ffc93c', lx, ly, rx, ry, 3); for (const [px, py, lab, val] of [[lx, ly, 'CILOK', 'Rp5 RB'], [rx, ry, 'KARUNG', 'Rp575 RB']]) { line(g, '#c78a1b', px, py, px - 16, py + 26, 1); line(g, '#c78a1b', px, py, px + 16, py + 26, 1); ell(g, '#ffc93c', px, py + 28, 20, 6); G.text(lab, px, py - 16, { a: 'c', f: 'skb', s: 8, c: px < cx ? C.cyan : C.red }); G.text(val, px, py + 36, { a: 'c', s: 8, c: C.white }); } for (let i = 0; i < 3; i++) ell(g, '#f6e3b4', lx - 10 + i * 10, ly + 22, 4, 4); R(g, '#c9b48a', rx - 16, ry + 12, 32, 18); R(g, '#a8905e', rx - 8, ry + 5, 16, 8); },
  opspasar(X, x, y, w, h) { const { G } = X, u = back(seg(X.t, .3, 1)); G.text('OPERASI PASAR', x + w / 2, y + 10, { a: 'c', s: 16, c: C.gold }); G.text('PAKET SEMBAKO BERSUBSIDI', x + w / 2, y + 36, { a: 'c', f: 'skb', s: 8, c: C.lgrey }); G.text('HARGA NORMAL', x + w / 2, y + 54, { a: 'c', f: 'skb', s: 8 }); G.text('Rp134.500', x + w / 2, y + 66, { a: 'c', s: 12, c: C.lgrey }); G.text('Rp50.000', x + w / 2, y + 84, { a: 'c', s: 32 * u | 0 || 1, c: C.green }); G.text('DISUBSIDI Rp84.500', x + w / 2, y + 118, { a: 'c', s: 8, c: C.gold }); G.text('*tapioka & cabai tidak termasuk', x + w / 2, y + 132, { a: 'c', f: 'pj', s: 8, c: C.red }); },
};
function stage(X) {
  const { G, t, p } = X, g = G.w, sc = p.screen, st = fl(t * 6); g.drawImage(stBg(), 0, 0); const x = 196, y = 38, w = 300, h = 140;
  g.globalAlpha = .13; for (const [a, d] of [[60, 1], [580, -1]]) { const s = Math.sin(t * .8 + a) * 60; for (let i = 0; i < 24; i++) R(g, '#fff6c0', a + d * i * 6 + s * i / 24 - i, 16 + i * 10, 14 + i * 3, 10); } g.globalAlpha = 1;
  R(g, C.ink, x - 6, y - 6, w + 12, h + 12); R(g, '#8d93ad', x - 5, y - 5, w + 10, h + 10); R(g, '#1b2250', x, y, w, h); G.push(0, 0, [x, y, w, h]); SCR[sc](X, x, y, w, h); G.pop();
  R(g, C.ink, x + 40, y + h + 6, 6, 54); R(g, C.ink, x + w - 46, y + h + 6, 6, 54);
  const aud = ['audit', 'ppt', 'saksi', 'raka'].includes(sc);
  if (aud) { X.actor('host', 560, 262, { item: '' }); R(g, C.ink, 518, 236, 84, 42); R(g, '#8a5230', 519, 237, 82, 40); R(g, '#c98d4a', 519, 237, 82, 6); G.text('AUDIT', 560, 252, { a: 'c', s: 8, c: C.gold }); }
  const who = sc === 'raka' ? 'raka' : sc === 'saksi' ? 'konsultan' : sc === 'sabar' || sc === 'opspasar' ? 'motivator' : sc === 'harga' || sc === 'timbang' ? 'cilok' : 'hendro';
  if (sc === 'menang') { X.actor('host', 560, 268, { item: 'mic' }); X.actor('raka', 130, 268, { pose: 'cheer' }); X.actor('sari', 68, 268, { pose: 'cheer' }); confetti(g, t, 90); }
  else { X.actor(who, 118, 268, { item: sc === 'timbang' ? 'timbangan' : 'mic', pose: sc === 'raka' ? 'idle' : 'hold' }); if (sc !== 'raka') { R(g, C.ink, 84, 228, 68, 50); R(g, '#a8713a', 85, 229, 66, 48); R(g, '#d99a5b', 85, 229, 66, 5); ell(g, C.gold, 118, 252, 9, 9); ell(g, C.dgold, 118, 252, 6, 6); } }
  if (sc === 'pers' || sc === 'klarif') { X.actor('wartawan', 566, 270, { item: 'mic', flip: 1 }); if (fl(t * 7) % 9 === 0) { g.globalAlpha = .35; R(g, '#fff', 0, 0, W, H); g.globalAlpha = 1; } }
  if (sc === 'klarif') X.actor('sari', 520, 274, { pose: 'angry', flip: 1 });
  if (sc === 'satgas') for (let i = 0; i < 3; i++) X.crowd('p' + (i * 3 + 1), 530 + i * 38, 268 + (i % 2) * 6, i, 'idle', 'koper');
  if (sc === 'nama' || sc === 'jilid2') { X.actor('konsultan', 556, 268, { pose: 'cheer' }); confetti(g, sc === 'jilid2' ? X.since(1) : t, 60); }
  if (sc === 'trailer') sparks(g, t, 60, 230, 14), sparks(g, t + .4, 590, 230, 14);
  for (let i = 0; i < 17; i++) { const s = st + fl(hash(i, 3) * 20), up = (sc === 'menang' || sc === 'nama') && s % 5 < 3; const id = aud || sc === 'menang' ? 'w' + i % 12 : 'p' + i % 14; g.drawImage(chibi(id, up ? 'up' : 'idle', fl(s / 2) % 4), i * 40 - 20 - 16, 372 - FY + (up ? 14 : 22) + (i % 2) * 6); }
}
// ---------- WARUNG ----------
function warung(X) {
  const { G, t, p } = X, g = G.w, nt = p.night; const bg = cache('war' + nt, () => { const g = cv(W, H); for (let i = 0; i < 24; i++) R(g, nt ? ['#141a44', '#1b2354', '#262f6a', '#35407f'][fl(i / 6)] : ['#7fd4f5', '#9be0f8', '#b8ebfa', '#d6f5fb'][fl(i / 6)], 0, i * 10, W, 10); for (let i = 0; i < 9; i++) { const h = 40 + hash(i, 5) * 60; R(g, nt ? '#222a5c' : '#8fc7dc', i * 76 - 10, 236 - h, 70, h); if (nt) for (let k = 0; k < 8; k++) if (hash(i, k) > .5) R(g, '#ffd86a', i * 76 + (k % 4) * 14, 246 - h + fl(k / 4) * 14, 5, 6); } R(g, nt ? '#3d4a50' : '#8a90a0', 0, 236, W, 124); R(g, nt ? '#52616a' : '#b0b6c4', 0, 236, W, 5); for (let i = 0; i < 9; i++) R(g, '#f4e9b0', i * 80, 318, 40, 4);
    R(g, C.ink, 196, 84, 312, 194); R(g, '#e0a860', 198, 86, 308, 190); for (let i = 0; i < 16; i++) R(g, '#c98d4a', 198 + i * 20, 86, 1, 190); R(g, '#5a3a2a', 212, 122, 280, 96); for (let s = 0; s < 2; s++) { R(g, '#c98d4a', 212, 160 + s * 38, 280, 4); for (let i = 0; i < 17; i++) { const c = pick([C.red, C.gold, C.green, C.cyan, C.orange, C.pink], i, s, 3); R(g, c, 218 + i * 16, 144 + s * 38, 11, 16); R(g, shade(c, .4), 219 + i * 16, 146 + s * 38, 9, 3); } } for (let i = 0; i < 9; i++) { const x = 220 + i * 32; R(g, C.ink, x + 3, 118, 1, 8); R(g, pick(['#fff', C.gold, C.red], i, 8), x, 124, 8, 12); }
    for (let i = 0; i < 28; i++) { const c = i % 2 ? '#fff6e8' : C.red; R(g, c, 184 + i * 12, 78, 12, 26); ell(g, c, 190 + i * 12, 104, 6, 6); } R(g, C.ink, 184, 76, 336, 3); return g.canvas; }); g.drawImage(bg, 0, 0);
  panel(g, 240, 50, 224, 24, 'gold'); G.text(p.title || 'WARUNG BU SARI', 352, 58, { a: 'c', s: 12, c: C.gold });
  if (nt) { g.globalAlpha = .14; ell(g, '#ffe9a0', 352, 190, 190, 110); g.globalAlpha = 1; for (let i = 0; i < 26; i++) R(g, '#fff', hash(i, 3) * W, hash(i, 4) * 46, 1, 1); }
  X.actor(p.owner || 'sari', 306, 262, { item: p.hp ? 'hp' : (p.ownerItem || '') }); R(g, C.ink, 196, 228, 312, 50); R(g, '#d99a5b', 197, 229, 310, 8); R(g, '#a8713a', 197, 237, 310, 40); for (let i = 0; i < 6; i++) { const x = 400 + i * 17; R(g, C.ink, x - 1, 209, 14, 20); R(g, '#d6f3ff', x, 211, 12, 17); R(g, pick([C.gold, C.orange, '#e9b27a'], i), x + 1, 216, 10, 11); R(g, C.red, x, 209, 12, 3); }
  for (let i = 0; i < 4; i++) { ell(g, C.ink, 360 + i * 8, 226, 5, 4); ell(g, '#e0a030', 360 + i * 8, 226, 4, 3); }
  if (p.gas) for (let i = 0; i < 6; i++) g.drawImage(tabung(), 208 + i * 26, 250); if (p.semen) for (let i = 0; i < 4; i++) { const x = 210 + (i % 3) * 34, y = 262 - fl(i / 3) * 14; R(g, C.ink, x - 1, y - 1, 34, 16); R(g, '#c9ccd6', x, y, 32, 14); G.text('SEMEN', x + 16, y + 3, { a: 'c', f: 'skb', s: 7, c: C.ink }); }
  const other = p.who[1]; if (other === 'raka') { X.actor('raka', 470, 300, { flip: 1, item: p.hp ? 'hp' : '' }); if (nt) { R(g, C.ink, 418, 288, 26, 11); R(g, '#fff', 419, 289, 24, 9); R(g, C.gold, 421, 287, 20, 3); if (X.since(X.L.length - 2) < 1) for (let i = 0; i < 3; i++) R(g, 'rgba(255,255,255,.7)', 424 + i * 6, 280 - ((t * 9 + i * 5) % 12), 1, 5); } }
  else { X.actor(other, 474, 300, { flip: 1, item: p.semen ? '' : p.hp ? 'hp' : '' }); X.crowd('w3', 548, 304, 3, p.hp ? 'cheer' : 'idle'); X.crowd('w7', 596, 296, 5, 'idle'); }
  ell(g, '#3a3f50', 118, 304, 46, 9); ell(g, '#22252f', 118, 305, 40, 6); if (!p.semen) X.plate(X.day > 340 ? 'LUBANG (7 THN)' : 'LUBANG (6 THN)', 118, 280, 'red');
  if (p.semen) { X.plate('IZIN SEMEN?', 118, 280, X.since(3) > 0 ? 'red' : 'dark'); X.crowd('p1', 60, 300, 1, 'talk', 'map'); }
}
// ---------- TENDA ----------
function tenda(X) {
  const { G, t, p } = X, g = G.w, st = fl(t * 6); R(g, '#8fdcf7', 0, 0, W, 180); ell(g, '#fff2a0', 560, 40, 24, 24); ell(g, '#ffd84a', 560, 40, 19, 19); R(g, '#d8d2ec', 0, 110, W, 90); for (let i = 0; i < 20; i++) R(g, '#7f8fc0', 8 + i * 33, 124, 16, 26); R(g, '#7cc65f', 0, 200, W, 160); for (let i = 0; i < 60; i++) R(g, '#5da648', hash(i, 1) * W, 204 + hash(i, 2) * 150, 4, 1);
  for (let i = 0; i < 24; i++) { const c = i % 2 ? '#fff' : '#3f7fc9'; for (let k = 0; k < 40; k++) R(g, c, 60 + i * 18 + (k - 40) * (i - 12) * -.03, 60 + k, 18, 1); } for (let i = 0; i < 24; i++) ell(g, i % 2 ? '#fff' : '#3f7fc9', 69 + i * 18, 100, 9, 8); for (const x of [62, 486]) { R(g, C.ink, x, 98, 7, 170); R(g, '#e9e9f4', x + 1, 98, 5, 170); }
  const n = X.since(0); if (n > 3) { R(g, C.ink, 84, 170, 46, 78); R(g, '#eef0fb', 85, 171, 44, 76); for (let i = 0; i < 5; i++) R(g, '#8b8fa8', 90, 178 + i * 6, 34, 2); G.text('AC', 107, 216, { a: 'c', s: 8, c: C.teal }); for (let i = 0; i < 5; i++) { const u = (t + i * .2) % 1; g.globalAlpha = 1 - u; R(g, '#c8f4ff', 134 + u * 50, 180 + i * 7, 12, 2); g.globalAlpha = 1; } }
  if (n > 5.5) for (const x of [420]) { R(g, C.ink, x, 160, 48, 92); R(g, '#30364d', x + 1, 161, 46, 90); const b = st % 2; ell(g, '#8b8fa8', x + 24, 184, 14 + b, 14 + b); ell(g, C.ink, x + 24, 184, 8, 8); ell(g, '#8b8fa8', x + 24, 224, 18 + b, 18 + b); ell(g, C.ink, x + 24, 224, 10, 10); }
  for (let i = 0; i < 6; i++) X.crowd('p' + (i * 2 + 1), 160 + i * 44, 250, i, i % 3 ? 'idle' : 'talk'); X.actor('hendro', 190, 292, {}); X.actor('konsultan', 390, 292, { flip: 1 });
  R(g, C.ink, 110, 276, 350, 36); R(g, '#fff', 111, 277, 348, 10); R(g, '#e8d8e8', 111, 287, 348, 25); for (let i = 0; i < 14; i++) { const x = 118 + i * 24, on = X.since(1) > i * .16; if (!on) continue; ell(g, C.ink, x + 8, 276, 11, 5); ell(g, '#dfe4f2', x + 8, 275, 10, 4); ell(g, pick([C.orange, C.green, C.gold, C.red, '#c98d4a'], i, 2), x + 8, 272, 7, 4); } 
  // struk
  const rows = [['TENDA VIP', '1,9 M'], ['PENDINGIN x40', '1,2 M'], ['SOUND SYSTEM', '1,1 M'], ['PRASMANAN 14', '2,6 M'], ['LEMPER', '0,7 M']], k = clamp(fl(t / 2.6), 0, 5), hh = 34 + k * 17 + (X.since(2) > 0 ? 34 : 0); panel(g, 508, 62, 124, hh + 4, 'paper'); G.text('STRUK HEMAT', 570, 70, { a: 'c', s: 8, c: C.dred }); rows.slice(0, k).forEach(([a, b], i) => { G.text(a, 515, 86 + i * 17, { f: 'px', s: 11, c: C.dbrown }); G.text(b, 626, 86 + i * 17, { f: 'px', s: 11, c: C.dbrown, a: 'r' }); }); if (X.since(2) > 0) { G.text('TOTAL 7,5 M', 570, 178, { a: 'c', s: 8, c: C.dred }); G.text('(HOTEL: 4 M)', 570, 192, { a: 'c', f: 'skb', s: 8, c: C.brown }); }
}
// ---------- LOKET ----------
function loket(X) {
  const { G, t, p } = X, g = G.w, sea = p.mode === 'pesisir'; R(g, '#a8c4c0', 0, 0, W, 240); for (let i = 0; i < 12; i++) R(g, '#98b4b0', 0, i * 20, W, 1); R(g, '#6d8a8a', 0, 170, W, 70); R(g, '#c8ccd8', 0, 240, W, 120); for (let y = 0; y < 6; y++) for (let x = 0; x < 17; x++) if ((x + y) % 2) R(g, '#b0b6c8', x * 40, 240 + y * 20, 40, 20);
  for (let i = 0; i < 3; i++) { const x = 250 + i * 126; R(g, C.ink, x, 82, 112, 160); R(g, '#8a5a30', x + 2, 84, 108, 156); R(g, '#e8f8ff', x + 8, 104, 96, 74); if (i !== 1) { R(g, '#5a6484', x + 8, 104, 96, 74); G.text('ISTIRAHAT', x + 56, 136, { a: 'c', s: 8, c: C.gold }); } else { g.save(); g.beginPath(); g.rect(x + 8, 104, 96, 74); g.clip(); X.actor('petugas', x + 56, 206, {}); g.restore(); } R(g, '#d99a5b', x - 2, 178, 116, 8); R(g, C.ink, x + 26, 88, 60, 13); G.text('LOKET ' + (i + 1), x + 56, 91, { a: 'c', s: 8, c: C.cyan }); }
  panel(g, 250, 196, 364, 36, 'paper'); const L = sea ? ['PENGADUAN PAGAR: AMBIL FORMULIR', 'LOKASI: DI BALIK PAGAR'] : ['GANGGUAN APLIKASI?', 'LAPORKAN LEWAT APLIKASI']; G.text(L[0], 432, 202, { a: 'c', s: 8, c: C.dbrown }); G.text(L[1], 432, 216, { a: 'c', s: 8, c: C.dred });
  const ids = sea ? ['nelayan', 'sari', 'w2', 'nelayan', 'w5', 'w8', 'w1'] : ['sari', 'w0', 'w4', 'w7', 'w9', 'w3', 'w6']; for (let i = 6; i >= 0; i--) { const x = 376 - i * 56, y = 300 + (i % 2) * 6; if (ids[i] === 'sari') X.actor('sari', x, y, { pose: sea ? 'idle' : 'angry' }); else X.crowd(ids[i], x, y, i, sea ? 'idle' : 'angry', sea ? (i % 2 ? 'surat' : '') : i % 2 ? 'tabung' : ''); }
  for (let i = 0; i < 4; i++) X.crowd('w' + (i * 3 + 1) % 12, 460 + i * 46, 306, i + 9, sea ? 'idle' : 'angry', sea ? '' : 'tabung');
  if (!sea) for (let i = 0; i < 6; i++) { const a = (t * .8 + i * .55) % 3.3; if (a < 1.4) { const x = 60 + i * 94, y = 196 - a * 6 - (i % 2) * 14; G.hi(h => { rr(h, C.ink, x - 23, y - 2, 46, 17, 4); rr(h, '#fff', x - 22, y - 1, 44, 15, 4); }); G.text(['ERROR!', '503?!', 'WOY!', 'GAS!!', 'LAGI?!', 'PAK!!'][i], x, y + 3, { a: 'c', f: 'skb', s: 8, c: C.dred }); } }
  if (sea) { panel(g, 54, 84, 150, 94, 'paper'); G.text('SYARAT PROTES', 129, 92, { a: 'c', s: 8, c: C.dred }); ['SURAT PENGANTAR', 'MATERAI', 'FOTO LAUT 3x4'].forEach((s, i) => { if (X.since(0) > 2.4 + i * 1.2) { G.text('- ' + s, 64, 110 + i * 15, { f: 'skb', s: 8, c: C.dbrown }); } }); if (X.since(0) > 5) { R(g, C.red, 164, 136, 24, 32); R(g, '#2f8fd0', 166, 150, 20, 16); R(g, '#8fdcf7', 166, 138, 20, 12); } }
}
// ---------- SERVER ----------
function server(X) {
  const { G, t, p } = X, g = G.w, m = p.mode, st = fl(t * 12), boom = m === 'boom' && X.since(1) > -.35, dead = m === 'glitch' && X.since(0) > 1.6; R(g, '#232a4e', 0, 0, W, 240); for (let i = 0; i < 16; i++) R(g, '#2c345e', i * 40, 0, 1, 240); R(g, '#3a4270', 0, 0, W, 16); R(g, '#3d4568', 0, 240, W, 120); for (let y = 0; y < 6; y++) R(g, '#4a5380', 0, 240 + y * 20, W, 1);
  if (m === 'excel') { for (let r = 0; r < 2; r++) { for (let i = 0; i < 8; i++) { const x = 30 + i * 78 - r * 20, y = 118 + r * 62, hue = ['#ff4d6d', '#ffc93c', '#4fe08a', '#3ad6d0', '#7b8bff', '#d86bff'][(fl(t * 5) + i + r) % 6]; R(g, C.ink, x, y, 44, 32); R(g, '#f4fff4', x + 2, y + 2, 40, 28); R(g, '#1f8a4c', x + 2, y + 2, 40, 5); for (let k = 0; k < 4; k++) R(g, '#b9d8c4', x + 2, y + 11 + k * 5, 40, 1); for (let k = 0; k < 4; k++) R(g, '#b9d8c4', x + 11 + k * 9, y + 7, 1, 23); R(g, C.ink, x + 18, y + 32, 8, 6); R(g, C.ink, x + 47, y - 2, 20, 42); R(g, '#1a1f38', x + 48, y - 1, 18, 40); for (let k = 0; k < 3; k++) { ell(g, hue, x + 57, y + 6 + k * 12, 5, 5); ell(g, '#1a1f38', x + 57, y + 6 + k * 12, 3, 3); } } for (let i = 0; i < 1; i++) { R(g, '#8a90b8', 0, 156 + r * 62, W, 5); } }
    X.actor('konsultan', 520, 306, { pose: 'cheer' }); for (let i = 0; i < 5; i++) X.crowd('p' + (i * 2), 60 + i * 56, 304, i, 'type'); panel(g, 200, 28, 270, 76, 'light'); R(g, '#1f8a4c', 203, 31, 264, 14); G.text('DAFTAR_HADIR_RAPAT.XLSX', 210, 34, { s: 8 }); for (let r = 0; r < 4; r++) { G.text(['A1  NAMA', 'A2  HADIR', 'A3  HADIR (LEMPER)', 'A4  TITIP ABSEN'][r], 210, 50 + r * 13, { f: 'skb', s: 8, c: C.ink }); R(g, C.lgrey, 203, 60 + r * 13, 264, 1); } if (X.since(2) > 0) { rr(g, C.ink, 300, 62, 150, 26, 3); rr(g, '#fff', 301, 63, 148, 24, 3); G.text('NOT RESPONDING', 375, 71, { a: 'c', s: 8, c: C.red }); } else G.text('480 FPS', 462, 34, { s: 8, a: 'r', c: C.gold }); return; }
  for (let i = 0; i < 6; i++) { const x = 40 + i * 98, sh = boom ? Math.round(Math.sin(st * 2 + i) * 2) : 0; R(g, C.ink, x + sh, 84, 78, 172); R(g, '#1a1f38', x + 2 + sh, 86, 74, 168); for (let k = 0; k < 9; k++) { R(g, '#2f3760', x + 6 + sh, 92 + k * 18, 66, 13); for (let j = 0; j < 5; j++) R(g, dead ? '#20264a' : boom ? (hash(st, i, k * 7 + j) > .4 ? C.red : '#50182a') : hash(fl(t * 4), i, k * 7 + j) > .4 ? C.green : '#1d5a34', x + 10 + j * 7 + sh, 97 + k * 18, 4, 3); R(g, '#464f80', x + 50 + sh, 96 + k * 18, 18, 5); } }
  if (m === 'boom') { const u = clamp(X.since(0) / 5); panel(g, 200, 26, 270, 46, boom ? 'red' : 'black'); if (!boom) { G.text('LOGIN BERSAMAAN', 335, 34, { a: 'c', s: 8, c: C.gold }); G.text(fl(2000000 * u ** 3).toLocaleString('id-ID'), 335, 48, { a: 'c', s: 16, c: C.red }); } else { G.text('ERROR 503', 335, 34, { a: 'c', s: 16 }); G.text('LAYANAN SEDANG RAPAT', 335, 56, { a: 'c', s: 8, c: C.gold }); }
    if (boom) { for (let i = 0; i < 6; i++) { fire(g, t, 78 + i * 98, 92 + hash(i, 2) * 30, i); smoke(g, t + i, 78 + i * 98, 80, i); } const a = X.since(1) + .35; if (a < .25) { g.globalAlpha = 1 - a * 3; R(g, '#fff2c0', 0, 0, W, H); g.globalAlpha = 1; } } for (let i = 0; i < 6; i++) X.crowd('p' + (i * 2 + 1), 70 + i * 100, 306, i, boom ? 'panic' : 'idle'); if (X.since(2) > 1.5) { for (let i = 0; i < 9; i++) { lemper(g, 206 + i * 26, 262 + (i % 2) * 5); } X.plate('LEMPER HANGAT', 320, 244, 'gold'); } if (boom) glitch(X, a01(X.since(1))); return; }
  // glitch: colokan dicabut
  panel(g, 180, 24, 300, 50, dead ? 'red' : 'black'); G.text('SI PALING SINERGI', 330, 32, { a: 'c', s: 12, c: dead ? C.white : C.gold }); G.text(dead ? 'MATI TOTAL' : 'STATUS: 99,9% (SLIDE)', 330, 54, { a: 'c', s: 8, c: C.white }); const px = dead ? 470 : 430; line(g, '#e9e9f4', 330, 256, px - 10, 292, 2); R(g, C.ink, px - 10, 284, 16, 14); R(g, '#fff', px - 9, 285, 14, 12); R(g, C.gold, px + 6, 287, 5, 2); R(g, C.gold, px + 6, 293, 5, 2); R(g, C.ink, 416, 280, 5, 22); X.actor('hendro', 520, 306, { item: 'mic', pose: 'hold' }); X.plate('CAS MIKROFON', 520, 206, 'gold'); for (let i = 0; i < 3; i++) X.crowd('p' + (i * 4 + 1), 60 + i * 56, 306, i, dead ? 'panic' : 'idle');
  if (X.since(1) > 2) { panel(g, 200, 196, 210, 56, 'cyan'); G.text('LAPOR.IN', 305, 204, { a: 'c', s: 16 }); G.text('TETAP HIDUP', 305, 228, { a: 'c', s: 8, c: C.gold }); for (let k = 0; k < 5; k++) R(g, (st + k * 3) % 8 < 5 ? C.green : '#0d5a40', 262 + k * 20, 241, 8, 4); } if (X.since(0) > 0 && X.since(0) < 3) glitch(X, a01(X.since(0) - 1));
}
const a01 = a => a < 0 ? .15 : clamp(1 - a / 2.4, .06, 1);
// ---------- GANG GELAP ----------
function gang(X) {
  const { G, t, p } = X, g = G.w;
  R(g, '#10182e', 0, 0, W, H);
  for (let i = 0; i < 12; i++) R(g, '#1a2440', i * 56, 0, 2, H);
  R(g, '#232c42', 96, 84, 96, 220); R(g, '#232c42', 452, 84, 96, 220);
  R(g, '#2c3852', 0, 300, W, 60);
  panel(g, 236, 84, 168, 46, 'iron');
  G.text('GANG GELAP', 320, 94, { a: 'c', s: 12, c: '#8fd8ff' });
  G.text('khusus cilok Rp5.000', 320, 110, { a: 'c', f: 'pj', s: 9, c: C.lgrey });
  if (p.focus) { R(g, 'rgba(255,214,74,.14)', 70, 60, 500, 240); R(g, C.gold, 70, 60, 500, 4); }
  X.actor('cilok', 300, 288, { pose: 'idle', item: 'koper' });
  X.actor(p.buyer || 'sari', 348, 288, { pose: 'idle', item: 'timbangan' });
  if (p.koin) { const u = seg(t, .1, .9); [[290, 330, 322, 240], [300, 330, 330, 228], [312, 330, 314, 248]].forEach(([sx, sy, ex, ey], i) => { const k = Math.max(0, Math.min(1, u * 1.4 - i * .15)); ell(g, C.gold, sx + (ex - sx) * k, sy + (ey - sy) * k - Math.sin(k * Math.PI) * 34, 4, 3); }); }
  const lamp = Math.round(Math.sin(t * 17) * 2);
  R(g, '#ffd64a', 318 + lamp, 128, 4, 4);
  line(g, 'rgba(255,214,74,.35)', 320 + lamp, 132, 300, 300, 1);
  line(g, 'rgba(255,214,74,.35)', 320 + lamp, 132, 348, 300, 1);
  R(g, 'rgba(4,6,20,.15)', 0, 0, W, H);
}
// ---------- PANCI ----------
function panci(X) {
  const { G, t, p } = X, g = G.w, up = clamp(X.since(1) / 1.2);
  R(g, '#5a3a28', 0, 0, W, 300); R(g, '#6f4a34', 0, 240, W, 60);
  for (let i = 0; i < 16; i++) R(g, '#4c2f20', i * 42, 0, 2, 240);
  R(g, '#3a3f50', 0, 262, W, 98);
  panel(g, 60, 60, 170, 36, 'iron'); G.text('PANCI PENGUKUS', 145, 70, { a: 'c', s: 12, c: C.gold }); G.text('edisi 100 hari', 145, 84, { a: 'c', f: 'pj', s: 9, c: C.lgrey });
  const px = 250, py = 214, rise = Math.round((1 - up) * 46);
  X.actor('motivator', 320, py + 8 + rise, { pose: up >= 1 ? 'up' : 'idle', item: 'mic' });
  rr(g, '#8b8fa8', px, py, 140, 62, 8); R(g, '#c7ccd8', px, py, 140, 10);
  R(g, C.red, px + 10, py + 42, 120, 8);
  const lid = Math.round(Math.sin(up * 3.14) * 26 * (1 - up));
  rr(g, '#a8aebd', px + 104, py - 16 - lid, 54, 12, 5); ell(g, '#c7ccd8', px + 131, py - 20 - lid, 6, 5);
  for (let i = 0; i < 6; i++) { const u = (t * .7 + i * .17) % 1; g.globalAlpha = (1 - u) * .8; ell(g, '#e8fbff', 270 + i * 20, py - 18 - u * 46, 8 + u * 8, 6 + u * 6); g.globalAlpha = 1; }
  for (let i = 0; i < 5; i++) ell(g, i % 2 ? '#ff9540' : '#ffd64a', 272 + i * 24, py + 70 + Math.round(Math.sin(t * 9 + i) * 3), 5, 7);
  X.actor('cilok', 464, 288, { pose: up > .3 ? 'panic' : 'idle', item: 'cilok' });
}
// ---------- HELI ----------
function heli(X) {
  const { G, t, p } = X, g = G.w;
  for (let i = 0; i < 24; i++) R(g, ['#7fd4f5', '#9be0f8', '#b8ebfa', '#d6f5fb'][fl(i / 6)], 0, i * 10, W, 10);
  for (let i = 0; i < 8; i++) { const cx = (hash(i, 1) * W + t * 6) % (W + 120) - 60, cy = 30 + hash(i, 2) * 60; ell(g, '#fff', cx, cy, 22, 8); ell(g, '#fff', cx + 18, cy - 4, 16, 7); }
  R(g, '#5da648', 0, 288, W, 72); for (let i = 0; i < 60; i++) R(g, '#4c8a3a', hash(i, 3) * W, 292 + hash(i, 4) * 60, 5, 2);
  const hx = 110 + (t * 24) % 500, hy = 66 + Math.round(Math.sin(t * 1.3) * 3);
  R(g, C.ink, hx - 84, hy - 18, 8, 24);
  R(g, '#e5484d', hx - 84, hy - 18, 38, 7);
  R(g, C.ink, hx - 84, hy - 8, 44, 7);
  rr(g, '#e5484d', hx - 44, hy - 14, 88, 30, 8); R(g, '#c22f37', hx - 44, hy + 8, 88, 8);
  rr(g, '#8fd8ff', hx + 8, hy - 10, 32, 16, 4); R(g, 'rgba(255,255,255,.5)', hx + 12, hy - 8, 12, 5);
  X.actor('motivator', hx + 22, hy + 14, { item: 'cilok' });
  const rot = fl(t * 40) % 2; R(g, C.ink, hx - 60, hy - 22 - rot * 2, 120, 4); R(g, C.ink, hx - 2, hy - 18, 4, 6);
  line(g, '#8b8fa8', hx - 26, hy + 16, hx - 32, hy + 24, 2); line(g, '#8b8fa8', hx + 26, hy + 16, hx + 32, hy + 24, 2); R(g, '#8b8fa8', hx - 38, hy + 24, 76, 3);
  if (p.banner) { panel(g, 180, 150, 280, 26, 'gold'); G.text('SENYUM IKHLAS!', 320, 158, { a: 'c', s: 12, c: C.ink }); }
  X.actor('cilok', 150, 296, { pose: 'panic', item: '' });
  X.actor('bucireng', 212, 300, { pose: 'cheer', item: 'cilok' });
  for (let i = 0; i < 5; i++) X.crowd('w' + i, 285 + i * 52, 302, i + 2, 'up');
}
// ---------- DERMAGA ----------
function dermaga(X) {
  const { G, t } = X, g = G.w; for (let i = 0; i < 20; i++) R(g, ['#2b2360', '#5a3478', '#a0487c', '#e8745a', '#ffb060'][fl(i / 4)], 0, i * 10, W, 10); ell(g, '#ffe28a', 420, 196, 30, 30); R(g, '#24508c', 0, 200, W, 160); for (let i = 0; i < 40; i++) R(g, i % 3 ? '#3f78b8' : '#ffb87a', ((hash(i, 1) * W + t * 9) % W), 206 + hash(i, 2) * 140, 16, 1); for (let i = 0; i < 10; i++) { const h = 14 + hash(i, 6) * 40; R(g, '#3a2a68', 340 + i * 14, 200 - h, 12, h); for (let k = 0; k < 4; k++) R(g, '#ffe28a', 343 + i * 14 + (k % 2) * 4, 204 - h + fl(k / 2) * 7, 2, 3); }
  const b = Math.round(Math.sin(t * 2) * 2); for (let i = 0; i < 18; i++) R(g, i < 3 ? '#fff' : C.brown, 384 + i, 268 + i + b, 150 - i * 2, 1); R(g, C.dbrown, 456, 180 + b, 4, 90); for (let i = 0; i < 50; i++) R(g, i % 12 < 6 ? '#fff' : '#ffd0a0', 462, 186 + i + b, i * .9, 1); R(g, C.ink, 120, 274, 270, 6); R(g, '#a8713a', 120, 276, 270, 12); for (let i = 0; i < 14; i++) R(g, '#8a5a30', 120 + i * 20, 276, 1, 12); for (let i = 0; i < 5; i++) R(g, '#6d4022', 136 + i * 60, 288, 8, 70);
  X.actor('raka', 300, 278, { item: 'pack' }); X.actor('sari', 218, 278, { pose: X.cur >= 0 && X.spk === 'sari' ? 'up' : 'idle' });
}
// ---------- SWARM ----------
const swBg = () => cache('sw', () => { const g = cv(W, H); for (let y = 0; y < 18; y++) for (let x = 0; x < 32; x++) R(g, (x + y) % 2 ? '#d9d3ea' : '#cfc8e4', x * 20, y * 20, 20, 20); return g.canvas; });
function desk(g, x, y, c = '#c98d4a') { R(g, 'rgba(40,20,70,.25)', x + 2, y + 16, 40, 5); R(g, C.ink, x - 1, y - 1, 42, 20); R(g, c, x, y, 40, 12); R(g, shade(c, -.3), x, y + 12, 40, 6); R(g, '#fff', x + 5, y + 3, 8, 6); R(g, '#30364d', x + 20, y - 4, 13, 9); R(g, C.cyan, x + 21, y - 3, 11, 6); }
function swarm(X) {
  const { G, t, p } = X, g = G.w, m = p.mode; g.drawImage(swBg(), 0, 0); const Q = [];
  if (m === 'antreCilok') {
    R(g, '#8a90a0', 0, 236, W, 124); R(g, '#a8aebd', 0, 236, W, 5);
    for (let i = 0; i < 9; i++) R(g, '#f4e9b0', i * 80, 318, 40, 4);
    R(g, C.ink, 60, 190, 120, 84); R(g, '#c98d4a', 62, 192, 116, 80);
    R(g, '#e5484d', 56, 176, 128, 16); R(g, '#fff', 56, 176, 128, 4);
    G.text('CILOK 5RB', 120, 182, { a: 'c', s: 8, c: C.white });
    ell(g, '#f6e3b4', 84, 206, 6, 6); ell(g, '#eec27f', 102, 206, 6, 6); ell(g, '#e8b06a', 120, 206, 6, 6); ell(g, '#eec27f', 138, 206, 6, 6); ell(g, '#f6e3b4', 156, 206, 6, 6);
    X.actor('cilok', 120, 292, { pose: 'idle', item: 'cilok' });
    const ids = ['sari', 'nelayan', 'budi', 'farmer', 'raka', 'provider'];
    for (let i = 0; i < (p.n || 6); i++) { const x = 252 + i * 52, y = 292 + (i % 2) * 14; X.actor(ids[i % ids.length], x, y, { pose: 'idle', item: 'uang', dir: -1 }); }
    if (p.pot) { rr(g, '#8b8fa8', 196, 244, 44, 24, 4); R(g, '#c7ccd8', 196, 244, 44, 6); for (let i = 0; i < 4; i++) { const u = (t * .8 + i * .25) % 1; g.globalAlpha = 1 - u; R(g, '#e8fbff', 204 + i * 8, 236 - u * 18, 3, 8); g.globalAlpha = 1; } }
    return;
  }
  if (m === 'antre') { R(g, '#8fcf7a', 0, 0, W, H); for (let i = 0; i < 90; i++) R(g, '#7cc068', hash(i, 1) * W, hash(i, 2) * H, 6, 2); R(g, '#e9dcc0', 330, 0, 300, H); R(g, '#d9c8a4', 60, 60, 190, H);
    panel(g, 70, 74, 170, 46, 'red'); G.text('SI PALING SINERGI', 155, 82, { a: 'c', s: 8 }); G.text('LOKET VIP', 155, 100, { a: 'c', s: 8, c: C.gold }); panel(g, 370, 22, 230, 46, 'cyan'); G.text('LAPOR.IN', 485, 30, { a: 'c', s: 16 }); G.text('ANTREAN BERGERAK', 485, 54, { a: 'c', s: 8, c: C.gold }); for (let i = 0; i < 100; i++) { const u = (i * 15 + t * 26) % 1500, r = fl(u / 250), k = u % 250, x = 350 + (r % 2 ? k : 250 - k), y = 304 - r * 38; line(g, '#fff', 350, y + 3, 600, y + 3); Q.push([y, () => g.drawImage(mini('w' + i % 12, 1 + fl(t * 7 + i) % 2, 1, i % 3 ? '' : 'tabung'), x - 9, y - 17)]); } Q.push([200, () => g.drawImage(mini('p1', 0), 146, 186)]); Q.push([160, () => g.drawImage(mini('hendro', 0, 0), 146, 126)]); if (fl(t) % 2) G.text('...', 155, 176, { a: 'c', s: 8, c: C.ink }); Q.sort((a, b) => a[0] - b[0]).forEach(q => q[1]()); return; }
  const D = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) D.push([40 + c * 78 + (r % 2) * 14, 84 + r * 56]); D.forEach(([x, y]) => Q.push([y + 14, () => desk(g, x, y)]));
  const n = m === 'pc' ? 50 : 99; for (let i = 0; i < n; i++) { const a = D[fl(hash(i, 1) * 24)], b = D[fl(hash(i, 2) * 24)], T = 3 + hash(i, 3) * 3, u = (t / T + hash(i, 4)) % 2, v = smooth(u < 1 ? u : 2 - u), x = lerp(a[0] + 20 + (hash(i, 5) - .5) * 50, b[0] + 20 + (hash(i, 6) - .5) * 50, v), y = lerp(a[1] + 34, b[1] + 34, v) + Math.sin(v * 3.14) * 12 * (hash(i, 7) - .5); Q.push([y, () => { g.drawImage(mini(i % 9 === 0 ? 'hendro' : i % 13 === 0 ? 'konsultan' : 'p' + i % 14, 1 + fl(t * 7 + i) % 2, u < 1 ? (b[1] < a[1] ? 1 : 0) : (b[1] < a[1] ? 0 : 1), u < 1 && m !== 'surat' ? 'map' : ''), x - 9, y - 18); if (hash(i, fl(t * .8)) > .955) { const s = pick(['KOORDINASI', 'NANTI YA', 'MOHON IZIN', 'DISPOSISI', 'ACC DULU'], i, 8), w = tw(s, 7, 'skb') + 8; G.hi(h => { rr(h, C.ink, x - w / 2 - 1, y - 33, w + 2, 13, 3); rr(h, '#fff', x - w / 2, y - 32, w, 11, 3); }); G.text(s, x, y - 30, { a: 'c', f: 'skb', s: 7, c: C.ink }); } }]); }
  // pojok Raka
  Q.push([290, () => { rr(g, C.teal, 536, 212, 98, 86, 4); rr(g, '#2fc0ba', 538, 214, 94, 82, 4); desk(g, 566, 262, '#e8b272'); g.drawImage(mini('raka', fl(t * 12) % 2 ? 1 : 0), 577, 238); for (let i = 0; i < 4; i++) { const u = (t * 1.3 + i * .25) % 1; G.text(pick(['{}', ';', '01', '</>'], i), 560 + i * 16, 246 - u * 24, { f: 'vt', s: 12, c: C.white, al: 1 - u }); } }]);
  Q.sort((a, b) => a[0] - b[0]).forEach(q => q[1]()); X.plate('RAKA', 585, 218, 'cyan'); if (!p.bare) { X.plate('MEJA A', 96, 78, 'red'); X.plate('MEJA B', 420, 78, 'red'); }
  if (m === 'surat') { const k = clamp(X.since(0) / (X.d - 1.5)), u = k * 18, i = fl(u) % 24, a = D[(i * 7) % 24], b = D[((i + 1) * 7) % 24], v = smooth(u % 1), x = lerp(a[0], b[0], v) + 20, y = lerp(a[1], b[1], v) - Math.sin(v * 3.14) * 30; R(g, 'rgba(0,0,0,.25)', x - 18, y + 34, 40, 6); panel(g, x - 24, y - 8, 52, 36, 'paper'); for (let s = 0; s < Math.min(12, fl(k * 19)); s++) ell(g, s % 2 ? C.red : '#5a6ad0', x - 16 + (s % 6) * 7, y + 6 + fl(s / 6) * 10, 3, 3); panel(g, 218, 14, 330, 40, 'dark'); G.text('HARI ' + fl(k * 41), 232, 28, { s: 12, c: C.gold }); G.text('STEMPEL ' + fl(k * 19), 534, 28, { s: 12, c: C.red, a: 'r' }); }
  if (m === 'map' && !p.bare) { panel(g, 236, 12, 300, 26, 'dark'); G.text('MAP PINDAH: ' + fl(1204 + t * 31), 386, 21, { a: 'c', s: 8, c: C.gold }); }
}
// ---------- QUAD ----------
const QN = [['KEM. PESISIR SEREMONIAL', 'p1', '#3f7fc9'], ['BADAN PERBAMBUAN', 'p4', '#4f9a55'], ['DIREKTORAT OMBAK', 'p6', '#2f9aa8'], ['KANTOR PAGAR', 'p3', '#b0703a']];
function quad(X) {
  const { G, t } = X, g = G.w, st = fl(t * 6), say = ['INI BAMBU!', 'INI DI LAUT!', 'OMBAK SEHAT!', 'PAGAR DARAT SAJA!'], act = clamp(X.cur, 0, 3), PW = 319, PH = 154;
  const pos = [[0, 0], [321, 0], [321, 156], [0, 156]]; R(g, C.ink, 0, 0, W, H);
  QN.forEach(([n, id, c], i) => { const [x, y] = pos[i]; G.push(x, y, [x, y, PW, PH + (y ? 60 : 0)]); R(g, shade(c, i === act ? .1 : -.35), 0, 0, PW, 200); for (let k = 0; k < 16; k++) R(g, shade(c, i === act ? .2 : -.28), k * 24, 0, 8, 200); if (i === 0) { R(g, '#8fdcf7', 224, 30, 60, 44); R(g, '#2f8fd0', 224, 56, 60, 18); } if (i === 1) for (let k = 0; k < 9; k++) { R(g, '#d9b45a', 20 + k * 9, 40, 6, 90); R(g, '#8d6a28', 20 + k * 9, 60 + k % 3 * 9, 6, 2); } if (i === 2) for (let k = 0; k < 7; k++) ell(g, '#c8f0ff', 20 + k * 48, 84 + Math.sin(t * 2 + k) * 6, 26, 10); if (i === 3) for (let k = 0; k < 7; k++) { R(g, '#6d4022', 200 + k * 16, 50, 8, 60); R(g, '#6d4022', 196, 66, 116, 5); }
    const bx = 150; X.crowd(id, bx, 142, st, i === act ? 'talk' : 'idle', '', i === act && X.on); R(g, C.ink, 60, 118, 200, 100); R(g, '#c98d4a', 61, 119, 198, 9); R(g, '#8a5a30', 61, 128, 198, 90); for (let k = 0; k < (i <= act ? 5 : 2); k++) { R(g, '#fff', 76, 114 - k * 3, 22, 2); R(g, C.lgrey, 76, 116 - k * 3, 22, 1); }
    const PY = y ? 8 : i === 0 ? 62 : 8; X.plate(n, i === 0 ? 130 : 160, i === 0 ? 142 : PY + 6, i === act ? 'gold' : 'dark', 8); if (i === act && X.since(act) > .8) X.bubble(say[i], i ? bx + 60 : 246, i ? 66 : 104); G.pop(); });
  const u = smooth(clamp(X.since(act) / (X.L[act]?.d || 3) * 1.4 - .4)), c0 = pos[act], c1 = pos[(act + 1) % 4], lx = lerp(c0[0] + 236, c1[0] + 90, u), ly = lerp(c0[1] + 104, c1[1] + 104, u) - Math.sin(u * 3.14) * 24; R(g, C.ink, lx - 18, ly - 12, 36, 26); R(g, '#fffbe8', lx - 17, ly - 11, 34, 24); line(g, '#c9b890', lx - 17, ly - 11, lx, ly + 3); line(g, '#c9b890', lx + 16, ly - 11, lx, ly + 3); ell(g, C.red, lx, ly + 2, 4, 4);
  panel(g, 262, 140, 116, 30, 'red'); G.text(['A > B', 'B > C', 'C > D', 'D > A !?'][act], 320, 150, { a: 'c', s: 12 });
}
// ---------- SPLIT ----------
function split(X) {
  const { G, t, p } = X, g = G.w, sub = (cfg, x0, side) => { G.push(side ? 160 : -160, 0, [x0, 0, 319, H]); SC[cfg[0]](X.with(cfg[1])); G.pop(); };
  if (p.r[0] === 'kosan') { sub(p.l, 0, 0); G.push(160, 0, [321, 0, 319, H]); G.push(-10, 0); SC.kosan(X.with(p.r[1])); G.pop(); G.pop(); } else { sub(p.l, 0, 0); G.push(p.r[0] === 'dermaga' ? 200 : 100, 0, [321, 0, 319, H]); SC[p.r[0]](X.with(p.r[1])); G.pop(); }
  R(g, C.ink, 317, 0, 6, H); R(g, C.gold, 319, 0, 2, H); G.hi(h => { ell(h, C.ink, 320, 176, 21, 21); ell(h, C.red, 320, 176, 19, 19); ell(h, C.white, 320, 176, 15, 15); }); G.text(p.ending ? '?' : 'VS', p.ending ? 320 : 321, p.ending ? 168 : 171, { a: 'c', s: p.ending ? 16 : 12, c: C.red });
  const u = back(seg(t, .3, .8)); for (const [s, x, st, c] of [[p.lt, 160, 'red', 1], [p.rt, 480, 'cyan', 1]]) { const w = tw(s, 12, 'ps') + 20, y = 274 + (1 - u) * 80; G.hi(h => panel(h, x - w / 2, y, w, 26, st)); G.text(s, x + 1, y + 8, { a: 'c', s: 12 }); }
  if (p.ending && X.cur >= 3) { const v = back(seg(X.since(X.L.length - 1), .2, .7)); G.hi(h => panel(h, 380, 60 - (1 - v) * 120, 200, 44, 'red')); G.text('SUBSCRIBE', 480, 74 - (1 - v) * 120, { a: 'c', s: 16 }); }
}
import { thumb } from './thumb.mjs';
import { phone, term, chart, klas, parch } from './screens.mjs';
CAST.petugas = { ...CAST.p5, hs: 'short' };
// ---------- EP3: helper & lokasi daerah ----------
function skyB(g, tod = 'siang', t = 0) {
  const pals = {
    pagi: ['#6fb7e8', '#9fd4f2', '#cfeafb', '#ffd9a8', '#ffe3b3', '#dff2c8'],
    siang: ['#5db9f2', '#7fd4f5', '#9be0f8', '#b8ebfa', '#d6f5fb', '#eafbf5'],
    sore: ['#5a6ad0', '#8a6ad0', '#d06a8a', '#ff9a6a', '#ffb27a', '#ffd9a8'],
    malam: ['#141a44', '#1b2354', '#262f6a', '#35407f', '#2c3568', '#232a55']
  }, pal = pals[tod] || pals.siang;
  for (let i = 0; i < 30; i++) R(g, pal[fl(i / 5)], 0, i * 10, W, 10);
  if (tod === 'malam') {
    for (let i = 0; i < 46; i++) if (hash(i, 7) > .35) R(g, hash(i, 8) > .7 ? '#ffe9a0' : '#ffffff', hash(i, 3) * W, hash(i, 4) * 150, 2, 2);
    ell(g, '#f8f3d8', 560, 52, 17, 17); ell(g, pal[1], 552, 46, 14, 14);
  } else {
    const sx = tod === 'siang' ? 520 : tod === 'pagi' ? 120 : 540, sy = tod === 'siang' ? 46 : tod === 'pagi' ? 120 : 130;
    ell(g, '#fff2a0', sx, sy, tod === 'sore' ? 26 : 20, tod === 'sore' ? 26 : 20);
    ell(g, tod === 'sore' ? '#ff9a4a' : '#ffd84a', sx, sy, tod === 'sore' ? 20 : 15, tod === 'sore' ? 20 : 15);
    g.globalAlpha = .9;
    for (let i = 0; i < 6; i++) { const cx = ((hash(i, 11) * 760 + t * (2 + i)) % 780) - 70, cy = 30 + hash(i, 12) * 90; ell(g, '#ffffff', cx, cy, 22 + hash(i, 13) * 16, 8); ell(g, '#ffffff', cx + 16, cy + 3, 18, 7); ell(g, '#ffffff', cx - 18, cy + 4, 15, 6); }
    g.globalAlpha = 1;
  }
}
function hillsL(g, seed, base, amp, col) {
  const stp = 16;
  for (let x = 0; x < W; x += stp) { const h = amp * (.35 + .65 * hash(fl(x / stp) + seed * 31, seed)); R(g, col, x, base - h, stp + 1, h + (302 - base)); }
}
function groundB(g, y, c1, c2) {
  R(g, c1, 0, y, W, H - y); R(g, c2, 0, y, W, 5);
  for (let i = 0; i < 70; i++) R(g, c2, hash(i, 21) * W, y + 6 + hash(i, 22) * Math.max(4, H - y - 10), 5, 2);
}
function treeS(g, x, y, s, ty = 0) {
  R(g, '#6b4a2b', x - 3 * s, y - 26 * s, 6 * s, 26 * s);
  if (ty === 1) { for (let i = 0; i < 4; i++) { const w = 30 * s - i * 6 * s; R(g, i % 2 ? '#2f7d3a' : '#3f9a4a', x - w / 2, y - (26 + i * 9) * s, w, 9 * s); } R(g, '#6b4a2b', x - 1.5 * s, y - 64 * s, 3 * s, 6 * s); }
  else if (ty === 2) { for (let i = 0; i < 6; i++) { const a = i * 1.05; line(g, '#3f9a4a', x, y - 30 * s, x + Math.cos(a) * 20 * s, y - 38 * s + Math.sin(a) * 5 * s, 2); } ell(g, '#a87848', x - 5 * s, y - 26 * s, 3, 3); ell(g, '#a87848', x + 5 * s, y - 24 * s, 3, 3); }
  else { ell(g, '#2f7d3a', x, y - 36 * s, 20 * s, 15 * s); ell(g, '#4f9a4a', x - 12 * s, y - 28 * s, 13 * s, 10 * s); ell(g, '#6ab84a', x + 12 * s, y - 30 * s, 13 * s, 10 * s); ell(g, '#8fd18a', x - 4 * s, y - 42 * s, 8 * s, 6 * s); }
}
function housePapan(g, x, y, w, malam) {
  const h = 46;
  for (let i = 0; i < 5; i++) R(g, i % 2 ? '#7a4a2b' : '#8a5a35', x - 12 + i * 6, y - h - 4 - i * 4, w + 24 - i * 12, 5);
  R(g, '#b07a45', x, y - h, w, h);
  for (let i = 1; i < fl(w / 9); i++) R(g, '#96633a', x + i * 9, y - h, 1, h);
  R(g, '#5a3a22', x + w / 2 - 9, y - 24, 18, 24); R(g, C.gold, x + w / 2 + 5, y - 13, 3, 3);
  for (const wx of [x + 8, x + w - 24]) { R(g, '#5a3a22', wx - 1, y - h + 7, 17, 15); R(g, malam ? '#ffd86a' : '#bfe8ff', wx, y - h + 8, 15, 13); R(g, malam ? '#e0a832' : '#7ab8d8', wx, y - h + 8, 15, 3); R(g, '#e5484d', wx + 2, y - h + 12, 5, 9); }
  for (const sx of [x + 4, x + w - 8, x + w / 2 - 3]) R(g, '#6b4a2b', sx, y, 5, 10);
  ell(g, '#c9a06a', x + 14, y + 6, 8, 3); ell(g, '#c9a06a', x + w - 16, y + 6, 8, 3);
  ell(g, '#4f9a4a', x + 14, y + 3, 6, 4); ell(g, '#4f9a4a', x + w - 16, y + 3, 6, 4);
}
function housePanggung(g, x, y, w, malam) {
  const fy = y - 34;
  R(g, '#a8733f', x, fy - 44, w, 44);
  for (let i = 0; i < 5; i++) R(g, i % 2 ? '#6b4a2b' : '#7a5230', x - 16 + i * 7, fy - 47 - i * 4, w + 32 - i * 14, 5);
  for (let i = 1; i < fl(w / 10); i++) R(g, '#8f5f30', x + i * 10, fy - 44, 1, 44);
  R(g, '#5a3a22', x + w / 2 - 8, fy - 22, 16, 22);
  for (const wx of [x + 8, x + w - 24]) { R(g, '#5a3a22', wx - 1, fy - 36, 16, 14); R(g, malam ? '#ffd86a' : '#bfe8ff', wx, fy - 35, 14, 12); }
  for (let sx = x + 4; sx < x + w - 4; sx += 18) R(g, '#6b4a2b', sx, fy, 5, 34);
  line(g, '#6b4a2b', x + 4, fy + 26, x + 24, fy + 6, 2); line(g, '#6b4a2b', x + w - 24, fy + 26, x + w - 4, fy + 6, 2);
  line(g, '#8a6a45', x - 12, y, x + 2, fy, 2);
  for (let i = 1; i < 5; i++) line(g, '#8a6a45', x - 12 + i * 3, y - i * 7, x - 6 + i * 3, y - i * 7, 1);
}
function honai(g, x, y, w, malam, t) {
  for (let i = 0; i < 9; i++) { const ww = w * (1 - i * .07); R(g, i % 2 ? '#a8874f' : '#97753f', x + (w - ww) / 2, y - 8 - i * 4, ww, 5); }
  ell(g, '#7a5c2e', x + w / 2, y - 42, 7, 5);
  R(g, '#3a2a18', x + w / 2 - 7, y - 18, 14, 18); R(g, '#6b4a2b', x + w / 2 - 9, y - 20, 18, 3);
  if (malam) R(g, '#ffd86a', x + w / 2 + 16, y - 26, 5, 5);
  g.globalAlpha = .5; for (let i = 0; i < 3; i++) ell(g, '#cfd3e3', x + w / 2 + ((t * 6 + i * 9) % 14) - 7, y - 50 - i * 5, 4, 3); g.globalAlpha = 1;
}
function joglo(g, x, y, w) {
  R(g, '#4a3421', x + 10, y - 40, w - 20, 40);
  R(g, '#8a6a45', x + 16, y - 12, w - 32, 6);
  for (const px of [x + 8, x + w - 13]) R(g, '#6b4a2b', px, y - 44, 5, 44);
  for (let i = 0; i < 3; i++) R(g, i % 2 ? '#5a4230' : '#6b4a2b', x - 14 + i * 10, y - 48 - i * 9, w + 28 - i * 20, 6);
  ell(g, C.gold, x + w / 2, y - 66, 4, 4);
  R(g, '#8a6a45', x - 4, y - 4, w + 8, 4);
}
function fenceR(g, x, y, w) {
  R(g, '#8a6a45', x, y - 8, w, 2); R(g, '#8a6a45', x, y - 4, w, 2);
  for (let i = 0; i < fl(w / 14); i++) R(g, '#6b4a2b', x + i * 14, y - 11, 3, 11);
}
function sigArc(g, x, y, t, lvl) {
  if (!lvl) { line(g, C.red, x - 4, y - 4, x + 4, y + 4, 1); line(g, C.red, x + 4, y - 4, x - 4, y + 4, 1); return; }
  const on = fl(t * 2) % (lvl + 2);
  for (let i = 0; i < lvl; i++) { const r = 7 + i * 8, col = i === on - 1 ? C.gold : '#7ff0e4'; for (let a = -70; a <= 70; a += 10) { const q = a * Math.PI / 180; R(g, col, x + Math.sin(q) * r, y - Math.cos(q) * r * .8, 2, 1); } }
}
function rainFx(g, t, n) {
  for (let i = 0; i < n; i++) { const x = (hash(i, 41) * 680 + t * 30) % 680 - 20, y = (hash(i, 42) * 320 + t * 190) % 330; line(g, '#bfe8ff', x, y, x - 2, y + 8, 1); }
}
function crowdRow(X, y, n, seed, walk = 0, pose = 'idle') {
  const pool = ['p0','p1','p2','p3','p4','p5','p6','p7','p8','p9','p10','p11','p12','p13','w0','w1','w2','w3','w4','w5','w6','w7','w8','w9','w10','w11'];
  for (let i = 0; i < n; i++) {
    const id = pool[fl(hash(i, seed) * pool.length)], sc = .8 + hash(i, seed + 5) * .35;
    let x = n > 1 ? 36 + i * ((W - 72) / (n - 1)) + (hash(i, seed + 9) - .5) * 14 : 320;
    if (walk) x = ((hash(i, seed + 3) * 700 + X.t * 16 * (i % 2 ? 1 : -1)) % 700 + 700) % 700 - 30;
    X.crowd(id, x, y + hash(i, seed + 7) * 6, i + seed, walk ? 'walk' : pose, '', false, sc);
  }
}
function boatS(g, x, y, s, col) {
  for (let i = 0; i < 3; i++) R(g, col, x + i * 4 * s, y + i * 5 * s, (38 - i * 9) * s, 5 * s);
  R(g, '#6b4a2b', x + 17 * s, y - 26 * s, 2, 26 * s);
  for (let i = 0; i < 6; i++) R(g, '#ffffff', x + 19 * s, y - 24 * s + i * 4 * s, (13 - i * 2) * s, 3);
  R(g, '#f2e3c2', x + 4 * s, y - 8 * s, 10 * s, 7 * s);
}

export function hewan(g, kind, x, y, t, flip = 0, s = 1) {
  g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.scale(s, s);
  const bob = Math.sin(t * 6 + x * .1) * 1.4, sway = Math.sin(t * 2.4 + x * .07) * 2;
  ell(g, 'rgba(0,0,0,.18)', 0, 8, 16, 3);
  if (kind === 'ayam') {
    const pk = Math.max(0, Math.sin(t * 3.2 + x)) * 3;
    R(g, '#e8b13c', -4, 5, 2, 5); R(g, '#e8b13c', 3, 5, 2, 5);
    R(g, '#d8d3c3', -14, -9 + pk * .3, 5, 10); R(g, '#cfc9b8', -11, -11 + pk * .3, 4, 9);
    ell(g, '#ffffff', 0, -2, 13, 9);
    ell(g, '#efe6d2', -2, -1, 7, 5);
    ell(g, '#ffffff', 10, -10 + pk, 6, 6);
    R(g, '#e5484d', 11, -17 + pk, 6, 3); R(g, '#e5484d', 7, -16 + pk, 4, 3);
    R(g, '#ff9a1a', 15, -9 + pk, 6, 3);
    R(g, '#e5484d', 13, -5 + pk, 3, 4);
    R(g, C.ink, 11, -11 + pk, 2, 2);
  } else if (kind === 'sapi') {
    R(g, '#6b4a2f', -13, 0, 4, 9); R(g, '#6b4a2f', 10, 0, 4, 9); R(g, '#6b4a2f', -4, 1, 4, 8); R(g, '#6b4a2f', 16, 1, 4, 8);
    line(g, '#8a5a35', -17, -8, -19 + sway, 4, 2); ell(g, '#5a3a22', -19 + sway, 5, 3, 4);
    rr(g, '#f2ead8', -17, -15, 36, 17, 6);
    ell(g, '#8a5a35', -8, -9, 7, 5); ell(g, '#8a5a35', 8, -5, 6, 4);
    ell(g, '#e8a8b8', -12, 3, 6, 4);
    rr(g, '#f2ead8', 15, -19, 13, 12, 3);
    ell(g, '#e8c9c9', 8, -16, 6, 3); ell(g, '#e8c9c9', 30, -16, 6, 3);
    line(g, '#d8c9a8', 17, -19, 20, -23, 2); line(g, '#d8c9a8', 25, -19, 28, -23, 2);
    R(g, '#e8a8b8', 21, -10, 8, 6); R(g, C.ink, 23, -8, 2, 2); R(g, C.ink, 26, -8, 2, 2);
    R(g, C.ink, 19, -15, 3, 3);
  } else if (kind === 'kucing') {
    const blk = fl(t * 1.4 + x) % 5 === 0;
    ell(g, '#8b8fa8', 0, 1, 10, 8);
    R(g, '#7a8299', -3, 4, 3, 6); R(g, '#7a8299', 3, 4, 3, 6);
    line(g, '#7a8299', -9, 4, -13, -2 + sway, 3); line(g, '#8b8fa8', -13, -2 + sway, -11, -6 + sway, 3);
    ell(g, '#9aa0b5', 3, -8, 8, 7);
    R(g, '#9aa0b5', -3, -16, 5, 6); R(g, '#9aa0b5', 7, -16, 5, 6);
    R(g, '#e8b8c9', -1, -14, 2, 3); R(g, '#e8b8c9', 9, -14, 2, 3);
    if (blk) { R(g, C.ink, 0, -9, 3, 1); R(g, C.ink, 7, -9, 3, 1); } else { R(g, C.ink, 0, -10, 2, 3); R(g, C.ink, 8, -10, 2, 3); }
    R(g, '#e8a8b8', 4, -5, 3, 2);
    line(g, '#5a6076', -2, -5, -8, -6, 1); line(g, '#5a6076', -2, -4, -8, -3, 1); line(g, '#5a6076', 10, -6, 16, -7, 1); line(g, '#5a6076', 10, -5, 16, -4, 1);
  } else if (kind === 'bebek') {
    const pad = Math.sin(t * 7 + x * .2) * 2;
    ell(g, '#ffd45a', 0, 0, 12, 8);
    ell(g, '#e8b13c', -2, 0, 7, 4);
    R(g, '#ffd45a', -13, -6, 6, 4);
    ell(g, '#ffd45a', 10, -8 + bob * .4, 6, 6);
    ell(g, '#ff9a1a', 16, -7 + bob * .4, 6, 3);
    R(g, C.ink, 11, -9 + bob * .4, 2, 2);
    R(g, '#ff9a1a', -3 + pad, 7, 6, 2); R(g, '#ff9a1a', 3 - pad, 7, 6, 2);
  } else if (kind === 'kambing') {
    R(g, '#8a7a5f', -11, 0, 3, 9); R(g, '#8a7a5f', 9, 0, 3, 9); R(g, '#8a7a5f', -3, 1, 3, 8); R(g, '#8a7a5f', 15, 1, 3, 8);
    rr(g, '#cfc9b8', -15, -13, 32, 14, 5);
    line(g, '#8a7a5f', -15, -10, -18, -14 + sway, 3);
    rr(g, '#ddd5c2', 14, -17, 11, 10, 3);
    line(g, '#a8935f', 16, -17, 21, -21, 2); line(g, '#a8935f', 22, -17, 26, -21, 2);
    ell(g, '#cfc9b8', 12, -13, 5, 3);
    R(g, '#efe8d8', 20, -8, 4, 5);
    R(g, C.ink, 19, -14, 2, 2);
    R(g, '#8a5a35', 15, -9, 7, 2);
  }
  g.restore();
}

// ---------- EP3: DESA ----------
function desa(X) {
  const { G, t, p } = X, g = G.w, tod = p.tod || 'pagi', malam = tod === 'malam';
  skyB(g, tod, t);
  hillsL(g, 3, 238, 66, malam ? '#26335e' : '#9fc8dc'); hillsL(g, 7, 262, 44, malam ? '#2f4632' : '#7ab86a');
  groundB(g, 268, malam ? '#33502e' : '#5da648', malam ? '#2a4426' : '#4c8a3a');
  if (p.honai) { honai(g, 64, 272, 86, malam, t); honai(g, 282, 268, 74, malam, t); honai(g, 478, 272, 90, malam, t); }
  else { housePapan(g, 54, 272, 104, malam); housePapan(g, 252, 268, 120, malam); housePapan(g, 470, 272, 104, malam); }
  treeS(g, 205, 272, 1.1, 0); treeS(g, 612, 276, 1.3, 2);
  if (p.spot === 'pohon') treeS(g, 478, 282, 1.7, 0);
  fenceR(g, 24, 286, 150); fenceR(g, 430, 290, 180);
  for (let i = 0; i < 9; i++) ell(g, '#cbb98a', 40 + i * 66, 292 + (i % 2) * 8, 10, 3);
  if (p.spot === 'atap') sigArc(g, 312, 196, t, 1);
  if (p.spot === 'bukit') { ell(g, '#7ab86a', 520, 288, 60, 12); sigArc(g, 520, 258, t, 1); }
  if (p.spot === 'pohon') { R(g, '#6b4a2b', 428, 258, 96, 5); line(g, '#6b4a2b', 470, 258, 500, 240, 3); sigArc(g, 478, 196, t, 1); }
  if (p.crowd) crowdRow(X, 314, 8, 4, 0);
  const L = p.left || 'bima', Rr = p.right || 'ibu';
  if (p.spot === 'pohon') X.actor(L, 478, 254, { item: p.item || 'hp', pose: 'up', s: .95 });
  else if (p.spot === 'atap') X.actor(L, 312, 206, { item: p.item || 'antena', pose: 'up', s: .95 });
  else if (p.spot === 'bukit') X.actor(L, 520, 284, { item: p.item || 'hp', pose: 'phone' });
  else X.actor(L, 185, 308, { item: p.item || 'hp', pose: 'phone' });
  X.actor(Rr, 565, 310, { flip: 1, item: p.item2 || '', pose: p.pose2 || 'idle', s: .96 });
}
// ---------- EP3: KOTA ----------
function kota(X) {
  const { G, t, p } = X, g = G.w, tod = p.tod || 'siang', malam = tod === 'malam';
  skyB(g, tod, t);
  for (let i = 0; i < 9; i++) { const bw = 54 + hash(i, 81) * 30, bh = 90 + hash(i, 82) * 120, bx = i * 72 - 10; R(g, malam ? '#2c3568' : '#66779e', bx, 292 - bh, bw, bh); for (let k = 0; k < 10; k++) if (hash(i * 10 + k, 83) > .4) R(g, malam ? '#ffd86a' : '#cfe8f5', bx + 6 + (k % 3) * 16, 292 - bh + 10 + fl(k / 3) * 24, 8, 10); }
  groundB(g, 292, malam ? '#3a4055' : '#8a90a0', malam ? '#2c3145' : '#6e7484');
  R(g, '#c98d5a', 18, 128, 216, 164); R(g, '#7a4a2b', 12, 118, 228, 12);
  panel(g, 52, 138, 148, 20, 'gold'); G.text('KOS BU RITA', 126, 145, { a: 'c', s: 8, c: C.gold });
  for (let r2 = 0; r2 < 3; r2++) for (let c2 = 0; c2 < 3; c2++) { const wx = 36 + c2 * 70, wy = 170 + r2 * 34; R(g, '#5a3a22', wx - 1, wy - 1, 30, 24); R(g, malam && hash(r2 * 3 + c2, 84) > .45 ? '#ffd86a' : '#bfe8ff', wx, wy, 28, 22); if (c2 === 2) R(g, '#8b8fa8', wx + 32, wy + 4, 12, 14); }
  R(g, '#5a3a22', 104, 252, 30, 40); R(g, '#8a8f9e', 98, 290, 42, 4);
  line(g, '#2b2f45', 120, 118, 320, 150, 1); line(g, '#2b2f45', 320, 150, 540, 128, 1); line(g, '#2b2f45', 120, 126, 320, 158, 1);
  R(g, '#a8713a', 470, 250, 130, 42); R(g, '#8a5a30', 470, 250, 130, 6);
  for (let k = 0; k < 5; k++) R(g, k % 2 ? '#fff' : '#e5484d', 464 + k * 28, 228, 28, 10);
  for (let i = 0; i < 12; i++) ell(g, pick([C.red, C.gold, C.orange, C.green], i, 85), 482 + (i % 6) * 20, 246 - fl(i / 6) * 8, 5, 4);
  if (p.terminal) { panel(g, 392, 118, 168, 26, 'dark'); G.text('TERMINAL', 476, 127, { a: 'c', s: 12, c: C.gold }); R(g, '#6b4a2b', 402, 252, 6, 32); R(g, '#6b4a2b', 546, 252, 6, 32); }
  crowdRow(X, 320, 10, 21, 1);
  X.actor('ojol', 398, 318, {});
  X.actor(p.left || 'sepupu', 150, 314, { item: 'hp', pose: 'phone' });
  X.actor(p.right || 'bima', 512, 316, { flip: 1, item: 'hp', pose: 'phone' });
}
// ---------- EP3: MENARA ----------
function menara(X) {
  const { G, t, p } = X, g = G.w, tod = p.tod || 'siang', malam = tod === 'malam';
  skyB(g, tod, t); hillsL(g, 11, 244, 56, malam ? '#26335e' : '#9fc8dc');
  groundB(g, 278, malam ? '#2f4632' : '#8fae4a', malam ? '#273d2a' : '#75923c');
  treeS(g, 292, 282, 1.2, 1); treeS(g, 604, 286, 1, 1);
  housePapan(g, 56, 288, 88, malam);
  ell(g, '#8b8fa8', 250, 292, 16, 6); ell(g, '#6e7484', 560, 296, 20, 7); ell(g, '#8b8fa8', 90, 302, 12, 4);
  const cx = 432, tilt = p.tilt || 14, topY = 112, botY = 290;
  const lx = f => lerp(cx - 48, cx - 15 - tilt, f), rx2 = f => lerp(cx + 48, cx + 15 - tilt, f), yy = f => lerp(botY, topY, f);
  for (let i = 0; i <= 8; i++) { const f = i / 8; line(g, '#7a8299', lx(f), yy(f), rx2(f), yy(f), 2); if (i < 8) line(g, '#7a8299', lx(f), yy(f), rx2((i + 1) / 8), yy((i + 1) / 8), 1); }
  line(g, '#5a6076', cx - 48, botY, cx - 15 - tilt, topY, 3); line(g, '#5a6076', cx + 48, botY, cx + 15 - tilt, topY, 3);
  line(g, '#5a6076', cx - tilt, topY, cx - tilt, 64, 3);
  ell(g, '#c7ccd8', cx - tilt - 16, 84, 12, 6);
  if (fl(t * 1.5) % 2) ell(g, C.red, cx - tilt, 60, 4, 4);
  if (p.sig) for (let i = 0; i < 12; i++) { const u = i / 12; if (fl(t * 6 + i) % 3) R(g, '#ffe28a', lerp(cx - tilt - 20, 185, u), lerp(84, 236, u) + Math.sin(u * 9 - t * 6) * 3, 3, 2); }
  if (p.rain) { rainFx(g, t, 60); g.globalAlpha = .7; ell(g, '#9fd4f5', 200, 306, 44, 5); ell(g, '#9fd4f5', 470, 318, 56, 6); g.globalAlpha = 1; }
  X.actor(p.left || 'bima', 175, 312, { item: p.item || 'hp', pose: 'up' });
  if (p.tech !== false) X.actor(p.right || 'teknisi', 302, 314, { flip: 1, item: 'koper' });
}
// ---------- EP3: SAWAH ----------
function sawah(X) {
  const { G, t, p } = X, g = G.w, tod = p.tod || 'pagi', malam = tod === 'malam';
  skyB(g, tod, t); hillsL(g, 9, 224, 60, malam ? '#26335e' : '#8fc7dc');
  const tcols = p.panen ? ['#d8b45a', '#e8c96a', '#c9a83f', '#e0bc58'] : ['#5da648', '#7cc65f', '#4f9a4a', '#6ab84a'];
  for (let i = 0; i < 6; i++) { const y = 232 + i * 22; R(g, malam ? '#33502e' : tcols[i % 4], 0, y, W, 22); R(g, '#7a8a4a', 0, y, W, 2); for (let k = 0; k < 8; k++) R(g, '#ffffff', hash(k, i * 7) * W, y + 6 + hash(k, i * 3) * 12, 8, 1); }
  joglo(g, 30, 282, 140);
  if (!p.panen) { R(g, '#6b4a2b', 566, 256, 4, 36); R(g, '#e5484d', 548, 264, 36, 16); ell(g, '#e0c060', 568, 252, 9, 6); R(g, '#c9a24a', 556, 248, 24, 4); }
  for (let i = 0; i < 40; i++) line(g, p.panen ? '#e8c96a' : '#3f9a4a', hash(i, 91) * W, 268 + hash(i, 92) * 80, hash(i, 91) * W, 262 + hash(i, 92) * 80, 1);
  const farmers = ['petani2', 'petani', 'w2', 'w5', 'p4', 'petani2', 'w8'];
  for (let i = 0; i < 7; i++) X.crowd(farmers[i], 90 + i * 74, 318 + (i % 2) * 10, i + 40, p.panen ? 'cheer' : 'idle', '', false, .9);
  treeS(g, 612, 290, 1.25, 2);
  X.actor(p.left || 'bima', 320, 308, { item: p.item || 'hp', pose: 'up' });
  if (p.sig) sigArc(g, 320, 224, t, p.sig);
  if (p.hewan) { hewan(g, 'bebek', 140, 308, t, 0, 1); hewan(g, 'ayam', 540, 314, t, 1, 1); hewan(g, 'kucing', 420, 334, t, 0, .9); }
}
// ---------- EP3: PASAR ----------
function pasar(X) {
  const { G, t, p } = X, g = G.w, tod = p.tod || 'siang', malam = tod === 'malam';
  skyB(g, tod, t); hillsL(g, 15, 232, 44, malam ? '#26335e' : '#9fc8dc');
  housePanggung(g, 30, 258, 120, malam); housePanggung(g, 230, 254, 140, malam); housePanggung(g, 470, 258, 120, malam);
  R(g, '#4f9ec9', 0, 296, W, 64);
  for (let i = 0; i < 8; i++) R(g, i % 2 ? '#6ab8dd' : '#8fd0f0', 0, 300 + i * 8, W, 3);
  for (let i = 0; i < 12; i++) R(g, '#ffffff', ((hash(i, 55) * 640 + t * 24) % 660) - 10, 302 + hash(i, 56) * 50, 12, 2);
  boatS(g, -60 + ((t * 14) % 760), 314, 1, '#b8323f');
  R(g, '#8a6a45', 0, 288, W, 10);
  for (let sx = 20; sx < W; sx += 60) R(g, '#6b4a2b', sx, 298, 6, 16);
  for (const sx of [70, 270, 470]) {
    R(g, '#6b4a2b', sx, 230, 5, 58); R(g, '#6b4a2b', sx + 115, 230, 5, 58);
    for (let k = 0; k < 5; k++) R(g, k % 2 ? '#ffffff' : '#e5484d', sx - 6 + k * 26, 216, 26, 8);
    R(g, '#a8733f', sx, 262, 120, 26);
    for (let i = 0; i < 10; i++) ell(g, pick([C.red, C.gold, C.orange, C.green], i, sx), sx + 12 + (i % 5) * 22, 258 - fl(i / 5) * 7, 6, 5);
    if (malam) ell(g, '#ffd86a', sx + 60, 240, 5, 5);
  }
  crowdRow(X, 294, 9, 31, 0);
  X.actor(p.left || 'pedagang', 180, 302, {});
  X.actor(p.right || 'bima', 440, 304, { flip: 1, item: p.item || 'hp', pose: 'up' });
  if (p.sig) sigArc(g, 440, 214, t, p.sig);
  if (p.hewan) { hewan(g, 'bebek', 84, 334, t, 0, 1); hewan(g, 'ayam', 566, 304, t, 1, 1); }
}
// ---------- EP3: PELABUHAN ----------
function pelabuhan(X) {
  const { G, t, p } = X, g = G.w, tod = p.tod || 'sore', malam = tod === 'malam' || tod === 'sore';
  skyB(g, tod, t);
  R(g, '#3a7ab8', 0, 214, W, 146);
  for (let i = 0; i < 9; i++) R(g, i % 2 ? '#4f9ed8' : '#2f6aa8', 0, 220 + i * 15, W, 5);
  for (let i = 0; i < 14; i++) R(g, '#ffffff', ((hash(i, 65) * 640 + t * 18) % 660) - 10, 222 + hash(i, 66) * 120, 12, 2);
  ell(g, '#5a8a6a', 150, 214, 90, 10); ell(g, '#4f7d5f', 470, 214, 70, 8);
  boatS(g, 110, 248 + Math.sin(t * 2) * 2, 1.1, '#b8323f');
  boatS(g, 496, 262 + Math.sin(t * 2 + 2) * 2, .9, '#2f7ab8');
  for (let i = 0; i < 8; i++) { const ww = 26 - i * 2; R(g, i % 2 ? '#f2f2f2' : '#e5484d', 596 - ww / 2, 236 - i * 12, ww, 12); }
  R(g, C.gold, 587, 138, 18, 12); R(g, '#20253d', 584, 130, 24, 9);
  if (tod !== 'siang') { g.globalAlpha = .16; for (let k = 0; k < 4; k++) line(g, '#ffe28a', 596, 144, 430, 152 + k * 15 + Math.sin(t * 1.3) * 9, 3); g.globalAlpha = 1; }
  R(g, '#a8733f', 0, 288, W, 52);
  for (let i = 0; i < 7; i++) R(g, '#8a5a30', 0, 292 + i * 7, W, 2);
  for (let i = 0; i < 24; i++) R(g, '#8a5a30', i * 27, 288, 2, 52);
  R(g, '#3a7ab8', 0, 340, W, 20);
  for (let i = 0; i < 3; i++) { R(g, '#8a5a30', 36 + (i % 2) * 34, 300 - fl(i / 2) * 24, 32, 22); line(g, '#6b4a2b', 36 + (i % 2) * 34, 300 - fl(i / 2) * 24, 68 + (i % 2) * 34, 322 - fl(i / 2) * 24, 1); }
  ell(g, '#7a8299', 330, 322, 26, 9); line(g, '#5a6076', 308, 314, 352, 330, 1); line(g, '#5a6076', 352, 314, 308, 330, 1);
  for (let i = 0; i < 5; i++) { const gx = ((hash(i, 61) * 640 + t * 18) % 680) - 20, gy = 58 + hash(i, 62) * 70 + Math.sin(t * 3 + i) * 4; line(g, '#2b3a55', gx - 5, gy, gx, gy + 3, 1); line(g, '#2b3a55', gx, gy + 3, gx + 5, gy, 1); }
  crowdRow(X, 332, 6, 41, 0);
  X.actor(p.left || 'nelayan2', 150, 324, {});
  X.actor(p.right || 'bima', 468, 326, { flip: 1, item: p.item || 'gayung', pose: 'up' });
  sigArc(g, 468, 234, t, p.sig || 1);
}
// ---------- EP3: GUNUNG ----------
function gunung(X) {
  const { G, t, p } = X, g = G.w, tod = p.tod || 'pagi', malam = tod === 'malam';
  skyB(g, tod, t);
  hillsL(g, 13, 210, 110, malam ? '#3a4a6b' : '#7f9fc0'); hillsL(g, 17, 244, 80, malam ? '#2f4632' : '#5f9a6a');
  g.globalAlpha = tod === 'siang' ? .3 : .55;
  for (let i = 0; i < 6; i++) { const cx = ((hash(i, 71) * 760 + t * (3 + i * 2)) % 800) - 80; ell(g, '#ffffff', cx, 150 + i * 24, 120, 13); }
  g.globalAlpha = 1;
  groundB(g, 272, malam ? '#2f4632' : '#5da648', malam ? '#273d2a' : '#4c8a3a');
  honai(g, 60, 276, 92, malam, t); honai(g, 210, 272, 78, malam, t);
  treeS(g, 340, 278, 1.4, 1); treeS(g, 604, 280, 1.2, 1); treeS(g, 28, 282, .9, 0);
  for (let x = 384; x < 566; x += 18) ell(g, '#8b8fa8', x, 286, 8, 6);
  ell(g, '#8b8fa8', 486, 284, 54, 14); ell(g, '#6e7484', 486, 276, 36, 10);
  crowdRow(X, 326, 7, 51, 0);
  X.actor(p.left || 'guru', 150, 312, { item: 'buku' });
  X.actor('anak1', 214, 320, { s: .78 });
  X.actor('anak2', 262, 320, { s: .78, flip: 1 });
  X.actor(p.right || 'bima', 486, 270, { item: p.item || 'hp', pose: 'up', s: .95 });
  sigArc(g, 486, 178, t, p.sig || 2);
}
// ---------- EP3: BALAI ----------
function balai(X) {
  const { G, t, p } = X, g = G.w, tod = p.tod || 'siang', malam = tod === 'malam';
  skyB(g, tod, t); hillsL(g, 19, 246, 40, malam ? '#26335e' : '#9fc8dc');
  groundB(g, 296, malam ? '#33502e' : '#5da648', malam ? '#2a4426' : '#4c8a3a');
  R(g, '#6b4a35', 96, 150, 448, 150); R(g, '#3a2a20', 110, 168, 420, 132);
  for (let i = 0; i < 4; i++) R(g, i % 2 ? '#7a4a2b' : '#8a5a35', 82 + i * 10, 118 + i * 8, 476 - i * 20, 9);
  panel(g, 170, 158, 300, 26, 'dark'); G.text(p.banner || 'BALAI DESA LERENG AWAN', 320, 167, { a: 'c', s: 12, c: C.gold });
  for (const px of [104, 314, 524]) R(g, '#5a3a22', px, 184, 8, 116);
  const skins = ['#f2c29a', '#e0a577', '#c98a5b', '#a86c43'], shirts2 = ['#e5484d', '#ffc93c', '#4fc95a', '#3ad6d0', '#ff9540', '#e06a8c'];
  for (let r2 = 0; r2 < 3; r2++) for (let c2 = 0; c2 < 9; c2++) { const cx2 = 140 + c2 * 46 + (hash(c2, r2 + 90) - .5) * 10, cy = 238 + r2 * 22; R(g, pick(shirts2, c2, r2, 95), cx2 - 9, cy + 8, 18, 14); ell(g, pick(skins, c2, r2, 96), cx2, cy, 7, 7); R(g, '#2a2233', cx2 - 7, cy - 6, 14, 3); }
  R(g, '#8a6a45', 96, 292, 448, 10);
  R(g, '#20253d', 120, 250, 10, 16); if (fl(t * 2) % 2) R(g, C.red, 123, 254, 4, 4);
  for (let i = 0; i < 3; i++) { line(g, '#2b2f45', 125, 266, 150 + i * 26, 306, 1); R(g, '#20253d', 146 + i * 26, 302, 8, 12); }
  panel(g, 472, 232, 122, 44, 'paper'); G.text('ANTRE', 533, 242, { a: 'c', s: 12, c: C.dbrown }); G.text('RANTANG', 533, 258, { a: 'c', s: 12, c: C.dbrown });
  if (malam) { for (let k = 0; k < 14; k++) { const bx = 110 + k * 34, by = 196 + Math.sin(k * 1.2) * 6; if (k) line(g, '#5a4632', bx - 34, 196 + Math.sin((k - 1) * 1.2) * 6, bx, by, 1); ell(g, '#ffe9a0', bx, by + 4, 3, 4); } }
  const pool = ['p0','p2','p5','p7','p9','p11','p13','w1','w4','w6'];
  for (let i = 0; i < 9; i++) X.crowd(pool[i], 128 + i * 46, 326, i + 90, 'idle', i % 3 === 0 ? 'hp' : '', false, .94);
  X.actor(p.left || 'guru', 330, 320, { item: 'buku' });
  X.actor(p.right || 'bima', 420, 322, { flip: 1, item: p.item || 'hp', pose: 'phone' });
  if (p.sig) sigArc(g, 420, 234, t, p.sig);
  if (p.hewan) { hewan(g, 'kucing', 122, 324, t, 0, 1); hewan(g, 'ayam', 602, 320, t, 1, 1); }
}
// ---------- EP3: PANGGUNG PERESMIAN ----------
function panggung(X) {
  const { G, t, p } = X, g = G.w, tod = p.tod || 'siang';
  skyB(g, tod, t);
  groundB(g, 292, '#b8ab90', '#9a8f76');
  panel(g, 150, 64, 340, 92, 'dark');
  panel(g, 158, 74, 324, 44, 'red'); G.text(p.banner || 'DESA TERHUBUNG DIGITAL', 320, 86, { a: 'c', s: 12, c: '#ffffff' });
  G.text('PERESMIAN TITIK SINYAL', 320, 128, { a: 'c', s: 8, c: C.gold });
  for (const fx of [140, 492]) { R(g, '#5a6076', fx, 70, 4, 126); for (let i = 0; i < 3; i++) R(g, i ? '#ffffff' : '#e5484d', fx + 4, 74 + i * 7, 34 + Math.round(Math.sin(t * 6 + i) * 2), 7); }
  for (let k = 0; k < 16; k++) { const bx = 150 + k * 22, by = 58 + Math.sin(k * .9) * 5; ell(g, pick([C.red, C.gold, C.green, C.cyan], k, 97), bx, by, 5, 6); }
  for (const lx3 of [186, 252, 380, 446]) R(g, '#6b4a2b', lx3, 222, 9, 70);
  R(g, '#8a6a45', 176, 196, 288, 16); R(g, '#6b4a2b', 176, 212, 288, 10);
  R(g, '#5a3a22', 306, 166, 28, 30); R(g, '#6b4a2b', 302, 162, 36, 6); line(g, '#20253d', 320, 164, 326, 150, 2); ell(g, '#8b8fa8', 327, 148, 4, 4);
  X.actor(p.left || 'pejabat', 320, 198, { item: 'mic', pose: 'hold', s: 1.06 });
  X.actor('kameramen', 452, 202, { item: 'kamera', flip: 1 });
  crowdRow(X, 336, 12, 61, 0, 'cheer');
  X.actor(p.right || 'bima', 120, 330, { item: 'hp', pose: 'up', s: .88 });
  if (fl(t * 7) % 11 === 0) { g.globalAlpha = .22; R(g, '#ffffff', 0, 0, W, H); g.globalAlpha = 1; }
  if (p.party) confetti(g, t, 120);
}

// ---------- EP4: DAPUR UMUM ----------
function dapur(X) {
  const { G, t, p } = X, g = G.w, tod = p.tod || 'siang', malam = tod === 'malam';
  skyB(g, tod, t); hillsL(g, 41, 128, 30, malam ? '#26335e' : '#9fc8dc');
  R(g, malam ? '#5a4a42' : '#c9bfae', 20, 120, 600, 192);
  for (let i = 0; i < 10; i++) R(g, malam ? '#6b584c' : '#d8cdb8', 20, 128 + i * 18, 600, 2);
  R(g, '#7a4a2b', 12, 106, 616, 15); R(g, '#8a5a35', 12, 106, 616, 4);
  panel(g, 148, 124, 344, 42, 'red'); G.text(p.banner || 'DAPUR GIZI SEHATI', 320, 133, { a: 'c', s: 12, c: '#ffffff' }); G.text('SATU PORSI SEHAT UNTUK SEMUA', 320, 150, { a: 'c', s: 8, c: C.gold });
  R(g, '#8fd0f5', 44, 176, 46, 42); R(g, '#8b8fa8', 66, 176, 3, 42); R(g, '#8b8fa8', 44, 196, 46, 3);
  R(g, '#20253d', 556, 126, 28, 13); R(g, '#8fe8e4', 578, 129, 5, 5); if (fl(t * 2) % 2) R(g, C.red, 560, 129, 5, 5); line(g, '#20253d', 570, 139, 570, 152, 3);
  groundB(g, 312, malam ? '#4a4238' : '#8a7a5f', malam ? '#3f3830' : '#76684f');
  const nr = p.rantang || 5;
  for (let i = 0; i < nr; i++) { const rx = 84 + i * 30; R(g, '#c7ccd8', rx, 274, 20, 5); R(g, '#9aa0b5', rx + 1, 269, 18, 5); R(g, '#c7ccd8', rx, 264, 20, 5); }
  for (const px of [118, 502]) {
    R(g, '#8b8fa8', px - 24, 248, 48, 34); R(g, '#6e7484', px - 26, 242, 52, 8); R(g, '#5a6076', px - 26, 240, 52, 4); ell(g, '#c7ccd8', px, 238, 10, 4);
    for (let i = 0; i < 3; i++) { const u = (t * .7 + i * .33 + px * .01) % 1; g.globalAlpha = .5 - u * .35; ell(g, '#ffffff', px - 10 + i * 10 + Math.sin(t * 3 + i) * 2, 230 - u * 26, 7, 10); } g.globalAlpha = 1;
  }
  R(g, '#8a6a45', 56, 286, 528, 13); for (const lx of [66, 302, 556]) R(g, '#6b4a2b', lx, 299, 8, 25);
  line(g, '#c78a1b', 344, 252, 344, 284, 3); line(g, '#c78a1b', 324, 254, 364, 254, 2); ell(g, '#ffc93c', 324, 260, 8, 4); ell(g, '#f6e3b4', 364, 258, 7, 4);
  for (let i = 0; i < 3; i++) { const sx = 396 + i * 30; ell(g, '#d8b45a', sx, 282, 13, 10); R(g, '#b8933f', sx - 10, 272, 20, 4); }
  // rak menu foto di dinding
  if (p.menu) { panel(g, 452, 176, 108, 52, 'paper'); G.text('MENU FOTO', 506, 184, { a: 'c', s: 8, c: C.dbrown }); for (let i = 0; i < 3; i++) { ell(g, pick(['#e5484d', '#4f9a4a', '#ffb14a'], i, 43), 474 + i * 32, 206, 11, 8); R(g, '#fff', 463 + i * 32, 216, 22, 3); } }
  if (p.kucing) hewan(g, 'kucing', 548, 324, t, 0, 1);
  if (p.ayam) hewan(g, 'ayam', 66, 326, t, 1, 1);
  if (p.crowd) crowdRow(X, 334, 8, 77, 0);
  X.actor(p.left || 'koki', 205, 318, { item: p.item || 'centong', pose: 'hold' });
  X.actor(p.right || 'pengawas', 462, 316, { flip: 1, item: p.item2 || 'papan' });
  if (p.kids !== false) { X.actor('anak1', 298, 324, { item: 'rantang', pose: 'hold', s: .8 }); X.actor('anak2', 346, 324, { item: 'rantang', pose: 'hold', s: .8, flip: 1 }); }
}
// ---------- EP4: SEKOLAH ----------
function sekolah(X) {
  const { G, t, p } = X, g = G.w, tod = p.tod || 'pagi', malam = tod === 'malam';
  skyB(g, tod, t); hillsL(g, 23, 240, 42, malam ? '#26335e' : '#9fc8dc');
  R(g, malam ? '#8a7a5f' : '#e8d9b8', 70, 150, 500, 142);
  R(g, '#7a3b2e', 56, 130, 528, 22); R(g, '#8a4636', 56, 130, 528, 6);
  panel(g, 186, 158, 268, 22, 'dark'); G.text(p.sign || 'SDN RANTANGREJO 01', 320, 165, { a: 'c', s: 12, c: C.gold });
  for (let i = 0; i < 5; i++) { const wx = 92 + i * 92; R(g, '#5a3a22', wx - 1, 196, 52, 44); R(g, malam ? '#ffd86a' : '#bfe8ff', wx, 197, 50, 42); R(g, '#8b8fa8', wx + 24, 197, 3, 42); R(g, '#8b8fa8', wx, 217, 50, 3); }
  R(g, '#6b4a2b', 146, 238, 42, 52);
  R(g, '#8b8fa8', 598, 158, 4, 142); R(g, '#e5484d', 602, 162 + Math.round(Math.sin(t * 3) * 1), 32, 11); R(g, '#ffffff', 602, 173 + Math.round(Math.sin(t * 3 + 1) * 1), 32, 11); ell(g, '#ffc93c', 600, 156, 4, 4);
  groundB(g, 296, malam ? '#33502e' : '#7a9a52', malam ? '#2a4426' : '#678743');
  for (let i = 0; i < 4; i++) { const bx = 110 + i * 92; R(g, '#8a6a45', bx, 308, 54, 6); R(g, '#6b4a2b', bx + 6, 314, 6, 12); R(g, '#6b4a2b', bx + 42, 314, 6, 12); R(g, '#c7ccd8', bx + 12, 300, 18, 5); ell(g, '#f6e3b4', bx + 20, 297, 7, 3); }
  treeS(g, 32, 298, 1.15, 0); treeS(g, 626, 302, 1.05, 2);
  if (p.hewan !== false) hewan(g, 'ayam', 556, 324, t, 1, 1);
  if (p.kucing) hewan(g, 'kucing', 96, 328, t, 0, .9);
  if (p.crowd) crowdRow(X, 330, 9, 88, 0);
  X.actor(p.left || 'guru', 205, 320, { item: 'buku' });
  X.actor(p.right || 'anak1', 448, 322, { flip: 1, item: p.item || 'rantang', pose: 'hold', s: .92 });
}
// ---------- EP4: PETERNAKAN ----------
function peternakan(X) {
  const { G, t, p } = X, g = G.w, tod = p.tod || 'siang', malam = tod === 'malam';
  skyB(g, tod, t); hillsL(g, 29, 236, 50, malam ? '#26335e' : '#8fc7dc'); hillsL(g, 31, 260, 34, malam ? '#2f4632' : '#7ab86a');
  groundB(g, 268, malam ? '#33502e' : '#6da34a', malam ? '#2a4426' : '#598a3c');
  housePanggung(g, 36, 284, 128, malam);
  R(g, '#8a6a45', 182, 248, 118, 42); R(g, '#6b4a2b', 174, 234, 134, 15);
  for (let i = 0; i < 6; i++) R(g, '#6b4a2b', 186 + i * 20, 252, 3, 38);
  R(g, '#5a3a22', 220, 260, 26, 30);
  panel(g, 208, 254, 86, 15, 'paper'); G.text('KANDANG AYAM', 251, 258, { a: 'c', s: 8, c: C.dbrown });
  fenceR(g, 380, 294, 246);
  R(g, '#a8733f', 392, 268, 150, 10); R(g, '#8a6a45', 392, 278, 150, 5);
  if (p.crowd) crowdRow(X, 334, 5, 111, 0);
  hewan(g, 'sapi', 450, 298, t, 0, 1.2);
  hewan(g, 'kambing', 614, 314, t, 1, .95);
  R(g, '#3a7ab8', 330, 308, 56, 14); R(g, '#8fd0f0', 330, 308, 56, 5);
  for (let i = 0; i < 3; i++) ell(g, '#d8b45a', 316 + i * 26, 302, 12, 9);
  hewan(g, 'ayam', 366, 324, t, 0, 1); hewan(g, 'ayam', 252, 332, t, 1, .9); hewan(g, 'bebek', 352, 332, t, 1, 1);
  ell(g, '#f6e3b4', 300, 320, 10, 7); ell(g, '#f6e3b4', 316, 322, 9, 6);
  if (p.kucing !== false) hewan(g, 'kucing', 146, 330, t, 0, 1);
  X.actor(p.left || 'peternak', 168, 322, { item: 'ember' });
  X.actor(p.right || 'ibu', 545, 324, { flip: 1, item: p.item || 'rantang', pose: 'hold' });
}
// ---------- EP4: TERMINAL ----------
function terminal(X) {
  const { G, t, p } = X, g = G.w, tod = p.tod || 'siang', malam = tod === 'malam';
  skyB(g, tod, t); hillsL(g, 37, 244, 40, malam ? '#26335e' : '#9fc8dc');
  groundB(g, 292, malam ? '#3a4055' : '#9a9484', malam ? '#2c3145' : '#847d6c');
  R(g, malam ? '#2c3145' : '#5a5e6e', 0, 308, W, 52);
  for (let i = 0; i < 8; i++) R(g, '#f2e3c2', i * 84 + 10, 332, 42, 4);
  for (const px of [66, 208]) R(g, '#6b4a2b', px, 216, 7, 82);
  R(g, '#2f7ab8', 52, 196, 186, 22); R(g, '#256a9e', 52, 196, 186, 6);
  panel(g, 64, 201, 162, 13, 'gold'); G.text(p.sign || 'TERMINAL', 145, 205, { a: 'c', s: 8, c: C.gold });
  R(g, '#8a6a45', 82, 272, 112, 7); R(g, '#6b4a2b', 90, 279, 7, 20); R(g, '#6b4a2b', 178, 279, 7, 20);
  panel(g, 246, 222, 56, 64, 'paper'); G.text('JADWAL', 274, 230, { a: 'c', s: 8, c: C.dbrown }); for (let i = 0; i < 4; i++) R(g, '#8b8fa8', 254, 244 + i * 9, 40, 2);
  const tx = 382;
  R(g, '#b8323f', tx, 250, 96, 34); R(g, '#8f2630', tx, 250, 96, 6);
  for (let i = 0; i < 3; i++) { R(g, '#a8733f', tx + 8 + i * 28, 232, 24, 18); line(g, '#6b4a2b', tx + 8 + i * 28, 232, tx + 32 + i * 28, 250, 1); }
  R(g, '#c94a3a', tx + 96, 256, 54, 28); R(g, '#8fd0f5', tx + 120, 260, 22, 12);
  for (const wx of [tx + 24, tx + 116]) { ell(g, C.ink, wx, 290, 13, 13); ell(g, '#8b8fa8', wx, 290, 6, 6); }
  R(g, '#f2e3c2', tx + 18, 262, 54, 12); G.text('RANTANG', tx + 45, 265, { a: 'c', s: 8, c: C.dbrown });
  for (let i = 0; i < 3; i++) R(g, '#a8733f', 36 + (i % 2) * 30, 296 - fl(i / 2) * 22, 28, 20);
  ell(g, '#f6e3b4', 302, 298, 14, 8); ell(g, '#f6e3b4', 328, 300, 12, 7);
  if (p.hewan !== false) hewan(g, 'ayam', 252, 334, t, 0, 1);
  if (p.crowd) crowdRow(X, 320, 8, 99, 1);
  X.actor(p.left || 'sopir', 148, 324, { item: p.item || 'rantang', pose: 'hold' });
  X.actor(p.right || 'pedagang', 332, 326, { flip: 1 });
}

export const SC = { rapat, kosan, stage, warung, tenda, loket, server, gang, panci, heli, dermaga, swarm, quad, split, city, map, phone, term, chart, klas, parch, thumb, desa, kota, menara, sawah, pasar, pelabuhan, gunung, balai, panggung, dapur, sekolah, peternakan, terminal };
