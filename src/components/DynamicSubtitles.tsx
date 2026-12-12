import React from 'react';
import { interpolate, useVideoConfig } from 'remotion';
import { WordChunk, TimedWord } from '../types/timeline';
import { FONT_FAMILY, easeOutBack, snappySpring } from '../utils/motionMath';

export interface DynamicSubtitlesProps {
  chunks: WordChunk[];
  scene: number;
  frame: number;
}

/**
 * Word-accurate dynamic subtitles (frames come straight from TTS word timestamps):
 * - chunk slides up with spring + fades in/out,
 * - each word pops (scale overshoot + gold highlight) exactly while it is spoken.
 */
export const DynamicSubtitles: React.FC<DynamicSubtitlesProps> = ({ chunks, scene, frame }) => {
  const { fps } = useVideoConfig();

  const fontSize = scene === 7 ? 48 : 56;

  const measureCtx = (() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    return canvas.getContext('2d');
  })();

  return (
    <svg
      width={1080}
      height={1920}
      viewBox="0 0 1080 1920"
      style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', zIndex: 15 }}
    >
      {chunks.map((chunk, cIdx) => {
        const nextStart = cIdx < chunks.length - 1 ? chunks[cIdx + 1].startFrame : Infinity;
        // strictly disjoint visibility windows between consecutive chunks
        const visStart = chunk.startFrame - 8;
        const visEnd = Math.min(chunk.endFrame + 26, nextStart - 10);
        if (frame < visStart || frame > visEnd || visEnd < visStart) return null;

        const entrySpring = snappySpring(frame, fps, chunk.startFrame - 8);
        const entryY = interpolate(entrySpring, [0, 1], [60, 0]);
        const entryOpacity = interpolate(frame, [visStart, visStart + 5], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const fadeOut = interpolate(frame, [visEnd - 5, visEnd], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

        // measure widths for pop-centered words (robust fallback if measure is 0)
        let widths: number[] = [];
        if (measureCtx) {
          measureCtx.font = `900 ${fontSize}px ${FONT_FAMILY}`;
          widths = chunk.words.map((w: TimedWord) => {
            const est = w.text.length * fontSize * 0.56 + fontSize * 0.16;
            const m = measureCtx.measureText(w.text).width;
            return (m > 4 ? m : est) + fontSize * 0.3;
          });
        } else {
          widths = chunk.words.map((w: TimedWord) => w.text.length * fontSize * 0.56 + fontSize * 0.46);
        }
        const totalW = widths.reduce((a, b) => a + b, 0);

        let cursor = -totalW / 2;
        return (
          <g key={cIdx} opacity={entryOpacity * fadeOut} transform={`translate(0, ${entryY})`}>
            {chunk.words.map((w: TimedWord, wIdx: number) => {
              const isActive = frame >= w.startFrame && frame < w.endFrame + 2;
              const pop = isActive
                ? easeOutBack(Math.min(1, (frame - w.startFrame + 1) / 4), 2.4)
                : 1;
              const s = isActive ? 1 + 0.11 * pop : 1;
              const wx = cursor + widths[wIdx] / 2;
              cursor += widths[wIdx];
              return (
                <g key={wIdx} transform={`translate(${540 + wx}, ${1425}) scale(${s})`}>
                  <text
                    x={0} y={0} textAnchor="middle" dominantBaseline="middle"
                    fontFamily={FONT_FAMILY} fontWeight={900} fontSize={fontSize}
                    fill={isActive ? '#FFD43B' : '#FFFFFF'}
                    stroke="rgba(0, 0, 0, 0.68)"
                    strokeWidth={scene === 7 ? 5 : 6}
                    strokeLinejoin="round"
                    style={{ paintOrder: 'stroke fill' }}
                  >
                    {w.text}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
};
