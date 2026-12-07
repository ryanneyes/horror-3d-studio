#!/usr/bin/env node
/**
 * scripts/build_horror_audio.mjs
 * ---------------------------------------------------------------------------
 * FASE 3 — AUDIO-FIRST PIPELINE
 *
 * Dijalankan SEBELUM timeline animasi dirakit. Semua durasi adegan di
 * STORYBOARD.json dan src/config/horrorConfig.js diturunkan dari hasil skrip ini.
 *
 * Yang dikerjakan:
 *  1. Ukur durasi tiap klip VO (`public/audio/vo/vo_XX.mp3`).
 *  2. Hitung timestamp per-kata (`startSec`/`endSec`) -> src/data/wordTimestamps.json
 *     - Jika `edge-tts` + jaringan tersedia: pakai WordBoundary asli (id-ID-ArdiNeural,
 *       rate -5%, pitch -3Hz).
 *     - Jika tidak: estimasi deterministik dari bobot suku kata (kalkulator suku kata)
 *       terhadap durasi klip VO yang benar-benar terukur.
 *     - Jika klip VO hilang sama sekali: generate WAV valid (placeholder) dengan durasi
 *       hasil kalkulator suku kata, sehingga build TIDAK PERNAH gagal.
 *  3. Desain suara horor berlapis dengan ffmpeg: sub-bass drone 55–85 Hz, room tone,
 *     dua tension riser, dentang jam, clock tick, creepy sting.
 *  4. Campur VO + ambience dengan auto-ducking (sidechaincompress) -> -14 LUFS
 *     -> public/audio/horror_master_mix.mp3
 *  5. Tulis src/data/audioTimeline.json (sumber kebenaran waktu untuk storyboard).
 *
 * Pemakaian:
 *   node scripts/build_horror_audio.mjs            # pakai klip VO yang ada
 *   node scripts/build_horror_audio.mjs --edge-tts # coba edge-tts dulu
 *   node scripts/build_horror_audio.mjs --placeholder # paksa fallback WAV
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const VO_DIR = path.join(ROOT, 'public/audio/vo');
const AUDIO_DIR = path.join(ROOT, 'public/audio');
const BUILD_DIR = path.join(AUDIO_DIR, '.build');
const DATA_DIR = path.join(ROOT, 'src/data');

const FFMPEG = process.env.HYPERFRAMES_FFMPEG_PATH || process.env.FFMPEG_PATH || 'ffmpeg';
const FFPROBE = process.env.HYPERFRAMES_FFPROBE_PATH || process.env.FFPROBE_PATH || 'ffprobe';
const SAMPLE_RATE = 44100;
const CHANNELS = 2;

const args = new Set(process.argv.slice(2));
const FORCE_PLACEHOLDER = args.has('--placeholder');
const TRY_EDGE_TTS = args.has('--edge-tts');

const log = (...a) => console.log('[audio]', ...a);
const ensure = (d) => fs.mkdirSync(d, { recursive: true });
const run = (bin, argv, opts = {}) => {
  try {
    return execFileSync(bin, argv, { stdio: ['ignore', 'pipe', 'pipe'], ...opts });
  } catch (err) {
    const stderr = err.stderr ? err.stderr.toString() : '';
    console.error(`[audio] ${path.basename(bin)} gagal:`, stderr.slice(-1200) || err.message);
    throw err;
  }
};

ensure(VO_DIR);
ensure(AUDIO_DIR);
ensure(BUILD_DIR);
ensure(DATA_DIR);

function probeDuration(file) {
  const out = run(FFPROBE, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    file,
  ]).toString().trim();
  const d = Number.parseFloat(out);
  if (!Number.isFinite(d) || d <= 0) throw new Error(`durasi tidak terbaca: ${file}`);
  return d;
}

const round = (n, p = 3) => Number(n.toFixed(p));

/* ------------------------------------------------------------------ */
/* 1. Kalkulator suku kata Bahasa Indonesia                            */
/* ------------------------------------------------------------------ */

const VOWELS = /[aiueo]/;

