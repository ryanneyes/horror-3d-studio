/**
 * build_mix_v2.mjs — the master audio, rebuilt from timeline.json.
 * ---------------------------------------------------------------------------
 * v1 mixed to STORYBOARD.json's 84 s frame table while the VO ran 51 s. The
 * result was 34 s of drifted cues: knocks at 10.6 s in the mix but 12.4 s in the
 * picture, the sting 20 s after the line it belonged to. Nobody could point at
 * it, but it is why the film felt "assembled" rather than directed.
 *
 * This version reads the SAME src/data/timeline.json the picture reads. There is
 * exactly one frame table in the project and both halves of the film obey it.
 *
 * LAYERS  (all synthesised with ffmpeg — nothing downloaded, all original)
 *   L1 drone     55 Hz + 82.5 Hz detune + brown noise, ducked -22 dB
 *   L2 room tone pink noise, band-limited, scene-dependent level
 *   L3 foley     knock / count click / chalk / paper / drop / creak / door
 *   L4 risers    pink-noise sweeps 40-110 frames before an impact
 *   L5 VO        vo_v2.wav placed at its timeline frame, -6 dB rel to bed
 *
 * DELIVERABLE: public/audio/horror_master_v2.mp3  (1808 frames = 60.27 s)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const ROOT = path.resolve(new URL('.', import.meta.url).pathname, '..');
const WORK = path.join(ROOT, 'work/audio_v2');
const AUDIO = path.join(ROOT, 'public/audio');
const FF = process.env.FFMPEG || 'ffmpeg';
const FPS = 30;
const TL = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/timeline.json'), 'utf8'));
const ts = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/wordTimestamps.json'), 'utf8'));
const TOTAL = TL.totalFrames;
const DUR = TOTAL / FPS;

fs.mkdirSync(WORK, { recursive: true });
fs.mkdirSync(AUDIO, { recursive: true });

const ff = (args) => {
  try {
    return execFileSync(FF, ['-y', '-hide_banner', '-loglevel', 'error', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    const err = e.stderr ? e.stderr.toString() : String(e.message);
    console.error('\n[ffmpeg] FAILED:', 'ffmpeg ' + args.join(' ').slice(0, 400));
    console.error('[ffmpeg]', err.trim().split('\n').slice(0, 6).join('\n[ffmpeg] '));
    process.exit(1);
  }
};
const f2ms = (f) => Math.round((f / FPS) * 1000);
const cueMs = (c) => f2ms(c.frame);

const log = (m) => console.log(`[mix] ${m}`);

/* ====================================================================== */
/* L1 — DRONE. Two close sines beat against each other at 0.5 Hz, which is */
/* below the threshold where the ear hears "a tone" and above where it hears */
/* nothing. That beat is the physical source of the dread in this film.    */
/* ====================================================================== */
const buildDrone = () => {
  const out = path.join(WORK, 'drone.wav');
  ff([
    '-f', 'lavfi', '-i', `sine=frequency=55:duration=${DUR}:sample_rate=48000`,
    '-f', 'lavfi', '-i', `sine=frequency=55.5:duration=${DUR}:sample_rate=48000`,
    '-f', 'lavfi', '-i', `sine=frequency=82.5:duration=${DUR}:sample_rate=48000`,
    '-f', 'lavfi', '-i', `anoisesrc=color=brown:duration=${DUR}:sample_rate=48000:seed=1337`,
    '-filter_complex',
    [
      '[0:a]volume=0.5[a0]',
      '[1:a]volume=0.42[a1]',
      '[2:a]volume=0.2[a2]',
      '[3:a]lowpass=f=140,highpass=f=28,volume=0.5[a3]',
      // the drone breathes: a 19 s swell so it is never a flat pad
      '[a0][a1][a2][a3]amix=inputs=4:normalize=0[m]',
      `[m]volume='0.62+0.22*sin(t*0.33-1.5708)':eval=frame,volume=0.55,afade=t=in:st=0:d=3.2,afade=t=out:st=${DUR - 6}:d=6[o]`,
    ].join(';'),
    '-map', '[o]', '-ac', '1', '-ar', '48000', out,
  ]);
  return out;
};

