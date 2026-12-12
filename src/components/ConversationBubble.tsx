import React from 'react';
import { interpolate, useVideoConfig } from 'remotion';
import { snappySpring, easeOutBack } from '../utils/motionMath';

export interface ConversationBubbleProps {
  x: number;
  y: number;
  width: number;
  height: number;
  appearFrame: number;
  exitFrame: number;
  tailX: number;
  tailY: number;
  animation?: 'pop' | 'slide';
  children?: React.ReactNode;
}

/** Rounded callout card with comic tail + snap entrance (principle #10 staging). */
export const ConversationBubble: React.FC<ConversationBubbleProps> = ({
  x, y, width, height, appearFrame, exitFrame, tailX, tailY, animation = 'pop', children,
}) => {
  const { fps } = useVideoConfig();
  const enter = animation === 'pop'
    ? easeOutBack(Math.min(1, Math.max(0, (useCurrentFrameSafe() - appearFrame) / 9)), 1.9)
    : snappySpring(useCurrentFrameSafe(), fps, appearFrame);
  const exitOpacity = interpolate(useCurrentFrameSafe(), [exitFrame, exitFrame + 14], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  if (useCurrentFrameSafe() < appearFrame) return null;

  const scale = animation === 'pop' ? Math.max(0, enter) : 1;
  const slideY = animation === 'slide' ? (1 - Math.min(1, Math.max(0, enter))) * 46 : 0;
  const cx = x + width / 2;
  const cy = y + height / 2;
  const tailAngle = Math.atan2(tailY - cy, tailX - cx);
  const tailLen = Math.hypot(tailX - cx, tailY - cy) - Math.max(width, height) * 0.32;

  return (
    <g
      opacity={exitOpacity}
      transform={`translate(${cx}, ${cy + slideY}) scale(${scale}) translate(${-cx}, ${-cy})`}
    >
      {/* tail */}
      <g transform={`translate(${cx}, ${cy}) rotate(${(tailAngle * 180) / Math.PI})`}>
        <polygon
          points={`${Math.max(20, tailLen * 0.55)},-16 ${Math.max(30, tailLen)},0 ${Math.max(20, tailLen * 0.55)},16`}
          fill="#FFFFFF" stroke="#231F20" strokeWidth={4.5} strokeLinejoin="round"
        />
        <rect x={Math.max(10, tailLen * 0.5)} y={-19} width={26} height={38} fill="#FFFFFF" />
      </g>
      <rect
        x={x} y={y} width={width} height={height} rx={22}
        fill="#FFFFFF" stroke="#231F20" strokeWidth={5}
      />
      <g transform={`translate(${x}, ${y})`}>{children}</g>
    </g>
  );
};

// local frame hook (kept tiny to avoid import churn in scenes)
import { useCurrentFrame } from 'remotion';
function useCurrentFrameSafe(): number {
  return useCurrentFrame();
}
