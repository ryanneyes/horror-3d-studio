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
  // kiri: lautan pejabat
  half(1, '#a3263c', '#c23a4a', 160, 210); for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) { const id = 'p' + (i * 5 + r * 3) % 14, q = hash(i, r); put(id, q > .5 ? 'talk' : 'idle', fl(st / 2 + q * 5) % 4, -4 + i * 32 + (r % 2) * 16, 214 + r * 24, 1, '', q > .4 && (st + i) % 3 ? 1 : 0); }
  for (const [id, x, y] of [['p4', 40, 356], ['konsultan', 262, 356], ['hendro', 152, 366]]) put(id, id === 'hendro' ? 'talk' : 'idle', fl(st / 2) % 4, x, y, 2, id === 'p4' ? 'map' : '', id === 'hendro' ? 1 + st % 2 : 0);
  for (let i = 0; i < 10; i++) { const u = (hash(i, 7) + t * .25) % 1, x = hash(i, 4) * 300, y = 120 + u * 190; R(g, C.ink, x - 1, y - 1, 13, 10); R(g, i % 2 ? '#fff' : C.red, x, y, 11, 8); R(g, i % 2 ? C.lgrey : C.dred, x + 2, y + 3, 7, 1); } g.restore();
  // kanan: Raka sendirian
  half(0, '#147a86', '#1f97a0', 486, 210); for (let i = 0; i < 26; i++) { const x = 344 + hash(i, 3) * 290, y = (hash(i, 6) * 260 + 330 - t * 26) % 260 + 60; R(g, i % 3 ? '#7ff0e4' : C.gold, x, y, 2, 2); }
  put('raka', 'idle', fl(st / 2) % 4, 486, 397, 3); R(g, C.ink, 280, 300, 364, 62); R(g, '#c98d4a', 280, 302, 364, 58); R(g, '#efba7c', 280, 302, 364, 5);
  rr(g, C.ink, 420, 258, 132, 48, 5); rr(g, '#8d93ad', 422, 260, 128, 44, 4); R(g, '#c9cfe6', 424, 260, 124, 3); ell(g, C.cyan, 486, 275, 9, 9); ell(g, '#eaffff', 486, 275, 6, 6); R(g, C.ink, 404, 300, 164, 8); R(g, '#b9bfdc', 406, 301, 160, 4);
  R(g, C.ink, 580, 268, 28, 36); R(g, '#fff', 582, 270, 24, 32); R(g, C.red, 582, 278, 24, 9); for (let k = 0; k < 3; k++) R(g, 'rgba(255,255,255,.75)', 587 + k * 6 + Math.sin(t * 3 + k) * 2, 256 - (st + k * 3) % 8, 2, 8); g.restore();
  for (let y = 0; y < H; y += 2) { const x = Math.round(edge(y)); R(g, C.ink, x - 5, y, 10, 2); R(g, C.gold, x - 3, y, 6, 2); R(g, '#fff3b0', x - 3, y, 2, 2); }
  // tipografi
  const sh = (t - .5) / 1.1; G.hi(h => { h.fillStyle = 'rgba(20,10,40,.55)'; h.fillRect(0, 0, W, 46); }); big(G, 'SIMULASI 365 HARI', 320, 9, 27, '#fff2a0', C.gold, '#b86b12', { shine: sh });
  big(G, '100', 150, 56, 54, '#ffffff', '#ffd9d2', '#7a1526', { rot: -.04, ext: 7 }); big(G, 'PEJABAT RAPAT', 152, 120, 18, '#fff2a0', C.gold, '#8d3a12', { rot: -.04, ext: 4, ow: 3.5 });
  big(G, '1', 492, 54, 54, '#ffffff', '#c9fff8', '#0b4650', { rot: .04, ext: 7 }); big(G, 'ANAK MAGANG', 490, 114, 18, '#d6fffa', C.cyan, '#0b5a62', { rot: .04, ext: 4, ow: 3.5 });
  const z = 1 + Math.max(0, Math.sin(t * 6)) * .05; G.hi(h => { h.translate(322, 176); h.scale(z, z); h.fillStyle = C.ink; const P = (r, k) => { h.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, q = i % 2 ? r * k : r; h.lineTo(Math.cos(a) * q, Math.sin(a) * q); } h.closePath(); h.fill(); }; P(50, .78); h.fillStyle = C.gold; P(45, .77); h.fillStyle = C.red; P(37, .8); h.translate(-322, -176); }); big(G, 'VS', 323, 164, 24, '#fff', '#ffe9e0', '#7a1526', { ext: 3, ow: 3 });
  tag(G, 'Rp 100 MILIAR', 128, 298, -.05, 'red'); tag(G, 'Rp 500 RIBU', 500, 302, .04, 'cyan');
  G.hi(h => { panel(h, 114, 321, 412, 33, 'gold'); }); big(G, 'BIKIN 1 APLIKASI NEGARA', 320, 329, 16, '#fff2a0', C.gold, '#6b3a10', { ext: 2, ow: 2 });
}
