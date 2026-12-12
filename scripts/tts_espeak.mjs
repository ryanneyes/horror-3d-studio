#!/usr/bin/env node
/**
 * tts_espeak.mjs — voice-over engine with real acting direction.
 * ---------------------------------------------------------------------------
 * WHY THIS REPLACES THE OLD PATH
 *   The old build used a hand-written formant synthesiser with ONE global pitch.
 *   Measured result: every line ran at 1.5-1.7 words/sec with a 26 ms gap between
 *   every single word. That is the acoustic signature of a machine, and no
 *   post-processing can fix it because the prosody is simply absent from the
 *   source. This engine fixes it AT THE SOURCE.
 *
 * WHAT IT DOES
 *   1. Synthesises each line with eSpeak-NG (WASM, voice `id`) using a per-line
 *      "acting direction": rate, pitch, range, volume, and SSML pauses/emphasis.
 *   2. Because each line is synthesised separately, the SILENCE BETWEEN LINES is
 *      ours to control — that is where dramatic pacing actually lives.
 *   3. Captures eSpeak's per-word events (audio_position) so subtitles are
 *      sample-accurate instead of estimated from character counts.
 *   4. Runs a vocal chain (de-boom, presence, breath, dark room, compressor)
 *      with ffmpeg so the voice sits inside the same room as the score.
 *
 * DETERMINISM: eSpeak is deterministic for a given (voice, rate, pitch, range,
 * text). No randomness anywhere.
 *
 * USAGE
 *   node scripts/tts_espeak.mjs            # writes public/audio/vo_v2.wav + src/data/wordTimestamps.json
 *   node scripts/tts_espeak.mjs --dry      # print the direction table and exit
 */
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_WAV = path.join(ROOT, 'public', 'audio', 'vo_v2.wav');
const OUT_TS = path.join(ROOT, 'src', 'data', 'wordTimestamps.json');
const WORK = path.join(ROOT, 'work', 'tts');
const SR = 22050; // eSpeak native sample rate

fs.mkdirSync(WORK, { recursive: true });
fs.mkdirSync(path.dirname(OUT_WAV), { recursive: true });

/**
 * THE ACTING SCRIPT.
 * Every line has an explicit direction. `ssml` carries the pauses and emphasis
 * that eSpeak-NG actually supports — we do not invent attributes it ignores.
 *
 * pauseBefore: silence inserted BEFORE this line, in ms. This is the single most
 * effective dramatic tool we have, because the old version had none.
 */
