import { interpolate, Easing } from 'remotion';

/** Seeded PRNG (Mulberry32) — wajib agar render frame paralel selalu 100% identik */
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hitung intensitas whip-pan motion blur pada awal/akhir shot */
export function getWhipBlurPx(
  localFrame: number,
  shotDurationFrames: number,
  enterBlur: boolean,
  exitBlur: boolean,
  maxBlur = 22,
  rampFrames = 8
): number {
  const enter = enterBlur
    ? interpolate(localFrame, [0, rampFrames], [maxBlur, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      })
    : 0;
  const exit = exitBlur
    ? interpolate(
        localFrame,
        [shotDurationFrames - rampFrames, shotDurationFrames],
        [0, maxBlur],
        {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.in(Easing.cubic),
        }
      )
    : 0;
  return Math.max(enter, exit);
}

/** Kick FOV halus saat whip-pan (motion.whipPan.fovKickDeg) */
export function getWhipFovKick(blurPx: number, maxBlurPx: number, fovKickDeg: number): number {
  if (maxBlurPx <= 0) return 0;
  return (blurPx / maxBlurPx) * fovKickDeg;
}