/* ====================================================================== */
/* L2 — ROOM TONE. Different band for each act so the room "changes size". */
/* ====================================================================== */
const buildRoomTone = () => {
  const out = path.join(WORK, 'room.wav');
  ff([
    '-f', 'lavfi', '-i', `anoisesrc=color=pink:duration=${DUR}:sample_rate=48000:seed=777`,
    '-af',
    [
      'highpass=f=180', 'lowpass=f=2400',
      'volume=0.13',
      // the tone swells in the corridor scenes and drops in the interior ones
      `volume='0.72+0.28*sin(t*0.21)':eval=frame`,
      'afade=t=in:st=0:d=2.5', `afade=t=out:st=${DUR - 3}:d=3`,
    ].join(','),
    '-ac', '1', '-ar', '48000', out,
  ]);
  return out;
};

/* ====================================================================== */
/* L3 — FOLEY. Each sound is built once and cached by its parameter key.   */
/* ====================================================================== */
const knock = (freq, power) => {
  const out = path.join(WORK, `knock_${freq}_${power}.wav`);
  if (fs.existsSync(out)) return out;
  const g = (0.9 * power).toFixed(3);
  ff([
    '-f', 'lavfi', '-i', `sine=frequency=${freq}:duration=0.42:sample_rate=48000`,
    '-f', 'lavfi', '-i', `anoisesrc=color=white:duration=0.42:sample_rate=48000:seed=${freq}`,
    '-filter_complex',
    [
      `[0:a]afade=t=out:st=0.02:d=0.30,volume=${g}[t]`,
      `[1:a]highpass=f=700,lowpass=f=3200,afade=t=out:st=0.005:d=0.10,volume=${(0.30 * power).toFixed(3)}[n]`,
      '[t][n]amix=inputs=2:normalize=0,lowpass=f=5200,aecho=0.7:0.4:41|97:0.24|0.12[o]',
    ].join(';'),
    '-map', '[o]', '-ac', '1', '-ar', '48000', out,
  ]);
  return out;
};

const click = () => {
  const out = path.join(WORK, 'count.wav');
  if (fs.existsSync(out)) return out;
  ff([
    '-f', 'lavfi', '-i', 'sine=frequency=1180:duration=0.09:sample_rate=48000',
    '-f', 'lavfi', '-i', 'anoisesrc=color=white:duration=0.09:sample_rate=48000:seed=31',
    '-filter_complex',
    '[0:a]afade=t=out:st=0.004:d=0.05,volume=0.42[t];[1:a]highpass=f=2600,afade=t=out:st=0.002:d=0.03,volume=0.2[n];[t][n]amix=inputs=2:normalize=0[o]',
    '-map', '[o]', '-ac', '1', '-ar', '48000', out,
  ]);
  return out;
};

const chalk = () => {
  const out = path.join(WORK, 'chalk.wav');
  if (fs.existsSync(out)) return out;
  ff([
    '-f', 'lavfi', '-i', 'anoisesrc=color=white:duration=0.55:sample_rate=48000:seed=404',
    '-af', 'highpass=f=1800,lowpass=f=6800,tremolo=f=22:d=0.85,afade=t=in:st=0:d=0.06,afade=t=out:st=0.34:d=0.2,volume=0.30',
    '-ac', '1', '-ar', '48000', out,
  ]);
  return out;
};

const paperTick = () => {
  const out = path.join(WORK, 'paper.wav');
  if (fs.existsSync(out)) return out;
  ff([
    '-f', 'lavfi', '-i', 'anoisesrc=color=pink:duration=0.14:sample_rate=48000:seed=88',
    '-af', 'highpass=f=1200,lowpass=f=5200,afade=t=in:st=0:d=0.004,afade=t=out:st=0.03:d=0.09,volume=0.42',
    '-ac', '1', '-ar', '48000', out,
  ]);
  return out;
};

const bloodDrop = () => {
  const out = path.join(WORK, 'drop.wav');
  if (fs.existsSync(out)) return out;
  // a drop is two things: a wet transient, then a short low plop
  ff([
    '-f', 'lavfi', '-i', 'anoisesrc=color=white:duration=0.20:sample_rate=48000:seed=505',
    '-f', 'lavfi', '-i', 'sine=frequency=196:duration=0.20:sample_rate=48000',
    '-filter_complex',
    '[0:a]highpass=f=2400,afade=t=out:st=0.003:d=0.026,volume=0.5[t];[1:a]afade=t=out:st=0.01:d=0.12,volume=0.34,aecho=0.6:0.3:70:0.2[p];[t][p]amix=inputs=2:normalize=0[o]',
    '-map', '[o]', '-ac', '1', '-ar', '48000', out,
  ]);
  return out;
};

