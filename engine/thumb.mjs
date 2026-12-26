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
  // kiri: Abang Cilok & gerobaknya
  half(1, '#a3263c', '#c23a4a', 160, 210);
  for (let i = 0; i < 18; i++) { const x = 20 + hash(i, 3) * 280, y = 170 + hash(i, 6) * 120; ell(g, '#f6e3b4', x, y, 4, 4); }
  put('cilok', 'idle', fl(st / 2) % 4, 148, 397, 3, 'cilok', 1 + st % 2);
  R(g, C.ink, 10, 300, 300, 62); R(g, '#c98d4a', 10, 302, 300, 58); R(g, '#efba7c', 10, 302, 300, 5);
  rr(g, '#8b8fa8', 210, 282, 84, 20, 4); R(g, '#c7ccd8', 210, 282, 84, 6);
  for (let i = 0; i < 4; i++) { const u = (t * .7 + i * .2) % 1; g.globalAlpha = 1 - u; R(g, '#e8fbff', 226 + i * 18, 276 - u * 16, 3, 8); g.globalAlpha = 1; }
  ell(g, '#f6e3b4', 66, 322, 8, 8); ell(g, '#eec27f', 90, 322, 8, 8); ell(g, '#e8b06a', 114, 322, 8, 8); ell(g, '#f6e3b4', 138, 322, 8, 8);
  g.restore();
  // kanan: gunungan karung tapioka + motivator
  half(0, '#147a5e', '#1f97a0', 486, 210);
  const sack = (x, y, w2, h2) => { rr(g, C.ink, x - 1, y - 1, w2 + 2, h2 + 2, 4); rr(g, '#c9b48a', x, y, w2, h2, 4); R(g, '#a8905e', x + 4, y + 3, w2 - 8, 4); R(g, '#fff6e0', x + 6, y + h2 - 12, w2 - 12, 7); };
  sack(392, 252, 74, 30); sack(468, 252, 74, 30); sack(430, 222, 80, 32); sack(512, 222, 76, 32); sack(466, 192, 84, 32);
  for (let i = 0; i < 6; i++) { ell(g, '#e5484d', 596 + (i % 3) * 12, 168 + fl(i / 3) * 14, 5, 7); R(g, '#2b8a47', 595 + (i % 3) * 12, 160 + fl(i / 3) * 14, 4, 3); }
  put('motivator', 'cheer', fl(st / 2) % 4, 578, 362, 2, 'cilok', 1);
  for (let i = 0; i < 16; i++) { const x = 360 + hash(i, 3) * 260, y = (hash(i, 6) * 200 + 300 - t * 20) % 180 + 60; R(g, i % 3 ? '#7ff0e4' : C.gold, x, y, 2, 2); }
  g.restore();
  for (let y = 0; y < H; y += 2) { const x = Math.round(edge(y)); R(g, C.ink, x - 5, y, 10, 2); R(g, C.gold, x - 3, y, 6, 2); R(g, '#fff3b0', x - 3, y, 2, 2); }
  // tipografi
  const sh = (t - .5) / 1.1; G.hi(h => { h.fillStyle = 'rgba(20,10,40,.55)'; h.fillRect(0, 0, W, 46); }); big(G, 'SIMULASI 100 HARI', 320, 9, 27, '#fff2a0', C.gold, '#b86b12', { shine: sh });
  big(G, 'Rp5RB', 150, 56, 54, '#ffffff', '#ffd9d2', '#7a1526', { rot: -.04, ext: 7 }); big(G, 'CILOK SEPORSI', 152, 120, 18, '#fff2a0', C.gold, '#8d3a12', { rot: -.04, ext: 4, ow: 3.5 });
  big(G, 'Rp575RB', 482, 58, 40, '#ffffff', '#c9ffd9', '#0b4650', { rot: .04, ext: 7 }); big(G, 'KARUNG 25 KG', 490, 114, 18, '#d6fffa', C.cyan, '#0b5a62', { rot: .04, ext: 4, ow: 3.5 });
  const z = 1 + Math.max(0, Math.sin(t * 6)) * .05; G.hi(h => { h.translate(322, 176); h.scale(z, z); h.fillStyle = C.ink; const P = (r, k) => { h.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, q = i % 2 ? r * k : r; h.lineTo(Math.cos(a) * q, Math.sin(a) * q); } h.closePath(); h.fill(); }; P(50, .78); h.fillStyle = C.gold; P(45, .77); h.fillStyle = C.red; P(37, .8); h.translate(-322, -176); }); big(G, 'VS', 323, 164, 24, '#fff', '#ffe9e0', '#7a1526', { ext: 3, ow: 3 });
  tag(G, 'CILOK Rp5.000', 128, 298, -.05, 'red'); tag(G, 'TAPIOKA +219%', 450, 300, .04, 'cyan');
  G.hi(h => { panel(h, 94, 321, 452, 33, 'gold'); }); big(G, 'KRISIS PERACIAN NASIONAL', 320, 329, 16, '#fff2a0', C.gold, '#6b3a10', { ext: 2, ow: 2 });
}
