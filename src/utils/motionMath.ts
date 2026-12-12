import { interpolate, spring } from 'remotion';

export const FONT_FAMILY = "'Plus Jakarta Sans', 'Montserrat', sans-serif";

export function smoothClamp(
  frame: number,
  inStart: number,
  inEnd: number,
  outStart: number,
  outEnd: number
): number {
  if (inEnd <= inStart) {
    return outEnd;
  }
  return interpolate(frame, [inStart, inEnd], [outStart, outEnd], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: easeInOutCubic,
  });
}

export function snappySpring(frame: number, fps = 30, delay = 0): number {
  return spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: { damping: 13, stiffness: 155, mass: 0.85 },
  });
}

export function getBreathingOffset(frame: number, period = 60, amp = 3.2): number {
  return Math.sin((frame / period) * Math.PI * 2) * amp;
}

export function isEyeBlinking(frame: number, cycle = 105, duration = 5): boolean {
  const mod = Math.abs(frame) % cycle;
  return mod >= cycle - duration;
}

export function getCameraShake(frame: number, intensity = 5): { dx: number; dy: number } {
  return {
    dx: Math.sin(frame * 1.9) * intensity,
    dy: Math.cos(frame * 2.4) * intensity * 0.7,
  };
}

// ---------------------------------------------------------------------------
// EASING LIBRARY (Slow-in/Slow-out, Snap, Elastic — principle #6 & #10)
// ---------------------------------------------------------------------------

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

export function easeOutBack(t: number, overshoot = 1.70158): number {
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + overshoot * Math.pow(t - 1, 2);
}

export function easeOutElastic(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c4 = (2 * Math.PI) / 3;
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
}

export function easeOutQuad(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

export function easeInQuad(t: number): number {
  return t * t;
}

export function easeRange(frame: number, start: number, end: number, easing: (t: number) => number): number {
  if (end <= start) return 1;
  const t = Math.min(1, Math.max(0, (frame - start) / (end - start)));
  return easing(t);
}

// ---------------------------------------------------------------------------
// CHOREOGRAPHY PRIMITIVES
// ---------------------------------------------------------------------------

/**
 * Anticipation → action → settle (principle #2 & #5).
 * Returns a 0..1 action progress; during `windupFrames` before `actionStart`
 * the value goes NEGATIVE (dip), then eases to 1 with optional overshoot.
 */
export function anticipate(
  frame: number,
  actionStart: number,
  actionEnd: number,
  windupFrames = 8,
  dip = 0.12
): number {
  const w0 = actionStart - windupFrames;
  if (frame < w0) return 0;
  if (frame < actionStart) {
    return -dip * easeInOutCubic((frame - w0) / windupFrames);
  }
  return easeOutBack(Math.min(1, (frame - actionStart) / Math.max(1, actionEnd - actionStart)));
}

/** Squash & stretch pair around an impact frame (principle #1). */
export function squashStretch(frame: number, impactFrame: number, amount = 0.08, hold = 7): { sx: number; sy: number } {
  const d = frame - impactFrame;
  if (d < -hold || d > hold * 2) return { sx: 1, sy: 1 };
  if (d < 0) {
    // anticipation squash growing toward impact
    const t = (d + hold) / hold;
    return { sx: 1 + amount * 0.5 * t, sy: 1 - amount * 0.5 * t };
  }
  // impact squash then rebound
  const t = d / (hold * 2);
  const k = Math.exp(-t * 4) * Math.cos(t * Math.PI * 2.2);
  return { sx: 1 + amount * k, sy: 1 - amount * k };
}

/** Secondary motion: value that lags `lagFrames` behind (hair, cloth, wrists). */
export function followLag(frame: number, lagFrames = 3, fn: (f: number) => number): number {
  return fn(frame - lagFrames) - fn(frame);
}

/** Quadratic bezier arc motion (principle #7 — arcs). */
export function arcMove(
  x0: number, y0: number, x1: number, y1: number,
  t: number, arcHeight = 60
): { x: number; y: number } {
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2 - arcHeight;
  const u = 1 - t;
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  };
}

/** Parabolic jump trajectory (gravity-accurate). t in 0..1. */
export function jumpArc(t: number, height: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 0;
  // up phase eases out (leaving ground fast), down phase eases in (gravity)
  return t < 0.45
    ? -height * easeOutQuad(t / 0.45)
    : -height * (1 - easeInQuad((t - 0.45) / 0.55));
}

/** Gentle bob/wobble oscillator. */
export function wobble(frame: number, freq = 0.15, amp = 3): number {
  return Math.sin(frame * freq) * amp;
}

/** Count-up number for live indicators. */
export function countUp(frame: number, start: number, end: number, from: number, to: number): number {
  return smoothClamp(frame, start, end, from, to);
}
