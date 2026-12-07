/**
 * src/main.js — arsip malam / KAMAR 07
 * ---------------------------------------------------------------------------
 * ARSITEKTUR DETERMINISTIK HYPERFRAMES
 *
 *  • SATU canvas `#stage-3d`, SATU THREE.PerspectiveCamera, dari t=0 sampai akhir.
 *  • TIDAK ADA requestAnimationFrame. TIDAK ADA Math.random().
 *  • Seluruh keadaan visual adalah fungsi murni dari `t` (detik):
 *        applyTime(t) -> kamera, lampu, fog, partikel, HUD, subtitle, grain
 *    dipanggil oleh (a) GSAP master timeline `onUpdate`, (b) listener `hf-seek`,
 *    (c) satu render awal untuk frame 0.
 *  • Semua easing memakai kurva resmi GSAP (gsap.parseEase) supaya tidak ada
 *    easing "karangan sendiri" dan hasilnya identik di setiap frame ke berapa pun.
 *  • Kelipatan acak memakai PRNG mulberry32 ber-seed tetap.
 */

import * as THREE from 'three';
import {
  BRAND, VIDEO, PALETTE, LAYOUT, SUBTITLE, MOTION, GRADE, SCENES, AUDIO,
} from './config/horrorConfig.js';
import TIMELINE from './data/timeline.js';

/* ==========================================================================
   0. UTILITAS DETERMINISTIK
   ========================================================================== */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a));

/** PRNG deterministik (mulberry32) — satu-satunya sumber "acak". */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const easeCache = new Map();
/** Easing GSAP numerik: p -> [0..1]. */
function ease(name, p) {
  if (!easeCache.has(name)) easeCache.set(name, window.gsap.parseEase(name));
  return easeCache.get(name)(clamp(p));
}

const FPS = VIDEO.fps;
const TOTAL = TIMELINE.totalDurationSec;
const W = VIDEO.width;
const H = VIDEO.height;

/* Rentang adegan dari timeline hasil audio-first. */
const SCENE_RANGES = TIMELINE.scenes.map((s) => ({
  ...s,
  cfg: SCENES.find((c) => c.id === s.id) ?? SCENES[0],
}));

function sceneAt(t) {
  for (let i = SCENE_RANGES.length - 1; i >= 0; i -= 1) {
    if (t >= SCENE_RANGES[i].startSec - 1e-6) return SCENE_RANGES[i];
  }
  return SCENE_RANGES[0];
}

/* ==========================================================================
   1. PABRIK TEKSTUR PROSEDURAL (CanvasTexture, deterministik)
   ========================================================================== */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function textureFrom(draw, w = 512, h = 512, { repeat = null, srgb = true } = {}) {
  const c = makeCanvas(w, h);
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.anisotropy = 1;
  tex.needsUpdate = true;
  return tex;
}

