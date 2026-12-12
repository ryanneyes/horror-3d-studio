import React from 'react';
import { AbsoluteFill, interpolate } from 'remotion';
import { TransitionType } from '../types/timeline';
import { easeOutBack, easeInOutCubic, easeOutQuint } from '../utils/motionMath';

export interface SceneTransitionProps {
  frame: number;
  durationInFrames: number;
  type: TransitionType;
  children: React.ReactNode;
}

export const SceneTransition: React.FC<SceneTransitionProps> = ({
  frame,
  durationInFrames,
  type,
  children,
}) => {
  const progress = interpolate(frame, [0, Math.min(8, durationInFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: easeOutQuint,
  });

  let content = <AbsoluteFill>{children}</AbsoluteFill>;
  let overlay: React.ReactNode = null;
  const edge = interpolate(frame, [0, 12], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: easeInOutCubic,
  });

  switch (type) {
    case 'fade-black':
      overlay = (
        <AbsoluteFill
          style={{ backgroundColor: 'rgba(13, 27, 42, 1)', opacity: edge * 0.92 }}
        />
      );
      break;

    case 'pop-zoom': {
      // Snap in with overshoot (easeOutBack) + white flash at contact
      const scale = 0.34 + easeOutBack(Math.min(1, frame / 13), 1.2) * 0.66;
      const flash = interpolate(frame, [6, 12, 20], [0, 0.55, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      content = (
        <AbsoluteFill style={{ transform: `scale(${scale})` }}>{children}</AbsoluteFill>
      );
      overlay = (
        <AbsoluteFill
          style={{
            backgroundColor: '#FFFFFF',
            opacity: flash,
            mixBlendMode: 'overlay',
          }}
        />
      );
      break;
    }

    case 'slide-left': {
      const eased = easeOutQuint(Math.min(1, frame / 11));
      const x = (1 - eased) * 1080 * 0.9;
      // whip streaks during slide
      const streaks = frame < 13 ? (
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          {Array.from({ length: 7 }, (_, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                top: 200 + i * 210,
                left: x + i * 40,
                width: 420,
                height: 8,
                borderRadius: 4,
                background: 'rgba(255,255,255,0.5)',
                opacity: 0.5 * (1 - eased),
              }}
            />
          ))}
        </AbsoluteFill>
      ) : null;
      content = (
        <AbsoluteFill style={{ transform: `translateX(${x}px)` }}>{children}</AbsoluteFill>
      );
      overlay = streaks;
      break;
    }

    case 'whip-pan': {
      const eased = easeInOutCubic(Math.min(1, frame / 11));
      const x = (1 - eased) * -1080 * 0.85;
      const streaks = frame < 13 ? (
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          {Array.from({ length: 8 }, (_, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                top: 170 + i * 200,
                left: 0,
                width: 1080,
                height: 10,
                borderRadius: 5,
                background: 'rgba(255,255,255,0.45)',
                opacity: 0.45 * (1 - eased),
              }}
            />
          ))}
        </AbsoluteFill>
      ) : null;
      content = (
        <AbsoluteFill style={{ transform: `translateX(${x}px)` }}>{children}</AbsoluteFill>
      );
      overlay = streaks;
      break;
    }

    case 'iris-wipe':
    default: {
      const r = easeInOutCubic(Math.min(1, frame / 12)) * 1350;
      return (
        <AbsoluteFill style={{ backgroundColor: '#0D1B2A' }}>
          <AbsoluteFill style={{ clipPath: `circle(${r}px at 50% 48%)` }}>
            {children}
          </AbsoluteFill>
          {frame < 14 && (
            <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
              <svg width={1080} height={1920} viewBox="0 0 1080 1920">
                <circle
                  cx={540}
                  cy={922}
                  r={r}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={10 * (1 - frame / 14)}
                  opacity={0.6 * (1 - frame / 14)}
                />
              </svg>
            </AbsoluteFill>
          )}
        </AbsoluteFill>
      );
    }
  }

  return (
    <AbsoluteFill>
      {content}
      {overlay}
    </AbsoluteFill>
  );
};