/**
 * Hitung suku kata sebuah kata Indonesia.
 * Aturan kasar tapi stabil: jumlah gugus vokal (diftong ai/au/oi/eo dihitung 1),
 * minimal 1, dan kata > 8 huruf tanpa vokal dianggap 1.
 */
export function countSyllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  let groups = 0;
  let i = 0;
  while (i < w.length) {
    if (VOWELS.test(w[i])) {
      groups += 1;
      // diftong: vokal diikuti vokal lain dalam pasangan yang lazim dianggap satu bunyi
      const pair = w.slice(i, i + 2);
      if (['ai', 'au', 'oi', 'ei', 'eo', 'ua', 'ia'].includes(pair) && i + 1 < w.length) {
        i += 2;
        continue;
      }
      i += 1;
    } else {
      i += 1;
    }
  }
  return Math.max(1, groups);
}

/** Bobot relatif sebuah kata: suku kata + biaya jeda antar kata. */
function wordWeight(word) {
  const clean = word.replace(/[^\p{L}\p{N}]/gu, '');
  const syl = countSyllables(clean) || 1;
  return syl + 1.35; // + biaya artikulasi/jeda
}

const LEAD_IN = 0.07;   // jeda sebelum kata pertama (detik)
const TAIL_OUT = 0.1;   // jeda setelah kata terakhir

/**
 * Distribusikan kata-kata sebuah baris ke dalam durasi klip (mulai pada `startSec`).
 * Deterministik: fungsi murni dari teks + durasi.
 */
export function distributeWords(text, startSec, durationSec) {
  const words = text.split(/\s+/).filter(Boolean);
  const usable = Math.max(0.2, durationSec - LEAD_IN - TAIL_OUT);
  const weights = words.map(wordWeight);
  const total = weights.reduce((a, b) => a + b, 0);
  let cursor = startSec + LEAD_IN;
  return words.map((word, idx) => {
    const span = (weights[idx] / total) * usable;
    // kata yang sangat pendek ("di", "dan") tetap mendapat durasi minimum yang layak
    const dur = Math.max(0.12, span * 0.82);
    const entry = {
      word,
      startSec: round(cursor),
      endSec: round(cursor + dur),
      syllables: countSyllables(word),
    };
    cursor += span;
    return entry;
  });
}

/* ------------------------------------------------------------------ */
/* 2. Sumber VO: edge-tts / klip tersedia / placeholder WAV            */
/* ------------------------------------------------------------------ */

function edgeTtsAvailable() {
  try {
    run('edge-tts', ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Jalankan edge-tts untuk satu baris dan tangkap WordBoundary asli.
 * Mengembalikan { ok, durationSec, boundaries } atau { ok:false }.
 */
function synthesizeWithEdgeTts(line, outFile) {
  const boundaryFile = outFile.replace(/\.mp3$/, '.boundary.jsonl');
  try {
    run('edge-tts', [
      '--voice', 'id-ID-ArdiNeural',
      '--rate=-5%', '--pitch=-3Hz',
      '--text', line.text,
      '--write-media', outFile,
      '--write-subtitles', boundaryFile,
    ], { timeout: 120_000 });
    const duration = probeDuration(outFile);
    // VTT/JSONL WordBoundary (offset dalam 100-nanosecond unit pada JSONL)
    const boundaries = fs.existsSync(boundaryFile)
      ? fs.readFileSync(boundaryFile, 'utf8')
        .split('\n').filter(Boolean)
        .map((l) => { try { return JSON.parse(l); } catch { return null; } })
        .filter((b) => b && (b.type === 'WordBoundary' || b.WordBoundary))
        .map((b) => {
          const raw = b.offset ?? b.Offset ?? 0;
          const dur = b.duration ?? b.Duration ?? 0;
          const unit = raw > 1e6 ? 1e7 : 1000; // ticks (1e7/detik) atau ms
          return {
            word: b.text ?? b.Text ?? '',
            startSec: raw / unit,
            endSec: (raw + dur) / unit,
          };
        })
      : [];
    return { ok: true, durationSec: duration, boundaries };
  } catch (err) {
    log(`  edge-tts gagal untuk ${line.id}: ${String(err.message).split('\n')[0]}`);
    return { ok: false };
  }
}

/** Tulis WAV 16-bit mono yang valid (fallback supaya build tidak pernah gagal). */
function writePlaceholderWav(file, durationSec, seed = 1) {
  const sr = 22050;
  const n = Math.max(1, Math.floor(durationSec * sr));
  const data = Buffer.alloc(n * 2);
  let phase = 0;
  let rng = seed * 2654435761 % 4294967296;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) % 4294967296;
    return rng / 4294967296 - 0.5;
  };
  for (let i = 0; i < n; i += 1) {
    const t = i / sr;
    // "murmur" deterministik: noise terfilter + envelope per 0.18s (ritme suku kata)
    const syllableEnvelope = 0.45 + 0.55 * Math.abs(Math.sin(Math.PI * t / 0.18));
    const fade = Math.min(1, t / 0.08) * Math.min(1, (durationSec - t) / 0.15);
    phase += (2 * Math.PI * (110 + 18 * Math.sin(2 * Math.PI * 0.7 * t))) / sr;
    const v = (0.16 * Math.sin(phase) + 0.05 * rand()) * syllableEnvelope * Math.max(0, fade);
    data.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 32767))), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sr, 24);
  header.writeUInt32LE(sr * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([header, data]));
  return durationSec;
}