export const SCRIPT = [
  {
    id: 'vo1',
    act: 'I',
    text: 'Kontrakan ini murah. Terlalu murah untuk kota ini.',
    emotion: 'curious → wary',
    rate: 148,
    pitch: 38,
    range: 62,
    volume: 1.0,
    pauseBefore: 1200, // let the corridor establish itself first
    ssml:
      'Kontrakan ini <emphasis level="moderate"><prosody rate="92%">murah</prosody></emphasis>.' +
      '<break time="420ms"/>' +
      '<prosody rate="88%" pitch="-6Hz"><emphasis level="strong">Terlalu murah</emphasis> untuk kota ini.</prosody>',
  },
  {
    id: 'vo2',
    act: 'I',
    text: 'Malam pertama, ada yang mengetuk. Bukan dari pintu. Dari dalam dinding.',
    emotion: 'suspense',
    rate: 136,
    pitch: 34,
    range: 70,
    volume: 0.95,
    pauseBefore: 2600, // long, tense silence after the knock scene opens
    ssml:
      '<prosody rate="94%">Malam pertama,</prosody><break time="300ms"/>ada yang mengetuk.' +
      '<break time="620ms"/>' +
      '<prosody rate="84%" pitch="-8Hz">Bukan dari pintu.</prosody>' +
      '<break time="560ms"/>' +
      '<prosody rate="78%" pitch="-12Hz" range="40"><emphasis level="strong">Dari dalam dinding.</emphasis></prosody>',
  },
  {
    id: 'vo3',
    act: 'II',
    text: 'Pagi harinya, tanda kapurku pindah. Sendiri.',
    emotion: 'cold, flat',
    rate: 145,
    pitch: 36,
    range: 46, // narrow range = unsettling monotone, deliberate
    volume: 0.98,
    pauseBefore: 1500,
    ssml:
      'Pagi harinya, tanda kapurku pindah.' +
      '<break time="760ms"/>' +
      '<prosody rate="72%" pitch="-10Hz" range="20">Sendiri.</prosody>',
  },
  {
    id: 'vo4',
    act: 'II',
    text: 'Denahnya cuma lima pintu. Malam itu, aku hitung enam.',
    emotion: 'counting → dread',
    rate: 152,
    pitch: 36,
    range: 58,
    volume: 1.0,
    pauseBefore: 1400,
    ssml:
      '<prosody rate="104%">Denahnya cuma <emphasis level="moderate">lima</emphasis> pintu.</prosody>' +
      '<break time="380ms"/>' +
      '<prosody rate="102%">Malam itu, aku hitung</prosody>' +
      '<break time="820ms"/>' +
      '<prosody rate="64%" pitch="-16Hz" range="24"><emphasis level="strong">enam.</emphasis></prosody>',
  },
  {
    id: 'vo5',
    act: 'III',
    text: 'Yang mengetuk bukan dari dinding. Dia dari dalam kepalaku.',
    emotion: 'whispered reveal',
    rate: 128,
    pitch: 30,
    range: 44,
    volume: 0.86,
    pauseBefore: 1900,
    ssml:
      '<prosody rate="92%" volume="x-soft">Yang mengetuk bukan dari dinding.</prosody>' +
      '<break time="980ms"/>' +
      '<prosody rate="78%" pitch="-6Hz" range="26" volume="x-soft"><emphasis level="strong">Dia dari dalam kepalaku.</emphasis></prosody>',
  },
  {
    id: 'vo6',
    act: 'III',
    text: 'Sekarang, tiap aku pejamkan mata, pintu itu ada di belakangku.',
    emotion: 'fading away',
    rate: 124,
    pitch: 28,
    range: 52,
    volume: 0.9,
    pauseBefore: 1700,
    ssml:
      'Sekarang,<break time="340ms"/>tiap aku pejamkan mata,' +
      '<break time="620ms"/>' +
      '<prosody rate="86%" pitch="-8Hz" volume="x-soft">pintu itu ada di belakangku.</prosody>',
  },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Synthesise one line, return { pcm: Int16Array, words: [{word,startMs,endMs}] } */
/** measured peak of an audio file, in dBFS (string parse: ffmpeg has no API) */
function peakDb(file) {
  const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = /max_volume: ([\-\d.]+)/.exec(r.stderr || '');
  return m ? parseFloat(m[1]) : -999;
}

async function synthLine(factoryFn, line) {
  const mod = await factoryFn();
  const w = new mod.eSpeakNGWorker();

  // voice: `id` is the Indonesian voice. +klatt6 gives a fuller, darker glottal
  // source than the default (verified available in this build).
  w.set_voice(process.env.ESPEAK_VOICE || 'id+klatt6');
  w.set_rate(line.rate);
  w.set_pitch(line.pitch);
  w.set_range(line.range);
  /* DO NOT CALL w.set_volume().
   *
   * In this emscripten build set_volume(0.98) and set_volume(0.90) synthesise
   * pure silence for some lines — vo3 and vo6 deterministically, while the same
   * lines at the same rate/pitch/range peak at 31085/32000 with it omitted.
   * Per-line level is applied as a gain when the mix places the stem, which is
   * also where it belongs: changing a level must never be able to delete a line.
   * (Verified with scripts/_dbg/voltest.mjs.) */

  const ssml = `<speak>${line.ssml}</speak>`;
  const chunks = [];
  const events = [];

  // eSpeak's word offsets are 1-based positions into the SSML string, and
  // `word_length` counts the spoken characters only. Verified empirically:
  //   ssml.substr(text_position - 1, word_length) === the spoken word
  // (see scripts/_dbg/probe.mjs). Events arrive per synthesis chunk, so they
  // are accumulated in order.
  w.synthesize(ssml, (samples, evs) => {
    if (samples && samples.length) {
      /* COPY THE SAMPLES, AND COPY THEM THROUGH A SHARED BUFFER.
       *
       * `samples` is an Int16Array that the emscripten build hands out over the
       * wasm heap. Two traps, and the second one cost the film two whole lines:
       *
       *   1. Buffer.from(array.buffer, ...) is a VIEW, so later heap writes by
       *      the next synthesis overwrite it.
       *   2. `samples.length` is the count of Int16 ELEMENTS, but the array can
       *      carry a non-zero `byteOffset` into a heap buffer that keeps growing.
       *      Allocating `new Int16Array(samples.length)` and calling .set() on it
       *      is a typed-array-to-typed-array copy with no byteOffset semantics —
       *      which is why an earlier fix looked correct and still wrote 221554
       *      bytes of zeros to disk while the samples themselves peaked at 31085.
       *
       * Buffer.from(new Int16Array(...).buffer) has offset 0 and a length that is
       * exactly the sample count, so the bytes written are the bytes heard. */
      const copy = new Int16Array(samples.length);
      copy.set(samples);
      const buf = Buffer.from(copy.buffer, 0, copy.length * 2);
      chunks.push(buf);
    }
    if (evs) {
      for (const e of evs) {
        if (e.type === 'word') events.push(e);
        // track the last phoneme of the CURRENT word so we can measure the real
        // gap between words (a word's audio ends at its final phoneme, not at
        // the next word's start — SSML breaks live inside that interval)
        else if (e.type === 'phoneme' && events.length) {
          events[events.length - 1]._lastPhonemeAt = e.audio_position;
        }
      }
    }
  });

  const pcm = Buffer.concat(chunks);
  const totalMs = (pcm.length / 2 / SR) * 1000;

  const words = [];
  for (const e of events) {
    const wd = ssml.substr(e.text_position - 1, e.word_length).trim();
    // a lone terminator is reported as a "word" by eSpeak; it is not spoken and
    // must not become a subtitle token
    if (!wd || !/[\p{L}\p{N}]/u.test(wd)) continue;
    words.push({ word: wd, startMs: e.audio_position, _phonemeEnd: e._lastPhonemeAt ?? e.audio_position });
  }

  // end of word i = start of word i+1; the last word ends with the audio
  for (let i = 0; i < words.length; i++) {
    const next = words[i + 1];
    words[i].endMs = next ? Math.min(next.startMs, totalMs) : totalMs;
    if (words[i].endMs <= words[i].startMs) words[i].endMs = Math.min(totalMs, words[i].startMs + 90);
  }
  // keep the measured phoneme end for reporting, then drop the private field
  const phonemeEnds = words.map((w) => w._phonemeEnd);
  words.forEach((w) => delete w._phonemeEnd);

  return { pcm, words, totalMs, phonemeEnds };
}

const ff = (args) => execFileSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);

