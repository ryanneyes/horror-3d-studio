#!/usr/bin/env node
/**
 * sync_timeline.mjs — SKILL.md §6.1 asset check + audio-first codegen.
 *
 * Reads : design_tokens.json, assets_manifest.json, timeline.yaml, storyboard.json
 * Writes: src/episodes/<episode>/timeline.generated.ts
 *         src/episodes/<episode>/words.generated.ts        (EXACT if timings.json exists, else ESTIMATED)
 *         src/episodes/<episode>/audio.generated.ts
 *         public/audio/{vo,sfx,bgm}/*.wav                  (silent placeholders, only if missing)
 *
 * Patterns: frame-lock `Math.ceil(audioEndSec * 30)` + spec validation
 * (see REPO_REFERENCES.md — reel-project audio-first lock, CodebyCola sync-episode.mjs).
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";

const root = process.cwd();
const errors = [];
const warnings = [];
const log = (m) => console.log(`  ${m}`);
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

// ---------------------------------------------------------------- load spec
console.log("[sync] loading spec files…");
const tokens = JSON.parse(readFileSync(path.join(root, "design_tokens.json"), "utf8"));
const manifest = JSON.parse(readFileSync(path.join(root, "assets_manifest.json"), "utf8"));
const storyboard = JSON.parse(readFileSync(path.join(root, "storyboard.json"), "utf8"));
const timeline = parseYaml(readFileSync(path.join(root, "timeline.yaml"), "utf8"));

const fps = timeline.episode.fps;
const totalFrames = timeline.episode.totalFrames;
const EPISODE_ID = timeline.episode.id;
const outDir = path.join(root, "src", "episodes", EPISODE_ID);
mkdirSync(outDir, { recursive: true });

// ---------------------------------------------------------------- validate
console.log("[sync] validating…");

// -- unique ids
const dup = (arr) => arr.filter((v, i) => arr.indexOf(v) !== i);
const sceneIds = timeline.scenes.map((s) => s.id);
const shotIds = storyboard.shots.map((s) => s.id);
for (const id of dup(sceneIds)) err(`duplicate scene id: ${id}`);
for (const id of dup(shotIds)) err(`duplicate shot id: ${id}`);

// -- shot ↔ scene cross references
const shotById = new Map(storyboard.shots.map((s) => [s.id, s]));
const sceneById = new Map(timeline.scenes.map((s) => [s.id, s]));
for (const scene of timeline.scenes) {
  const shot = shotById.get(scene.storyboardRef);
  if (!shot) {
    err(`scene ${scene.id}: storyboardRef ${scene.storyboardRef} not found`);
    continue;
  }
  if (shot.sceneId !== scene.id) err(`scene ${scene.id}: shot ${shot.id} points back to ${shot.sceneId}`);
  if (shot.lighting !== scene.lighting)
    warn(`scene ${scene.id}: lighting mismatch (timeline=${scene.lighting} shot=${shot.lighting})`);
}

// -- lighting presets exist
const presets = new Set(Object.keys(tokens.lightingPresets));
for (const scene of timeline.scenes) if (!presets.has(scene.lighting)) err(`scene ${scene.id}: unknown lighting preset ${scene.lighting}`);
for (const shot of storyboard.shots) if (!presets.has(shot.lighting)) err(`shot ${shot.id}: unknown lighting preset ${shot.lighting}`);

// -- asset ids referenced by timeline exist in manifest
const sfxIds = new Set(manifest.audio.sfx.map((a) => a.id));
const bgmIds = new Set(manifest.audio.bgm.map((a) => a.id));
const modelIds = new Set(manifest.models.map((m) => m.id));
for (const scene of timeline.scenes)
  for (const cue of scene.sfx) if (!sfxIds.has(cue.assetId)) err(`scene ${scene.id}: unknown sfx assetId ${cue.assetId}`);
for (const t of timeline.tracks.bgm) {
  if (t.type === "silence") continue;
  if (t.type === "sfx") {
    if (!sfxIds.has(t.assetId)) err(`track ${t.id}: unknown sfx assetId ${t.assetId}`);
  } else if (!bgmIds.has(t.assetId)) {
    err(`track ${t.id}: unknown bgm assetId ${t.assetId}`);
  }
}
for (const shot of storyboard.shots)
  for (const p of shot.props) if (!modelIds.has(p)) warn(`shot ${shot.id}: prop ${p} not in manifest models`);

// -- frame math: frames = seconds * fps, contiguity, total
const silenceRanges = timeline.tracks.bgm
  .filter((t) => t.type === "silence")
  .map((t) => [Math.round(t.startSec * fps), Math.round(t.endSec * fps)]);
const inSilence = (a, b) => silenceRanges.some(([s, e]) => a >= s && b <= e);
let prevEnd = 0;
for (const scene of timeline.scenes) {
  const expectStart = Math.round(scene.startSec * fps);
  const expectEnd = Math.round(scene.endSec * fps);
  if (scene.startFrame !== expectStart) err(`scene ${scene.id}: startFrame ${scene.startFrame} != startSec*fps (${expectStart})`);
  if (scene.endFrame !== expectEnd) err(`scene ${scene.id}: endFrame ${scene.endFrame} != endSec*fps (${expectEnd})`);
  if (scene.endFrame - scene.startFrame !== Math.round((scene.endSec - scene.startSec) * fps))
    err(`scene ${scene.id}: frame span != duration*fps`);
  if (scene.startFrame > prevEnd && !inSilence(prevEnd, scene.startFrame))
    warn(`scene ${scene.id}: starts at ${scene.startFrame}, previous ended at ${prevEnd} (gap not covered by a silence beat)`);
  if (scene.startFrame < prevEnd) err(`scene ${scene.id}: overlaps previous scene (prevEnd=${prevEnd})`);
  if (scene.voText.trim().length === 0) err(`scene ${scene.id}: empty voText`);
  prevEnd = scene.endFrame;
}
if (timeline.episode.totalFrames !== Math.round(timeline.episode.totalDurationSec * fps))
  err(`episode totalFrames ${timeline.episode.totalFrames} != totalDurationSec*fps`);
if (prevEnd !== totalFrames) err(`last scene ends at ${prevEnd}, episode totalFrames=${totalFrames}`);

// -- sfx cues inside scene bounds
for (const scene of timeline.scenes)
  for (const cue of scene.sfx)
    if (cue.atSec < scene.startSec || cue.atSec > scene.endSec)
      warn(`scene ${scene.id}: sfx ${cue.assetId} at ${cue.atSec}s outside scene bounds`);

// -- canvas consistency
if (tokens.project.canvas.fps !== fps) err(`design_tokens fps ${tokens.project.canvas.fps} != timeline fps ${fps}`);
if (storyboard.episodeId !== EPISODE_ID) err(`storyboard episodeId ${storyboard.episodeId} != timeline ${EPISODE_ID}`);

if (errors.length) {
  console.error("\n[sync] FAILED validation:");
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
for (const w of warnings) warn0(w);
function warn0(w) {
  console.warn(`  ⚠ ${w}`);
}
console.log(`[sync] OK — ${timeline.scenes.length} scenes, ${storyboard.shots.length} shots, ${totalFrames} frames @ ${fps}fps`);

// ---------------------------------------------------------------- words
const timingsPath = path.join(root, "public", "audio", "vo", "timings.json");
const haveExact = existsSync(timingsPath);
const exact = haveExact ? JSON.parse(readFileSync(timingsPath, "utf8")) : null;
if (haveExact) console.log("[sync] exact WordBoundary timings.json found — using EXACT word timings");
else console.log("[sync] no timings.json — generating ESTIMATED word timings (run `npm run vo` for exact)");

const wordsByScene = {};
for (const scene of timeline.scenes) {
  if (haveExact && exact[scene.id]?.words?.length) {
    wordsByScene[scene.id] = exact[scene.id].words.map((w) => ({ w: w.w, startMs: w.startMs, endMs: w.endMs }));
    continue;
  }
  const words = scene.voText.trim().split(/\s+/);
  const lead = 0.2;
  const tail = 0.45;
  const usable = Math.max(0.5, scene.endSec - scene.startSec - lead - tail);
  const step = usable / words.length;
  wordsByScene[scene.id] = words.map((w, i) => {
    const startSec = scene.startSec + lead + i * step;
    return {
      w,
      startMs: Math.round(startSec * 1000),
      endMs: Math.round((startSec + step * 0.92) * 1000),
    };
  });
}

// ---------------------------------------------------------------- audio paths
const pick = (realRel, placeholderRel) => {
  const realAbs = path.join(root, "public", realRel);
  return existsSync(realAbs)
    ? { src: realRel, placeholder: false }
    : { src: placeholderRel, placeholder: true };
};

const VO_AUDIO = {};
for (const scene of timeline.scenes) {
  const ph = `audio/vo/${scene.id}.wav`;
  const chosen = pick(`audio/vo/${scene.id}.mp3`, ph);
  const durationSec = exact?.[scene.id]?.durationSec ?? scene.endSec - scene.startSec + 0.3;
  VO_AUDIO[scene.id] = { ...chosen, durationSec: Number(durationSec.toFixed(3)) };
}
const SFX_AUDIO = {};
for (const sfx of manifest.audio.sfx) {
  SFX_AUDIO[sfx.id] = pick(sfx.path, `audio/sfx/${sfx.id}.wav`);
}
const BGM_AUDIO = {};
const bgmDurations = { bgm_quirky_town: 34.5, bgm_tense_chase: 18.2, bgm_heartwarming: 17.4 };
for (const bgm of manifest.audio.bgm) {
  BGM_AUDIO[bgm.id] = {
    ...pick(bgm.path, `audio/bgm/${bgm.id}.wav`),
    durationSec: bgmDurations[bgm.id] ?? 20,
  };
}

// ---------------------------------------------------------------- placeholder WAVs (48k mono s16 silence)
const SFX_PLACEHOLDER_SEC = {
  sfx_whoosh_cut: 0.9,
  sfx_pop_caption: 0.4,
  sfx_thud_step: 1.2,
  sfx_dog_yap: 0.8,
  sfx_gold_chime: 1.6,
  sfx_vinyl_stop: 1.1,
  sfx_alarm_bell: 1.4,
  sfx_boing_punchline: 1.6,
};
function writeSilentWav(absPath, seconds) {
  if (existsSync(absPath)) return false;
  const rate = 48000;
  const n = Math.max(1, Math.round(rate * seconds));
  const data = n * 2;
  const buf = Buffer.alloc(44 + data);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + data, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(data, 40);
  writeFileSync(absPath, buf);
  return true;
}
console.log("[sync] ensuring placeholder audio…");
let wrote = 0;
for (const scene of timeline.scenes) {
  const a = VO_AUDIO[scene.id];
  if (a.placeholder && writeSilentWav(path.join(root, "public", a.src), a.durationSec)) wrote++;
}
for (const [id, a] of Object.entries(SFX_AUDIO))
  if (a.placeholder && writeSilentWav(path.join(root, "public", a.src), SFX_PLACEHOLDER_SEC[id] ?? 1)) wrote++;
for (const [id, a] of Object.entries(BGM_AUDIO))
  if (a.placeholder && writeSilentWav(path.join(root, "public", a.src), a.durationSec)) wrote++;
log(`placeholder wavs written: ${wrote} (existing files kept)`);

// ---------------------------------------------------------------- emit TS
const banner = `// AUTO-GENERATED by \`npm run sync\` (scripts/sync_timeline.mjs) — DO NOT EDIT.\n// Source of truth: timeline.yaml + storyboard.json + design_tokens.json + assets_manifest.json\n`;

// timeline.generated.ts
const scenesTs = timeline.scenes.map((s) => {
  const shot = shotById.get(s.storyboardRef);
  const captionYPercent = shot?.captionYPercent ?? tokens.typography.caption.defaultYPercent;
  const sfx = s.sfx.map((c) => ({ assetId: c.assetId, atSec: c.atSec, frame: Math.round(c.atSec * fps) }));
  return `  {
    id: ${JSON.stringify(s.id)},
    storyboardRef: ${JSON.stringify(s.storyboardRef)},
    startSec: ${s.startSec},
    endSec: ${s.endSec},
    startFrame: ${s.startFrame},
    endFrame: ${s.endFrame},
    lighting: ${JSON.stringify(s.lighting)},
    voText: ${JSON.stringify(s.voText)},
    captionYPercent: ${captionYPercent},
    sfx: ${JSON.stringify(sfx, null, 6).replace(/\n/g, "\n    ")},
  },`;
});
const tracksTs = timeline.tracks.bgm.map((t) => {
  const kind = t.type === "silence" ? "silence" : t.type === "sfx" ? "sfx" : "track";
  const volDb =
    t.assetId && kind !== "silence"
      ? (kind === "sfx"
          ? manifest.audio.sfx.find((a) => a.id === t.assetId)?.volumeDb
          : manifest.audio.bgm.find((a) => a.id === t.assetId)?.volumeDb) ?? -16
      : -16;
  return `  {
    id: ${JSON.stringify(t.id)},
    kind: ${JSON.stringify(kind)},
    ${t.assetId ? `assetId: ${JSON.stringify(t.assetId)},` : ""}
    volumeDb: ${volDb},
    startFrame: ${Math.round(t.startSec * fps)},
    endFrame: ${Math.round(t.endSec * fps)},
    fadeInSec: ${t.fadeInSec ?? 0},
    fadeOutSec: ${t.fadeOutSec ?? 0},
  },`;
});
writeFileSync(
  path.join(outDir, "timeline.generated.ts"),
  `${banner}
export interface SfxCue {
  assetId: string;
  atSec: number;
  frame: number;
}

export interface SceneDef {
  id: string;
  storyboardRef: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  lighting: string;
  voText: string;
  captionYPercent: number;
  sfx: SfxCue[];
}

export interface AudioTrackDef {
  id: string;
  kind: "track" | "silence" | "sfx";
  assetId?: string;
  volumeDb: number;
  startFrame: number;
  endFrame: number;
  fadeInSec: number;
  fadeOutSec: number;
}

/** Remotion composition ids may only contain a-z A-Z 0-9 CJK and "-" (no underscores). */
export const COMPOSITION_ID = ${JSON.stringify(EPISODE_ID.replace(/_/g, "-"))};