/* ------------------------------------------------------------------ */
/* 3. Penempatan baris pada timeline master (audio-first)              */
/* ------------------------------------------------------------------ */

const script = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/script.json'), 'utf8'));

log('naskah:', script.lines.length, 'baris |', script.lines.reduce((a, l) => a + l.text.split(/\s+/).length, 0), 'kata');

let edgeTtsWorks = false;
if (TRY_EDGE_TTS && !FORCE_PLACEHOLDER) {
  edgeTtsWorks = edgeTtsAvailable();
  log('edge-tts tersedia:', edgeTtsWorks);
} else {
  log('edge-tts: dilewati (pakai klip VO lokal / fallback)');
}

/* Kalibrasi tempo: bobot suku kata per detik diukur dari klip VO yang benar-benar ada. */
const SPEECH_RATE = (() => {
  let w = 0;
  let d = 0;
  for (const line of script.lines) {
    const f = [path.join(VO_DIR, `${line.id}.mp3`), path.join(VO_DIR, `${line.id}.wav`)].find((p) => fs.existsSync(p));
    if (!f) continue;
    try {
      d += probeDuration(f);
      w += line.text.split(/\s+/).reduce((a, x) => a + wordWeight(x), 0);
    } catch { /* abaikan klip rusak */ }
  }
  const rate = d > 0 ? w / d : 3.4;
  log(`kalibrasi tempo VO: ${rate.toFixed(2)} bobot-kata/detik dari ${d.toFixed(1)} s audio terukur`);
  return rate;
})();

const lines = [];
for (const line of script.lines) {
  const mp3 = path.join(VO_DIR, `${line.id}.mp3`);
  const wav = path.join(VO_DIR, `${line.id}.wav`);
  const file = fs.existsSync(mp3) ? mp3 : (fs.existsSync(wav) ? wav : null);

  let source = 'local';
  let durationSec = null;
  let boundaries = [];

  if (edgeTtsWorks) {
    const res = synthesizeWithEdgeTts(line, mp3);
    if (res.ok) {
      durationSec = res.durationSec;
      boundaries = res.boundaries;
      source = 'edge-tts';
    }
  }

  if (durationSec == null && file && !FORCE_PLACEHOLDER) {
    durationSec = probeDuration(file);
    source = path.extname(file) === '.wav' ? 'local-wav' : 'local-arena-tts';
  }

  if (durationSec == null) {
    // fallback: durasi dari kalkulator suku kata, dikalibrasi ke tempo VO asli bila ada
    const est = Math.max(0.9, line.text.split(/\s+/).reduce((a, w) => a + wordWeight(w), 0) / SPEECH_RATE);
    const fallbackFile = path.join(VO_DIR, `${line.id}.placeholder.wav`);
    durationSec = writePlaceholderWav(fallbackFile, est, line.id.length);
    source = 'placeholder-wav';
    line.__file = fallbackFile;
    log(`  ${line.id}: tidak ada VO -> placeholder ${est.toFixed(2)}s`);
  }

  lines.push({ ...line, file: line.__file || file, source, durationSec: round(durationSec), boundaries });
}