async function main() {
  const dry = process.argv.includes('--dry');
  if (dry) {
    for (const l of SCRIPT) {
      console.log(`${l.id}  ${l.emotion}\n   rate=${l.rate} pitch=${l.pitch} range=${l.range} vol=${l.volume} pauseBefore=${l.pauseBefore}ms`);
    }
    return;
  }

  const factoryFn = (await import('@echogarden/espeak-ng-emscripten')).default;

  const pieces = []; // silence + line pcm, in order
  const allWords = [];
  let cursorMs = 0;
  const silence = (ms) => Buffer.alloc(Math.round((ms / 1000) * SR) * 2, 0);

  // opening silence so the first word does not land on frame 0
  const openMs = SCRIPT[0].pauseBefore;
  pieces.push(silence(openMs));
  cursorMs += openMs;

  for (const line of SCRIPT) {
    if (line !== SCRIPT[0]) {
      pieces.push(silence(line.pauseBefore));
      cursorMs += line.pauseBefore;
    }
    const { pcm, words, phonemeEnds } = await synthLine(factoryFn, line);

    /* THE AUTHORITATIVE LINE BOUNDARY.
     * eSpeak pads every utterance with ~200 ms of silence at its head unless the
     * SSML begins with a break. The FIRST WORD's event timestamp is measured from
     * the start of the utterance, so:
     *     lineStartInPcm = words[0].startMs        (pre-roll included)
     *     lineEndInPcm   = pcm length              (trailing reverb tail included)
     * Writing these down here is the only way to recover them later: after the
     * PCM is concatenated and loudnormed, the boundaries are no longer visible in
     * the waveform, and threshold-based silence detection gives a different answer
     * for every threshold (we tried -15/-18/-22/-30/-33/-35 dB).
     */
    line._pcmStartMs = Math.round(cursorMs);
    line._voiceStartMs = Math.round(cursorMs + words[0].startMs);
    line._voiceEndMs = Math.round(cursorMs + (pcm.length / 2 / SR) * 1000);
    /* ALSO write this line on its own. The combined wav is convenient for
     * listening, but the picture must be able to place each line at its own
     * timeline frame; doing that by shifting one concatenated file would also
     * shift every silence, and the film's rhythm is the silences. Per-line stems
     * are the only representation that survives re-timing. */
    const STEM_DIR = path.join(ROOT, 'public', 'audio', 'stems');
    fs.mkdirSync(STEM_DIR, { recursive: true });
    const lineWav = path.join(STEM_DIR, `line_${line.id}.wav`);
    const linePcm = path.join(WORK, `line_${line.id}.pcm`);
    fs.writeFileSync(linePcm, pcm);

    /* VERIFY THE STEM, DO NOT ASSUME IT.
     * Two lines (vo3, vo6) came out of this pipeline as 5 s of digital silence
     * and it went unnoticed until the master mix was measured window by window.
     * A silent stem is the one failure that makes the whole film wrong, so it is
     * now checked with ffmpeg's peak meter and the build stops if it is silent. */
    // per-line level as GAIN (see the note in synthLine about set_volume), then
    // loudness-normalise so every line sits at the same place in the mix
    const gain = line.volume ?? 1;
    ff(['-f', 's16le', '-ar', String(SR), '-ac', '1', '-i', linePcm, '-af', `volume=${gain},loudnorm=I=-17:TP=-2.5:LRA=9`, '-ac', '1', '-ar', '48000', lineWav]);
    const peak = peakDb(lineWav);
    if (!(peak > -60)) {
      console.error(`[tts] FATAL: stem ${line.id} is silent (peak ${peak} dB) — refusing to build a film without this line`);
      process.exit(1);
    }
    console.log(`[tts]   stem ${line.id} ok (peak ${peak.toFixed(1)} dB)`);
    line._stem = path.relative(ROOT, lineWav);
    pieces.push(pcm);
    for (const wd of words) {
      allWords.push({
        lineId: line.id,
        word: wd.word,
        startMs: Math.round(cursorMs + wd.startMs),
        endMs: Math.round(cursorMs + wd.endMs),
        startFrame: +(Math.round(cursorMs + wd.startMs) / 1000 * 30).toFixed(2),
        endFrame: +(Math.round(cursorMs + wd.endMs) / 1000 * 30).toFixed(2),
      });
    }
    for (let i = 0; i < words.length; i++) words[i]._phonemeEnd = phonemeEnds[i];
    const lineMs = (pcm.length / 2 / SR) * 1000;
    line._durMs = lineMs;
    line._gaps = words.slice(0, -1).map((w, i) => Math.max(0, words[i + 1].startMs - phonemeEnds[i]));
    console.log(
      `[tts] ${line.id} ${line.emotion.padEnd(18)} ${(lineMs / 1000).toFixed(2)}s  words=${words.length}  rate=${line.rate}`,
    );
    cursorMs += lineMs;
  }

  // tail so the last word is not cut by the final mix
  pieces.push(silence(1200));
  cursorMs += 1200;

  const rawPath = path.join(WORK, 'vo_v2_raw.wav');
  fs.writeFileSync(rawPath.replace(/\.wav$/, '.pcm'), Buffer.concat(pieces));
  ff([
    '-f', 's16le', '-ar', String(SR), '-ac', '1',
    '-i', rawPath.replace(/\.wav$/, '.pcm'),
    rawPath,
  ]);

  /* ---------------- vocal chain ---------------- */
  // 1. de-boom + presence so it cuts through the drone
  // 2. a touch of saturation gives the synthetic glottal source some "chest"
  // 3. a short dark room: the narrator is IN the kontrakan, not in a booth
  // 4. compression before the room so breaths stay controlled
  const shaped = path.join(WORK, 'vo_v2_shaped.wav');
  ff([
    '-i', rawPath,
    '-af', [
      'highpass=f=92',
      'lowpass=f=7600',
      'equalizer=f=210:t=q:w=1.0:g=-3.0',
      'equalizer=f=480:t=q:w=1.4:g=+1.2',
      'equalizer=f=3100:t=q:w=1.1:g=+2.6',
      'equalizer=f=6200:t=q:w=1.2:g=-1.8',
      'acompressor=threshold=0.09:ratio=3:attack=6:release=180:makeup=1.6',
      'aecho=0.85:0.42:63|127|211:0.40|0.26|0.14',
      'alimiter=limit=0.92',
    ].join(','),
    '-ac', '1', '-ar', '48000', shaped,
  ]);

  const breathPath = path.join(WORK, 'breaths.wav');

  /* ---------------- breath layer ---------------- */
  // A human takes a breath before a line. Without it, TTS reads as "text to
  // speech"; with it, the ear accepts the voice as a person in a room.
  //
  // Implementation note: an earlier version concatenated several `anoisesrc`
  // graphs inside ONE -i argument, which ffmpeg parses as a single input and
  // fails. Each breath is now its own lavfi input, mixed with amix.
  const breathInputs = [];
  const lineStarts = [];
  {
    let ms = SCRIPT[0].pauseBefore;
    for (const l of SCRIPT) {
      lineStarts.push(ms);
      ms += (l._durMs || 0) + l.pauseBefore;
    }
  }
  const breathArgs = [];
  let idx = 0;
  for (const startMs of lineStarts) {
    const at = Math.max(0, (startMs - 260) / 1000);
    breathArgs.push(
      '-f', 'lavfi',
      '-i',
      `anoisesrc=d=0.30:color=pink:r=48000:a=0.10,highpass=f=900,lowpass=f=4200,` +
        `afade=t=in:st=0:d=0.14,afade=t=out:st=0.16:d=0.14,` +
        `adelay=${Math.round(at * 1000)}`,
    );
    breathInputs.push(`[${idx}:a]`);
    idx++;
  }
  breathArgs.push(
    '-filter_complex',
    `${breathInputs.join('')}amix=inputs=${breathInputs.length}:normalize=0:duration=longest[o]`,
    '-map', '[o]', '-t', String(cursorMs / 1000 + 1), '-ac', '1', '-ar', '48000',
    breathPath,
  );
  ff(breathArgs);

  const voiced = path.join(WORK, 'vo_v2_plus_breath.wav');
  ff([
    '-i', shaped, '-i', breathPath,
    '-filter_complex', '[0:a]volume=1.0[v];[1:a]volume=0.55[b];[v][b]amix=inputs=2:normalize=0:duration=first[o]',
    '-map', '[o]', '-ac', '1', '-ar', '48000', voiced,
  ]);

  // final loudness for the voice track (the master gets mastered again later)
  ff(['-i', voiced, '-af', 'loudnorm=I=-17:TP=-2.5:LRA=9', '-ac', '1', '-ar', '48000', OUT_WAV]);

  const totalFrames = Math.round((cursorMs / 1000) * 30);
  fs.writeFileSync(
    OUT_TS,
    JSON.stringify(
      {
        source: 'espeak-ng (wasm) voice id+klatt6',
        provider: 'espeak-ng',
        voice: process.env.ESPEAK_VOICE || 'id+klatt6',
        sr: 48000,
        totalMs: Math.round(cursorMs),
        totalFrames,
        engine: 'eSpeak-NG WASM + SSML acting directions',
        words: allWords,
        lines: SCRIPT.map((l) => ({
          id: l.id,
          text: l.text,
          emotion: l.emotion,
          rate: l.rate,
          pitch: l.pitch,
          range: l.range,
          pcmStartMs: l._pcmStartMs,
          voiceStartMs: l._voiceStartMs,
          voiceEndMs: l._voiceEndMs,
          stem: l._stem,
          durationMs: l._voiceEndMs - l._voiceStartMs,
        })),
      },
      null,
      2,
    ),
  );

  /* ---------------- report the pacing we actually achieved ---------------- */
  /* ---------------- measure silences from the RENDERED audio ----------------
   * Word timestamps alone are not enough: an SSML <break> of 620 ms is rendered
   * into the waveform, but the next word's `startMs` already includes it, so
   * endMs -> next.startMs shows 0. If the timeline trusts word deltas, every
   * scene drifts earlier by the sum of the pauses before it (we measured 189
   * frames of drift by the last line). So: detect real silence in the wav.
   */
  const silences = [];
  try {
    // NOTE: silencedetect prints to stderr, and ffmpeg exits 0. execFileSync
    // returns stdout only, so we must run it with a captured stderr via spawn.
    const r = spawnSync(
      process.env.FFMPEG || 'ffmpeg',
      ['-hide_banner', '-nostats', '-i', OUT_WAV, '-af', 'silencedetect=noise=-35dB:d=0.18', '-f', 'null', '-'],
      { encoding: 'utf8' },
    );
    const txt = String(r.stderr || '');
    const rx = /silence_(start|end): ([\d.]+)/g;
    let m;
    while ((m = rx.exec(txt))) {
      if (m[1] === 'start') silences.push({ start: Math.round(parseFloat(m[2]) * 1000) });
      else if (silences.length) silences[silences.length - 1].end = Math.round(parseFloat(m[2]) * 1000);
    }
  } catch (e) {
    console.error('[tts] silencedetect failed:', String(e.message).split('\n')[0]);
  }
  const tsObj = JSON.parse(fs.readFileSync(OUT_TS, 'utf8'));
  tsObj.silences = silences.filter((s) => s.end !== undefined);
  fs.writeFileSync(OUT_TS, JSON.stringify(tsObj, null, 2));
  console.log(`[tts] measured ${tsObj.silences.length} real silences from the rendered wav`);
  for (const s of tsObj.silences) console.log(`       ${(s.start / 1000).toFixed(2)}s .. ${(s.end / 1000).toFixed(2)}s  (${s.end - s.start}ms)`);

  console.log('\n[tts] === PACING REPORT (the thing the old build failed) ===');
  const byLine = new Map();
  for (const w of allWords) {
    if (!byLine.has(w.lineId)) byLine.set(w.lineId, []);
    byLine.get(w.lineId).push(w);
  }
  const allGaps = [];
  for (const [id, ws] of byLine) {
    const dur = (ws[ws.length - 1].endMs - ws[0].startMs) / 1000;
    const line = SCRIPT.find((l) => l.id === id);
    const gaps = line._gaps || [];
    allGaps.push(...gaps);
    const min = gaps.length ? Math.min(...gaps) : 0;
    const max = gaps.length ? Math.max(...gaps) : 0;
    const avg = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0;
    console.log(
      `   ${id}: ${ws.length}w  ${dur.toFixed(2)}s  ${(ws.length / dur).toFixed(2)} w/s  ` +
        `gap ${min}-${max}ms (avg ${avg.toFixed(0)}ms)`,
    );
  }
  if (allGaps.length) {
    const mn = Math.min(...allGaps);
    const mx = Math.max(...allGaps);
    console.log(`   >> variation across all words: ${(mx / Math.max(1, mn)).toFixed(1)}x  (min ${mn}ms / max ${mx}ms)`);
    console.log(`   >> cross-line silences: ${SCRIPT.slice(1).map((l) => l.pauseBefore + 'ms').join(', ')}`);
  }
  console.log(`\n[tts] wrote ${path.relative(ROOT, OUT_WAV)} (${(cursorMs / 1000).toFixed(2)}s)`);
  console.log(`[tts] wrote ${path.relative(ROOT, OUT_TS)} (${allWords.length} words)`);
}

/** where a line starts, in the running timeline (used for breath placement) */
function cursorMsFor(line) {
  let ms = SCRIPT[0].pauseBefore;
  for (const l of SCRIPT) {
    if (l === line) return ms;
    ms += l.pauseBefore + (l._durMs || 0);
  }
  return ms;
}

main().catch((e) => {
  console.error('[tts] FAILED:', e);
  process.exit(1);
});
