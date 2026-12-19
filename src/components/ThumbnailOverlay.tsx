import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from 'remotion';
import { tokens } from '../lib/tokens';

type ThumbnailOverlayProps = {
  enabledOnFrameRange: [number, number];
  headlineTop: string;
  headlineAccent: string;
};

/**
 * Built-in thumbnail headline (frame 0–42) ala video_6 style judul:
 * kapital tebal putih + baris aksen kuning brand. Tidak menutupi subjek 3D
 * (ditempatkan di zona fokus atas, y ≈ 240–430px).
 */
export const ThumbnailOverlay: React.FC<ThumbnailOverlayProps> = ({
  enabledOnFrameRange,
  headlineTop,
  headlineAccent,
}) => {
  const frame = useCurrentFrame();
  const [from, to] = enabledOnFrameRange;
  if (frame < from || frame > to) return null;

  const popIn = interpolate(frame, [from, from + 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.back(1.3)),
  });
  const fadeOut = interpolate(frame, [to - 4, to], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const typo = tokens.typography.thumbnailTitle;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', alignItems: 'center' }}>
      <div
        style={{
          position: 'absolute',
          top: 248,
          textAlign: 'center',
          fontFamily: typo.fontFamily,
          fontWeight: typo.fontWeight,
          fontSize: typo.fontSizePx,
          lineHeight: typo.lineHeight,
          letterSpacing: '-0.01em',
          color: '#FFFFFF',
          textShadow: '0 4px 18px rgba(0,0,0,0.75), 0 1px 4px rgba(0,0,0,0.9)',
          // WAJIB terbaca penuh di frame 0 (thumbnail_frame = 0) — pop-in hanya untuk skala.
          opacity: fadeOut,
          transform: `scale(${0.96 + 0.04 * popIn})`,
        }}
      >
        <div>{headlineTop}</div>
        <div style={{ color: typo.accentColor }}>{headlineAccent}</div>
      </div>
    </AbsoluteFill>
  );
};
