#!/usr/bin/env node
/**
 * scripts/build_timeline.mjs
 * ---------------------------------------------------------------------------
 * Menggabungkan hasil audio-first (src/data/audioTimeline.json) dengan niat
 * kreatif (src/data/storyboard.source.json + src/config/horrorConfig.js)
 * menjadi:
 *
 *   src/data/timeline.json  -> dipakai runtime (main.js) untuk kerja kamera,
 *                              subtitle, thumbnail, end card.
 *   STORYBOARD.json         -> dokumen produksi (manusia) dengan detik & frame.
 *
 * Tidak ada angka waktu yang ditulis manual di runtime: semuanya di sini.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const DATA = path.join(ROOT, 'src/data');

const audio = JSON.parse(fs.readFileSync(path.join(DATA, 'audioTimeline.json'), 'utf8'));
const source = JSON.parse(fs.readFileSync(path.join(DATA, 'storyboard.source.json'), 'utf8'));
const words = JSON.parse(fs.readFileSync(path.join(DATA, 'wordTimestamps.json'), 'utf8'));

const round = (n, p = 3) => Number(n.toFixed(p));
const HOLD_TAIL = 3.4; // ekor hening setelah VO terakhir (end card bisa bernapas)
const TOTAL = round(audio.totalDurationSec + HOLD_TAIL);
const byId = new Map(audio.lines.map((l) => [l.id, l]));

const lineStart = (id) => {
  const l = byId.get(id);
  if (!l) throw new Error(`baris VO tidak dikenal: ${id}`);
  return l.startSec;
};

/* ------------------------------------------------------------------ */
/* 1. Batas adegan (dari anchor di storyboard.source.json)             */
/* ------------------------------------------------------------------ */

const scenes = source.scenes.map((s) => ({ ...s }));
let cursor = 0;
for (let i = 0; i < scenes.length; i += 1) {
  const s = scenes[i];
  s.startSec = s.anchor?.start === 0 ? 0 : round(cursor + 0.0001);
  let end;
  if (s.anchor?.endBefore) {
    end = lineStart(s.anchor.endBefore.line) - s.anchor.endBefore.lead;
  } else if (s.anchor?.durationFallback) {
    end = s.startSec + s.anchor.durationFallback;
  } else {
    end = TOTAL; // adegan terakhir
  }
  s.endSec = round(Math.max(s.startSec + 2, end));
  s.durationSec = round(s.endSec - s.startSec);
  cursor = s.endSec;
}
// adegan terakhir selalu menutup tepat di akhir master
scenes[scenes.length - 1].endSec = round(TOTAL);
scenes[scenes.length - 1].durationSec = round(TOTAL - scenes[scenes.length - 1].startSec);

const sceneOf = (sec) => {
  for (let i = scenes.length - 1; i >= 0; i -= 1) if (sec >= scenes[i].startSec - 0.0001) return scenes[i];
  return scenes[0];
};

/* ------------------------------------------------------------------ */
/* 2. Beats -> detik absolut                                          */
/* ------------------------------------------------------------------ */

const beats = [];
for (const s of scenes) {
  for (const b of s.beats ?? []) {
    let t;
    if (b.at === 'scene') t = s.startSec + b.offset;
    else if (b.at.startsWith('line:')) t = lineStart(b.at.slice(5)) + b.offset;
    else t = Number(b.at);
    beats.push({
      scene: s.id,
      timeSec: round(Math.min(TOTAL, Math.max(0, t))),
      frame: Math.round(Math.min(TOTAL, Math.max(0, t)) * 30),
      action: b.action,
    });
  }
}
beats.sort((a, b) => a.timeSec - b.timeSec);

/* ------------------------------------------------------------------ */
/* 3. Subtitle: frase + kata (dari wordTimestamps.json)               */
/* ------------------------------------------------------------------ */

const phrases = words.phrases.map((p) => {
  const sc = sceneOf(p.startSec);
  return {
    ...p,
    startFrame: Math.round(p.startSec * 30),
    endFrame: Math.max(Math.round(p.startSec * 30) + 1, Math.round(p.endSec * 30)),
    scene: sc.id,
    // fade-out seluruh frase: 0.16 s terakhir sebelum frase berakhir
    fadeOutStartSec: round(Math.max(p.startSec, p.endSec - 0.16)),
  };
});

/* ------------------------------------------------------------------ */
/* 4. Thumbnail window + end card + flicker                            */
/* ------------------------------------------------------------------ */

const FPS = 30;
const thumbnail = {
  startSec: 0,
  endSec: 0.07,
  startFrame: 0,
  endFrame: 1,
  visibleOnFrames: [0, 1],
  hideAtSec: 0.07,
  subtitleHiddenBeforeSec: 0.07,
};

const lastVo = audio.lines[audio.lines.length - 1];
const lastPhraseEnd = phrases.reduce((m, p) => Math.max(m, p.endSec), 0);
const endCard = {
  startSec: round(Math.min(Math.max(lastPhraseEnd + 0.28, TOTAL - 5.2), TOTAL - 2.8)),
  endSec: TOTAL,
};

// Kedipan lampu dihitung dari beat scene C supaya selalu sinkron dengan narasi
const sceneC = scenes.find((s) => s.id === 'C');
const flickerBeats = (sceneC?.beats ?? [])
  .filter((b) => /kedipan/i.test(b.action))
  .map((b) => {
    const t = b.at === 'scene' ? sceneC.startSec + b.offset : lineStart(b.at.slice(5)) + b.offset;
    const m = b.action.match(/\(([\d.]+)\s*s\)/);
    return { start: round(t), duration: m ? Number(m[1]) : 0.4 };
  });

/* ------------------------------------------------------------------ */
/* 5. timeline.json (runtime)                                          */
/* ------------------------------------------------------------------ */

