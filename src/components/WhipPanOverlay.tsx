import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';

export const WhipPanOverlay: React.FC<{startFrame: number; durationFrames?: number}> = ({startFrame, durationFrames = 16}) => {
  const frame = useCurrentFrame();
  const local = frame - startFrame;
  if (local < 0 || local > durationFrames) return null;
  const strength = Math.sin((local / durationFrames) * Math.PI);
  const opacity = interpolate(strength, [0, 1], [0, 0.3]);
  return <AbsoluteFill style={{pointerEvents: 'none', opacity, transform: `translateX(${(local - durationFrames / 2) * 34}px) skewX(-9deg)`, filter: 'blur(18px)', background: 'linear-gradient(90deg, transparent 8%, rgba(205,231,255,.45) 44%, rgba(255,255,255,.14) 58%, transparent 92%)'}} />;
};