// Penempatan: hormati windowStart, tapi tidak boleh menabrak baris sebelumnya.
const SCRIPT_GAP = 0.34;
let cursor = 0;
for (const line of lines) {
  const start = Math.max(line.windowStart, cursor + SCRIPT_GAP);
  line.startSec = round(start);
  line.endSec = round(start + line.durationSec);
  cursor = line.endSec;
}

// Scene E (puncak, tanpa narasi) + ekor penutup ditentukan dari baris terakhir.
const last = lines[lines.length - 1];
const TOTAL = 86.4 >= last.endSec + 1.2 ? 86.4 : round(Math.ceil(last.endSec + 1.2));
lines[0].startSec = Math.max(1.2, lines[0].startSec);

log('total durasi master:', TOTAL, 's | baris terakhir selesai di', last.endSec, 's');

/* ------------------------------------------------------------------ */
/* 4. Timestamp per kata                                               */
/* ------------------------------------------------------------------ */

const words = [];
for (const line of lines) {
  let entries;
  if (line.boundaries && line.boundaries.length >= 2) {
    entries = line.boundaries.map((b) => ({
      word: b.word,
      startSec: round(line.startSec + b.startSec),
      endSec: round(line.startSec + b.endSec),
      syllables: countSyllables(b.word),
    }));
  } else {
    entries = distributeWords(line.text, line.startSec, line.durationSec);
  }
  line.words = entries;
  for (const w of entries) {
    words.push({
      line: line.id,
      scene: line.scene,
      word: w.word,
      startSec: w.startSec,
      endSec: w.endSec,
      startFrame: Math.round(w.startSec * 30),
      endFrame: Math.max(Math.round(w.startSec * 30) + 1, Math.round(w.endSec * 30)),
      syllables: w.syllables,
      estimated: !(line.boundaries && line.boundaries.length >= 2),
    });
  }
}

// Frase subtitle: 5–7 kata, maksimal 2 baris (aturan subtitle di spesifikasi).
const phrases = [];
const MAX_WORDS = 6;
for (const line of lines) {
  const ws = line.words;
  for (let i = 0; i < ws.length; i += MAX_WORDS) {
    const chunk = ws.slice(i, i + MAX_WORDS);
    if (!chunk.length) continue;
    const start = chunk[0].startSec;
    const end = chunk[chunk.length - 1].endSec + 0.42;
    if (end - start < 0.45) continue;
    phrases.push({
      line: line.id,
      scene: line.scene,
      startSec: round(start),
      endSec: round(end),
      text: chunk.map((w) => w.word).join(' '),
      words: chunk.map((w) => ({ word: w.word, startSec: w.startSec, endSec: w.endSec })),
    });
  }
}

fs.writeFileSync(
  path.join(DATA_DIR, 'wordTimestamps.json'),
  `${JSON.stringify({
    generatedBy: 'scripts/build_horror_audio.mjs',
    fps: 30,
    totalDurationSec: TOTAL,
    sources: [...new Set(lines.map((l) => l.source))],
    lines: lines.map((l) => ({ id: l.id, scene: l.scene, startSec: l.startSec, endSec: l.endSec, text: l.text, source: l.source })),
    phrases,
    words,
  }, null, 2)}\n`,
);
log('wordTimestamps.json:', words.length, 'kata,', phrases.length, 'frase subtitle');

/* ------------------------------------------------------------------ */
/* 5. Sintesis lapisan ambience dengan ffmpeg                          */
/* ------------------------------------------------------------------ */

