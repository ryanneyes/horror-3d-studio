// Pembuka 00:00 = thumbnail hidup. Frame 0 sudah tersusun lengkap supaya bisa langsung dipakai sebagai thumbnail.
import { R, rr, ell, line, panel, C, fl, hash, pick, W, H, clamp } from './core.mjs';
import { chibi, shade } from './sprites.mjs';
const PS = s => `${s}px ps`;
/** Huruf arcade: outline tebal, ekstrusi 3D, isi dua warna, kilau berjalan. */
function big(G, s, x, y, sz, top, bot, side, { rot = 0, ext = 5, ow = 4, shine = -1 } = {}) {
  G.hi(h => {
    h.translate(x, y); h.rotate(rot); h.font = PS(sz); h.textBaseline = 'top'; h.textAlign = 'center'; h.lineJoin = 'round'; const w = h.measureText(s).width;
    h.strokeStyle = C.ink; h.fillStyle = C.ink; h.lineWidth = ow * 2; for (let i = ext; i >= 0; i--) h.strokeText(s, 0, i);
    h.fillStyle = side; for (let i = ext; i > 0; i--) h.fillText(s, 0, i);
    const g = h.createLinearGradient(0, 0, 0, sz); g.addColorStop(0, top); g.addColorStop(.5, top); g.addColorStop(.5, bot); g.addColorStop(1, bot);
    if (shine >= 0 && shine <= 1) { const k = h.createLinearGradient(-w / 2, 0, w / 2, sz * .6), a = clamp(shine, .03, .9); k.addColorStop(0, bot); k.addColorStop(a - .02, bot); k.addColorStop(a, '#fff'); k.addColorStop(a + .07, '#fff'); k.addColorStop(a + .09, bot); k.addColorStop(1, bot); h.fillStyle = g; h.fillText(s, 0, 0); h.globalAlpha = .75; h.fillStyle = k; h.fillText(s, 0, 0); h.globalAlpha = 1; } else { h.fillStyle = g; h.fillText(s, 0, 0); }
    h.textAlign = 'left';
  });
}
const tag = (G, s, x, y, rot, st) => G.hi(h => { h.translate(x, y); h.rotate(rot); h.font = PS(14); const w = h.measureText(s).width + 20; panel(h, -w / 2, -13, w, 27, st); h.textBaseline = 'top'; h.textAlign = 'center'; h.fillStyle = C.ink; h.fillText(s, 1, -4); h.fillStyle = '#fff'; h.fillText(s, 0, -6); h.textAlign = 'left'; });
export function thumb(X) {
  const { G, t } = X, g = G.w, st = fl(t * 6), edge = y => 338 - y * .1;
  const half = (l, a, b, cx, cy) => { g.save(); g.beginPath(); if (l) { g.moveTo(0, 0); g.lineTo(edge(0), 0); g.lineTo(edge(H), H); g.lineTo(0, H); } else { g.moveTo(edge(0), 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(edge(H), H); } g.clip(); R(g, a, 0, 0, W, H); g.fillStyle = b; for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283 + t * .12 * (l ? 1 : -1); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(q) * 600, cy + Math.sin(q) * 600); g.lineTo(cx + Math.cos(q + .22) * 600, cy + Math.sin(q + .22) * 600); g.fill(); } };
  const put = (id, pose, s, x, y, k, item = '', mouth = 0) => g.drawImage(chibi(id, pose, s, mouth, 0, item), Math.round(x - 40 * k), Math.round(y - 95 * k), 80 * k, 100 * k);
  // kiri: Bima di bukit desa, rumah papan, pohon titik sinyal
  half(1, '#a3263c', '#c23a4a', 160, 210);
  ell(g, '#3f7d3a', 150, 356, 210, 62); ell(g, '#4f9a4a', 150, 348, 180, 50);
  R(g, '#b07a45', 18, 270, 104, 52); for (let i = 1; i < 12; i++) R(g, '#96633a', 18 + i * 9, 270, 1, 52);
  for (let i = 0; i < 4; i++) R(g, i % 2 ? '#7a4a2b' : '#8a5a35', 8 + i * 6, 266 - i * 5, 124 - i * 12, 6);
  R(g, '#5a3a22', 62, 296, 18, 26); R(g, '#bfe8ff', 30, 282, 16, 14); R(g, '#bfe8ff', 94, 282, 16, 14);
  R(g, '#6b4a2b', 302, 252, 10, 84); ell(g, '#2f7d3a', 307, 220, 48, 36); ell(g, '#4f9a4a', 280, 234, 32, 24); ell(g, '#6ab84a', 334, 234, 30, 24);
  for (let i = 0; i < 14; i++) { const a = -.9 + i * .14, r = 26 + (i % 3) * 9; R(g, i % 2 ? C.gold : '#7ff0e4', 252 + Math.sin(a) * r, 196 - Math.cos(a) * r * .8, 3, 3); }
  put('bima', 'phone', fl(st / 2) % 4, 182, 360, 2.25, 'hp', 1 + st % 2);
  for (let i = 0; i < 16; i++) { const x = 16 + hash(i, 3) * 290, y = 236 + hash(i, 6) * 108; R(g, hash(i, 7) > .6 ? C.gold : '#d9ffd0', x, y, 3, 2); }
  g.restore();
  // kanan: menara miring raksasa + teknisi + warga beragam
  half(0, '#147a5e', '#1f97a0', 486, 210);
  ell(g, '#3f7d3a', 500, 356, 190, 58); ell(g, '#4f9a4a', 500, 348, 160, 46);
  const tilt = 16;
  line(g, '#8b8fa8', 466, 344, 500 - tilt, 96, 7); line(g, '#8b8fa8', 574, 344, 536 - tilt, 96, 7);
  for (let i = 0; i <= 7; i++) { const f = i / 7, y = 344 - f * 248, lx2 = 466 + f * (19 - tilt), rx2 = 574 - f * (38 + tilt); R(g, '#c7ccd8', lx2, y, rx2 - lx2, 4); if (i < 7) line(g, '#8b8fa8', lx2, y, 466 + (f + 1 / 7) * (19 - tilt), y - 35, 3); }
  line(g, '#8b8fa8', 518 - tilt, 96, 518 - tilt, 52, 6);
  ell(g, '#c7ccd8', 472, 172, 22, 10);
  if (fl(t * 1.5) % 2) ell(g, C.red, 518 - tilt, 48, 7, 7);
  for (let i = 0; i < 12; i++) { const u = i / 12; if (fl(t * 6 + i) % 3) R(g, '#ffe28a', 480 - tilt - u * 210, 82 + u * 130 + Math.sin(u * 9 - t * 6) * 4, 4, 3); }
  put('teknisi', 'idle', fl(st / 2) % 4, 598, 354, 1.55, 'koper', 0);
  for (let i = 0; i < 16; i++) { const x = 360 + hash(i, 3) * 260, y = (hash(i, 6) * 200 + 300 - t * 20) % 180 + 60; R(g, i % 3 ? '#7ff0e4' : C.gold, x, y, 2, 2); }
  g.restore();
  for (let y = 0; y < H; y += 2) { const x = Math.round(edge(y)); R(g, C.ink, x - 5, y, 10, 2); R(g, C.gold, x - 3, y, 6, 2); R(g, '#fff3b0', x - 3, y, 2, 2); }
  // tipografi
  const sh = (t - .5) / 1.1; G.hi(h => { h.fillStyle = 'rgba(20,10,40,.55)'; h.fillRect(0, 0, W, 46); }); big(G, 'SIMULASI 365 HARI', 320, 9, 27, '#fff2a0', C.gold, '#b86b12', { shine: sh });
  big(G, '1 BAR', 150, 56, 54, '#ffffff', '#ffd9d2', '#7a1526', { rot: -.04, ext: 7 }); big(G, 'SINYAL SAJA', 152, 120, 18, '#fff2a0', C.gold, '#8d3a12', { rot: -.04, ext: 4, ow: 3.5 });
  big(G, '17.000', 482, 58, 40, '#ffffff', '#c9ffd9', '#0b4650', { rot: .04, ext: 7 }); big(G, 'PULAU', 490, 114, 18, '#d6fffa', C.cyan, '#0b5a62', { rot: .04, ext: 4, ow: 3.5 });
  const z = 1 + Math.max(0, Math.sin(t * 6)) * .05; G.hi(h => { h.translate(322, 176); h.scale(z, z); h.fillStyle = C.ink; const P = (r, k) => { h.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, q = i % 2 ? r * k : r; h.lineTo(Math.cos(a) * q, Math.sin(a) * q); } h.closePath(); h.fill(); }; P(50, .78); h.fillStyle = C.gold; P(45, .77); h.fillStyle = C.red; P(37, .8); h.translate(-322, -176); }); big(G, 'VS', 323, 164, 24, '#fff', '#ffe9e0', '#7a1526', { ext: 3, ow: 3 });
  tag(G, 'DI BUKIT, 1 BAR', 128, 298, -.05, 'red'); tag(G, 'MENARA MIRING', 486, 300, .04, 'cyan');
  G.hi(h => { panel(h, 94, 321, 452, 33, 'gold'); }); big(G, 'MISI SINYAL 365 HARI', 320, 329, 16, '#fff2a0', C.gold, '#6b3a10', { ext: 2, ow: 2 });
}