export const EPISODE = {
  id: ${JSON.stringify(EPISODE_ID)},
  title: ${JSON.stringify(timeline.episode.title)},
  language: ${JSON.stringify(timeline.episode.language)},
  fps: ${fps},
  width: ${timeline.episode.resolution[0]},
  height: ${timeline.episode.resolution[1]},
  totalDurationSec: ${timeline.episode.totalDurationSec},
  totalFrames: ${totalFrames},
  voiceProfile: ${JSON.stringify(timeline.episode.voiceProfile, null, 2).replace(/\n/g, "\n  ")},
} as const;

export const SCENES: SceneDef[] = [
${scenesTs.join("\n")}
];

export const BGM_TRACKS: AudioTrackDef[] = [
${tracksTs.join("\n")}
];
`
);

// words.generated.ts
const wordsHeader = haveExact
  ? `// AUTO-GENERATED — EXACT WordBoundary timings from public/audio/vo/timings.json (edge-tts).`
  : `// AUTO-GENERATED — ESTIMATED word timings (no timings.json yet).\n// Run \`npm run vo\` (edge-tts) then \`npm run sync\` for EXACT word-level sync.`;
const wordsEntries = Object.entries(wordsByScene)
  .map(
    ([id, ws]) =>
      `  ${JSON.stringify(id)}: [${ws
        .map((w) => `{ w: ${JSON.stringify(w.w)}, startMs: ${w.startMs}, endMs: ${w.endMs} }`)
        .join(", ")}],`
  )
  .join("\n");