const at = (ms) => `adelay=${ms}|${ms}`;
/** lavfi memecah argumen pada koma: escape agar ekspresi matematis aman. */
const esc = (expr) => expr.replace(/,/g, '\\,');
const EVENTS = {
  // Dentang jam: satu kali di hook, satu kali di penutup (motif "2:17")
  bells: [lines[0].startSec + 0.15, TOTAL - 4.6],
  // Risers: menuju kedipan ketiga (scene C) dan menuju puncak (scene E)
  risers: [
    { start: 37.4, dur: 6.6, gain: 0.55 },
    { start: 55.4, dur: 8.2, gain: 0.85 },
  ],
  stings: [
    { start: 43.2, dur: 3.6, gain: 0.9 },   // kedipan ketiga
    { start: 62.0, dur: 5.0, gain: 1.0 },   // sosok di cermin/pintu
    { start: TOTAL - 6.0, dur: 3.2, gain: 0.75 },
  ],
  ticks: (() => {
    // detak jam tangan selama scene C & D, tiap 1.0 s, mulut pelan
    const out = [];
    for (let t = 32.6; t < 57.4; t += 1.0) out.push(round(t));
    return out;
  })(),
};

function synthDrone(file) {
  // dua sinus sub-bass + harmonik lembut + brown noise, dengan swell sangat lambat
  const expr = [
    '0.30*sin(2*PI*55*t)',
    '0.19*sin(2*PI*82.41*t)',
    '0.08*sin(2*PI*110.0*t)',
    '0.04*sin(2*PI*164.8*t)',
  ].join('+');
  run(FFMPEG, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', `aevalsrc=${esc(expr)}:s=${SAMPLE_RATE}:d=${TOTAL}`,
    '-f', 'lavfi', '-i', `anoisesrc=color=brown:s=${SAMPLE_RATE}:d=${TOTAL}:a=0.5`,
    '-filter_complex',
    `[1:a]lowpass=f=180,lowpass=f=180,volume=0.30[noise];` +
    `[0:a][noise]amix=inputs=2:normalize=0,` +
    `tremolo=f=0.1:d=0.55,` +
    `volume='0.55+0.45*sin(2*PI*t/${TOTAL})':eval=frame,` +
    `lowpass=f=240,alimiter=limit=0.9[out]`,
    '-map', '[out]', '-ac', String(CHANNELS), '-ar', String(SAMPLE_RATE), file,
  ]);
}

function synthRoom(file) {
  run(FFMPEG, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', `anoisesrc=color=pink:s=${SAMPLE_RATE}:d=${TOTAL}:a=0.35`,
    '-af', 'bandpass=f=420:width_type=o:w=1.2,volume=0.10,tremolo=f=0.11:d=0.4',
    '-ac', String(CHANNELS), '-ar', String(SAMPLE_RATE), file,
  ]);
}

function synthBell(file) {
  // dentang tunggal: fundamental 98 Hz + partial, decay eksponensial 3.4 s
  const expr = [
    '0.5*sin(2*PI*98*t)*exp(-1.5*t)',
    '0.28*sin(2*PI*196*t)*exp(-2.0*t)',
    '0.16*sin(2*PI*293*t)*exp(-2.6*t)',
    '0.10*sin(2*PI*440*t)*exp(-3.4*t)',
    '0.06*sin(2*PI*587*t)*exp(-4.6*t)',
  ].join('+');
  run(FFMPEG, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', `aevalsrc=${esc(expr)}:s=${SAMPLE_RATE}:d=3.6`,
    '-af', 'aecho=0.8:0.9:120|280:0.32|0.18,volume=1.0',
    '-ac', String(CHANNELS), '-ar', String(SAMPLE_RATE), file,
  ]);
}

function synthRiser(file, dur, gain) {
  // chirp naik + noise yang menguat: f(t) = f0 + k*t  -> fase 2*PI*(f0*t + k*t^2/2)
  const f0 = 58;
  const k = 14; // Hz per detik
  const expr = `(0.30*sin(2*PI*(${f0}*t + ${k / 2}*t*t)) + 0.10*sin(2*PI*(2*(${f0}*t + ${k / 2}*t*t))))*pow(t/${dur},1.6)`;
  run(FFMPEG, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', `aevalsrc=${esc(expr)}:s=${SAMPLE_RATE}:d=${dur}`,
    '-f', 'lavfi', '-i', `anoisesrc=color=white:s=${SAMPLE_RATE}:d=${dur}:a=0.5`,
    '-filter_complex',
    `[1:a]highpass=f=900,lowpass=f=7000,volume='pow(t/${dur},2.2)*0.22':eval=frame[n];` +
    `[0:a][n]amix=inputs=2:normalize=0,volume=${gain},afade=t=in:st=0:d=0.4,afade=t=out:st=${Math.max(0, dur - 0.35)}:d=0.35[out]`,
    '-map', '[out]', '-ac', String(CHANNELS), '-ar', String(SAMPLE_RATE), file,
  ]);
}