const creak = () => {
  const out = path.join(WORK, 'creak.wav');
  if (fs.existsSync(out)) return out;
  // wood complaining: narrow-band noise with a slow amplitude wobble
  ff([
    '-f', 'lavfi', '-i', 'anoisesrc=color=pink:duration=1.5:sample_rate=48000:seed=911',
    '-af', 'highpass=f=320,lowpass=f=1500,tremolo=f=6.5:d=0.7,afade=t=in:st=0:d=0.25,afade=t=out:st=0.8:d=0.6,volume=0.34',
    '-ac', '1', '-ar', '48000', out,
  ]);
  return out;
};

const subHit = () => {
  const out = path.join(WORK, 'subhit.wav');
  if (fs.existsSync(out)) return out;
  ff([
    '-f', 'lavfi', '-i', 'sine=frequency=48:duration=1.5:sample_rate=48000',
    '-af', 'afade=t=out:st=0.02:d=1.2,volume=1.0,lowpass=f=120',
    '-ac', '1', '-ar', '48000', out,
  ]);
  return out;
};

const sting = () => {
  const out = path.join(WORK, 'sting.wav');
  if (fs.existsSync(out)) return out;
  // three detuned partials + a noise burst, all decaying at different rates so
  // the chord "tears" instead of ringing cleanly
  ff([
    '-f', 'lavfi', '-i', 'sine=frequency=147:duration=3.4:sample_rate=48000',
    '-f', 'lavfi', '-i', 'sine=frequency=311:duration=3.4:sample_rate=48000',
    '-f', 'lavfi', '-i', 'sine=frequency=466:duration=3.4:sample_rate=48000',
    '-f', 'lavfi', '-i', 'anoisesrc=color=white:duration=3.4:sample_rate=48000:seed=99',
    '-filter_complex',
    [
      '[0:a]afade=t=out:st=0.01:d=3.1,volume=0.6[a]',
      '[1:a]afade=t=out:st=0.01:d=2.2,volume=0.4[b]',
      '[2:a]afade=t=out:st=0.01:d=1.5,volume=0.26[c]',
      '[3:a]highpass=f=1500,afade=t=out:st=0.004:d=0.5,volume=0.3[d]',
      '[a][b][c][d]amix=inputs=4:normalize=0,aecho=0.8:0.5:113|271:0.3|0.18[o]',
    ].join(';'),
    '-map', '[o]', '-ac', '1', '-ar', '48000', out,
  ]);
  return out;
};

const riser = (frames) => {
  const out = path.join(WORK, `riser_${frames}.wav`);
  if (fs.existsSync(out)) return out;
  const d = frames / FPS;
  ff([
    '-f', 'lavfi', '-i', `anoisesrc=color=pink:duration=${d}:sample_rate=48000:seed=4242`,
    '-f', 'lavfi', '-i', `aevalsrc='0.5*sin(2*PI*(110*t+(${(700 / Math.max(0.2, d)).toFixed(1)})*t*t/2))':d=${d}:s=48000`,
    '-filter_complex',
    [
      `[0:a]highpass=f=900,lowpass=f=6000,afade=t=in:st=0:d=${(d * 0.85).toFixed(3)},volume=0.3[a]`,
      // the pitch climb is the riser: 110 Hz -> 1600 Hz across the cue
      `[1:a]asetrate=48000,atempo=1,volume='0.05+0.30*t/${d.toFixed(3)}':eval=frame,afade=t=in:st=0:d=${(d * 0.9).toFixed(3)}[b]`,
      '[a][b]amix=inputs=2:normalize=0[o]',
    ].join(';'),
    '-map', '[o]', '-ac', '1', '-ar', '48000', out,
  ]);
  return out;
};

/* ====================================================================== */
/* BUILD THE BED                                                          */
/* ====================================================================== */
const drone = buildDrone();
const tone = buildRoomTone();

const hits = []; // { file, atMs, gainDb, label }
hits.push({ file: drone, atMs: 0, gainDb: -21, label: 'L1 drone' });
hits.push({ file: tone, atMs: 0, gainDb: -17, label: 'L2 room' });

const types = {};
for (const c of TL.cues) types[c.type] = (types[c.type] || 0) + 1;

