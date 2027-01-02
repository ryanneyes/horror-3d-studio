// node engine/render.mjs --chapter 1 [--from 0 --to 300] --out renders/tmp/ch01.mp4   |   --still <ch> <detik> out.png
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { once } from 'node:events';
import { Stage, ROOT, R, rr, ell, panel, C, W, H, S, FPS, fl, clamp, seg, smooth, back, hash, lerp, tw, wrap, rp, rb, cv } from './core.mjs';
import { chibi, CAST, FX, FY } from './sprites.mjs';
import { SC } from './scenes.mjs';
const load = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `ch${String(n).padStart(2, '0')}_timings.json`)));
const ALL = [1, 2, 3, 4, 5, 6, 7, 8].map(load), SERIES = ALL.flatMap(c => c.scenes.map(s => s.hud));
const G = new Stage();
class Ctx {
  constructor(o) { Object.assign(this, o); this.G = G; }
  with(p) { const c = new Ctx(this); c.p = p; c.sub = true; return c; }
  since(i) { return this.L[i] ? this.t - this.L[i].t : -99; }
  plate(s, x, y, st = 'dark') { const w = tw(s, 8, 'ps') + 12; x = Math.round(x); y = Math.round(y); G.hi(h => panel(h, x - w / 2, y - 9, w, 17, st)); G.text(s, x + 1, y - 4, { a: 'c', s: 8, c: st === 'paper' ? C.dbrown : C.white }); }
  bubble(s, x, y) { if (this.sub && (x + G.o.x < 20 || (G.o.clip && (x + G.o.x < G.o.clip[0] || x + G.o.x > G.o.clip[0] + G.o.clip[2])))) return; const L = wrap(s, 13, 'px', 150), w = Math.max(...L.map(q => tw(q, 13, 'px'))) + 16, h0 = L.length * 14 + 9; x = Math.round(x); y = Math.round(y); const u = clamp(this.since(this.cur) * 7); G.hi(h => { h.translate(x, y); h.scale(u, u); h.translate(-x, -y); const X = clamp(x - w / 2, 8 - G.o.x, 632 - w); rr(h, C.ink, X - 2, y - h0 - 10, w + 4, h0 + 4, 6); R(h, C.ink, x - 6, y - 7, 12, 5); R(h, C.ink, x - 3, y - 3, 6, 5); rr(h, '#fff', X, y - h0 - 8, w, h0, 5); R(h, '#fff', x - 4, y - 9, 8, 5); R(h, '#fff', x - 1, y - 5, 3, 5); h.font = '13px px'; h.textBaseline = 'top'; h.fillStyle = C.ink; L.forEach((q, i) => h.fillText(q, Math.round(X + (w - tw(q, 13, 'px')) / 2), y - h0 - 4 + i * 14)); }); }
  crowd(id, x, y, k = 0, pose = 'idle', item = '', talk = false, sc = 1, v = null) { const s = fl(this.t * 6) + fl(hash(k, x | 0) * 20), hop = pose === 'cheer' && s % 4 < 2 ? 4 : pose === 'panic' ? (s % 2 ? 2 : 0) : 0, dw = 80 * sc, dh = 100 * sc; G.w.drawImage(chibi(id, pose, ['talk', 'panic', 'angry', 'cheer', 'type'].includes(pose) ? s : fl(s / 3) % 4, talk && s % 3 ? 1 + s % 2 : 0, s % 27 === 0 ? 1 : 0, item, v), Math.round(x) - dw / 2, Math.round(y) - dh * .95 - hop * sc, dw, dh); }
  actor(id, x, y, o = {}) {
    const st = o.stp ?? fl(this.t * 12), me = this.on && this.spk === id, b = this.on && this.L[this.cur]?.b, nar = this.on && b && b[0] === id && this.L[this.cur].sp === 'n' && this.since(this.cur) > this.L[this.cur].d * .35; const pose = me && ['idle', 'hold', undefined].includes(o.pose) && !o.item ? 'talk' : o.pose || 'idle';
    const s = ['type', 'panic', 'cheer', 'angry', 'walk'].includes(pose) ? fl(st / (pose === 'type' ? 2 : 3)) : pose === 'talk' ? fl(st / 5) : fl(st / 7) % 4, hop = pose === 'cheer' && s % 4 < 2 ? 5 : me && st % 6 < 2 ? 1 : 0, mouth = me ? [1, 2, 0, 2, 1][fl(st / 1.5) % 5] : nar ? [1, 0][fl(st / 3) % 2] : 0, spr = chibi(id, pose, s, mouth, (st + x) % 41 < 2 ? 1 : 0, o.item || '', o.v || null), g = G.w, sc = o.s || 1, dw = 80 * sc, dh = 100 * sc; x = Math.round(x); y = Math.round(y);
    if (o.shadow !== 0) { g.globalAlpha = .25; ell(g, '#000', x, y - 1, 20 * sc, 4 * sc); g.globalAlpha = 1; } if (o.flip) { g.save(); g.translate(x * 2, 0); g.scale(-1, 1); g.drawImage(spr, x - dw / 2, y - dh * .95 - hop * sc, dw, dh); g.restore(); } else g.drawImage(spr, x - dw / 2, y - dh * .95 - hop * sc, dw, dh);
    if ((me || nar) && b && b[0] === id && !o.nob) this.bubble(b[1], x + (o.flip ? -8 : 8), y - 88); else if (!this.sub && !o.nob && CAST[id].n && this.t < 3.2 && this.t > .4) this.plate(CAST[id].n.replace(/ .*(HENDRO|ABADI)/, m => m.includes('HENDRO') ? ' HENDRO' : ''), x, y - 94, id.startsWith('raka') ? 'cyan' : id === 'pejabat' ? 'red' : 'dark');
  }
}
function hud(h0, h1, u) {
  const v = k => lerp(h0[k], h1[k], u), day = Math.round(v('day')), T = (s, x, y, o) => G.text(s, x, y, o); G.hi(h => { panel(h, 6, 6, 176, 53, 'dark'); R(h, '#141a3a', 100, 12, 76, 8); R(h, C.gold, 101, 13, 74 * day / 100, 6); R(h, '#fff0a8', 101, 13, 74 * day / 100, 2); R(h, C.dred, 62, 24, 64, 8); R(h, C.orange, 128, 24, 50, 8); });
  T('HARI ' + String(day).padStart(3, '0') + '/100', 12, 12, { f: 'ps', s: 6.6666, c: C.gold }); T('PORSI', 94, 24, { f: 'skb', s: 8, a: 'c' }); T('DANA', 153, 24, { f: 'skb', s: 8, a: 'c', c: C.ink });
  [['PORSI', Math.round(v('a')) + 'g', 'Rp' + Math.round(v('r')) + 'M'], ['STOK', Math.round(v('bb')) + 'kg', Math.round(v('br')) + ' org'], ['SISA HR', Math.round(v('pb')), Math.round(v('pr')) + '%']].forEach(([l, p, q], i) => { const y = 33 + i * 8; T(l, 12, y, { f: 'skb', s: 8, c: C.lgrey }); T(p, 94, y, { f: 'skb', s: 8, a: 'c', c: '#ffc2b8' }); T(q, 153, y, { f: 'skb', s: 8, a: 'c', c: '#ffe3b8' }); });
}
function subtitle(X) {
  const l = X.L[X.cur]; if (!l) return; const a = X.t - l.t; if (a > l.d + .3) return; const s = l.subs.find(q => a >= q[1] - .02 && a < q[2]) || (a < l.d ? null : l.subs.at(-1)); if (!s) return; const col = { n: '#ffffff', a: '#ffd27a', b: '#ffb8d2', c: '#9fe8a8', d: '#ffe28a', e: '#c9a8ff', f: '#8fd0f0', g: '#ffb14a', h: '#f2c9e0', i: '#ff9a9a' }[l.sp] || '#ffffff', w = tw(s[0], 16, 'pj'), x = Math.round(320 - w / 2);
  G.hi(h => { h.fillStyle = 'rgba(14,10,34,.72)'; h.beginPath(); h.roundRect(x - 12, 317, w + 24, 27, 7); h.fill(); h.font = '16px pj'; h.textBaseline = 'alphabetic'; h.lineJoin = 'round'; h.strokeStyle = C.ink; h.lineWidth = 3; h.strokeText(s[0], x, 336); h.fillStyle = col; h.fillText(s[0], x, 336); });
  if (l.sp !== 'n') { const n = ({ koki: 'PAK ROSO', guru: 'BU LASTRI', ibu: 'BU WATI', pedagang: 'BANG UCUP', peternak: 'PAK JAGO', sopir: 'SOPIR DEDI', anak1: 'BOCIL BAIM', anak2: 'SISWI', nenek: 'NEK SANI', pengawas: 'BU AWASI', bima: 'BIMA', warga1: 'WARGA', ojol: 'OJOL' }[X.spk] || 'SUARA'), q = tw(n, 8, 'skb') + 12; G.hi(h => { rr(h, C.ink, x - 13, 306, q + 2, 13, 3); rr(h, l.sp === 'O' ? C.orange : C.pink, x - 12, 307, q, 11, 3); }); G.text(n, x - 6, 308, { f: 'skb', s: 8, c: C.ink }); }
}
const ICON = { book: h => { R(h, C.dred, -11, -10, 22, 20); R(h, C.red, -11, -10, 19, 18); R(h, C.gold, -6, -5, 9, 3); R(h, '#fff', -9, 8, 19, 2); }, server: h => { for (let i = 0; i < 3; i++) { R(h, C.lgrey, -12, -11 + i * 8, 24, 7); R(h, C.green, -9, -9 + i * 8, 4, 3); } }, film: h => { R(h, C.ink, -12, -9, 24, 18); for (let i = 0; i < 4; i++) { R(h, '#fff', -10 + i * 6, -8, 3, 3); R(h, '#fff', -10 + i * 6, 5, 3, 3); } R(h, C.cyan, -9, -3, 18, 6); }, coin: h => { ell(h, C.dgold, 0, 0, 12, 12); ell(h, C.gold, 0, 0, 10, 10); R(h, C.dgold, -2, -6, 4, 12); } };
function popup(X) {
  const p = X.sc.pop; if (!p) return; const a = X.since(p.line) - .25, D = 3.4; if (a < 0 || a > D) return; const y = 250 + (1 - back(seg(a, 0, .4))) * 130 + smooth(seg(a, D - .3, D)) * 130, w = Math.max(tw(p.title, 12, 'ps'), tw(p.sub, 8, 'ps')) + 66, x = 320 - w / 2;
  G.hi(h => { h.save(); h.translate(320, y + 24); for (let i = 0; i < 12; i++) { h.rotate(Math.PI / 6); h.fillStyle = i % 2 ? 'rgba(255,220,90,.22)' : 'rgba(255,255,255,.12)'; h.beginPath(); h.moveTo(0, 0); h.lineTo(-22, -w * .55); h.lineTo(22, -w * .55); h.fill(); } h.restore(); panel(h, x, y, w, 48, 'gold'); rr(h, C.ink, x + 8, y + 7, 34, 34, 3); rr(h, '#6b4a22', x + 9, y + 8, 32, 32, 3); h.save(); h.translate(x + 25, y + 24 + Math.round(Math.sin(X.t * 5) * 1.5)); ICON[p.icon](h); h.restore(); });
  G.text(p.title, x + 50, y + 11, { s: 12, c: C.gold }); G.text(p.sub, x + 50, y + 30, { s: 8 });
}
function title(X, ch) {
  const D = 2.6, first = ch.id === 1; if (X.si !== (first ? 2 : 0)) return; const a = X.t - .25; if (a < 0 || a > D + (first ? 1.2 : 0)) return; const E = D + (first ? 1.2 : 0), u = back(seg(a, 0, .4)) - smooth(seg(a, E - .3, E)), y = first ? 86 : 74;
  G.hi(h => { h.globalAlpha = clamp(u) * .85; R(h, C.ink, 0, y - 8, W, first ? 98 : 74); h.globalAlpha = 1; }); const dx = (1 - u) * 500;
  if (first) { G.text('SIMULASI 100 HARI', 320 - dx, y + 4, { a: 'c', s: 24, c: C.gold, o: C.ink, ow: 3 }); G.text('1 PORSI GRATIS vs 1.000 JANJI', 320 + dx, y + 38, { a: 'c', s: 14, o: C.ink, ow: 3 }); G.text('CHAPTER 1: ' + ch.name, 320 - dx, y + 66, { a: 'c', s: 10, c: C.cyan, o: C.ink, ow: 3 }); }
  else { G.text(`CHAPTER ${ch.id}  -  HARI ${ch.days ? ch.days[0] + '-' + ch.days[1] : ''}`, 320 - dx, y + 4, { a: 'c', s: 10, c: C.cyan, o: C.ink, ow: 3 }); G.text(ch.name, 320 + dx, y + 24, { a: 'c', s: 24, c: C.gold, o: C.ink, ow: 3 }); }
}
function wipe(X, last) {   // pixel mosaic wipe berwarna (tidak pernah hitam)
  const n = 8, f = X.lf, r = X.nf - f; let k = 0; if (f < n && !(X.si === 0 && X.ch.id === 1)) k = 1 - f / n; else if (r <= 5 && !last) k = 1 - r / 6; if (k <= 0) return; const cs = ['#ffc93c', '#e5484d', '#3ad6d0', '#7b5bd6'], c = cs[(X.ch.id + X.si + (f < n ? 0 : 1)) % 4]; G.hi(h => { for (let y = 0; y < 9; y++) for (let x = 0; x < 16; x++) if (hash(x, y, X.si) * .7 + x / 16 * .3 < k) { R(h, c, x * 40, y * 40, 40, 40); R(h, 'rgba(255,255,255,.18)', x * 40, y * 40, 40, 4); } });
}
export function frame(ch, f) {
  let si = ch.scenes.findIndex(s => f < s.end); if (si < 0) si = ch.scenes.length - 1; const sc = ch.scenes[si], lf = f - sc.start, t = lf / FPS, L = sc.lines; let cur = -1; L.forEach((l, i) => { if (t >= l.t) cur = i; }); const l = L[cur], on = !!l && t < l.t + l.d, d = (sc.end - sc.start) / FPS;
  const prev = si ? ch.scenes[si - 1].hud : ch.id > 1 ? ALL[ch.id - 2].scenes.at(-1).hud : sc.hud, court = sc.type === 'stage' && ['audit', 'ppt', 'saksi', 'raka', 'menang'].includes(sc.props.screen);
  const spk = !l ? null : l.b ? l.b[0] : ({ a: 'koki', b: 'guru', c: 'ibu', d: 'pedagang', e: 'peternak', f: 'sopir', g: 'anak1', h: 'nenek', i: 'pengawas' })[l.sp] || null;
  const X = new Ctx({ ch, sc, si, p: sc.props, t, lf, nf: sc.end - sc.start, d, L, cur, on, spk, f, day: sc.hud.day, series: SERIES });
  G.begin(); G.w.setTransform(1, 0, 0, 1, 0, 0); G.w.globalAlpha = 1; SC[sc.type](X);
  if (sc.props.disc && t > 4.6 && t < 11) { G.text('Simulasi fiktif & satir. Semua tokoh, instansi, dan peristiwa adalah karangan.', 632, 296, { f: 'pj', s: 8, a: 'r', o: C.ink, ow: 1.5 }); }
  if (sc.type === 'thumb') { wipe(X, false); return G.end(); }
  hud(prev, sc.hud, smooth(clamp(t / Math.max(1, d - 1.2)))); title(X, ch); popup(X); subtitle(X); wipe(X, si === ch.scenes.length - 1 && ch.id === 8); return G.end();
}
export const chapters = ALL;
const A = process.argv, arg = (k, d) => A.includes(k) ? A[A.indexOf(k) + 1] : d;
if (A.includes('--still')) { const i = A.indexOf('--still'), ch = ALL[A[i + 1] - 1]; fs.writeFileSync(A[i + 3], frame(ch, Math.round(A[i + 2] * FPS)).toBuffer('image/png')); }
else if (A.includes('--chapter')) {
  const ch = ALL[arg('--chapter') - 1], a = +arg('--from', 0), b = Math.min(ch.frames, +arg('--to', ch.frames)), out = arg('--out'), pre = process.env.X264_PRESET || 'veryfast', th = process.env.X264_THREADS || '2';
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W * S}x${H * S}`, '-r', String(FPS), '-i', '-', '-an', '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=neighbor,format=yuv420p', '-c:v', 'libx264', '-preset', pre, '-crf', process.env.CRF || '19', '-threads', th, '-g', '60', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '15360', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = once(ff, 'close'); ff.stdin.on('error', () => { }); const t0 = Date.now();
  for (let f = a; f < b; f++) { const buf = Buffer.from(frame(ch, f).data()); if (!ff.stdin.write(buf)) await Promise.race([once(ff.stdin, 'drain'), done]); if (ff.exitCode !== null) break; if ((f - a) % 300 === 299) console.log(`ch${ch.id} ${f + 1 - a}/${b - a} ${((f + 1 - a) / (Date.now() - t0) * 1000).toFixed(1)} fps`); }
  ff.stdin.end(); const [code] = await done; if (code) process.exit(code); console.log(`ch${ch.id} selesai ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
