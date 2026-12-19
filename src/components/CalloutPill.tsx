import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from 'remotion';
import { tokens } from '../lib/tokens';

type CalloutPillProps = {
  text: string;
  startFrame: number;
  endFrame: number;
  topPx?: number;
};

/** White Pill Badge ala video_6 (`4.000 METER`, `EMAS`, `BERAS`) */
export const CalloutPill: React.FC<CalloutPillProps> = ({
  text,
  startFrame,
  endFrame,
  topPx = 920,
}) => {
  const frame = useCurrentFrame();
  if (frame < startFrame || frame > endFrame) return null;

  const { popInFrames, fadeOutFrames } = tokens.motion.calloutPill;
  const popIn = interpolate(frame, [startFrame, startFrame + popInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.back(1.5)),
  });
  const fadeOut = interpolate(frame, [endFrame - fadeOutFrames, endFrame], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const typo = tokens.typography.calloutPill;
  const ui = tokens.palette.ui;

  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          top: topPx,
          backgroundColor: ui.pillBackground,
          color: ui.pillText,
          fontFamily: typo.fontFamily,
          fontWeight: typo.fontWeight,
          fontSize: typo.fontSizePx,
          letterSpacing: typo.letterSpacing,
          textTransform: typo.textTransform as 'uppercase',
          padding: `${typo.paddingY}px ${typo.paddingX}px`,
          borderRadius: typo.borderRadiusPx,
          boxShadow: ui.pillShadow,
          opacity: Math.min(popIn, fadeOut),
          transform: `scale(${0.88 + 0.12 * popIn})`,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};
