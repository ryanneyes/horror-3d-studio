// Pembuka 00:00 = thumbnail hidup. Frame 0 sudah tersusun lengkap supaya bisa langsung dipakai sebagai thumbnail.
import { R, rr, ell, line, panel, C, fl, hash, pick, W, H, clamp } from './core.mjs';
import { chibi, shade } from './sprites.mjs';
import { hewan } from './scenes.mjs';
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
  // kiri: koki + bocil + rantang kecil di meja dapur mini
  half(1, '#a3263c', '#c23a4a', 160, 210);
  ell(g, '#3f7d3a', 150, 356, 210, 62); ell(g, '#4f9a4a', 150, 348, 180, 50);
  R(g, '#8a6a45', 26, 288, 190, 12); R(g, '#6b4a2b', 34, 300, 8, 30); R(g, '#6b4a2b', 196, 300, 8, 30);
  for (let i = 0; i < 4; i++) { const rx = 44 + i * 34; R(g, '#c7ccd8', rx, 278, 24, 5); R(g, '#9aa0b5', rx + 1, 273, 22, 5); R(g, '#c7ccd8', rx, 268, 24, 5); ell(g, '#f6e3b4', rx + 12, 265, 7, 3); }
  R(g, '#8b8fa8', 120, 262, 44, 26); R(g, '#6e7484', 118, 258, 48, 6);
  for (let i = 0; i < 3; i++) { const u = (t * .7 + i * .33) % 1; g.globalAlpha = .5 - u * .35; ell(g, '#ffffff', 128 + i * 12, 248 - u * 22, 6, 9); } g.globalAlpha = 1;
  put('koki', 'hold', fl(st / 2) % 4, 212, 360, 2.0, 'centong', 1 + st % 2);
  put('anak1', 'hold', fl(st / 2) % 4, 86, 366, 1.3, 'rantang', st % 2);
  hewan(g, 'ayam', 286, 332, t, 0, 1.1);
  for (let i = 0; i < 16; i++) { const x = 16 + hash(i, 3) * 290, y = 150 + hash(i, 6) * 130; R(g, hash(i, 7) > .6 ? C.gold : '#d9ffd0', x, y, 3, 2); }
  g.restore();
  // kanan: banner raksasa 1.000 janji + pengawas + warga + hewan
  half(0, '#147a5e', '#1f97a0', 486, 210);
  ell(g, '#3f7d3a', 500, 356, 190, 58); ell(g, '#4f9a4a', 500, 348, 160, 46);
  for (const px of [392, 612]) R(g, '#6b4a2b', px, 212, 8, 140);
  panel(g, 380, 146, 244, 66, 'red');
  G.text('1.000 JANJI', 502, 158, { a: 'c', s: 20, c: '#ffffff' });
  G.text('DAPUR GIZI SEHATI', 502, 184, { a: 'c', s: 11, c: C.gold });
  G.text('SATU PORSI UNTUK SEMUA', 502, 200, { a: 'c', s: 8, c: '#ffffff' });
  for (let k = 0; k < 12; k++) { const bx = 392 + k * 20, by = 140 + Math.sin(k * .9) * 4; ell(g, pick([C.red, C.gold, C.green, C.cyan], k, 97), bx, by, 5, 6); }
  put('pengawas', 'idle', fl(st / 2) % 4, 424, 358, 1.65, 'papan', 0);
  put('nenek', 'idle', fl(st / 2) % 4, 544, 360, 1.45, 'rantang', 0);
  hewan(g, 'kucing', 598, 144, t, 0, 1.15);
  hewan(g, 'sapi', 606, 340, t, 1, 1.05);
  for (let i = 0; i < 16; i++) { const x = 360 + hash(i, 3) * 260, y = (hash(i, 6) * 200 + 300 - t * 20) % 180 + 60; R(g, i % 3 ? '#7ff0e4' : C.gold, x, y, 2, 2); }
  g.restore();
  for (let y = 0; y < H; y += 2) { const x = Math.round(edge(y)); R(g, C.ink, x - 5, y, 10, 2); R(g, C.gold, x - 3, y, 6, 2); R(g, '#fff3b0', x - 3, y, 2, 2); }
  // tipografi
  const sh = (t - .5) / 1.1; G.hi(h => { h.fillStyle = 'rgba(20,10,40,.55)'; h.fillRect(0, 0, W, 46); }); big(G, 'SIMULASI 100 HARI', 320, 10, 24, '#fff2a0', C.gold, '#b86b12', { shine: sh });
  big(G, '1 PORSI', 170, 56, 42, '#ffffff', '#ffd9d2', '#7a1526', { rot: -.04, ext: 7 }); big(G, 'KECIL SAJA', 150, 114, 18, '#fff2a0', C.gold, '#8d3a12', { rot: -.04, ext: 4, ow: 3.5 });
  big(G, '1.000', 486, 56, 52, '#ffffff', '#c9ffd9', '#0b4650', { rot: .04, ext: 7 }); big(G, 'JANJI!', 490, 116, 20, '#d6fffa', C.cyan, '#0b5a62', { rot: .04, ext: 4, ow: 3.5 });
  const z = 1 + Math.max(0, Math.sin(t * 6)) * .05; G.hi(h => { h.translate(322, 176); h.scale(z, z); h.fillStyle = C.ink; const P = (r, k) => { h.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, q = i % 2 ? r * k : r; h.lineTo(Math.cos(a) * q, Math.sin(a) * q); } h.closePath(); h.fill(); }; P(50, .78); h.fillStyle = C.gold; P(45, .77); h.fillStyle = C.red; P(37, .8); h.translate(-322, -176); }); big(G, 'VS', 323, 164, 24, '#fff', '#ffe9e0', '#7a1526', { ext: 3, ow: 3 });
  tag(G, 'PORSI MENYUSUT', 128, 298, -.05, 'red'); tag(G, 'BANNER RAKSASA', 492, 300, .04, 'cyan');
  G.hi(h => { panel(h, 94, 321, 452, 33, 'gold'); }); big(G, 'MISI PORSI 100 HARI', 320, 329, 16, '#fff2a0', C.gold, '#6b3a10', { ext: 2, ow: 2 });
}