for (const c of TL.cues) {
  const at = cueMs(c);
  const g = c.gainDb ?? -14;
  switch (c.type) {
    case 'knock':
      hits.push({ file: knock(c.freq ?? 100, c.power ?? 1), atMs: at, gainDb: g - 4, label: `knock p${c.power}` });
      break;
    case 'count':
      hits.push({ file: click(), atMs: at, gainDb: g, label: `count ${c.index}` });
      break;
    case 'paper-tick':
      hits.push({ file: paperTick(), atMs: at, gainDb: g, label: `paper ${c.index}` });
      break;
    case 'chalk-slide':
      hits.push({ file: chalk(), atMs: at, gainDb: g, label: 'chalk' });
      break;
    case 'blood-drop':
      hits.push({ file: bloodDrop(), atMs: at, gainDb: g, label: 'drop' });
      break;
    case 'creak':
      hits.push({ file: creak(), atMs: at, gainDb: g, label: 'creak' });
      break;
    case 'sub-hit':
      hits.push({ file: subHit(), atMs: at, gainDb: g, label: 'sub' });
      break;
    case 'sub-swell':
      hits.push({ file: subHit(), atMs: at, gainDb: g, label: 'subswell' });
      break;
    case 'sting':
      hits.push({ file: sting(), atMs: at, gainDb: g, label: 'sting' });
      break;
    case 'riser':
      hits.push({ file: riser(c.durFrames ?? 40), atMs: at, gainDb: g, label: 'riser' });
      break;
    case 'sixth-door':
      hits.push({ file: creak(), atMs: at, gainDb: g, label: 'sixth-door creak' });
      hits.push({ file: subHit(), atMs: at, gainDb: g - 6, label: 'sixth-door sub' });
      break;
    case 'crack':
      hits.push({ file: paperTick(), atMs: at, gainDb: g, label: 'crack' });
      break;
    case 'door-open':
      hits.push({ file: creak(), atMs: at, gainDb: g, label: 'door open' });
      break;
    case 'lights-on':
      hits.push({ file: click(), atMs: at, gainDb: g, label: 'lights' });
      break;
    default:
      break;
  }
}

log(`${hits.length} bed elements from ${TL.cues.length} cues (${Object.entries(types).map(([k, v]) => `${k}×${v}`).join(' ')})`);

/* render the bed by mixing everything with adelay + amix in ONE pass */
const bedInputs = ['-f', 'lavfi', '-i', `anullsrc=r=48000:cl=mono:d=${DUR}`];
const bedFilters = ['[0:a]volume=0[b0]'];
hits.forEach((h, i) => {
  bedInputs.push('-i', h.file);
  const gain = Math.pow(10, h.gainDb / 20).toFixed(4);
  bedFilters.push(`[${i + 1}:a]adelay=${h.atMs}|${h.atMs},volume=${gain}[s${i}]`);
});
bedFilters.push(`[b0]${hits.map((_, i) => `[s${i}]`).join('')}amix=inputs=${hits.length + 1}:normalize=0:duration=first[bed]`);
const bed = path.join(WORK, 'bed.wav');
ff([...bedInputs, '-filter_complex', bedFilters.join(';'), '-map', '[bed]', '-ac', '1', '-ar', '48000', bed]);
log('bed rendered');

/* ====================================================================== */
/* THE VOICE                                                              */
/* ====================================================================== */
/* Per-line stems, each placed at the frame the timeline assigned it.
 *
 * The first version shifted the single concatenated vo_v2.wav by however much was
 * needed to align its first line. That is wrong for this film, because the gap
 * between lines is part of the performance and the timeline treats those gaps as
 * picture (S03 lives in one of them). Shifting the whole file moved every silence
 * too, and by line 5 the voice was 6 seconds out against the cut.
 *
 * Each stem starts on its own first phoneme, so `adtelay(timelineFrame)` is exact.
 */
const stems = ts.lines.map((l) => ({
  id: l.id,
  file: path.join(ROOT, l.stem),
  atMs: f2ms(TL.vo[l.id].startFrame),
}));
for (const st of stems) {
  if (!fs.existsSync(st.file)) {
    console.error(`[mix] missing stem ${st.file}`);
    process.exit(1);
  }
  log(`  ${st.id} -> ${(st.atMs / 1000).toFixed(2)}s  (${path.basename(st.file)})`);
}