const sceneRender = scenes.map((s) => ({
  id: s.id,
  name: s.name,
  title: s.title,
  startSec: s.startSec,
  endSec: s.endSec,
  durationSec: s.durationSec,
  cameraMove: s.cameraMove,
  lighting: s.lighting,
  summary: s.summary,
}));

const timeline = {
  generatedBy: 'scripts/build_timeline.mjs',
  title: source.title,
  width: 1080,
  height: 1920,
  fps: FPS,
  totalDurationSec: TOTAL,
  totalFrames: Math.round(TOTAL * FPS),
  thumbnail,
  endCard,
  flickerBeats,
  scenes: sceneRender,
  lines: audio.lines,
  phrases,
  words: words.words,
  beats,
  audioEvents: audio.events,
};

fs.writeFileSync(path.join(DATA, 'timeline.json'), `${JSON.stringify(timeline, null, 2)}\n`);

/* Modul ES untuk runtime: tanpa fetch, tanpa import JSON — selalu siap di file:// */
fs.writeFileSync(
  path.join(DATA, 'timeline.js'),
  `/** AUTO-GENERATED oleh scripts/build_timeline.mjs — jangan diedit tangan. */\n` +
  `export default ${JSON.stringify(timeline)};\n`,
);

/* Sinkronkan data-duration / data-fps di index.html dengan audio master. */
const indexPath = path.join(ROOT, 'index.html');
if (fs.existsSync(indexPath)) {
  let html = fs.readFileSync(indexPath, 'utf8');
  const before = html;
  html = html.replace(/(data-duration=")([\d.]+)(")/, `$1${TOTAL}$3`);
  html = html.replace(/(id="root"[\s\S]*?data-fps=")(\d+)(")/, `$1${FPS}$3`);
  if (html !== before) {
    fs.writeFileSync(indexPath, html);
    console.log('[timeline] index.html: data-duration ->', TOTAL, '| data-fps ->', FPS);
  }
}

/* ------------------------------------------------------------------ */
/* 6. STORYBOARD.json (dokumen produksi)                               */
/* ------------------------------------------------------------------ */

const storyboard = {
  project: 'horror-3d-studio — HyperFrames Engine',
  title: source.title,
  channel: source.channel,
  logline: source.logline,
  genre: source.genre,
  format: {
    width: 1080,
    height: 1920,
    fps: FPS,
    durationSec: TOTAL,
    totalFrames: Math.round(TOTAL * FPS),
    aspect: '9:16',
  },
  generatedBy: 'scripts/build_timeline.mjs (audio-first: durasi tiap adegan = durasi VO asli)',
  audioMaster: audio.mix,
  scenes: scenes.map((s) => {
    const lines = audio.lines.filter((l) => l.scene === s.id);
    return {
      id: s.id,
      name: s.name,
      title: s.title,
      summary: s.summary,
      timing: {
        startSec: s.startSec,
        endSec: s.endSec,
        durationSec: s.durationSec,
        startFrame: Math.round(s.startSec * FPS),
        endFrame: Math.round(s.endSec * FPS),
      },
      cameraMove: s.cameraMove,
      lighting: s.lighting,
      narration: lines.map((l) => ({
        line: l.id,
        startSec: l.startSec,
        endSec: l.endSec,
        text: l.text,
      })),
      beats: beats.filter((b) => b.scene === s.id),
      sfx: s.sfx ?? [],
      danger: s.danger ?? null,
    };
  }),
  subtitles: {
    rule: '5–6 kata per frasa, maks 2 baris, fade-in per kata 0.13 s (power3.out), fade-out frase 0.16 s (power2.in)',
    phrases: phrases.map((p) => ({
      startSec: p.startSec,
      endSec: p.endSec,
      scene: p.scene,
      text: p.text,
      words: p.words.map((w) => ({ word: w.word, startSec: w.startSec, endSec: w.endSec })),
    })),
  },
  thumbnail: {
    frames: [0, 1],
    hideAtSec: thumbnail.hideAtSec,
    contains: ['judul kontras tinggi', 'badge kategori', 'sudut kamera 3D paling mencekam'],
    note: 'subtitle-container disembunyikan pada t < 0.07 s agar cover bersih',
  },
  audio: {
    vo: {
      voice: 'id-ID pria, rate -5%, pitch -3Hz (edge-tts) / Arena TTS id-ID',
      sources: audio.voSources,
      lineCount: audio.lines.length,
      sourcesNote:
        audio.voSources.includes('placeholder-wav')
          ? 'sebagian baris masih placeholder — jalankan ulang pipeline setelah VO tersedia'
          : 'semua baris memakai VO asli yang terukur',
    },
    design: {
      drone: 'sub-bass 55–85 Hz kontinu (tanpa jeda hening)',
      risers: audio.events.risersSec,
      stings: audio.events.stingsSec,
      bells: audio.events.bellsSec,
      lufs: audio.mix.targetLufs,
    },
  },
};

fs.writeFileSync(path.join(ROOT, 'STORYBOARD.json'), `${JSON.stringify(storyboard, null, 2)}\n`);

/* ------------------------------------------------------------------ */
/* 7. Ringkasan konsol                                                 */
/* ------------------------------------------------------------------ */

console.log('[timeline] total', TOTAL, 's /', Math.round(TOTAL * FPS), 'frame');
for (const s of scenes) {
  console.log(`  ${s.id} ${s.name.padEnd(14)} ${String(s.startSec).padStart(6)}s → ${String(s.endSec).padStart(6)}s  (${s.durationSec}s)`);
}
console.log('[timeline] frase subtitle:', phrases.length, '| beats:', beats.length, '| kedipan:', flickerBeats.length);
console.log('[timeline] end card mulai:', endCard.startSec, 's');