writeFileSync(
  path.join(outDir, "words.generated.ts"),
  `${banner}${wordsHeader}

export interface WordTiming {
  w: string;
  startMs: number;
  endMs: number;
}

export const WORDS: Record<string, WordTiming[]> = {
${wordsEntries}
};
`
);

// audio.generated.ts
const voEntries = Object.entries(VO_AUDIO)
  .map(
    ([id, a]) =>
      `  ${JSON.stringify(id)}: { src: ${JSON.stringify(a.src)}, durationSec: ${a.durationSec}, placeholder: ${a.placeholder} },`
  )
  .join("\n");
const sfxEntries = Object.entries(SFX_AUDIO)
  .map(([id, a]) => `  ${JSON.stringify(id)}: { src: ${JSON.stringify(a.src)}, placeholder: ${a.placeholder} },`)
  .join("\n");
const bgmEntries = Object.entries(BGM_AUDIO)
  .map(
    ([id, a]) =>
      `  ${JSON.stringify(id)}: { src: ${JSON.stringify(a.src)}, durationSec: ${a.durationSec}, placeholder: ${a.placeholder} },`
  )
  .join("\n");
writeFileSync(
  path.join(outDir, "audio.generated.ts"),
  `${banner}
export interface AudioFileDef {
  src: string;
  durationSec?: number;
  placeholder: boolean;
}

/** VO per scene (path relative to public/). */
export const VO_AUDIO: Record<string, AudioFileDef> = {
${voEntries}
};

/** SFX by manifest assetId. */
export const SFX_AUDIO: Record<string, AudioFileDef> = {
${sfxEntries}
};

/** BGM by manifest assetId. */
export const BGM_AUDIO: Record<string, AudioFileDef> = {
${bgmEntries}
};
`
);

console.log(`[sync] wrote timeline.generated.ts, words.generated.ts (${haveExact ? "EXACT" : "ESTIMATED"}), audio.generated.ts → src/episodes/${EPISODE_ID}/`);
console.log("[sync] done.");
