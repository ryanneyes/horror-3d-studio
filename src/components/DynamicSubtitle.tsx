import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';

export type SubtitlePhrase = {startFrame: number; endFrame: number; line1: string; line2?: string};
export const DynamicSubtitle: React.FC<{phrases: SubtitlePhrase[]; bottomPx?: number}> = ({phrases, bottomPx = 455}) => {
  const frame = useCurrentFrame();
  const phrase = phrases.find((p) => frame >= p.startFrame && frame <= p.endFrame);
  if (!phrase || phrase.endFrame <= phrase.startFrame) return null;
  const fadeIn = interpolate(frame, [phrase.startFrame, phrase.startFrame + 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const fadeOut = interpolate(frame, [phrase.endFrame - 8, phrase.endFrame], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{pointerEvents: 'none', alignItems: 'center'}}>
    <div style={{position: 'absolute', bottom: bottomPx, width: 'min(860px, 82vw)', textAlign: 'center', color: '#fff', fontFamily: 'Plus Jakarta Sans, Inter, system-ui, sans-serif', fontSize: 40, fontWeight: 600, lineHeight: 1.28, letterSpacing: '-0.01em', textShadow: '0 2px 10px rgba(0,0,0,.92), 0 0 3px rgba(0,0,0,.85)', WebkitTextStroke: '1.2px rgba(0,0,0,.45)', paintOrder: 'stroke fill', opacity: Math.min(fadeIn, fadeOut)}}>
      <div>{phrase.line1}</div>{phrase.line2 ? <div>{phrase.line2}</div> : null}
    </div>
  </AbsoluteFill>;
};
