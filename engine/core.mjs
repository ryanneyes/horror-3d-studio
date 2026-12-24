// Inti engine: dua lapis (dunia 640x360 + teks/UI 1080p), RNG hash, helper piksel. Semua murni dari waktu -> deterministik.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const W = 640, H = 360, S = 3, FPS = 30;
const F = (f, n) => GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts', f), n);
F('PressStart2P.ttf', 'ps'); F('Silkscreen.ttf', 'sk'); F('Silkscreen-Bold.ttf', 'skb'); F('PixelifySans-SemiBold.ttf', 'px'); F('VT323.ttf', 'vt'); F('PlusJakartaSans-ExtraBold.ttf', 'pj');
export const cv = (w, h) => { const c = createCanvas(w, h), x = c.getContext('2d'); x.imageSmoothingEnabled = false; return x; };
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, fl = Math.floor;
export const seg = (t, a, b) => clamp((t - a) / (b - a)), smooth = t => t * t * (3 - 2 * t);
export const back = t => t >= 1 ? 1 : t <= 0 ? 0 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
export const hash = (a, b = 0, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const pick = (arr, ...h) => arr[fl(hash(...h) * arr.length)];
export const C = { ink: '#1c1530', white: '#ffffff', red: '#e5484d', dred: '#a62c3c', gold: '#ffc93c', dgold: '#c78a1b', cyan: '#3ad6d0', teal: '#1b8f96', green: '#4fc95a', dgreen: '#2b8a47', navy: '#26305e', paper: '#f6e3b4', paper2: '#e2c384', brown: '#7a4a2b', dbrown: '#4e2d1f', pink: '#ff8fb3', orange: '#ff9540', sky: '#7fd4f5', grey: '#8b8fa8', lgrey: '#cfd3e3', purple: '#7b5bd6' };
const memo = new Map(); export const cache = (k, f) => { let v = memo.get(k); if (!v) memo.set(k, v = f()); return v; };
export const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export function ell(g, c, cx, cy, rx, ry) { g.fillStyle = c; for (let y = -Math.ceil(ry); y < ry; y++) { const k = 1 - ((y + .5) / ry) ** 2; if (k <= 0) continue; const w = Math.round(rx * Math.sqrt(k)); g.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2, 1); } }
export function rr(g, c, x, y, w, h, r) { g.fillStyle = c; x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); for (let i = 0; i < r; i++) { const n = Math.round(r - Math.sqrt(r * r - (r - i - .5) ** 2)); g.fillRect(x + n, y + i, w - 2 * n, 1); g.fillRect(x + n, y + h - 1 - i, w - 2 * n, 1); } g.fillRect(x, y + r, w, h - 2 * r); }
export function line(g, c, x0, y0, x1, y1, th = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); g.fillStyle = c; for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), th, th); }
/** Panel nineslice prosedural: sudut tetap, tepi melar. */
export function panel(g, x, y, w, h, st = 'dark') {
  const P = { dark: [C.ink, '#6f79c9', '#3b4386', '#232a58'], paper: [C.dbrown, '#c98d4a', '#8d5a2f', C.paper], gold: [C.ink, '#fff0a8', C.dgold, '#4a2f1a'], light: [C.ink, '#ffffff', '#b9bfdc', '#eef0fb'], red: [C.ink, '#ffb0a8', '#8d2033', '#c43a47'], cyan: [C.ink, '#c4fff8', '#14737c', '#1f9aa0'], black: [C.ink, '#59617f', '#2a2e47', '#0e1220'] }[st];
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  R(g, 'rgba(10,8,30,.35)', x + 3, y + 4, w, h); rr(g, P[0], x, y, w, h, 3); rr(g, P[2], x + 1, y + 1, w - 2, h - 2, 2); R(g, P[1], x + 2, y + 1, w - 5, 2); R(g, P[1], x + 1, y + 2, 2, h - 5); R(g, P[3], x + 3, y + 3, w - 6, h - 6);
}
export class Stage {   // konteks frame
  constructor() { this.w = cv(W, H); this.out = cv(W * S, H * S); this.st = [{ x: 0, y: 0, clip: null }]; this.q = []; }
  begin() { this.q = []; this.st.length = 1; }
  get o() { return this.st.at(-1); }
  push(dx, dy, clip) { const o = this.o; dx = Math.round(dx); dy = Math.round(dy); this.w.save(); let c = o.clip; if (clip) { c = [clip[0] + o.x, clip[1] + o.y, clip[2], clip[3]]; this.w.beginPath(); this.w.rect(...clip); this.w.clip(); } this.w.translate(dx, dy); this.st.push({ x: o.x + dx, y: o.y + dy, clip: c }); }
  pop() { this.st.pop(); this.w.restore(); }
  hi(fn) { const o = this.o; this.q.push([o.x, o.y, o.clip, fn]); }
  text(s, x, y, { s: sz = 8, c = C.white, f = 'ps', a = 'l', o = null, ow = 2, al = 1 } = {}) {
    this.hi(h => { h.font = `${sz}px ${f}`; h.textBaseline = 'top'; let X = x; if (a !== 'l') { const w = h.measureText(s).width; X = a === 'c' ? x - w / 2 : x - w; } X = Math.round(X); h.globalAlpha = al; if (o) { h.strokeStyle = o; h.lineWidth = ow * 2; h.lineJoin = 'round'; h.strokeText(s, X, y); } h.fillStyle = c; h.fillText(s, X, y); h.globalAlpha = 1; });
  }
  end() {
    const h = this.out; h.setTransform(1, 0, 0, 1, 0, 0); h.imageSmoothingEnabled = false; h.drawImage(this.w.canvas, 0, 0, W * S, H * S);
    for (const [x, y, clip, fn] of this.q) { h.save(); h.setTransform(S, 0, 0, S, 0, 0); if (clip) { h.beginPath(); h.rect(...clip); h.clip(); } h.translate(x, y); fn(h); h.restore(); }
    return this.out.canvas;
  }
}
const mctx = cv(8, 8); export const tw = (s, sz, f) => { mctx.font = `${sz}px ${f}`; return mctx.measureText(s).width; };
export function wrap(s, sz, f, mw) { const o = []; let l = ''; for (const w of s.split(' ')) { const n = l ? l + ' ' + w : w; if (l && tw(n, sz, f) > mw) { o.push(l); l = w; } else l = n; } o.push(l); return o; }
export const rp = n => n >= 1000 ? `${(n / 1000).toFixed(n >= 1e5 || n % 1000 === 0 ? 0 : 1).replace('.', ',')} M` : n > 0 ? `${Math.round(n)} JT` : 'Rp 0';
export const rb = n => n === 3.5 ? '3.500' : `${Math.round(n)} RB`;
