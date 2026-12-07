/**
 * FilmGrain.tsx — layer 5 (top) of the stack: animated grain + PS1 dither.
 *
 * Determinism matters: the noise field is generated once from a seeded PRNG
 * (mulberry32) into an inline SVG filter, and only its *offset* changes with
 * the frame. That gives real film-grain motion without Math.random() at render
 * time, so every Coldframe chunk produces the same pixels for the same frame.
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

export const FilmGrain: React.FC<{ strength?: number }> = ({ strength = grade.grain }) => {
  const frame = useCurrentFrame();

  // three grain tiles, each a seeded 128x128 noise bitmap, reused forever
  const tiles = useMemo(() => {
    return [0, 1, 2].map((k) => {
      const rand = mulberry32(0x9e3779b9 + k * 7919);
      const size = 128;
      const cells: string[] = [];
      for (let y = 0; y < size; y += 2) {
        for (let x = 0; x < size; x += 2) {
          const v = rand();
          if (v > 0.86) {
            cells.push(`${x},${y}`);
          }
        }
      }
      return cells;
    });
  }, []);

  const tile = tiles[frame % tiles.length];
  const offsetX = (frame * 37) % 128;
  const offsetY = (frame * 53) % 128;

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: strength }}>
        <defs>
          <pattern id="grain" width="128" height="128" patternUnits="userSpaceOnUse" patternTransform={`translate(${offsetX} ${offsetY})`}>
            <rect width="128" height="128" fill="transparent" />
            {tile.map((pt, i) => {
              const [x, y] = pt.split(',');
              return <rect key={i} x={x} y={y} width="1.4" height="1.4" fill="#FFFFFF" />;
            })}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grain)" />
      </svg>

      {/* PS1 dither: a 3px checkerboard at very low opacity */}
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
