/**
 * cues.ts — the glue between the narration and the picture.
 * ---------------------------------------------------------------------------
 * A scene never hardcodes "the knock happens at frame 48". It asks for the cue
 * called 'knock' and gets the frame at which the narrator actually said the word
 * that motivated it. Move a word in the VO and the knock follows it.
 *
 * Local frame convention: every scene receives `f` in LOCAL frames (0 = first
 * frame of that scene) and a `cues` array already filtered to that scene and
 * already converted to local frames. That keeps scene code free of absolute
 * arithmetic, which is where off-by-one and off-by-a-scene bugs come from.
 */
import timeline from '../data/timeline.json';

export type Cue = {
  scene: string;
  frame: number;
  localFrame: number;
  type: string;
  index?: number;
  power?: number;
  freq?: number;
  gainDb?: number;
  durFrames?: number;
};

export const TIMELINE = timeline as unknown as {
  fps: number;
  totalFrames: number;
  totalSeconds: number;
  scenes: { id: string; component: string; from: number; to: number; durationInFrames: number; vo: string | null; note: string }[];
  vo: Record<string, { startFrame: number; endFrame: number; lead: number; words: { word: string; startMs: number; endMs: number; f: number; sceneFrame: number }[] }>;
  cues: Cue[];
};

export const TOTAL_FRAMES = TIMELINE.totalFrames;
export const SCENES = TIMELINE.scenes;

/** which scene is on screen at absolute frame `f` */
export const sceneIndexAt = (f: number): number => {
  for (let i = SCENES.length - 1; i >= 0; i--) if (f >= SCENES[i].from) return i;
  return 0;
};

/** cues belonging to one scene, already in local frames */
export const cuesFor = (sceneId: string): Cue[] => TIMELINE.cues.filter((c) => c.scene === sceneId);

/**
 * The n-th cue of a given type, or `fallback` if the scene has fewer than n+1.
 * Scenes use this as `at(cues, 'knock', 0)` which reads better than array index
 * gymnastics and survives the cue list changing length.
 */
export const at = (cues: Cue[], type: string, n = 0, fallback = 0): number => {
  const list = cues.filter((c) => c.type === type);
  return list[n] ? list[n].localFrame : fallback;
};

export const countOf = (cues: Cue[], type: string): number => cues.filter((c) => c.type === type).length;

export type SceneProps = {
  /** local frame inside the scene */
  f: number;
  /** local-frame cues for this scene */
  cues: Cue[];
  /** total length of this scene, in frames — lets a scene fade itself out */
  duration: number;
};