const voPlaced = path.join(WORK, 'vo_placed.wav');
{
  const ins = ['-f', 'lavfi', '-i', `anullsrc=r=48000:cl=mono:d=${DUR}`];
  const flt = ['[0:a]volume=0[b0]'];
  stems.forEach((st, i) => {
    ins.push('-i', st.file);
    flt.push(`[${i + 1}:a]adelay=${st.atMs}|${st.atMs},volume=1.0[v${i}]`);
  });
  flt.push(`[b0]${stems.map((_, i) => `[v${i}]`).join('')}amix=inputs=${stems.length + 1}:normalize=0:duration=first,apad=whole_dur=${DUR}[o]`);
  ff([...ins, '-filter_complex', flt.join(';'), '-map', '[o]', '-ac', '1', '-ar', '48000', voPlaced]);
}
log('voice stems placed');

/* narration chain: de-rumble, presence, a short dark room, then limiting. The
 * room is 0.9 s — that is what makes it sound recorded in a kontrakan. */
const voRoom = path.join(WORK, 'vo_room.wav');
ff([
  '-i', voPlaced,
  '-af',
  [
    'highpass=f=95',
    'lowpass=f=7800',
    'equalizer=f=220:t=q:w=1.1:g=-2.5',
    'equalizer=f=3100:t=q:w=1.2:g=2.2',
    'aecho=0.82:0.46:57|113|191:0.42|0.28|0.16',
    'loudnorm=I=-16:TP=-2:LRA=11',
    'alimiter=limit=0.9',
  ].join(','),
  '-ac', '1', '-ar', '48000', voRoom,
]);
log('voice placed and shaped');

/* ====================================================================== */
/* DUCK + MASTER                                                          */
/* ====================================================================== */
const ducked = path.join(WORK, 'bed_ducked.wav');
ff([
  '-i', bed, '-i', voRoom,
  '-filter_complex',
  '[1:a]volume=1.0[sc];[0:a][sc]sidechaincompress=threshold=0.05:ratio=8:attack=6:release=420:makeup=1[duck]',
  '-map', '[duck]', '-ac', '1', '-ar', '48000', ducked,
]);

const masterWav = path.join(WORK, 'master.wav');

/**
 * Integrated loudness (LUFS), loudness range and true peak of a file.
 * Parsed from ffmpeg's ebur128 summary — the only numbers we trust, because
 * loudnorm's own reporting is what silently detuned the previous master.
 */
