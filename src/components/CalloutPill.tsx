import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';

export const CalloutPill: React.FC<{text: string; startFrame: number; endFrame: number; topPx?: number}> = ({text, startFrame, endFrame, topPx = 890}) => {
  const frame = useCurrentFrame();
  if (frame < startFrame || frame > endFrame || endFrame <= startFrame) return null;
  const pop = interpolate(frame, [startFrame, startFrame + 12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.25))});
  const fade = interpolate(frame, [endFrame - 12, endFrame], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{alignItems: 'center', pointerEvents: 'none'}}>
    <div style={{position: 'absolute', top: topPx, background: '#fff', color: '#111827', fontFamily: 'Inter, Plus Jakarta Sans, sans-serif', fontWeight: 800, fontSize: 34, letterSpacing: '0.04em', padding: '12px 26px', borderRadius: 14, boxShadow: '0 6px 20px rgba(0,0,0,.28)', opacity: Math.min(pop, fade), transform: `scale(${0.9 + 0.1 * pop})`}}>{text}</div>
  </AbsoluteFill>;
};