function synthSting(file, dur, gain) {
  // screech turun + noise burst + body rendah
  const expr = [
    '0.42*sin(2*PI*(2400*exp(-1.9*t))*t)*exp(-2.4*t)',
    '0.30*sin(2*PI*(1180*exp(-1.2*t))*t)*exp(-1.8*t)',
    '0.34*sin(2*PI*61*t)*exp(-1.1*t)',
  ].join('+');
  run(FFMPEG, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', `aevalsrc=${esc(expr)}:s=${SAMPLE_RATE}:d=${dur}`,
    '-f', 'lavfi', '-i', `anoisesrc=color=white:s=${SAMPLE_RATE}:d=${dur}:a=0.6`,
    '-filter_complex',
    `[1:a]highpass=f=1800,volume='exp(-7*t)*0.30':eval=frame[n];` +
    `[0:a][n]amix=inputs=2:normalize=0,volume=${gain},alimiter=limit=0.95[out]`,
    '-map', '[out]', '-ac', String(CHANNELS), '-ar', String(SAMPLE_RATE), file,
  ]);
}

function synthTick(file) {
  run(FFMPEG, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', `anoisesrc=color=white:s=${SAMPLE_RATE}:d=0.14:a=0.9`,
    '-af', 'bandpass=f=2800:width_type=o:w=2.2,volume=0.35,afade=t=out:st=0.02:d=0.1',
    '-ac', String(CHANNELS), '-ar', String(SAMPLE_RATE), file,
  ]);
}

log('sintesis ambience (drone, room, bell, riser, sting, tick)…');
const F = (n) => path.join(BUILD_DIR, n);
synthDrone(F('drone.wav'));
synthRoom(F('room.wav'));
synthBell(F('bell.wav'));
synthTick(F('tick.wav'));
EVENTS.risers.forEach((r, i) => synthRiser(F(`riser_${i}.wav`), r.dur, r.gain));
EVENTS.stings.forEach((s, i) => synthSting(F(`sting_${i}.wav`), s.dur, s.gain));

/* Campur semua event menjadi satu track ambience. */
{
  const inputs = [];
  const filters = [];
  let idx = 0;

  inputs.push('-i', F('drone.wav'));
  filters.push(`[${idx}:a]volume=0.85[a${idx}]`);
  const labels = [`[a${idx}]`];
  idx += 1;

  inputs.push('-i', F('room.wav'));
  filters.push(`[${idx}:a]volume=0.9[a${idx}]`);
  labels.push(`[a${idx}]`);
  idx += 1;

  const add = (wav, atSec, vol = 1) => {
    inputs.push('-i', wav);
    const ms = Math.round(atSec * 1000);
    filters.push(`[${idx}:a]${at(ms)},volume=${vol}[a${idx}]`);
    labels.push(`[a${idx}]`);
    idx += 1;
  };

  EVENTS.bells.forEach((t, i) => add(F('bell.wav'), t, i === 0 ? 0.95 : 1.0));
  EVENTS.risers.forEach((r, i) => add(F(`riser_${i}.wav`), r.start, 1));
  EVENTS.stings.forEach((s, i) => add(F(`sting_${i}.wav`), s.start, 1));
  EVENTS.ticks.forEach((t) => add(F('tick.wav'), t, 0.55));

  filters.push(`${labels.join('')}amix=inputs=${labels.length}:normalize=0:dropout_transition=0,` +
    `atrim=0:${TOTAL},alimiter=limit=0.97[amb]`);

  run(FFMPEG, [
    '-hide_banner', '-loglevel', 'error', '-y',
    ...inputs,
    '-filter_complex', filters.join(';'),
    '-map', '[amb]', '-ac', String(CHANNELS), '-ar', String(SAMPLE_RATE),
    F('ambience.wav'),
  ]);
}

