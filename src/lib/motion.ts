export function frameToSec(frame: number, fps = 60): number { return frame / fps; }

/** Seeded Mulberry32 PRNG; safe for deterministic parallel renders. */
export function createSeededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function smoothProgress(frame: number, start: number, end: number): number {
  if (end <= start) return frame >= end ? 1 : 0;
  const t = Math.max(0, Math.min(1, (frame - start) / (end - start)));
  // Smooth ease-out cubic, deterministic for any seek direction.
  return 1 - Math.pow(1 - t, 3);
}

export function getWhipBlurPx(frame: number, startFrame: number, durationFrames = 16, maxBlurPx = 22): number {
  const p = Math.max(0, Math.min(1, (frame - startFrame) / durationFrames));
  return Math.sin(p * Math.PI) * maxBlurPx;
}
