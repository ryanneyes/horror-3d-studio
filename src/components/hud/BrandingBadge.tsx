/**
 * BrandingBadge.tsx
 * Permanent 2-colour channel badge, top-right (top 64px, right 44px).
 * Entrance is a 3-property animation (opacity + translateY + scale) with a
 * spring, and from frame ~40 it idles with a sin-wave breathing motion.
 */
import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { branding, layout, palette, springs, typography } from '../../theme/horrorTheme';

export const BrandingBadge: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // frames 0-1 are the thumbnail capture: the badge must ALREADY be complete
  const enter =
    frame < 2
      ? 1
      : spring({ frame: frame - 2, fps, config: springs.entrance, durationInFrames: 26 });
  const breathe = frame < 2 ? 0 : Math.sin(frame * 0.06) * 1.6;

  return (
    <div
      style={{
        position: 'absolute',
        top: layout.badgeTop,
        right: layout.badgeRight,
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '14px 24px 14px 20px',
        borderRadius: 999,
        background: 'rgba(10, 12, 16, 0.72)',
        border: '1px solid rgba(231, 226, 214, 0.14)',
        boxShadow: '0 10px 34px rgba(0,0,0,0.55)',
        opacity: enter,
        transform: `translateY(${(1 - enter) * -18 - Math.abs(breathe) * 0.6}px) scale(${0.9 + enter * 0.1})`,
      }}
    >
      {/* channel avatar: a slit of blood red light */}
      <div
        style={{
          width: 12,
          height: 30,
          borderRadius: 3,
          background: `linear-gradient(180deg, ${palette.blood} 0%, ${palette.bloodDeep} 100%)`,
          boxShadow: `0 0 18px ${palette.blood}`,
        }}
      />
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: 6,
          fontSize: typography.badge,
          fontWeight: 800,
          letterSpacing: '-0.6px',
          fontFamily: 'Inter, system-ui, sans-serif',
          lineHeight: 1,
        }}
      >
        <span style={{ color: palette.bone }}>{branding.nameA}</span>
        <span style={{ color: palette.blood }}>{branding.nameB}</span>
      </div>
    </div>
  );
};

export default BrandingBadge;
