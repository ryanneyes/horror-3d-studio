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
