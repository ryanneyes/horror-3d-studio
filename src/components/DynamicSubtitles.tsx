import React from 'react';
import { WordChunk } from '../types/timeline';
import { FONT_FAMILY } from '../utils/motionMath';

export interface DynamicSubtitlesProps {
  frame: number;
  chunks: WordChunk[];
}

export const DynamicSubtitles: React.FC<DynamicSubtitlesProps> = ({ frame, chunks }) => {
  const activeChunk = chunks.find(
    (c) => frame >= c.startFrame && frame <= c.endFrame + 2
  );
  if (!activeChunk) return null;

  const fullText = activeChunk.words.map((w) => w.text).join(' ');
  const fontSize = fullText.length > 22 ? 48 : 56;

  return (
    <g transform="translate(540, 1418)">
      <text
        x={0}
        y={0}
        textAnchor="middle"
        fontFamily={FONT_FAMILY}
        fontWeight={900}
        fontSize={fontSize}
        stroke="#18181B"
        strokeWidth={10}
        strokeLinejoin="round"
        style={{ paintOrder: 'stroke fill' }}
      >
        {activeChunk.words.map((w, idx) => {
          const isSpoken = frame >= w.startFrame && frame <= w.endFrame;
          return (
            <tspan
              key={`${w.startFrame}_${idx}`}
              fill={isSpoken ? '#FFD43B' : '#FFFFFF'}
            >
              {idx > 0 ? ' ' : ''}
              {w.text}
            </tspan>
          );
        })}
      </text>
    </g>
  );
};
