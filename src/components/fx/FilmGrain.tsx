/**
 * FilmGrain.tsx — layer 5 (top) of the stack: animated grain + PS1 dither.
 *
 * PERFORMANCE NOTE (learned the hard way): generating the noise field as tens of
 * thousands of <rect> nodes costs ~1 s of CPU per frame. Instead the grain is
 * baked ONCE into 256x256 canvases (light + dark), cached as data URLs, and
 * animated purely by CSS `background-position` — the compositor does the work.
 *
 * Determinism: canvases are filled from mulberry32 with constant seeds, so every
 * Coldframe chunk produces identical pixels for the same frame index. The offset
 * is a pure function of `frame` — no Math.random(), no time.
 *
 * Two things separate film grain from video-game noise, both done here:
 * bipolar (screen + multiply) so it darkens shadows as well as lifting mid-tones,
 * and clumped by a low-frequency mask so it breathes in patches.
 */
import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { grade } from '../../theme/horrorTheme';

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

const TILE = 256;

/** Bake one grain tile: fine bipolar speckle, clumped, transparent background. */
const bakeTile = (seed: number, dark: boolean): string => {
  if (typeof document === 'undefined') return '';
  const cv = document.createElement('canvas');
  cv.width = TILE;
  cv.height = TILE;
  const ctx = cv.getContext('2d');
  if (!ctx) return '';

  const rand = mulberry32(seed);
  const img = ctx.createImageData(TILE, TILE);

  // low-frequency clump mask (8 px blocks) so grain breathes in patches
  const clump: number[] = [];
  for (let i = 0; i < (TILE / 8) * (TILE / 8); i++) clump.push(rand());

  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = rand();
      const i = (y * TILE + x) * 4;
      const c = clump[Math.floor(y / 8) * (TILE / 8) + Math.floor(x / 8)];
      const gain = 0.45 + c * 0.55;
      let a = 0;
      if (dark) {
        if (v > 0.52) a = (v - 0.52) / 0.48;
      } else if (v < 0.48) {
        a = (0.48 - v) / 0.48;
      }
      img.data[i] = dark ? 0 : 255;
      img.data[i + 1] = dark ? 0 : 246;
      img.data[i + 2] = dark ? 0 : 232;
      img.data[i + 3] = Math.round(a * a * 255 * gain);
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv.toDataURL('image/png');
};

export const FilmGrain: React.FC<{ strength?: number }> = ({ strength = grade.grain }) => {
  const frame = useCurrentFrame();

  const tiles = useMemo(
    () => ({ hi: bakeTile(0x9e3779b9, false), lo: bakeTile(0x85ebca6b, true), hi2: bakeTile(0xc2b2ae35, false) }),
    [],
  );

  // pure function of frame: sub-pixel drift so grain "boils" rather than slides
  const dx = ((frame * 37.13) % TILE).toFixed(1);
  const dy = ((frame * 53.71) % TILE).toFixed(1);
  const dx2 = ((frame * 19.31 + 40) % TILE).toFixed(1);
  const dy2 = ((frame * 71.07 + 90) % TILE).toFixed(1);

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {/* light grain — screen keeps it in the mid-tones, invisible in blacks */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${frame % 3 === 0 ? tiles.hi2 : tiles.hi})`,
          backgroundRepeat: 'repeat',
          backgroundPosition: `${dx}px ${dy}px`,
          mixBlendMode: 'screen',
          opacity: strength * 0.9,
        }}
      />
      {/* dark grain — multiply gives the shadow side of the bipolar pair */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${tiles.lo})`,
          backgroundRepeat: 'repeat',
          backgroundPosition: `${dx2}px ${dy2}px`,
          mixBlendMode: 'multiply',
          opacity: strength * 0.7,
        }}
      />
      {/* PS1 dither */}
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
