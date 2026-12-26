/**
 * primitives.ts — the motion vocabulary of this film.
 * ---------------------------------------------------------------------------
 * Every animated thing in the video routes through one of these functions.
 * That is deliberate: it means "how things move" is defined in ONE place and
 * every scene inherits the same physical grammar. The old build had raw
 * `interpolate()` calls scattered across 858 lines of scene code, so nothing
 * agreed with anything else.
 *
 * All functions are PURE and DETERMINISTIC — they take a frame number and
 * return a number. No Math.random(), no Date.now(), no useFrame. That is what
 * lets 8 Coldframe runners produce identical pixels.
 *
 * Signatures use plain numbers (frames, not seconds) because the whole film is
 * locked to 30 fps and reasoning in frames is what makes timing exact.
 */
import { Easing, interpolate } from 'remotion';

/** clamp a value into [0,1] */
export const c01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** normalised progress of `f` through [start, start+dur], clamped, eased */
export const phase = (f: number, start: number, dur: number): number =>
  c01((f - start) / Math.max(1, dur));

/* ------------------------------------------------------------------ */
/* EASINGS — the film's character. Nothing here is linear.            */
/* ------------------------------------------------------------------ */

export const ease = {
  /** the signature move: starts slow, lands soft. Used for camera + reveals. */
  creep: Easing.bezier(0.16, 1, 0.3, 1),
  /** decisive landing, still soft at the end */
  out: Easing.bezier(0.22, 1, 0.36, 1),
  /** leaves fast, arrives abruptly — for cuts and danger */
  in: Easing.bezier(0.5, 0, 0.9, 0.4),
  /** in-out, for continuous motion like a pan */
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  /** overshoots slightly then settles: objects with a little life in them */
  settle: Easing.bezier(0.34, 1.56, 0.64, 1),
  /** heavy mechanical movement — doors, bolts */
  mechanical: Easing.bezier(0.6, 0.04, 0.98, 0.34),
  linear: (t: number) => t,
};

/* ------------------------------------------------------------------ */
/* ANTICIPATION — pull back before you go forward.                     */
/* ------------------------------------------------------------------ */

/**
 * Classic anticipation: the object retreats, then commits.
 *
 *   const v = anticipate(f, 600, 18, 26, -0.06, 1)
 *   //   frames 600-618  : 0 -> -0.06  (the pull-back)
 *   //   frames 618-644  : -0.06 -> 1   (the action)
 *
 * Without this, a door that starts moving looks teleported.
 */
