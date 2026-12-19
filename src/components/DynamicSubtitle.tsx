import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { tokens, subtitleBottomPx } from '../lib/tokens';

export type SubtitlePhrase = {
  startFrame: number;
  endFrame: number;
  line1: string;
  line2?: string;
};

type DynamicSubtitleProps = {
  phrases: SubtitlePhrase[];
  bottomPx?: number;
};

/**
 * Clean sentence-case white subtitle ala semua 7 referensi:
 * putih #FFFFFF, 38–42px, maks 2 baris, shadow + stroke tipis, fade 4 frame.
 */
export const DynamicSubtitle: React.FC<DynamicSubtitleProps> = ({
  phrases,
  bottomPx = subtitleBottomPx,
}) => {
  const frame = useCurrentFrame();
  const active = phrases.find((p) => frame >= p.startFrame && frame <= p.endFrame);
  if (!active) return null;

  const { fadeInFrames, fadeOutFrames } = tokens.motion.subtitle;
  const opacityIn = interpolate(
    frame,
    [active.startFrame, active.startFrame + fadeInFrames],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const opacityOut = interpolate(
    frame,
    [active.endFrame - fadeOutFrames, active.endFrame],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const typo = tokens.typography.subtitle;
  const ui = tokens.palette.ui;

  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          bottom: bottomPx,
          maxWidth: 860,
          textAlign: 'center',
          fontFamily: typo.fontFamily,
          fontWeight: typo.fontWeight,
          fontSize: typo.fontSizePx,
          lineHeight: typo.lineHeight,
          letterSpacing: typo.letterSpacing,
          color: ui.subtitleText,
          textShadow: `${ui.subtitleShadow}, 0 0 3px rgba(0, 0, 0, 0.85)`,
          WebkitTextStroke: `1.2px ${ui.subtitleStroke}`,
          paintOrder: 'stroke fill',
          opacity: Math.min(opacityIn, opacityOut),
        }}
      >
        <div>{active.line1}</div>
        {active.line2 && <div>{active.line2}</div>}
      </div>
    </AbsoluteFill>
  );
};
