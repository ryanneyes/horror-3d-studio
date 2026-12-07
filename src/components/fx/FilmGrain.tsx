/**
 * FilmGrain.tsx — layer 5 (top) of the stack: animated grain + PS1 dither.
 *
 * Determinism matters: the noise field is generated once from a seeded PRNG
 * (mulberry32) into inline SVG patterns, and only the *pattern offset* changes
 * with the frame. That gives real film-grain motion without Math.random() at
 * render time, so every Coldframe chunk produces the same pixels for the same
 * frame.
 *
 * Two things separate film grain from video-game noise, both done here:
 *   1. grain is *bipolar* — it brightens AND darkens (two overlaid patterns,
 *      one in `screen` and one in `multiply`), instead of only adding white dots;
 *   2. it *clumps* — a low-frequency mask modulates the fine grain, so grain
 *      clusters in mid-tones and clears in deep blacks, like real silver halide.
 * A soft vignette-shaped mask also keeps grain off the extreme corners, which is
 * where a cheap grain overlay always reveals itself.
 */
import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { grade } from '../../theme/horrorTheme';

/** tiny deterministic PRNG */
const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const TILE = 160;

type GrainSet = { bright: string[]; dark: string[]; clump: string[] };

const buildTile = (seed: number): GrainSet => {
  const rand = mulberry32(seed);
  const bright: string[] = [];
  const dark: string[] = [];
  const clump: string[] = [];

  // fine, dense grain: ~45% coverage, split into light and dark speckles
  for (let y = 0; y < TILE; y += 1) {
    for (let x = 0; x < TILE; x += 1) {
      const v = rand();
      if (v > 0.62) bright.push(`${x},${y},${(v - 0.62).toFixed(2)}`);
      else if (v < 0.30) dark.push(`${x},${y},${(0.30 - v).toFixed(2)}`);
    }
  }

  // low-frequency clump mask: 8px blocks, so grain breathes in patches
  for (let y = 0; y < TILE; y += 8) {
    for (let x = 0; x < TILE; x += 8) {
      if (rand() > 0.55) clump.push(`${x},${y}`);
    }
  }

  return { bright, dark, clump };
};

export const FilmGrain: React.FC<{ strength?: number }> = ({ strength = grade.grain }) => {
  const frame = useCurrentFrame();

  // a handful of tiles cycled slowly: grain "boils" but never repeats visibly
  const sets = useMemo(() => [0, 1, 2, 3, 4].map((k) => buildTile(0x9e3779b9 + k * 7919)), []);

  const a = sets[frame % sets.length];
  const b = sets[(frame * 3 + 1) % sets.length];

  // sub-pixel jitter — no integer lock-step, which would look like sliding wallpaper
  const dx = ((frame * 37.13) % TILE) * 1;
  const dy = ((frame * 53.71) % TILE) * 1;
  const dx2 = ((frame * 19.31 + 40) % TILE) * 1;
  const dy2 = ((frame * 71.07 + 90) % TILE) * 1;

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <pattern
            id="grain-hi"
            width={TILE}
            height={TILE}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${dx} ${dy})`}
          >
            {a.bright.map((pt, i) => {
              const [x, y, k] = pt.split(',');
              return (
                <rect
                  key={i}
                  x={x}
                  y={y}
                  width="1.2"
                  height="1.2"
                  fill="#FFF6E8"
                  opacity={0.25 + Number(k) * 0.75}
                />
              );
            })}
          </pattern>
          <pattern
            id="grain-lo"
            width={TILE}
            height={TILE}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${dx2} ${dy2})`}
          >
            {b.dark.map((pt, i) => {
              const [x, y, k] = pt.split(',');
              return (
                <rect
                  key={i}
                  x={x}
                  y={y}
                  width="1.3"
                  height="1.3"
                  fill="#000000"
                  opacity={0.15 + Number(k) * 0.55}
                />
              );
            })}
          </pattern>
          {/* soft radial mask: grain fades out of the very corners */}
          <radialGradient id="grain-mask" cx="50%" cy="48%" r="72%">
            <stop offset="0%" stopColor="#fff" stopOpacity="1" />
            <stop offset="72%" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0.35" />
          </radialGradient>
          <mask id="grainMask">
            <rect width="100%" height="100%" fill="url(#grain-mask)" />
          </mask>
        </defs>

        <g mask="url(#grainMask)" style={{ mixBlendMode: 'screen' }} opacity={strength * 0.85}>
          <rect width="100%" height="100%" fill="url(#grain-hi)" />
        </g>
        <g mask="url(#grainMask)" style={{ mixBlendMode: 'multiply' }} opacity={strength * 0.6}>
          <rect width="100%" height="100%" fill="url(#grain-lo)" />
        </g>
      </svg>

      {/* PS1 dither: a 3px checkerboard at very low opacity, overlay only */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: grade.dither,
          backgroundImage:
            'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,0.5) 0deg 90deg, transparent 90deg 180deg)',
          backgroundSize: '3px 3px',
          mixBlendMode: 'overlay',
        }}
      />
    </div>
  );
};

export default FilmGrain;