export const anticipate = (
  f: number,
  start: number,
  pullFrames: number,
  actionFrames: number,
  pullAmount = -0.05,
  target = 1,
): number => {
  const pull = interpolate(f, [start, start + pullFrames], [0, pullAmount], {
    easing: ease.out,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const action = interpolate(f, [start + pullFrames, start + pullFrames + actionFrames], [0, target], {
    easing: ease.settle,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return pull + action;
};

/* ------------------------------------------------------------------ */
/* FOLLOW-THROUGH — the tail that keeps moving after the body stops.   */
/* ------------------------------------------------------------------ */

/**
 * Damped oscillation that starts at `start` and dies out.
 * Use it for: a door handle after the door stops, a cable after the bulb
 * swings, a head after the camera settles.
 *
 * Returns 0 before `start`. Amp decays with a half-life of `halfLife` frames.
 */
export const followThrough = (
  f: number,
  start: number,
  amp: number,
  halfLife = 9,
  freq = 0.85,
  phaseShift = 0,
): number => {
  if (f < start) return 0;
  const t = f - start;
  const decay = Math.pow(0.5, t / halfLife);
  return Math.sin(t * freq + phaseShift) * amp * decay;
};

/* ------------------------------------------------------------------ */
/* SQUASH & STRETCH — impact that keeps its volume.                    */
/* ------------------------------------------------------------------ */

/**
 * A struck object compresses along the axis of force and bulges on the others.
 * Volume is preserved (sx * sy * sz ≈ 1) so the object does not visibly inflate.
 *
 *   const s = squash(f, 360, 14, 0.26)   // returns { x, y, z }
 */
export const squash = (
  f: number,
  hitFrame: number,
  recover = 14,
  amount = 0.24,
  axis: 'y' | 'x' = 'y',
): { x: number; y: number; z: number } => {
  const t = phase(f, hitFrame, recover);
  if (t <= 0 || t >= 1) return { x: 1, y: 1, z: 1 };
  // snappy compression, slower recovery: a real object recovers asymmetrically
  const k = t < 0.28 ? (t / 0.28) * amount : amount * (1 - (t - 0.28) / 0.72);
  const s = 1 - k;
  const bulge = 1 / Math.sqrt(s); // volume preserving
  return axis === 'y' ? { x: bulge, y: s, z: bulge } : { x: s, y: bulge, z: bulge };
};

/* ------------------------------------------------------------------ */
/* BREATHING — the idle layer that stops objects looking frozen.       */
/* ------------------------------------------------------------------ */

/**
 * Two incommensurate sines so the loop never visibly repeats.
 * `amp` is in world units (for position) or in degrees (rotation) depending on
 * how the caller uses it.
 */
export const breathe = (f: number, freq = 0.06, amp = 1, seed = 0): number =>
  (Math.sin(f * freq + seed) * 0.62 + Math.sin(f * freq * 1.71 + seed * 2.3) * 0.38) * amp;

/* ------------------------------------------------------------------ */
/* TREMORS — fear expressed as camera behaviour.                       */
/* ------------------------------------------------------------------ */

/**
 * High-frequency deterministic shake. Unlike a plain sine, three frequencies
 * with different rates read as *nervousness* rather than as a wobble.
 *
 * `intensity` 0 = dead still, 1 = terrified.
 */
export const tremble = (f: number, intensity = 1): [number, number, number] => [
  (Math.sin(f * 0.71) * 0.55 + Math.sin(f * 1.37 + 1.1) * 0.3 + Math.sin(f * 2.11 + 2.7) * 0.15) * intensity,
  (Math.sin(f * 0.53 + 0.7) * 0.5 + Math.sin(f * 1.19 + 2.2) * 0.32 + Math.sin(f * 1.93 + 0.4) * 0.18) * intensity,
  (Math.cos(f * 0.41 + 1.9) * 0.6 + Math.cos(f * 1.61 + 0.3) * 0.4) * intensity,
];

/* ------------------------------------------------------------------ */
/* ENTRANCE — the three-property rule, enforced in one call.           */
/* ------------------------------------------------------------------ */

/**
 * The standard entrance: opacity + translateY + scale, staggered, eased.
 * Per SKILL.md §1.9 every appear must move on at least two properties.
 *
 * Returns CSS-ready values, so HUD components never hand-roll this again.
 */
export const entrance3 = (
  f: number,
  start: number,
  dur = 14,
  fromY = 18,
  fromScale = 0.96,
): { opacity: number; translateY: number; scale: number } => {
  const t = ease.out(phase(f, start, dur));
  return {
    opacity: t,
    translateY: (1 - t) * fromY,
    scale: fromScale + (1 - fromScale) * t,
  };
};

/**
 * Exit: faster than the entrance and moving the opposite way.
 * Exits should never be symmetric with entrances — that reads as a loop.
 */
export const exit3 = (f: number, start: number, dur = 9, toY = -14): { opacity: number; translateY: number } => {
  const t = ease.in(phase(f, start, dur));
  return { opacity: 1 - t, translateY: t * toY };
};

/* ------------------------------------------------------------------ */
/* STAGGER — for groups of objects that share a rhythm.                */
/* ------------------------------------------------------------------ */

/** offset in frames for the i-th item of a group */
export const stagger = (i: number, gap = 4) => i * gap;

/* ------------------------------------------------------------------ */
/* DRIFT — slow environmental motion.                                 */
/* ------------------------------------------------------------------ */

/**
 * Particles and dust need motion that is stable over thousands of frames
 * without accumulating error, so drift is computed from the frame directly
 * rather than integrated.
 */
export const drift = (f: number, speed: number, seed: number, range: number): number => {
  const v = (f * speed + seed * 137.31) % range;
  return v < 0 ? v + range : v;
};

/**
 * A pendulum. Physically the period of a pendulum depends only on its length,
 * so a "long cable" swings slowly and a "short cable" quickly — we expose the
 * period directly because that is what the eye reads.
 */
export const pendulum = (f: number, period = 114, amp = 1, dampPerSecond = 0.06): number => {
  const t = (f / period) * Math.PI * 2;
  const damping = Math.pow(1 - dampPerSecond, f / 30);
  return Math.sin(t) * amp * damping;
};

/* ------------------------------------------------------------------ */
/* PULSE — a heartbeat shape, not a sine.                             */
/* ------------------------------------------------------------------ */

/**
 * Real heartbeats are two beats (lub-dub) close together. A single sine reads
 * as a machine. Used for the door-slit glow and the eye.
 */
export const heartbeat = (f: number, period = 64): number => {
  const t = (f % period) / period;
  const lub = Math.exp(-Math.pow((t - 0.06) / 0.045, 2));
  const dub = Math.exp(-Math.pow((t - 0.20) / 0.06, 2)) * 0.62;
  return Math.min(1, lub + dub);
};

/* ------------------------------------------------------------------ */
/* LOOKUP helpers for the scene timetable                              */
/* ------------------------------------------------------------------ */

/** Remap a global frame to a local 0-based frame inside a scene window. */
export const localFrame = (f: number, start: number) => f - start;

/** true while f is inside [start, end) */
export const inWindow = (f: number, start: number, end: number) => f >= start && f < end;

/** 0 -> 1 -> 0 envelope, for effects that must not pop at a cut point */
export const envelope = (f: number, start: number, end: number, fadeIn = 8, fadeOut = 8): number => {
  if (f < start || f > end) return 0;
  const up = c01((f - start) / Math.max(1, fadeIn));
  const down = c01((end - f) / Math.max(1, fadeOut));
  return Math.min(up, down);
};