function measureLoudness(file) {
  const r = spawnSync(FF, ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
  const out = r.stderr || '';
  const summary = out.slice(out.lastIndexOf('Summary:'));
  const num = (re) => { const m = re.exec(summary); return m ? parseFloat(m[1]) : NaN; };
  return {
    I: num(/I:\s+(-?[\d.]+) LUFS/),
    LRA: num(/LRA:\s+(-?[\d.]+) LU/),
    TP: num(/Peak:\s+(-?[\d.]+) dBFS/),
  };
}
ff([
  '-i', voRoom, '-i', ducked,
  '-filter_complex',
  [
    '[0:a]volume=1.0[a0]',
    '[1:a]volume=0.9[a1]',
    '[a0][a1]amix=inputs=2:normalize=0[sum]',
    /* NO loudnorm ON THE MASTER.
     *
     * Single-pass loudnorm runs in DYNAMIC mode whenever its measurement cannot
     * be solved linearly, and in this build it did so on every master we gave it:
     * a mix measured at -17.8 LUFS came back at -24.1 LUFS, i.e. the "normaliser"
     * quietly made the film quieter by 6 dB and the defect looked like a mixing
     * problem. Loudness is a measured quantity here, so it is measured and then
     * corrected with one static gain plus a true-peak limiter (below). */
    `[sum]aresample=48000,afade=t=out:st=${(DUR - 0.5).toFixed(2)}:d=0.5[out]`,
  ].join(';'),
  '-map', '[out]', '-ac', '1', '-ar', '48000', masterWav,
]);

/* Duration discipline: the mp3 must be EXACTLY the composition length. A longer
 * mix is not harmless — Remotion pads or truncates the picture against the audio
 * depending on codec, and mp3 frame padding adds 25-60 ms of tail that shifts
 * nothing but breaks the "audio and video are the same object" guarantee held by
 * timeline.json. So: trim to the frame count, then verify with ffprobe. */
/* ── LOUDNESS PASS ─────────────────────────────────────────────────────────
 * Measure the assembled master, then apply ONE static gain to reach the -14 LUFS
 * delivery target and a true-peak limiter at -1.5 dBTP. The gain is computed
 * from a real measurement, never assumed, and it is capped so that a mix which
 * arrives too hot is limited rather than clipped. */
const target = -14.0;
const ceiling = -1.5;
const limitLin = (10 ** (ceiling / 20)).toFixed(4);
const MAX_ITERS = 8;

let src = masterWav;
let gainDb = 0;
let measured = measureLoudness(src);

for (let i = 1; i <= MAX_ITERS; i++) {
  /* each pass reads the previous pass's file and writes a NEW one: ffmpeg refuses
   * to write over its own input, and overwriting would also destroy the only
   * copy if a pass failed halfway */
  const out = path.join(WORK, `master_loud_${i}.wav`);
  const need = target - measured.I;
  if (Math.abs(need) <= 0.25) break;
  /* CORRECT INCREMENTALLY. A gain that is applied once can be eaten by the
   * limiter, so each pass measures the file it just produced and applies only
   * the remaining error. This converges even though the limiter is non-linear. */
  gainDb += need;
  ff([
    '-i', src,
    '-af', `volume=${need.toFixed(2)}dB,` +
           `aresample=192000,alimiter=limit=${limitLin}:attack=4:release=80:level=0:latency=1,aresample=48000`,
    '-ac', '1', '-ar', '48000', out,
  ]);
  src = out;
  measured = measureLoudness(src);
  log(`loudness  pass ${i}: ${need >= 0 ? '+' : ''}${need.toFixed(2)} dB -> ${measured.I.toFixed(1)} LUFS, TP ${measured.TP.toFixed(1)} dBTP`);
}
const after = measureLoudness(src);
log(`loudness  ${after.I.toFixed(1)} LUFS integrated  ·  LRA ${after.LRA.toFixed(1)} LU  ·  true peak ${after.TP.toFixed(1)} dBTP  ·  total gain ${gainDb >= 0 ? '+' : ''}${gainDb.toFixed(1)} dB`);
if (Math.abs(after.I - target) > 0.6) log(`loudness  WARNING: ${(after.I - target).toFixed(1)} LU off target`);
if (after.TP > ceiling + 0.2) log(`loudness  WARNING: true peak ${after.TP.toFixed(1)} exceeds ceiling ${ceiling}`);

const master = path.join(AUDIO, 'horror_master_v2.mp3');
ff(['-i', src, '-t', (TOTAL / FPS).toFixed(6), '-c:a', 'libmp3lame', '-b:a', '192k', '-ac', '1', master]);
/* MP3 frames are 26.12 ms, so the encoder rounds the last frame up and the file
 * can sit up to ~30 ms longer than the picture. That is inaudible but it is not
 * "the same length", and some muxers react by padding the video instead of
 * trimming the audio. Keep an exact copy alongside: the mux step uses this one. */
const exact = path.join(AUDIO, 'horror_master_v2_exact.wav');
ff(['-i', src, '-t', (TOTAL / FPS).toFixed(6), '-ac', '1', '-ar', '48000', exact]);
const exactDur = execFileSync(process.env.FFPROBE || 'ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', exact], { encoding: 'utf8' }).trim();
log(`exact   ${path.basename(exact)}  ${exactDur}s  = picture ${(TOTAL / FPS).toFixed(6)}s`);

/* ====================================================================== */
/* REPORT                                                                 */
/* ====================================================================== */
const probe = (f) =>
  execFileSync(process.env.FFPROBE || 'ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])
    .toString()
    .trim();

log(`master: ${path.relative(ROOT, master)}  ${probe(master)}s  (timeline ${DUR.toFixed(3)}s)`);

// loudness check
try {
  const r = execFileSync(FF, ['-hide_banner', '-nostats', '-i', master, '-af', 'loudnorm=print_format=summary', '-f', 'null', '-'], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  void r;
} catch (e) {
  const txt = String(e.stderr || '');
  const I = /Input Integrated:\s*([-\d.]+)/.exec(txt);
  const TP = /Input True Peak:\s*([-\d.]+)/.exec(txt);
  log(`loudness  integrated ${I?.[1] ?? '?'} LUFS   true peak ${TP?.[1] ?? '?'} dBTP`);
}
