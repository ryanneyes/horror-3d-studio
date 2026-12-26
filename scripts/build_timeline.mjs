/**
 * build_timeline.mjs — single source of truth for picture AND sound.
 * ---------------------------------------------------------------------------
 * WHY THIS EXISTS
 *
 * The v1 build hardcoded an 84 s composition and then tried to fit 51 s of
 * narration into it. The result: 34 seconds of dead air, narration that did not
 * line up with any cut, and a climax that arrived 20 s after the line that
 * motivated it. That is the single biggest structural defect in the old film and
 * no amount of easing curves fixes it.
 *
 * So the direction of causality is now inverted:
 *
 *      wordTimestamps.json  ->  timeline.json  ->  { Remotion, master audio }
 *
 * Every scene start, every cut, every sound cue and every door count is derived
 * from the frame at which the narrator actually speaks the relevant word. If the
 * VO changes, the film retimes itself. There is no hand-maintained frame table to
 * drift out of sync.
 *
 * OUTPUT: src/data/timeline.json
 *   scenes[]  : id, component, from, to, vo, lead
 *   vo{}      : absolute start/end frame per line + word frames relative to scene
 *   cues[]    : typed events (knock, count, chalk-slide, sixth-door, blood-drop,
 *               eye-blink, morph, sting, riser) with absolute frame + intensity
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('.', import.meta.url).pathname, '..');
const FPS = 30;
const ms2f = (ms) => ms * (FPS / 1000);

const ts = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/wordTimestamps.json'), 'utf8'));

/*
 * WHY THE TIMELINE IS BUILT FROM PER-LINE STEMS
 *
 * The first attempt tried to recover line boundaries from the single rendered
 * vo_v2.wav with ffmpeg silencedetect. That produced a different answer for every
 * threshold (-15/-18/-22/-30/-33/-35 dB gave 4 to 6 nominally "long" gaps), because
 * the narration breathes, trails off, and is loudnormed. Guessing there would have
 * put the picture up to 6 seconds out against the voice.
 *
 * The TTS script now writes one wav per line (see tts_espeak.mjs), each precisely
 * loudnormed to the same target, each starting on its own first phoneme. Their
 * durations are measured with ffprobe and recorded in wordTimestamps.json.
 *
 * So the film is assembled as:  silence + line + silence + line + ...
 * where the SILENCES are the creative decision and the LINES are measured fact.
 * That is the only arrangement in which "the knock lands on the word mengetuk"
 * is a guarantee rather than a hope.
 */
/** group the flat word list by line and express each word as an offset from the
 *  first word of its line — that offset is what the scene code needs. */
const lines = {};
for (const w of ts.words) {
  if (!lines[w.lineId]) lines[w.lineId] = [];
  lines[w.lineId].push(w);
}
for (const id of Object.keys(lines)) {
  const t0 = lines[id][0].startMs;
  lines[id] = lines[id].map((w) => ({
    word: w.word,
    startMs: Math.round(w.startMs - t0),
    endMs: Math.round(w.endMs - t0),
    f: Math.round(ms2f(w.startMs - t0)),
  }));
}