/* ------------------------------------------------------------------ */
/* 6. Track VO: susun klip pada offset, proses, lalu duck ambience     */
/* ------------------------------------------------------------------ */

{
  const inputs = [];
  const filters = [];
  let idx = 0;
  const labels = [];
  for (const line of lines) {
    inputs.push('-i', line.file);
    const ms = Math.round(line.startSec * 1000);
    filters.push(
      `[${idx}:a]aresample=${SAMPLE_RATE},aformat=channel_layouts=stereo,` +
      `${at(ms)},volume=1.0[vo${idx}]`,
    );
    labels.push(`[vo${idx}]`);
    idx += 1;
  }
  filters.push(
    `${labels.join('')}amix=inputs=${labels.length}:normalize=0:dropout_transition=0,` +
    `atrim=0:${TOTAL},` +
    `highpass=f=88,` +                                  // bersihkan rumble, beri ruang untuk drone
    `equalizer=f=320:t=q:w=0.9:g=-1.6,` +               // kurangi "kotak" di low-mid
    `equalizer=f=2900:t=q:w=1.4:g=1.2,` +               // kejelasan konsonan
    `acompressor=threshold=0.16:ratio=3.2:attack=6:release=180:makeup=1.5,` +
    `alimiter=limit=0.95[vo]`,
  );
  run(FFMPEG, [
    '-hide_banner', '-loglevel', 'error', '-y',
    ...inputs,
    '-filter_complex', filters.join(';'),
    '-map', '[vo]', '-ac', String(CHANNELS), '-ar', String(SAMPLE_RATE),
    F('vo_track.wav'),
  ]);
}

log('mixdown + auto-ducking…');
run(FFMPEG, [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-i', F('vo_track.wav'),
  '-i', F('ambience.wav'),
  '-filter_complex',
  `[1:a]volume=1.0[amb];` +
  `[amb][0:a]sidechaincompress=threshold=0.045:ratio=4.5:attack=35:release=520:makeup=1[ambduck];` +
  `[0:a][ambduck]amix=inputs=2:normalize=0:dropout_transition=0,` +
  `loudnorm=I=-14:TP=-1.5:LRA=9:print_format=summary,` +
  `alimiter=limit=0.97,aresample=${SAMPLE_RATE}[out]`,
  '-map', '[out]', '-ac', String(CHANNELS), '-ar', String(SAMPLE_RATE),
  path.join(AUDIO_DIR, 'horror_master_mix.wav'),
]);

run(FFMPEG, [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-i', path.join(AUDIO_DIR, 'horror_master_mix.wav'),
  '-codec:a', 'libmp3lame', '-b:a', '192k',
  path.join(AUDIO_DIR, 'horror_master_mix.mp3'),
]);

const masterDur = probeDuration(path.join(AUDIO_DIR, 'horror_master_mix.mp3'));
log('master mix:', round(masterDur, 2), 's ->', 'public/audio/horror_master_mix.mp3');

/* ------------------------------------------------------------------ */
/* 7. Tulis timeline audio (sumber kebenaran untuk storyboard)          */
/* ------------------------------------------------------------------ */

fs.writeFileSync(
  path.join(DATA_DIR, 'audioTimeline.json'),
  `${JSON.stringify({
    generatedBy: 'scripts/build_horror_audio.mjs',
    fps: 30,
    width: 1080,
    height: 1920,
    totalDurationSec: round(masterDur, 2),
    voSources: [...new Set(lines.map((l) => l.source))],
    lines: lines.map((l) => ({
      id: l.id, scene: l.scene, startSec: l.startSec, endSec: l.endSec,
      durationSec: l.durationSec, source: l.source, text: l.text,
    })),
    events: {
      bellsSec: EVENTS.bells.map((t) => round(t)),
      risersSec: EVENTS.risers.map((r) => ({ start: r.start, dur: r.dur })),
      stingsSec: EVENTS.stings.map((s) => ({ start: s.start, dur: s.dur })),
      ticksCount: EVENTS.ticks.length,
    },
    mix: { targetLufs: -14, truePeakDb: -1.5 },
  }, null, 2)}\n`,
);

log('selesai. Sumber VO:', [...new Set(lines.map((l) => l.source))].join(', '));