/** Kayu plank vertikal (pintu, kusen, lantai panggung). */
function woodTexture({ base = '#2a1c12', light = '#3a281a', planks = 6, seed = 1 } = {}) {
  return textureFrom((ctx, w, h) => {
    const rnd = mulberry32(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    const pw = w / planks;
    for (let i = 0; i < planks; i += 1) {
      const x = i * pw;
      const g = ctx.createLinearGradient(x, 0, x + pw, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.42)');
      g.addColorStop(0.18, 'rgba(255,255,255,0.035)');
      g.addColorStop(0.82, 'rgba(0,0,0,0.12)');
      g.addColorStop(1, 'rgba(0,0,0,0.5)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, pw, h);
      // serat kayu
      for (let s = 0; s < 26; s += 1) {
        ctx.strokeStyle = `rgba(${20 + (rnd() * 60) | 0},${12 + (rnd() * 34) | 0},${6 + (rnd() * 20) | 0},${0.05 + rnd() * 0.12})`;
        ctx.lineWidth = 0.6 + rnd() * 1.7;
        ctx.beginPath();
        const sx = x + 4 + rnd() * (pw - 8);
        ctx.moveTo(sx, 0);
        ctx.bezierCurveTo(sx + (rnd() - 0.5) * 8, h * 0.33, sx + (rnd() - 0.5) * 8, h * 0.66, sx + (rnd() - 0.5) * 6, h);
        ctx.stroke();
      }
      // nat antar papan
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(x, 0, 2, h);
    }
    // debu & noda
    for (let i = 0; i < 90; i += 1) {
      ctx.fillStyle = `rgba(${140 + (rnd() * 40) | 0},${120 + (rnd() * 30) | 0},${90 + (rnd() * 30) | 0},${rnd() * 0.05})`;
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, rnd() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    const vig = ctx.createLinearGradient(0, 0, 0, h);
    vig.addColorStop(0, 'rgba(0,0,0,0.35)');
    vig.addColorStop(0.5, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.04;
    ctx.fillRect(0, 0, w, h);
  }, 512, 512, { repeat: [1, 1] });
}

/** Dinding plester tua: bercak lembap, retak halus, warna dingin. */
function plasterTexture(seed = 3, baseColor = '#181a20') {
  return textureFrom((ctx, w, h) => {
    const rnd = mulberry32(seed);
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i += 1) {
      const r = 8 + rnd() * 90;
      const g = ctx.createRadialGradient(rnd() * w, rnd() * h, 0, rnd() * w, rnd() * h, r);
      g.addColorStop(0, `rgba(${10 + (rnd() * 30) | 0},${12 + (rnd() * 30) | 0},${14 + (rnd() * 34) | 0},${0.05 + rnd() * 0.1})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    // retak
    for (let i = 0; i < 9; i += 1) {
      ctx.strokeStyle = `rgba(0,0,0,${0.18 + rnd() * 0.3})`;
      ctx.lineWidth = 0.7 + rnd();
      ctx.beginPath();
      let x = rnd() * w;
      let y = rnd() * h;
      ctx.moveTo(x, y);
      for (let s = 0; s < 9; s += 1) {
        x += (rnd() - 0.5) * 70;
        y += 20 + rnd() * 60;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // bercak lembap bawah
    const g2 = ctx.createLinearGradient(0, h * 0.55, 0, h);
    g2.addColorStop(0, 'rgba(0,0,0,0)');
    g2.addColorStop(1, 'rgba(4,6,10,0.55)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);
  }, 512, 512, { repeat: [1, 1] });
}

/** Lantai beton/ubin retak. */
function floorTexture(seed = 5) {
  return textureFrom((ctx, w, h) => {
    const rnd = mulberry32(seed);
    ctx.fillStyle = '#0c0e12';
    ctx.fillRect(0, 0, w, h);
    const n = 4;
    const s = w / n;
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        ctx.fillStyle = `rgba(${16 + (rnd() * 10) | 0},${18 + (rnd() * 10) | 0},${22 + (rnd() * 12) | 0},1)`;
        ctx.fillRect(i * s + 1, j * s + 1, s - 2, s - 2);
        ctx.strokeStyle = 'rgba(0,0,0,0.9)';
        ctx.lineWidth = 2;
        ctx.strokeRect(i * s + 1, j * s + 1, s - 2, s - 2);
      }
    }
    for (let i = 0; i < 300; i += 1) {
      ctx.fillStyle = `rgba(${120 + (rnd() * 60) | 0},${120 + (rnd() * 50) | 0},${110 + (rnd() * 50) | 0},${rnd() * 0.035})`;
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
    }
  }, 512, 512, { repeat: [3, 8] });
}

/** Jam dinding berhenti 02:17 — objek simbolik utama film. */
function clockTexture() {
  return textureFrom((ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = w * 0.46;
    ctx.clearRect(0, 0, w, h);
    // badan
    const body = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    body.addColorStop(0, '#e8dcc4');
    body.addColorStop(0.72, '#cbbda2');
    body.addColorStop(1, '#6b6152');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2a241c';
    ctx.lineWidth = 10;
    ctx.stroke();

    // angka 12/3/6/9 + tick
    ctx.strokeStyle = 'rgba(30,26,20,0.85)';
    for (let i = 0; i < 60; i += 1) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const long = i % 5 === 0;
      ctx.lineWidth = long ? 4 : 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * (long ? 0.79 : 0.86), cy + Math.sin(a) * r * (long ? 0.79 : 0.86));
      ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(26,22,16,0.92)';
    ctx.font = `700 ${Math.round(w * 0.1)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('12', cx, cy - r * 0.64);
    ctx.fillText('3', cx + r * 0.66, cy);
    ctx.fillText('6', cx, cy + r * 0.66);
    ctx.fillText('9', cx - r * 0.66, cy);

    // jarum: 02:17 (jam 2 lewat 17 menit)
    const hourAngle = ((2 + 17 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    const minAngle = (17 / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#14110c';
    ctx.lineCap = 'round';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hourAngle) * r * 0.46, cy + Math.sin(hourAngle) * r * 0.46);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minAngle) * r * 0.7, cy + Math.sin(minAngle) * r * 0.7);
    ctx.stroke();
    ctx.fillStyle = '#14110c';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();

    // kaca & pantulan
    const glass = ctx.createLinearGradient(0, 0, w, h);
    glass.addColorStop(0, 'rgba(255,255,255,0.20)');
    glass.addColorStop(0.35, 'rgba(255,255,255,0.02)');
    glass.addColorStop(0.62, 'rgba(255,255,255,0.10)');
    glass.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = glass;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }, 512, 512);
}

/** Cermin retak: gelap, memantulkan ruangan dengan sangat tipis. */
function mirrorTexture(seed = 11) {
  return textureFrom((ctx, w, h) => {
    const rnd = mulberry32(seed);
    const g = ctx.createLinearGradient(0, 0, w * 0.6, h);
    g.addColorStop(0, '#2a3442');
    g.addColorStop(0.45, '#151b24');
    g.addColorStop(1, '#080a0e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // pantulan jendela samar
    ctx.fillStyle = 'rgba(150,170,196,0.07)';
    ctx.fillRect(w * 0.1, h * 0.08, w * 0.34, h * 0.26);
    // retak
    const cracks = 5;
    for (let c = 0; c < cracks; c += 1) {
      let x = rnd() * w;
      let y = rnd() * h;
      ctx.strokeStyle = `rgba(226,236,248,${0.14 + rnd() * 0.22})`;
      ctx.lineWidth = 0.8 + rnd() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const steps = 8 + Math.floor(rnd() * 8);
      for (let s = 0; s < steps; s += 1) {
        x += (rnd() - 0.5) * 120;
        y += (rnd() - 0.5) * 120;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // titik pecah
    for (let i = 0; i < 3; i += 1) {
      const px = w * (0.3 + rnd() * 0.4);
      const py = h * (0.3 + rnd() * 0.4);
      for (let k = 0; k < 7; k += 1) {
        const a = rnd() * Math.PI * 2;
        const len = 40 + rnd() * 140;
        ctx.strokeStyle = `rgba(220,232,246,${0.1 + rnd() * 0.16})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len);
        ctx.stroke();
      }
    }
    // kotoran
    for (let i = 0; i < 120; i += 1) {
      ctx.fillStyle = `rgba(10,12,16,${rnd() * 0.16})`;
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, rnd() * 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 512, 1024);
}

/** Sepasang mata menyala di kegelapan (plane transparan). */
function eyesTexture() {
  return textureFrom((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const eye = (cx, cy, rx, ry) => {
      // pendar lembut di sekitar mata
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx * 2.6);
      g.addColorStop(0, 'rgba(255,214,150,0.55)');
      g.addColorStop(0.3, 'rgba(214,140,70,0.22)');
      g.addColorStop(1, 'rgba(180,90,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 2.6, ry * 2.6, 0, 0, Math.PI * 2);
      ctx.fill();

      // sklera redup (bukan putih bersih => tidak kartun)
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();
      const sg = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
      sg.addColorStop(0, 'rgba(46,38,30,0.98)');
      sg.addColorStop(0.34, 'rgba(214,198,170,0.96)');
      sg.addColorStop(0.75, 'rgba(176,158,132,0.92)');
      sg.addColorStop(1, 'rgba(70,56,44,0.98)');
      ctx.fillStyle = sg;
      ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

      // kelopak atas bikin mata terlihat sipit
      ctx.fillStyle = 'rgba(10,8,6,0.92)';
      ctx.beginPath();
      ctx.ellipse(cx, cy - ry * 0.92, rx * 1.1, ry * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();

      // iris
      const ig = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx * 0.62);
      ig.addColorStop(0, 'rgba(255,196,102,0.95)');
      ig.addColorStop(0.55, 'rgba(168,96,32,0.92)');
      ig.addColorStop(1, 'rgba(40,22,10,0.95)');
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.ellipse(cx, cy + ry * 0.06, rx * 0.58, ry * 0.74, 0, 0, Math.PI * 2);
      ctx.fill();

      // pupil
      ctx.fillStyle = 'rgba(4,3,2,0.98)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + ry * 0.06, rx * 0.24, ry * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // kilau kecil
      ctx.fillStyle = 'rgba(255,244,214,0.7)';
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.26, cy - ry * 0.18, rx * 0.07, ry * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    eye(w * 0.3, h * 0.52, w * 0.115, h * 0.1);
    eye(w * 0.7, h * 0.52, w * 0.115, h * 0.1);
  }, 512, 256);
}

/** Siluet bahu + kepala, untuk pantulan di cermin (bukan karakter 3D utuh). */
function silhouetteTexture() {
  return textureFrom((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(2,3,5,0.97)';
    // torso / bahu
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.84);
    ctx.lineTo(w * 0.16, h * 0.54);
    ctx.quadraticCurveTo(w * 0.21, h * 0.40, w * 0.38, h * 0.35);
    ctx.lineTo(w * 0.62, h * 0.35);
    ctx.quadraticCurveTo(w * 0.79, h * 0.40, w * 0.84, h * 0.54);
    ctx.lineTo(w * 0.84, h * 0.84);
    ctx.closePath();
    ctx.fill();
    // leher
    ctx.fillRect(w * 0.445, h * 0.26, w * 0.11, h * 0.12);
    // kepala
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.205, w * 0.098, h * 0.108, 0, 0, Math.PI * 2);
    ctx.fill();
    // rim tipis di bahu kanan
    ctx.strokeStyle = 'rgba(178,198,224,0.13)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.56, h * 0.352);
    ctx.quadraticCurveTo(w * 0.79, h * 0.40, w * 0.84, h * 0.55);
    ctx.stroke();
  }, 512, 1024);
}

/** Layar ponsel menyala di lantai gelap. */
function phoneTexture() {
  return textureFrom((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1a2740');
    g.addColorStop(0.5, '#0d1524');
    g.addColorStop(1, '#05080e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // jam besar
    ctx.fillStyle = 'rgba(210,228,255,0.9)';
    ctx.font = `300 ${Math.round(w * 0.3)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('02:17', w / 2, h * 0.34);
    // notifikasi
    ctx.fillStyle = 'rgba(190,210,240,0.16)';
    ctx.fillRect(w * 0.08, h * 0.46, w * 0.84, h * 0.1);
    ctx.fillStyle = 'rgba(230,240,255,0.75)';
    ctx.font = `500 ${Math.round(w * 0.075)}px Inter, system-ui, sans-serif`;
    ctx.fillText('1 pesan baru', w / 2, h * 0.53);
    // ikon aplikasi
    for (let i = 0; i < 8; i += 1) {
      const cx = w * (0.18 + (i % 4) * 0.215);
      const cy = h * (0.68 + Math.floor(i / 4) * 0.15);
      ctx.fillStyle = `rgba(${120 + i * 8},${150 + i * 6},${200},0.22)`;
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.055, cy - w * 0.055, w * 0.11, w * 0.11, 10);
      ctx.fill();
    }
  }, 256, 512);
}

/** Nomor kamar 07 pada pelat kuningan tua. */
function doorPlateTexture() {
  return textureFrom((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#5b4a2c');
    g.addColorStop(0.5, '#8a7346');
    g.addColorStop(1, '#3d3120');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(20,16,10,0.8)';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = 'rgba(18,14,9,0.92)';
    ctx.font = `700 ${Math.round(h * 0.62)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('07', w / 2, h * 0.54);
    ctx.fillStyle = 'rgba(255,240,200,0.10)';
    ctx.fillRect(0, 0, w, h * 0.16);
  }, 256, 256);
}

/** Jendela malam: langit dingin, bulan pucat, siluet pohon. */
function windowTexture() {
  return textureFrom((ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#39465b');
    sky.addColorStop(0.42, '#22293a');
    sky.addColorStop(1, '#0a0d14');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // bulan + halo
    const mx = w * 0.66;
    const my = h * 0.24;
    const halo = ctx.createRadialGradient(mx, my, 0, mx, my, w * 0.42);
    halo.addColorStop(0, 'rgba(226,236,248,0.85)');
    halo.addColorStop(0.12, 'rgba(200,216,236,0.35)');
    halo.addColorStop(1, 'rgba(160,180,210,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#eef3fb';
    ctx.beginPath();
    ctx.arc(mx, my, w * 0.075, 0, Math.PI * 2);
    ctx.fill();
    // horizon & pohon
    ctx.fillStyle = 'rgba(6,9,14,0.95)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.quadraticCurveTo(w * 0.3, h * 0.66, w * 0.55, h * 0.72);
    ctx.quadraticCurveTo(w * 0.8, h * 0.78, w, h * 0.7);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 5; i += 1) {
      const px = w * (0.12 + i * 0.2);
      const py = h * 0.72;
      ctx.strokeStyle = 'rgba(4,6,10,0.98)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(px, py + 10);
      ctx.lineTo(px + 4, py - h * 0.16);
      ctx.stroke();
      for (let f = 0; f < 7; f += 1) {
        const a = -Math.PI * 0.9 + (f / 6) * Math.PI * 0.8;
        ctx.beginPath();
        ctx.lineWidth = 2.4;
        ctx.moveTo(px + 4, py - h * 0.16);
        ctx.lineTo(px + 4 + Math.cos(a) * 26, py - h * 0.16 + Math.sin(a) * 26);
        ctx.stroke();
      }
    }
    // kabut bawah
    const fog = ctx.createLinearGradient(0, h * 0.6, 0, h);
    fog.addColorStop(0, 'rgba(120,140,170,0)');
    fog.addColorStop(1, 'rgba(120,140,170,0.14)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, w, h);
  }, 512, 512);
}

/** Pendar lembut (dipakai untuk bulb, ponsel, jam). */
function glowSprite(color = '#ffb86b', size = 256) {
  return textureFrom((ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, color);
    g.addColorStop(0.22, `${color}cc`);
    g.addColorStop(0.55, `${color}33`);
    g.addColorStop(1, `${color}00`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, size, size);
}

/* ==========================================================================
   2. MATERIAL & HELPER GEOMETRI
   ========================================================================== */

const MAT = {};

function standardMat(opts = {}) {
  return new THREE.MeshStandardMaterial({
    roughness: 0.94,
    metalness: 0.02,
    ...opts,
  });
}

function buildMaterials() {
  MAT.wood = standardMat({ map: woodTexture({ base: '#33241a', planks: 5, seed: 21 }), color: 0xb29a7d });
  MAT.woodDark = standardMat({ map: woodTexture({ base: '#221710', planks: 6, seed: 33 }), color: 0x8f7a62 });
  MAT.plaster = standardMat({ map: plasterTexture(7, '#2b3039'), color: 0xb3bcc9 });
  MAT.plasterDark = standardMat({ map: plasterTexture(13, '#1d2028'), color: 0x8d97a6 });
  MAT.floor = standardMat({ map: floorTexture(17), color: 0x9aa2ae });
  MAT.black = standardMat({ color: 0x030405, roughness: 1 });
  MAT.metal = standardMat({ color: 0x2a2f38, roughness: 0.55, metalness: 0.45 });
  MAT.fabric = standardMat({ color: 0x161d2b, roughness: 1 });
  MAT.sheet = standardMat({ color: 0x27303f, roughness: 1 });
}

function addBox(parent, size, pos, mat, rot = null) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(mesh);
  return mesh;
}

function addPlane(parent, size, pos, mat, rot = null) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(mesh);
  return mesh;
}

/** Debu melayang: satu Points per adegan, posisi = fungsi waktu. */
function makeDust(count, spread, seed) {
  const rnd = mulberry32(seed);
  const base = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    base[i * 3] = (rnd() - 0.5) * spread[0];
    base[i * 3 + 1] = rnd() * spread[1];
    base[i * 3 + 2] = (rnd() - 0.5) * spread[2];
    seeds[i * 3] = rnd() * Math.PI * 2;
    seeds[i * 3 + 1] = 0.2 + rnd() * 0.7;
    seeds[i * 3 + 2] = rnd() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
  const mat = new THREE.PointsMaterial({
    color: 0xbfcbd8,
    size: 0.022,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.userData = { base, seeds, count };
  return points;
}

function updateDust(points, t, intensity = 1) {
  const { base, seeds, count } = points.userData;
  const pos = points.geometry.attributes.position.array;
  for (let i = 0; i < count; i += 1) {
    const ph = seeds[i * 3];
    const sp = seeds[i * 3 + 1];
    const ph2 = seeds[i * 3 + 2];
    pos[i * 3] = base[i * 3] + Math.sin(t * 0.24 * sp + ph) * 0.12;
    pos[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.17 * sp + ph2) * 0.09;
    pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.2 * sp + ph) * 0.12;
  }
  points.geometry.attributes.position.needsUpdate = true;
  points.material.opacity = 0.34 * intensity;
}

/* ==========================================================================
   3. PEMBANGUN DIORAMA (6 adegan, tanpa karakter manusia dari primitif)
   --------------------------------------------------------------------------
   Skala dunia: 1 unit ≈ 1 meter. Semua diorama dibingkai untuk FOV 62° pada
   frame 9:16 — dinding samping HARUS masuk frame, jadi koridor 2.6 m dan kamar
   3.8 m, bukan 6 m.
   ========================================================================== */

/** Daun pintu generik: dibangun di bidang dinding, lalu diayun pada engsel.
 *  openAngle > 0  -> menjauh dari kamera (masuk ke ruang di balik dinding)
 *  openAngle < 0  -> terbuka ke arah kamera */
function makeDoorLeaf(parent, { hingeX, z, width, height, openAngle = 0, thickness = 0.055, mat = null }) {
  const grp = new THREE.Group();
  grp.position.set(hingeX, 0, z);
  parent.add(grp);
  addBox(grp, [width, height, thickness], [width / 2, height / 2, 0], mat || MAT.wood);
  grp.rotation.y = openAngle;
  return grp;
}

/** Lampu gantung yang bisa berayun (cord + bulb + glow sprite + light). */
function makeHangingBulb(parent, { pos, intensity = 12, color = PALETTE.amber, cord = 0.62 }) {
  const pivot = new THREE.Group();
  pivot.position.set(pos[0], pos[1], pos[2]);
  parent.add(pivot);

  const cordMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.007, 0.007, cord, 6),
    standardMat({ color: 0x0a0a0c, roughness: 1 }),
  );
  cordMesh.position.y = -cord / 2;
  pivot.add(cordMesh);

  const socket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.034, 0.09, 8),
    standardMat({ color: 0x14161b, roughness: 0.8 }),
  );
  socket.position.y = -cord - 0.04;
  pivot.add(socket);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe9c8,
    emissive: new THREE.Color(color),
    emissiveIntensity: 4.2,
    roughness: 0.3,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), bulbMat);
  bulb.position.y = -cord - 0.13;
  pivot.add(bulb);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowSprite('#ffb86b', 256),
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  halo.scale.set(1.35, 1.35, 1);
  halo.position.y = -cord - 0.13;
  pivot.add(halo);

  const light = new THREE.PointLight(new THREE.Color(color), intensity, 14, 2);
  light.position.y = -cord - 0.16;
  pivot.add(light);

  // kolam cahaya di lantai (pengganti bounce/global illumination — murah & deterministik)
  const pool = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowSprite('#c98c4a', 256), transparent: true, opacity: 0.32,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  pool.scale.set(3.0, 1.6, 1);
  pool.position.set(0, -(pos[1]) + 0.06, 0);
  pool.rotation.z = Math.PI;
  parent.add(pool);

  return {
    pivot,
    light,
    bulbMat,
    halo,
    baseIntensity: intensity,
    pool,
    swing(t, amp = 0.07, hz = 1.35, phase = 0) {
      pivot.rotation.z = Math.sin(t * hz + phase) * amp;
      pivot.rotation.x = Math.sin(t * hz * 0.66 + phase + 1.1) * amp * 0.42;
    },
    setIntensity(k) {
      light.intensity = this.baseIntensity * k;
      bulbMat.emissiveIntensity = 4.2 * Math.max(0.05, k);
      halo.material.opacity = 0.62 * Math.max(0.04, k);
      this.pool.material.opacity = 0.34 * Math.max(0.04, k);
    },
  };
}

/** Koridor kos tua — dipakai adegan A dan F.
 *  Subjek = pintu 07 di ujung koridor, setengah terbuka, cahaya hangat menetes keluar. */
function buildCorridor(withClock = false) {
  const g = new THREE.Group();
  const HW = 1.32;
  const HGT = 2.9;
  const Z0 = 6.2;
  const Z1 = -8.0;
  const L = Z0 - Z1;
  const midZ = (Z0 + Z1) / 2;

  addPlane(g, [HW * 2, L], [0, 0, midZ], MAT.floor, [-Math.PI / 2, 0, 0]);
  addPlane(g, [HW * 2, L], [0, HGT, midZ], MAT.plasterDark, [Math.PI / 2, 0, 0]);
  addBox(g, [0.12, HGT, L], [-HW, HGT / 2, midZ], MAT.plaster);
  addBox(g, [0.12, HGT, L], [HW, HGT / 2, midZ], MAT.plaster);

  // ---- dinding ujung dengan bukaan pintu 07 ----
  const DW = 0.96;   // lebar pintu
  const DH = 2.16;   // tinggi pintu
  addBox(g, [(HW * 2 - DW) / 2, HGT, 0.12], [-(HW + DW / 2) / 2 - 0.0, HGT / 2, Z1], MAT.plaster).position.x = -(DW / 2 + (HW * 2 - DW) / 4);
  addBox(g, [(HW * 2 - DW) / 2, HGT, 0.12], [0, HGT / 2, Z1], MAT.plaster).position.x = (DW / 2 + (HW * 2 - DW) / 4);
  addBox(g, [DW + 0.2, HGT - DH, 0.12], [0, DH + (HGT - DH) / 2, Z1], MAT.plaster);

  // kusen
  addBox(g, [0.1, DH + 0.1, 0.16], [-(DW / 2 + 0.05), (DH + 0.1) / 2, Z1 + 0.04], MAT.woodDark);
  addBox(g, [0.1, DH + 0.1, 0.16], [DW / 2 + 0.05, (DH + 0.1) / 2, Z1 + 0.04], MAT.woodDark);
  addBox(g, [DW + 0.24, 0.12, 0.16], [0, DH + 0.09, Z1 + 0.04], MAT.woodDark);

  // daun pintu terbuka ke dalam (celah gelap + tepi bercahaya)
  const doorLeaf = makeDoorLeaf(g, {
    hingeX: -DW / 2, z: Z1 + 0.02, width: DW, height: DH, openAngle: 1.18, mat: MAT.wood,
  });
  const plate07 = addPlane(doorLeaf, [0.19, 0.19], [DW * 0.72, 1.62, 0.04], standardMat({
    map: doorPlateTexture(), transparent: true, roughness: 0.5, metalness: 0.35,
    emissive: new THREE.Color(0x9a7422), emissiveIntensity: 2.4,
  }));
  plate07.material.emissiveMap = plate07.material.map;

  // cahaya hangat dari dalam kamar menetes ke koridor
  const spill = new THREE.PointLight(0xffb877, 26, 8, 2);
  spill.position.set(0.1, 1.5, Z1 - 0.7);
  g.add(spill);
  const spillGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowSprite('#ffb877', 256), transparent: true, opacity: 0.5,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  spillGlow.scale.set(2.2, 2.2, 1);
  spillGlow.position.set(0, 1.25, Z1 - 0.02);
  g.add(spillGlow);
  // kolam cahaya di lantai depan pintu
  const floorPool = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowSprite('#c98c4a', 256), transparent: true, opacity: 0.28,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  floorPool.scale.set(2.6, 1.4, 1);
  floorPool.position.set(0, 0.05, Z1 + 1.1);
  floorPool.rotation.x = -Math.PI / 2;
  g.add(floorPool);

  // pintu-pintu kamar lain di dinding samping (kedalaman)
  [[-1.2, -1], [-4.6, 1]].forEach(([z, side]) => {
    addBox(g, [0.09, 2.14, 0.96], [side * (HW - 0.02), 1.07, z], MAT.woodDark);
    addBox(g, [0.05, 2.04, 0.84], [side * (HW - 0.09), 1.02, z], MAT.wood);
  });

  // lampu gantung koridor (foreground)
  const bulb = makeHangingBulb(g, { pos: [0, HGT - 0.06, 1.1], intensity: 17, cord: 0.52 });

  // jam dinding di atas pintu (adegan F)
  let clock = null;
  if (withClock) {
    const clockGroup = new THREE.Group();
    clockGroup.position.set(0.0, DH + 0.42, Z1 + 0.09);
    g.add(clockGroup);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 26), MAT.woodDark);
    rim.rotation.x = Math.PI / 2;
    clockGroup.add(rim);
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(0.19, 30),
      standardMat({ map: clockTexture(), transparent: true, roughness: 0.42 }),
    );
    face.position.z = 0.04;
    face.material.emissive = new THREE.Color(0x9a7434);
    face.material.emissiveMap = face.material.map;
    face.material.emissiveIntensity = 1.9;
    clockGroup.add(face);
    const cGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowSprite('#ffcf8a', 256), transparent: true, opacity: 0.3,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    cGlow.scale.set(1.6, 1.6, 1);
    cGlow.position.z = 0.14;
    clockGroup.add(cGlow);
    clock = { group: clockGroup, glow: cGlow, face };
  }

  const dust = makeDust(150, [2.6, 2.6, L * 0.85], 101);
  dust.position.set(0, 0.2, midZ);
  g.add(dust);

  return {
    group: g,
    update(t) {
      bulb.swing(t, 0.075, 1.32, 0.6);
      const dip = 1 - 0.1 * Math.max(0, Math.sin(t * 0.42 + 1.2)) ** 6;
      bulb.setIntensity(dip);
      // pintu bergerak sangat halus, seolah ada angin
      doorLeaf.rotation.y = 1.18 + 0.02 * Math.sin(t * 0.5 + 0.3);
      spill.intensity = 24 + 3.2 * Math.sin(t * 0.8);
      spillGlow.material.opacity = 0.44 + 0.07 * Math.sin(t * 0.8);
      if (clock) clock.glow.material.opacity = 0.26 + 0.07 * Math.sin(t * 1.1);
      updateDust(dust, t, 1);
      return { keyIntensity: dip };
    },
  };
}

/** Kamar 07: jam 02:17, cermin retak, ponsel menyala. */
function buildRoom() {
  const g = new THREE.Group();
  const HW = 1.9;   // setengah lebar
  const HGT = 3.0;
  const ZBACK = -4.4;
  const ZFRONT = 2.4;

  addPlane(g, [HW * 2, ZFRONT - ZBACK], [0, 0, (ZFRONT + ZBACK) / 2], MAT.floor, [-Math.PI / 2, 0, 0]);
  addPlane(g, [HW * 2, ZFRONT - ZBACK], [0, HGT, (ZFRONT + ZBACK) / 2], MAT.plasterDark, [Math.PI / 2, 0, 0]);
  addBox(g, [HW * 2, HGT, 0.12], [0, HGT / 2, ZBACK], MAT.plaster);
  addBox(g, [0.12, HGT, ZFRONT - ZBACK], [-HW, HGT / 2, (ZFRONT + ZBACK) / 2], MAT.plaster);
  addBox(g, [0.12, HGT, ZFRONT - ZBACK], [HW, HGT / 2, (ZFRONT + ZBACK) / 2], MAT.plaster);

  // jendela malam di dinding kiri
  addBox(g, [0.07, 1.5, 1.5], [-HW + 0.02, 2.0, -1.5], MAT.woodDark);
  const winTex = windowTexture();
  addPlane(g, [1.34, 1.16], [-HW + 0.08, 2.0, -1.5], standardMat({
    map: winTex, roughness: 0.7, emissive: new THREE.Color(0x9fb6d4),
    emissiveMap: winTex, emissiveIntensity: 1.35,
  }), [0, Math.PI / 2, 0]);
  addBox(g, [0.05, 1.2, 0.035], [-HW + 0.13, 2.0, -1.5], MAT.woodDark);
  addBox(g, [0.05, 0.035, 1.3], [-HW + 0.13, 2.0, -1.5], MAT.woodDark);

  const moonGlow = new THREE.PointLight(0xa8c0dc, 20, 11, 2);
  moonGlow.position.set(-1.55, 2.05, -1.5);
  g.add(moonGlow);

  // tempat tidur
  addBox(g, [1.9, 0.3, 1.0], [-0.85, 0.15, -3.5], MAT.woodDark);
  addBox(g, [1.84, 0.14, 0.94], [-0.85, 0.37, -3.5], MAT.sheet);
  addBox(g, [0.52, 0.13, 0.86], [-0.25, 0.5, -3.5], MAT.fabric);
  addBox(g, [0.9, 0.09, 0.94], [-1.35, 0.45, -3.5], MAT.fabric);

  // meja + kursi
  addBox(g, [0.72, 0.05, 0.5], [1.35, 0.72, -3.2], MAT.wood);
  addBox(g, [0.06, 0.72, 0.06], [1.05, 0.36, -3.0], MAT.woodDark);
  addBox(g, [0.06, 0.72, 0.06], [1.66, 0.36, -3.0], MAT.woodDark);
  addBox(g, [0.46, 0.05, 0.46], [1.4, 0.42, -2.3], MAT.woodDark);
  addBox(g, [0.46, 0.5, 0.05], [1.4, 0.68, -2.08], MAT.woodDark);

  // JAM DINDING 02:17
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-0.3, 2.05, ZBACK + 0.1);
  g.add(clockGroup);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 30), MAT.woodDark);
  rim.rotation.x = Math.PI / 2;
  clockGroup.add(rim);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.33, 36),
    standardMat({ map: clockTexture(), transparent: true, roughness: 0.42 }),
  );
  clockFace.position.z = 0.05;
  clockFace.material.emissive = new THREE.Color(0x8a6a32);
  clockFace.material.emissiveMap = clockFace.material.map;
  clockFace.material.emissiveIntensity = 1.55;
  clockGroup.add(clockFace);
  const clockGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowSprite('#ffd79a', 256), transparent: true, opacity: 0.24,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  clockGlow.scale.set(2.2, 2.2, 1);
  clockGlow.position.z = 0.14;
  clockGroup.add(clockGlow);

  // CERMIN RETAK bersandar di dinding kanan
  const mirror = new THREE.Group();
  mirror.position.set(HW - 0.22, 0.02, -2.1);
  mirror.rotation.set(0.05, -0.42, 0.02);
  g.add(mirror);
  addBox(mirror, [0.06, 1.7, 1.06], [0, 0.86, 0], MAT.woodDark);
  const mirrorSurface = addPlane(mirror, [0.94, 1.58], [0.04, 0.86, 0], standardMat({
    map: mirrorTexture(), roughness: 0.25, metalness: 0.4, color: 0xa9b7c9,
  }), [0, Math.PI / 2, 0]);

  // PONSEL menyala di lantai
  const phone = new THREE.Group();
  phone.position.set(0.3, 0.012, -1.5);
  phone.rotation.set(-Math.PI / 2, 0, 0.5);
  g.add(phone);
  addBox(phone, [0.15, 0.3, 0.01], [0, 0, 0], standardMat({ color: 0x0a0c10, roughness: 0.4 }));
  const phoneScreen = addPlane(phone, [0.135, 0.28], [0, 0, 0.007], new THREE.MeshBasicMaterial({
    map: phoneTexture(), toneMapped: false, transparent: true, opacity: 0.95,
  }));
  const phoneGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowSprite('#6f9bd8', 256), transparent: true, opacity: 0.26,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  phoneGlow.scale.set(1.3, 1.3, 1);
  phoneGlow.position.set(0.3, 0.08, -1.5);
  g.add(phoneGlow);

  // lampu redup di langit-langit
  const bulb = makeHangingBulb(g, { pos: [0.95, HGT - 0.05, -0.9], intensity: 13, cord: 0.42 });

  const dust = makeDust(130, [3.4, 2.4, 5.2], 202);
  dust.position.set(0, 0.2, -1);
  g.add(dust);

  return {
    group: g,
    update(t) {
      bulb.swing(t, 0.03, 0.9, 2.1);
      const flick = 1 - 0.08 * Math.max(0, Math.sin(t * 0.9)) ** 8;
      bulb.setIntensity(flick);
      clockGlow.material.opacity = 0.2 + 0.08 * Math.sin(t * 1.35);
      clockFace.material.emissiveIntensity = 1.4 + 0.3 * Math.sin(t * 1.35);
      phoneScreen.material.opacity = 0.82 + 0.16 * Math.sin(t * 2.4);
      phoneGlow.material.opacity = 0.2 + 0.09 * Math.sin(t * 2.4);
      moonGlow.intensity = 19 + 1.8 * Math.sin(t * 0.6);
      updateDust(dust, t, 0.9);
      return { keyIntensity: flick };
    },
    mirrorSurface,
  };
}

/** Gang sempit + pintu yang berkedip — adegan C. */
function buildDoorway() {
  const g = new THREE.Group();

  addPlane(g, [4.4, 5.2], [0, 0, 0.6], MAT.floor, [-Math.PI / 2, 0, 0]);
  addBox(g, [0.14, 3.3, 5], [-2.2, 1.65, 0.5], MAT.plasterDark);
  addBox(g, [0.14, 3.3, 5], [2.2, 1.65, 0.5], MAT.plasterDark);
  addPlane(g, [4.4, 5], [0, 3.24, 0.5], MAT.plasterDark, [Math.PI / 2, 0, 0]);

  // dinding depan DENGAN bukaan pintu 07
  const OW = 1.6, OH = 2.4, ZW = -2.1;
  const segW = (4.4 - OW) / 2;
  addBox(g, [segW, 3.3, 0.14], [-(OW / 2 + segW / 2), 1.65, ZW], MAT.plaster);
  addBox(g, [segW, 3.3, 0.14], [OW / 2 + segW / 2, 1.65, ZW], MAT.plaster);
  addBox(g, [OW + 0.1, 3.3 - OH, 0.14], [0, OH + (3.3 - OH) / 2, ZW], MAT.plaster);
  // kusen
  addBox(g, [0.13, OH + 0.1, 0.16], [-(OW / 2 + 0.05), (OH + 0.1) / 2, ZW + 0.02], MAT.woodDark);
  addBox(g, [0.13, OH + 0.1, 0.16], [OW / 2 + 0.05, (OH + 0.1) / 2, ZW + 0.02], MAT.woodDark);
  addBox(g, [OW + 0.24, 0.13, 0.16], [0, OH + 0.05, ZW + 0.02], MAT.woodDark);
  // ruang kecil di balik pintu (gelap, cuma pendar dingin)
  addPlane(g, [OW, 3.2], [0, 1.2, ZW - 1.9], MAT.black);
  addPlane(g, [OW, 2.2], [0, 0.01, ZW - 0.95], MAT.floor, [-Math.PI / 2, 0, 0]);
  const inner = new THREE.PointLight(0x7d96b8, 16, 5.5, 2);
  inner.position.set(0, 1.35, ZW - 1.0);
  g.add(inner);
  const innerGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowSprite('#5f7f9e', 256), transparent: true, opacity: 0.2,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  innerGlow.scale.set(1.5, 1.5, 1);
  innerGlow.position.set(0, 1.25, ZW - 0.6);
  g.add(innerGlow);

  // daun pintu terbuka
  const leaf = new THREE.Group();
  leaf.position.set(-0.8, 0, -1.95);
  g.add(leaf);
  addBox(leaf, [0.055, 2.3, 1.5], [0, 1.16, 0.75], MAT.wood);
  const plate = addPlane(leaf, [0.2, 0.2], [0.04, 1.68, 0.92], standardMat({
    map: doorPlateTexture(), transparent: true, roughness: 0.55, metalness: 0.3,
    emissive: new THREE.Color(0x3a2c0c), emissiveIntensity: 0.8,
  }), [0, Math.PI / 2, 0]);
  plate.material.emissiveMap = plate.material.map;
  leaf.rotation.y = 0.36;

  // lampu gantung di depan kamera — sumber kedipan
  const bulb = makeHangingBulb(g, { pos: [0.15, 3.02, 0.35], intensity: 15, cord: 0.5 });

  const dust = makeDust(110, [3.4, 2.8, 5.0], 303);
  dust.position.set(0, 0.2, 0.2);
  g.add(dust);

  return {
    group: g,
    update(t, local, ctx) {
      bulb.swing(t, 0.085, 1.15, 0.2);
      const k = ctx?.flickerFactor ?? 1;
      bulb.setIntensity(k);
      leaf.rotation.y = 0.36 + 0.014 * Math.sin(t * 0.7);
      updateDust(dust, t, 0.8);
      return { keyIntensity: k };
    },
  };
}

/** Cermin besar + siluet di dalam pantulan — adegan D. */
function buildMirrorRoom() {
  const g = new THREE.Group();
  const HW = 2.3;
  const ZBACK = -2.6;

  addPlane(g, [HW * 2, 8], [0, 0, 1.2], MAT.floor, [-Math.PI / 2, 0, 0]);
  addBox(g, [HW * 2, 3.3, 0.14], [0, 1.65, ZBACK], MAT.plaster);
  addBox(g, [0.14, 3.3, 8], [-HW, 1.65, 1.2], MAT.plasterDark);
  addBox(g, [0.14, 3.3, 8], [HW, 1.65, 1.2], MAT.plasterDark);
  addPlane(g, [HW * 2, 8], [0, 3.24, 1.2], MAT.plasterDark, [Math.PI / 2, 0, 0]);

  // cermin besar
  const mirror = new THREE.Group();
  mirror.position.set(0, 0.02, ZBACK + 0.1);
  g.add(mirror);
  // papan belakang + kaca + bingkai 4 sisi (jangan sampai menutup kaca)
  addBox(mirror, [2.1, 2.66, 0.09], [0, 1.55, 0], MAT.wood);
  addBox(mirror, [0.13, 2.66, 0.11], [-0.985, 1.55, 0.01], MAT.woodDark);
  addBox(mirror, [0.13, 2.66, 0.11], [0.985, 1.55, 0.01], MAT.woodDark);
  addBox(mirror, [2.1, 0.13, 0.11], [0, 2.815, 0.01], MAT.woodDark);
  addBox(mirror, [2.1, 0.13, 0.11], [0, 0.285, 0.01], MAT.woodDark);
  addPlane(mirror, [1.82, 2.4], [0, 1.55, 0.055], standardMat({
    map: mirrorTexture(), roughness: 0.18, metalness: 0.55, color: 0xd6e2f2,
    emissive: new THREE.Color(0x121a26), emissiveIntensity: 1,
  }));
  // siluet di dalam pantulan (plane transparan, bukan karakter 3D)
  const silMat = new THREE.MeshBasicMaterial({
    map: silhouetteTexture(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
  });
  addPlane(mirror, [1.24, 1.86], [0.0, 1.32, 0.085], silMat);
  // mata menyala
  const eyeMat = new THREE.MeshBasicMaterial({
    map: eyesTexture(), transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  });
  addPlane(mirror, [0.58, 0.28], [0.0, 1.7, 0.115], eyeMat);

  // lampu gantung kiri + rim dingin kanan
  const bulb = makeHangingBulb(g, { pos: [-1.05, 2.98, 1.1], intensity: 18, cord: 0.5 });
  const rim = new THREE.PointLight(0x8fa8c8, 16, 11, 2);
  rim.position.set(1.85, 2.2, 0.4);
  g.add(rim);
  // fill dingin dari depan supaya bingkai cermin terbaca
  const frontFill = new THREE.PointLight(0x9db4d2, 12, 10, 2);
  frontFill.position.set(0, 1.8, 2.4);
  g.add(frontFill);

  const dust = makeDust(130, [4, 2.8, 6.4], 404);
  dust.position.set(0, 0.2, 0.6);
  g.add(dust);

  return {
    group: g,
    update(t, local, ctx) {
      bulb.swing(t, 0.026, 0.72, 1.4);
      bulb.setIntensity(0.9 + 0.05 * Math.sin(t * 1.7));
      silMat.opacity = (ctx?.silhouetteOpacity ?? 0) * 0.96;
      eyeMat.opacity = (ctx?.eyesOpacity ?? 0) * (0.7 + 0.3 * Math.sin(t * 2.6));
      updateDust(dust, t, 0.75);
      return { keyIntensity: 1 };
    },
  };
}

/** Pintu terbuka penuh + mata di kabut — adegan E. */
function buildThreshold() {
  const g = new THREE.Group();
  const ZW = -3.0;      // dinding
  const DW = 1.9;       // lebar bukaan
  const DH = 2.8;       // tinggi bukaan

  addPlane(g, [7, 10], [0, 0, 1], MAT.floor, [-Math.PI / 2, 0, 0]);
  addPlane(g, [7, 10], [0, 3.9, 1], MAT.black, [Math.PI / 2, 0, 0]);
  addBox(g, [0.16, 4, 10], [-3.3, 2, 1], MAT.black);
  addBox(g, [0.16, 4, 10], [3.3, 2, 1], MAT.black);

  // dinding belakang dengan bukaan pintu
  const sideW = (7 - DW) / 2;
  addBox(g, [sideW, 4, 0.16], [-(DW / 2 + sideW / 2), 2, ZW], MAT.plasterDark);
  addBox(g, [sideW, 4, 0.16], [DW / 2 + sideW / 2, 2, ZW], MAT.plasterDark);
  addBox(g, [DW + 0.24, 4 - DH, 0.16], [0, DH + (4 - DH) / 2, ZW], MAT.plasterDark);

  // kusen
  addBox(g, [0.12, DH + 0.08, 0.2], [-(DW / 2 + 0.06), (DH + 0.08) / 2, ZW + 0.06], MAT.woodDark);
  addBox(g, [0.12, DH + 0.08, 0.2], [DW / 2 + 0.06, (DH + 0.08) / 2, ZW + 0.06], MAT.woodDark);
  addBox(g, [DW + 0.3, 0.12, 0.2], [0, DH + 0.06, ZW + 0.06], MAT.woodDark);

  // kegelapan di balik pintu (unlit supaya benar-benar hitam)
  addPlane(g, [DW + 0.3, DH + 0.3], [0, DH / 2, ZW - 0.3], new THREE.MeshBasicMaterial({ color: 0x03050a, fog: false }));

  // daun pintu terbuka lebar ke arah kamera
  const leaf = makeDoorLeaf(g, {
    hingeX: -DW / 2, z: ZW + 0.02, width: DW, height: DH, openAngle: -1.25, mat: MAT.wood,
  });

  // mata di kegelapan
  const eyeMat = new THREE.MeshBasicMaterial({
    map: eyesTexture(), transparent: true, opacity: 0, depthWrite: false, fog: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const eyes = addPlane(g, [0.74, 0.37], [0.3, 1.82, ZW - 0.22], eyeMat);

  // cahaya: merah dari balik pintu + fill dingin dari sisi kamera
  const redLight = new THREE.PointLight(0xdc2626, 9, 9, 2);
  redLight.position.set(0, 1.7, ZW - 0.6);
  g.add(redLight);
  const coldFill = new THREE.PointLight(0x5f7694, 46, 14, 2);
  coldFill.position.set(0, 2.7, 1.6);
  g.add(coldFill);
  // pendar merah di lantai depan pintu
  const pool = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowSprite('#8c2b2b', 256), transparent: true, opacity: 0.22,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  pool.scale.set(3.4, 1.6, 1);
  pool.position.set(0, 0.08, ZW + 1.3);
  pool.rotation.x = -Math.PI / 2;
  g.add(pool);

  const dust = makeDust(170, [5, 3.2, 6], 505);
  dust.position.set(0, 0.2, 0.6);
  g.add(dust);

  return {
    group: g,
    update(t, local, ctx) {
      const e = ctx?.eyesOpacity ?? 0;
      eyeMat.opacity = e * (0.6 + 0.4 * Math.sin(t * 1.9));
      redLight.intensity = 12 + 26 * e;
      pool.material.opacity = 0.2 + 0.24 * e;
      leaf.rotation.y = -1.25 + 0.012 * Math.sin(t * 0.6);
      updateDust(dust, t, 0.7);
      return { keyIntensity: 1 };
    },
  };
}

/* ==========================================================================
   4. RENDERER, SCENE, KAMERA
   ========================================================================== */

const canvas = document.getElementById('stage-3d');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = false;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030405);
scene.fog = new THREE.FogExp2(0x070a0f, 0.07);

const camera = new THREE.PerspectiveCamera(62, W / H, 0.1, 120);
camera.position.set(0, 1.6, 7.5);

/* Cahaya global sangat redup (dunia hampir hitam). */
scene.add(new THREE.AmbientLight(0x141a24, 0.95));
const hemi = new THREE.HemisphereLight(0x24303f, 0x04060a, 0.42);
scene.add(hemi);
const rimLight = new THREE.DirectionalLight(0x9fb4d6, 1.15);
rimLight.position.set(-3, 4, -6);
scene.add(rimLight);

buildMaterials();

const RIGS = {
  A: buildCorridor(false),
  B: buildRoom(),
  C: buildDoorway(),
  D: buildMirrorRoom(),
  E: buildThreshold(),
  F: buildCorridor(true),
};
for (const [id, rig] of Object.entries(RIGS)) {
  rig.group.visible = false;
  scene.add(rig.group);
}

/* ==========================================================================
   5. WAKTU -> GAMBAR (fungsi murni)
   ========================================================================== */

const lookTarget = new THREE.Vector3();
const camFrom = new THREE.Vector3();
const camTo = new THREE.Vector3();

/** Faktor kedipan lampu untuk adegan C (dari beat storyboard). */
function flickerFactor(t, sceneId) {
  if (sceneId !== 'C') return 1;
  let factor = 1;
  for (const f of TIMELINE.flickerBeats) {
    const dt = t - f.start;
    if (dt < 0 || dt > f.duration) continue;
    // turun cepat, nyala balik cepat (dua sisi)
    const p = dt / f.duration;
    const dip = Math.min(1, Math.sin(Math.PI * clamp(p)) * 1.6);
    factor = Math.min(factor, 1 - 0.94 * dip);
  }
  return factor;
}

/** Opasitas siluet & mata (adegan D) dari beat narasi. */
function revealOpacity(t, sceneId) {
  if (sceneId === 'D') {
    const start = SCENE_RANGES.find((s) => s.id === 'D')?.startSec ?? 0;
    const sil = ease('power2.out', inv(t, start + 3.2, start + 7.6));
    const eyes = ease('power2.out', inv(t, start + 6.4, start + 9.2));
    return { silhouetteOpacity: sil, eyesOpacity: eyes };
  }
  if (sceneId === 'E') {
    const s = SCENE_RANGES.find((x) => x.id === 'E');
    const local = t - (s?.startSec ?? 0);
    const ramp = ease('power2.inOut', inv(local, 2.4, 6.6));
    const out = 1 - ease('power2.in', inv(local, 11.7, 12.8));
    return { eyesOpacity: ramp * out };
  }
  return { silhouetteOpacity: 0, eyesOpacity: 0 };
}

/**
 * inti: ubah waktu komposisi (detik) menjadi satu frame.
 */
function applyTime(t) {
  const time = clamp(t, 0, TOTAL);
  const sc = sceneAt(time);
  const local = time - sc.startSec;
  const u = sc.durationSec > 0 ? clamp(local / sc.durationSec) : 0;
  const cfg = sc.cfg;

  // ---- visibilitas adegan (cut keras, tidak ada transisi) ----
  for (const [id, rig] of Object.entries(RIGS)) rig.group.visible = id === sc.id;

  // ---- kamera: dolly + tremor napas ----
  const [fx, fy, fz] = cfg.camera.from;
  const [tx, ty, tz] = cfg.camera.to;
  const [lx, ly, lz] = cfg.camera.lookAt;
  const travel = ease('power1.inOut', u); // creeping, bukan eased dramatis
  camFrom.set(fx, fy, fz);
  camTo.set(tx, ty, tz);
  const px = lerp(camFrom.x, camTo.x, travel);
  const py = lerp(camFrom.y, camTo.y, travel);
  const pz = lerp(camFrom.z, camTo.z, travel);
  const tremor = MOTION.tremorAmp;
  camera.position.set(
    px + Math.sin(time * MOTION.tremorHz) * tremor,
    py + Math.cos(time * MOTION.tremorHz * 0.77) * tremor * 0.8,
    pz,
  );
  const drift = MOTION.lookAtDrift * 0.2;
  lookTarget.set(
    lx + Math.sin(time * 0.31) * drift,
    ly + Math.sin(time * 0.24 + 0.7) * drift * 0.6,
    lz,
  );
  camera.lookAt(lookTarget);

  // jarak aman kamera -> target (aturan MOTION.cameraMinDistance)
  const dist = camera.position.distanceTo(lookTarget);
  if (dist < MOTION.cameraMinDistance) {
    const dir = lookTarget.clone().sub(camera.position).normalize();
    camera.position.copy(lookTarget).addScaledVector(dir, -MOTION.cameraMinDistance);
    camera.lookAt(lookTarget);
  }

  // ---- fog ----
  const fogTarget = cfg.fogDensity;
  let fog = fogTarget;
  if (sc.id === 'E') fog = lerp(fogTarget * 0.55, fogTarget * 1.5, ease('power1.in', inv(u, 0.15, 0.95)));
  scene.fog.density = fog;

  // ---- konteks untuk rig ----
  const ctx = {
    flickerFactor: flickerFactor(time, sc.id),
    ...revealOpacity(time, sc.id),
  };
  RIGS[sc.id]?.update(time, local, ctx);

  // exposure mengikuti kedipan supaya mata ikut berkedip (bukan hanya lampu)
  renderer.toneMappingExposure = 1.12 + 0.06 * Math.sin(time * 0.5);

  renderer.render(scene, camera);
  updateHud(time, sc);
}

/* ==========================================================================
   6. HUD: THUMBNAIL 00:00, BADGE, WATERMARK, SUBTITLE, END CARD
   ========================================================================== */

const el = (id) => document.getElementById(id);

const ui = {
  cover: el('thumbnail-cover-00'),
  coverInner: el('thumbnail-cover-inner'),
  subtitle: el('subtitle-container'),
  subtitleInner: el('subtitle-inner'),
  phraseHost: el('subtitle-phrases'),
  endCard: el('end-card'),
  pill: el('top-brand-pill'),
  pillInner: el('top-brand-pill-inner'),
  watermark: el('center-social-watermark'),
  watermarkInner: el('center-social-watermark-inner'),
};

const PHRASES = TIMELINE.phrases.map((p) => ({
  startSec: p.startSec,
  endSec: p.endSec,
  fadeOutStartSec: p.fadeOutStartSec ?? Math.max(p.startSec, p.endSec - SUBTITLE.fadeOutSec),
  words: p.words.map((w) => ({
    ...w,
    danger: SUBTITLE.dangerWords.includes(w.word.toLowerCase().replace(/[^a-z-]/g, '')),
  })),
  el: null,
  wordEls: [],
}));

const DANGER_SET = new Set(SUBTITLE.dangerWords);

function buildSubtitleDom() {
  const host = ui.phraseHost;
  host.innerHTML = '';
  PHRASES.forEach((phrase, pi) => {
    const div = document.createElement('div');
    div.className = 'subtitle-phrase';
    div.id = `subtitle-phrase-${pi}`;
    phrase.words.forEach((w, wi) => {
      const span = document.createElement('span');
      span.className = 'subtitle-word';
      span.id = `w-${pi}-${wi}`;
      span.textContent = w.word;
      if (w.danger) span.classList.add('is-danger');
      div.appendChild(span);
      phrase.wordEls.push(span);
    });
    host.appendChild(div);
    phrase.el = div;
  });
  // tinggi kapsul: pakai frase terpanjang supaya tidak "melompat" saat berganti
  const lineHeightPx = 48 * 1.34;
  ui.phraseHost.style.minHeight = `${Math.round(lineHeightPx * 2)}px`;
}

function applyBrandTokens() {
  const root = document.documentElement.style;
  root.setProperty('--brand-first', BRAND.firstColor);
  root.setProperty('--brand-second', BRAND.secondColor);
  root.setProperty('--pill-bg', BRAND.pillBg);
  root.setProperty('--pill-border', BRAND.pillBorder);
  root.setProperty('--cream', PALETTE.cream);
  root.setProperty('--highlight', PALETTE.highlight);
  root.setProperty('--danger', PALETTE.danger);

  el('pill-word-first').textContent = BRAND.first;
  el('pill-word-second').textContent = BRAND.second;
  el('watermark-handle').textContent = BRAND.handle;
  el('end-card-first').textContent = BRAND.first;
  el('end-card-second').textContent = BRAND.second;
  el('end-card-handle').textContent = BRAND.handle;
  const meta = document.querySelector('.cover-meta span:last-child');
  if (meta) meta.textContent = `ARSIP 07 · ${Math.round(TIMELINE.totalDurationSec)} DETIK`;
}

/** Subtitle: fade-in per kata 0.13 s (power3.out) + fade-out frase 0.16 s. */
function updateSubtitles(t) {
  // setelah end card muncul, subtitle berhenti total (tidak boleh tumpang tindih)
  if (t >= TIMELINE.endCard.startSec - 0.05) {
    ui.subtitle.style.display = 'none';
    ui.subtitleInner.style.display = 'none';
    return;
  }
  if (t < TIMELINE.thumbnail.subtitleHiddenBeforeSec) {
    ui.subtitleInner.style.display = 'none';
    return;
  }
  ui.subtitleInner.style.display = 'block';

  // frase aktif = frase terakhir yang sudah mulai dan belum habis
  let active = -1;
  for (let i = 0; i < PHRASES.length; i += 1) {
    const p = PHRASES[i];
    if (t >= p.startSec && t <= p.endSec) {
      active = i;
      break;
    }
  }

  ui.subtitle.style.display = active >= 0 ? 'flex' : 'none';

  for (let i = 0; i < PHRASES.length; i += 1) {
    const p = PHRASES[i];
    if (i !== active) {
      if (p.el.classList.contains('is-active')) p.el.classList.remove('is-active');
      continue;
    }
    p.el.classList.add('is-active');

    // fade-out seluruh frase pada 0.16 s terakhir
    const outP = inv(t, p.fadeOutStartSec, p.endSec);
    p.el.style.opacity = outP > 0 ? String(1 - ease(MOTION.easeOut, outP)) : '1';

    for (let w = 0; w < p.words.length; w += 1) {
      const word = p.words[w];
      const inP = inv(t, word.startSec, word.startSec + SUBTITLE.fadeInSec);
      const e = ease(MOTION.easeIn, inP);
      const span = p.wordEls[w];
      span.style.opacity = e.toFixed(3);
      span.style.transform = `translateY(${(SUBTITLE.wordYOffset * (1 - e)).toFixed(2)}px)`;
      const spoken = t >= word.startSec && t <= word.endSec + 0.18;
      span.classList.toggle('is-spoken', spoken);
    }
  }
}

/** Napas halus elemen diam (sin, deterministik dari t). */
function applyBreath(t) {
  const b = Math.sin(t * MOTION.breathHz);
  ui.pillInner.style.transform = `translateY(${(b * 1.6).toFixed(2)}px) scale(${(1 + b * MOTION.breathAmp).toFixed(4)})`;
  ui.watermarkInner.style.transform = `translateY(${(Math.sin(t * MOTION.breathHz * 0.8 + 1.2) * 2.2).toFixed(2)}px)`;
}

function updateHud(t, sc) {
  // thumbnail cover: hanya frame 0 & 1
  const coverVisible = t < TIMELINE.thumbnail.hideAtSec;
  ui.coverInner.style.display = coverVisible ? 'block' : 'none';
  ui.cover.style.opacity = coverVisible ? '1' : '0';

  updateSubtitles(t);
  applyBreath(t);

  // end card: dikendalikan GSAP (opacity), di sini hanya visibilitas tampilan
  const endOn = t >= TIMELINE.endCard.startSec - 0.01;
  ui.endCard.style.visibility = endOn ? 'visible' : 'hidden';
}

/* ==========================================================================
   7. LAYER 2 (partikel kabut & debu) + LAYER 5 (grain) — canvas 2D
   ========================================================================== */

const particleCanvas = el('atmospheric-particles');
const pctx = particleCanvas.getContext('2d');
const dustSprite = (() => {
  const c = makeCanvas(64, 64);
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(226,236,248,0.85)');
  grad.addColorStop(0.4, 'rgba(196,214,236,0.22)');
  grad.addColorStop(1, 'rgba(180,200,220,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
})();

const MOTES = (() => {
  const rnd = mulberry32(9091);
  return Array.from({ length: 110 }, () => ({
    x: rnd() * W,
    y: rnd() * H,
    r: 6 + rnd() * 26,
    a: 0.04 + rnd() * 0.12,
    sp: 0.15 + rnd() * 0.5,
    ph: rnd() * Math.PI * 2,
  }));
})();

const FOG_BLOBS = (() => {
  const rnd = mulberry32(4242);
  return Array.from({ length: 5 }, () => ({
    x: rnd() * W,
    y: rnd() * H,
    r: 380 + rnd() * 420,
    a: 0.022 + rnd() * 0.03,
    sp: 0.06 + rnd() * 0.1,
    ph: rnd() * Math.PI * 2,
  }));
})();

function drawParticles(t, sc) {
  pctx.clearRect(0, 0, W, H);
  // kabut besar
  for (const b of FOG_BLOBS) {
    const x = b.x + Math.sin(t * b.sp + b.ph) * 120;
    const y = b.y + Math.cos(t * b.sp * 0.8 + b.ph) * 60;
    const grad = pctx.createRadialGradient(x, y, 0, x, y, b.r);
    const tint = sc.id === 'E' ? '150,120,130' : '150,170,196';
    grad.addColorStop(0, `rgba(${tint},${b.a * 1.4})`);
    grad.addColorStop(1, `rgba(${tint},0)`);
    pctx.fillStyle = grad;
    pctx.fillRect(0, 0, W, H);
  }
  // debu
  for (const m of MOTES) {
    const x = m.x + Math.sin(t * m.sp + m.ph) * 26;
    const y = (m.y - t * (6 + m.sp * 12)) % H;
    const yy = y < 0 ? y + H : y;
    pctx.globalAlpha = m.a * (0.5 + 0.5 * Math.sin(t * 0.9 + m.ph));
    pctx.drawImage(dustSprite, x - m.r, yy - m.r, m.r * 2, m.r * 2);
  }
  pctx.globalAlpha = 1;
}

const grainCanvas = el('grain-canvas');
const gctx = grainCanvas.getContext('2d');
const GRAIN_TILES = (() => {
  const tiles = [];
  for (let i = 0; i < GRADE.grainTiles; i += 1) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(256, 256);
    const rnd = mulberry32(7000 + i * 131);
    for (let p = 0; p < img.data.length; p += 4) {
      const v = 128 + (rnd() - 0.5) * 190;
      img.data[p] = v;
      img.data[p + 1] = v;
      img.data[p + 2] = v;
      img.data[p + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    tiles.push(c);
  }
  return tiles;
})();

const grainPatterns = GRAIN_TILES.map((c) => gctx.createPattern(c, 'repeat'));

function drawGrain(t) {
  const frame = Math.round(t * FPS);
  const idx = frame % grainPatterns.length;
  const ox = (frame * 37) % 256;
  const oy = (frame * 71) % 256;
  gctx.clearRect(0, 0, W, H);
  gctx.save();
  gctx.translate(-ox, -oy);
  gctx.fillStyle = grainPatterns[idx];
  gctx.fillRect(0, 0, W + 256, H + 256);
  gctx.restore();
}

/* ==========================================================================
   8. GSAP MASTER TIMELINE (satu timeline, di-seek, tanpa play())
   ========================================================================== */

let masterTl = null;
let lastTime = -1;
let drawing = false;

/**
 * Satu-satunya pintu masuk render per-frame.
 * Deterministik & idempoten: boleh dipanggil berkali-kali untuk t yang sama.
 */
function renderAt(t) {
  if (drawing) return;
  drawing = true;
  try {
    const tt = Math.max(0, Math.min(TOTAL, t));
    lastTime = tt;
    applyTime(tt);
    drawParticles(tt, sceneAt(tt));
    drawGrain(tt);
  } finally {
    drawing = false;
  }
}

function initTimeline() {
  masterTl = window.gsap.timeline({ paused: true });

  // durasi total komposisi (span master)
  masterTl.to({ _span: 0 }, { _span: 1, duration: TOTAL, ease: 'none' }, 0);

  // ---- entrance elemen 2D (opacity + y + scale, easing GSAP) ----
  masterTl.fromTo(
    ui.pill,
    { opacity: 0, y: -18, scale: 0.86 },
    { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: MOTION.easePop },
    0.18,
  );

  masterTl.fromTo(
    ui.watermark,
    { opacity: 0, x: 22, scale: 0.94 },
    { opacity: LAYOUT.centerSocialWatermark.opacity, x: 0, scale: 1, duration: 0.7, ease: MOTION.easeIn },
    1.05,
  );

  masterTl.fromTo(
    ui.subtitleInner,
    { opacity: 0, y: 16, scale: 0.97 },
    { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: MOTION.easeIn },
    0.62,
  );

  // cover thumbnail: napas pelan + keluar cepat (tidak menimpa display)
  masterTl.fromTo(
    ui.coverInner,
    { opacity: 0.94, scale: 1.012 },
    { opacity: 1, scale: 1, duration: 0.06, ease: 'none' },
    0,
  );

  // end card
  masterTl.fromTo(
    ui.endCard,
    { opacity: 0, y: 26 },
    { opacity: 1, y: 0, duration: 0.85, ease: MOTION.easeIn },
    TIMELINE.endCard.startSec,
  );

  // stagger masuk untuk ikon sosial (opacity + y + scale)
  const icons = document.querySelectorAll('.wm-icon');
  masterTl.fromTo(
    icons,
    { opacity: 0, y: 10, scale: 0.8 },
    { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: MOTION.easePop, stagger: MOTION.stagger },
    1.25,
  );

  // ---- Hook render: GSAP men-suppress onUpdate saat seek, jadi kita tempel di render() ----
  const gsapRender = masterTl.render.bind(masterTl);
  masterTl.render = (time, suppressEvents, force) => {
    const out = gsapRender(time, suppressEvents, force);
    renderAt(masterTl.time());
    return out;
  };

  // ---- kunci: daftarkan timeline SETELAH semua tween dibuat ----
  window.__timelines = window.__timelines || {};
  window.__timelines['arsip-malam'] = masterTl;
  masterTl.seek(0, false);
  masterTl.pause();
  renderAt(0);
}

/* ==========================================================================
   9. PROTOKOL SEEK HYPERFRAMES
   ========================================================================== */

window.addEventListener('hf-seek', (e) => {
  const t = e?.detail?.time ?? 0;
  // GSAP disinkronkan dulu (entrance 2D), lalu frame 3D digambar dari t yang sama.
  if (masterTl) masterTl.seek(t, false);
  renderAt(t);
});

/* Siapkan build promise untuk renderer berat (dipakai runtime HyperFrames). */
window.__hf = window.__hf || {};
window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady['stage-3d'] = Promise.resolve(true);

/* ==========================================================================
   10. BOOT
   ========================================================================== */

function boot() {
  applyBrandTokens();
  buildSubtitleDom();
  // ukuran kanvas HUD
  particleCanvas.width = W;
  particleCanvas.height = H;
  grainCanvas.width = W;
  grainCanvas.height = H;

  // render satu frame awal supaya tidak ada frame kosong sebelum seek pertama
  renderAt(0);

  // tunggu font supaya pengukuran teks & entrance stabil, lalu daftarkan timeline
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  fontsReady.then(() => initTimeline());

  // fallback: kalau fonts.ready menggantung, tetap daftarkan setelah 1.5 s
  setTimeout(() => {
    if (!masterTl) initTimeline();
  }, 1500);
}

boot();

/* Ekspos untuk audit/skrip eksternal (deterministik, tanpa efek samping). */
window.__arsipMalam = {
  applyTime,
  sceneAt,
  timeline: TIMELINE,
  total: TOTAL,
  renderer,
  scene,
  camera,
};