const PROBE = process.env.FFPROBE || 'ffprobe';
const { execFileSync } = await import('node:child_process');
const lineMs = {};
const lineDur = (id) => {
  if (lineMs[id] != null) return lineMs[id];
  const l = ts.lines.find((x) => x.id === id);
  const file = path.join(ROOT, l.stem);
  const ms = Math.round(
    parseFloat(execFileSync(PROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim()) * 1000,
  );
  lineMs[id] = ms;
  return ms;
};
/** frames a line occupies on screen */
const lineFrames = (id) => Math.round((lineDur(id) / 1000) * FPS);

const wordAt = (id, text) => {
  const hit = lines[id].find((w) => w.word.toLowerCase().replace(/[^a-z]/g, '') === text.toLowerCase());
  if (!hit) throw new Error(`word "${text}" not found in ${id}`);
  return hit.f;
};

/* ------------------------------------------------------------------ layout */
/*
 * LEAD = frames of picture before the narrator starts talking. Each line gets a
 * different lead because each cut needs a different amount of time to establish.
 * TAIL = frames held after the last phoneme before the next cut.
 */
/*
 * LAYOUT — the directorial decisions, in one table.
 *
 *   lead : frames of picture after the cut, BEFORE the narrator speaks.
 *          A cut exists so the audience can look first; 0 lead means the line
 *          arrives with the image and nothing has time to land.
 *   hold : frames kept after the last phoneme, before the next cut.
 *
 * Scenes with `vo: null` are interludes. Their length is chosen, not inherited:
 * S03 (the plan) gets 4.2 s because the audience must read five doors, S07 (the
 * eye) gets 3.6 s because a dolly-zoom longer than that stops being unpleasant.
 */
const LAYOUT = [
  { id: 'S01', component: 'S01Corridor', vo: null, len: 72, note: 'hook: corridor, breathing slit' },
  { id: 'S02', component: 'S02Room', vo: 'vo1', lead: 20, hold: 24, note: 'kontrakan: two glasses, one bed' },
  { id: 'S03', component: 'S03Plan', vo: null, len: 96, note: 'floor plan, five doors, blood drop' },
  { id: 'S04', component: 'S04Knock', vo: 'vo2', lead: 34, hold: 26, note: 'three knocks inside the wall' },
  { id: 'S05', component: 'S05Morning', vo: 'vo3', lead: 26, hold: 32, note: 'the mark moved' },
  { id: 'S06', component: 'S06Counting', vo: 'vo4', lead: 26, hold: 36, note: 'count to five, see six' },
  { id: 'S07', component: 'S07Eye', vo: null, len: 108, note: 'the eye in the gap' },
  { id: 'S08', component: 'S08Reveal', vo: 'vo5', lead: 32, hold: 26, note: 'skull cavity, door opens into dark' },
  { id: 'S09', component: 'S09Behind', vo: 'vo6', lead: 34, hold: 32, note: '180 turn; the door is behind you' },
  { id: 'S10', component: 'S10End', vo: null, len: 46, note: 'the light goes out' },
];

const scenes = [];
const vo = {};
let cursor = 0;

for (const spec of LAYOUT) {
  let len;
  let voiceStart = null;
  if (spec.vo) {
    len = spec.lead + lineFrames(spec.vo) + spec.hold;
    voiceStart = cursor + spec.lead;
    vo[spec.vo] = {
      startFrame: voiceStart,
      endFrame: voiceStart + lineFrames(spec.vo),
      stem: path.relative(ROOT, path.join(ROOT, ts.lines.find((l) => l.id === spec.vo).stem)),
      lead: spec.lead,
      words: lines[spec.vo].map((w) => ({ ...w, sceneFrame: voiceStart + Math.round(w.startMs * (FPS / 1000)) })),
    };
  } else {
    len = spec.len;
  }
  scenes.push({
    id: spec.id,
    component: spec.component,
    from: cursor,
    to: cursor + len,
    durationInFrames: len,
    vo: spec.vo ?? null,
    note: spec.note ?? '',
  });
  cursor += len;
}
const totalFrames = cursor;

/** convenience: the local frame inside scene `id` at which word `w` of `line` is spoken */
const cue = (sceneId, lineId, word, type, extra = {}) => {
  const sc = scenes.find((s) => s.id === sceneId);
  const at = vo[lineId].startFrame + wordAt(lineId, word);
  return { scene: sceneId, frame: at, localFrame: at - sc.from, type, ...extra };
};

/* -------------------------------------------------------------------- cues */
/*
 * Every cue is attached to a WORD, not to a guessed frame. That is how the
 * knock lands exactly on "mengetuk" and the sixth door shifts exactly on "enam".
 */
const cues = [];

/* S01: the slit pulses; two deep sub hits sell the room tone */
cues.push({ scene: 'S01', frame: scenes[0].from + 4, localFrame: 4, type: 'sub-hit', gainDb: -19 });
cues.push({ scene: 'S01', frame: scenes[0].from + 58, localFrame: 58, type: 'riser', durFrames: 20, gainDb: -26 });

/* S02: the room. A single low wood creak as the camera settles. */
cues.push({ scene: 'S02', frame: vo.vo1.startFrame - 12, localFrame: vo.vo1.startFrame - 12 - scenes[1].from, type: 'creak', gainDb: -24 });
/* the word "murah" (the second one, stressed) gets a sub thump under it */
cues.push(cue('S02', 'vo1', 'Terlalu', 'sub-hit', { gainDb: -20 }));

/* S03: the plan. Count glyphs appear in silence — five soft paper ticks. */
{
  const sc = scenes[2];
  const first = sc.from + 26;
  for (let i = 0; i < 5; i++) {
    cues.push({ scene: 'S03', frame: first + i * 11, localFrame: 26 + i * 11, type: 'paper-tick', index: i, gainDb: -22 });
  }
  cues.push({ scene: 'S03', frame: sc.from + 70, localFrame: 70, type: 'blood-drop', gainDb: -14 });
}

/* S04: three knocks, each harder, each ON a beat of the line.
 *  knock 1 lands under "ada", knock 2 under "mengetuk", knock 3 in the pause
 *  before "Bukan". That is why the knock feels like an answer to the sentence. */
cues.push(cue('S04', 'vo2', 'ada', 'knock', { power: 0.72, freq: 92 }));
cues.push(cue('S04', 'vo2', 'mengetuk', 'knock', { power: 1.0, freq: 104 }));
cues.push(cue('S04', 'vo2', 'Bukan', 'knock', { power: 1.28, freq: 118 }));
/* the wall cracks a few frames after the third knock */
{
  const at = cue('S04', 'vo2', 'Bukan', 'x').frame + 14;
  cues.push({ scene: 'S04', frame: at, localFrame: at - scenes[3].from, type: 'crack', gainDb: -17 });
}
/* the phrase "dari dalam dinding" gets a rising sub so it feels like it comes
 * from below the floor */
cues.push(cue('S04', 'vo2', 'dalam', 'sub-swell', { durFrames: 60, gainDb: -25 }));

/* S05: the mark has moved. One dry chalk scrape on "pindah". */
cues.push(cue('S05', 'vo3', 'pindah', 'chalk-slide', { gainDb: -15 }));
cues.push(cue('S05', 'vo3', 'Sendiri', 'sub-hit', { gainDb: -22 }));

/* S06: THE COUNT. Five clicks, one per door, as fast as the narrator says
 *  "lima pintu" — then the sixth door shifts on the word "enam". */
{
  // The five counts are spread across the WHOLE line, from the word "lima"
  // to just before "enam". Spreading them inside "lima pintu" alone gave 2-frame
  // gaps (66 ms), which reads as a single click, not as counting. Now each door
  // gets ~20 frames = 0.67 s, which is exactly the pace of a person walking a
  // corridor and counting under their breath.
  const lima = wordAt('vo4', 'lima');
  const enam = wordAt('vo4', 'enam');
  const span = Math.max(10, enam - lima - 8);
  for (let i = 0; i < 5; i++) {
    const off = lima + Math.round((span / 5) * i);
    cues.push({
      scene: 'S06',
      frame: vo.vo4.startFrame + off,
      localFrame: vo.vo4.startFrame + off - scenes[5].from,
      type: 'count',
      index: i + 1,
      gainDb: -12,
    });
  }
  cues.push({
    scene: 'S06',
    frame: vo.vo4.startFrame + enam,
    localFrame: vo.vo4.startFrame + enam - scenes[5].from,
    type: 'sixth-door',
    gainDb: -11,
  });
  cues.push({
    scene: 'S06',
    frame: vo.vo4.startFrame + wordAt('vo4', 'hitung'),
    localFrame: vo.vo4.startFrame + wordAt('vo4', 'hitung') - scenes[5].from,
    type: 'heartbeat-start',
  });
}

/* S07: the eye. The blink is at frame +70, pupils dilate +86. A riser runs
 *  under the whole shot so the cut to S08 has somewhere to fall from. */
cues.push({ scene: 'S07', frame: scenes[6].from + 70, localFrame: 70, type: 'blink' });
cues.push({ scene: 'S07', frame: scenes[6].from + 4, localFrame: 4, type: 'riser', durFrames: 108, gainDb: -20 });

/* S08: the reveal. The morph is scored; the door opens on "kepalaku". */
cues.push(cue('S08', 'vo5', 'dinding', 'morph-end', { gainDb: -18 }));
cues.push(cue('S08', 'vo5', 'Dia', 'door-open', { gainDb: -13 }));
cues.push(cue('S08', 'vo5', 'dalam', 'sub-swell', { durFrames: 90, gainDb: -21 }));
cues.push(cue('S08', 'vo5', 'kepalaku', 'sting', { gainDb: -6 }));

/* S09: the turn. The lights snap on when the turn completes; that is also where
 *  the narration says "belakangku". */
cues.push(cue('S09', 'vo6', 'belakangku', 'lights-on', { gainDb: -9 }));
cues.push({ scene: 'S09', frame: vo.vo6.startFrame - 16, localFrame: vo.vo6.startFrame - 16 - scenes[8].from, type: 'riser', durFrames: 34, gainDb: -22 });

/* S10: everything stops. One last sub, then silence. */
cues.push({ scene: 'S10', frame: scenes[9].from + 2, localFrame: 2, type: 'sub-hit', gainDb: -17 });

/* ------------------------------------------------------------------ output */
const out = {
  generatedBy: 'scripts/build_timeline.mjs',
  derivedFrom: 'src/data/wordTimestamps.json',
  fps: FPS,
  totalFrames,
  totalSeconds: +(totalFrames / FPS).toFixed(3),
  scenes,
  vo,
  cues,
};
fs.writeFileSync(path.join(ROOT, 'src/data/timeline.json'), JSON.stringify(out, null, 2));

/* --------------------------------------------------------------- reporting */
console.log(`\n[timeline] ${totalFrames} frames = ${(totalFrames / FPS).toFixed(2)}s @ ${FPS}fps`);
console.log('[timeline] scenes');
for (const s of scenes) {
  const v = s.vo ? `  VO ${s.vo} @${vo[s.vo].startFrame}..${vo[s.vo].endFrame}` : '';
  console.log(`   ${s.id}  ${String(s.from).padStart(4)}..${String(s.to).padStart(4)}  ${String(s.durationInFrames).padStart(4)}f  ${(s.durationInFrames / FPS).toFixed(1)}s${v}`);
}
console.log(`[timeline] ${cues.length} cues`);
const byType = {};
for (const c of cues) byType[c.type] = (byType[c.type] || 0) + 1;
console.log('   ' + Object.entries(byType).map(([k, v]) => `${k}×${v}`).join('  '));

/* hard sanity checks — these are the gates from SKILL.md */
const errs = [];
for (const s of scenes) {
  if (s.durationInFrames < 20) errs.push(`${s.id} shorter than 20 frames`);
}
for (const [id, v] of Object.entries(vo)) {
  const sc = scenes.find((s) => s.id === scenes.find((x) => x.vo === id).id);
  if (v.startFrame < sc.from || v.endFrame > sc.to) errs.push(`${id} spills outside ${sc.id}`);
}
const lastVoEnd = Math.max(...Object.values(vo).map((v) => v.endFrame));
if (lastVoEnd > totalFrames - 30) errs.push('less than 30 frames of tail after the last line');
if (errs.length) {
  console.error('\n[timeline] GATE FAILURES:');
  for (const e of errs) console.error('   ✗ ' + e);
  process.exit(1);
}
console.log('[timeline] gates pass\n');
