import React from 'react';
import { FONT_FAMILY, snappySpring, smoothClamp } from '../utils/motionMath';

export interface CalloutLabelProps {
  localFrame: number;
  delayFrames?: number;
  boxX: number;
  boxY: number;
  targetX: number;
  targetY: number;
  label: string;
  variant?: 'white' | 'gold' | 'red';
}

export const CalloutLabel: React.FC<CalloutLabelProps> = ({
  localFrame,
  delayFrames = 10,
  boxX,
  boxY,
  targetX,
  targetY,
  label,
  variant = 'white',
}) => {
  const f = localFrame - delayFrames;
  if (f < 0) return null;

  const pop = snappySpring(f, 30, 0);
  const lineProgress = smoothClamp(f, 0, 14, 0, 1);
  const curX = boxX + (targetX - boxX) * lineProgress;
  const curY = boxY + (targetY - boxY) * lineProgress;

  const bgFill = variant === 'gold' ? '#FFD43B' : variant === 'red' ? '#FF5A5F' : '#FFFFFF';
  const textFill = variant === 'red' ? '#FFFFFF' : '#231F20';
  const boxW = Math.max(210, label.length * 16 + 44);

  return (
    <g>
      <line
        x1={boxX}
        y1={boxY}
        x2={curX}
        y2={curY}
        stroke={variant === 'red' ? '#FF5A5F' : '#FFD43B'}
        strokeWidth={4.5}
        strokeDasharray="10 8"
        strokeLinecap="round"
      />
      {lineProgress > 0.85 && (
        <circle
          cx={targetX}
          cy={targetY}
          r={8}
          fill={variant === 'red' ? '#FF5A5F' : '#FFD43B'}
          stroke="#231F20"
          strokeWidth={3}
        />
      )}
      <g transform={`translate(${boxX}, ${boxY}) scale(${pop})`}>
        <rect
          x={-boxW / 2}
          y={-28}
          width={boxW}
          height={56}
          rx={20}
          fill={bgFill}
          stroke="#231F20"
          strokeWidth={3.5}
        />
        <text
          x={0}
          y={9}
          textAnchor="middle"
          fontFamily={FONT_FAMILY}
          fontWeight={800}
          fontSize={25}
          fill={textFill}
        >
          {label}
        </text>
      </g>
    </g>
  );
};
