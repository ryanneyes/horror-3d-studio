/**
 * ThumbnailCover00.tsx
 * Shown ONLY on frame 0 and frame 1, hidden from frame 2.
 *
 * The platform picks the cover from the very first frame, so frame 0 must
 * already be a finished poster: high-contrast bone title, no bottom subtitle,
 * channel badge already in place (it lives outside this component).
 */
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { palette, typography } from '../../theme/horrorTheme';

export const ThumbnailCover00: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame >= 2) {
    return null;
  }
  // hooks above this line only; the component has no other hooks

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        paddingTop: 452,
        paddingLeft: 84,
        paddingRight: 84,
        pointerEvents: 'none',
      }}
    >
      {/* eyebrow */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          marginBottom: 26,
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 28,
          fontWeight: 700,
          letterSpacing: '0.3em',
          color: palette.blood,
          textTransform: 'uppercase',
        }}
      >
        <span
          style={{
            display: 'inline-block',
            width: 54,
            height: 3,
            background: palette.blood,
            boxShadow: `0 0 18px ${palette.blood}`,
          }}
        />
        cerita malam · 07
      </div>

      {/* title, 3 lines, bone on void */}
      <div
        style={{
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: typography.display,
          fontWeight: 900,
          lineHeight: typography.titleLineHeight,
          letterSpacing: '-3px',
          color: palette.bone,
          textShadow: '0 10px 44px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,1)',
        }}
      >
        <div>JANGAN</div>
        <div>TUTUP</div>
        <div style={{ color: palette.blood, textShadow: `0 0 48px ${palette.bloodDeep}` }}>MATAMU</div>
      </div>

      {/* thin rule + tagline */}
      <div
        style={{
          marginTop: 34,
          height: 2,
          width: 320,
          background: `linear-gradient(90deg, ${palette.blood} 0%, rgba(220,38,38,0) 100%)`,
        }}
      />
      <div
        style={{
          marginTop: 18,
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 30,
          fontWeight: 500,
          letterSpacing: '0.06em',
          color: palette.moon,
          opacity: 0.9,
        }}
      >
        PINTU YANG TIDAK PERNAH ADA
      </div>
      <div
        style={{
          position: 'absolute',
          left: 84,
          right: 84,
          bottom: 360,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 30,
          fontWeight: 700,
          letterSpacing: '0.16em',
          color: palette.bone,
          opacity: 0.92,
        }}
      >
        <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 6, background: palette.blood }} />
        TONTON SAMPAI HABIS
      </div>
    </div>
  );
};

export default ThumbnailCover00;
