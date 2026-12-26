/**
 * PlatformWatermark.tsx
 * Side watermark at top 44% / right 32px, opacity 0.22, white vector icons for
 * TikTok, YouTube, Instagram and Facebook — all drawn as inline SVG paths so
 * they render identically in headless Chromium (no emoji, no icon fonts).
 */
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { branding, layout, palette, typography } from '../../theme/horrorTheme';

const ICON = 30;

const icons: Record<(typeof branding.platforms)[number], React.ReactNode> = {
  // TikTok: the note + the two offset lobes
  tiktok: (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M14.6 3h2.6c.2 1.9 1.4 3.4 3.3 3.7v2.6c-1.3 0-2.5-.4-3.5-1.1v5.6a5.9 5.9 0 1 1-5.1-5.8v2.7a3.2 3.2 0 1 0 2.4 3.1V3Z"
        fill="#FFFFFF"
      />
    </svg>
  ),
  // YouTube: rounded rect + play triangle (knocked out with a second path)
  youtube: (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.9 4.8 12 4.8 12 4.8s-5.9 0-7.6.4a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.7.4 7.6.4 7.6.4s5.9 0 7.6-.4a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.8Z"
        fill="#FFFFFF"
      />
      <path d="M10 15.2V8.8L15.4 12 10 15.2Z" fill="#0A0C10" />
    </svg>
  ),
  // Instagram: rounded square + circle + dot
  instagram: (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.2" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="12" cy="12" r="4.1" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="17.4" cy="6.6" r="1.35" fill="#FFFFFF" />
    </svg>
  ),
  // Facebook: the f glyph
  facebook: (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M13.8 21v-7.4h2.5l.4-2.9h-2.9V8.9c0-.85.24-1.43 1.46-1.43h1.56V4.86c-.27-.04-1.2-.12-2.28-.12-2.26 0-3.8 1.38-3.8 3.9v2.18H8.2v2.9h2.55V21h3.05Z"
        fill="#FFFFFF"
      />
    </svg>
  ),
};

export const PlatformWatermark: React.FC = () => {
  const frame = useCurrentFrame();
  // gentle breathing, never a "pop"
  const breathe = 0.2 + Math.sin(frame * 0.06) * 0.02;
  // the capture frames must sit exactly at the spec opacity
  const opacity = frame < 2 ? layout.watermarkOpacity : Math.min(layout.watermarkOpacity, breathe);

  return (
    <div
      style={{
        position: 'absolute',
        top: layout.watermarkTop,
        right: layout.watermarkRight,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
        padding: '14px 8px',
        borderRadius: 18,
        opacity,
        
      }}
    >
      {branding.platforms.map((p) => (
        <div key={p} style={{ lineHeight: 0 }}>
          {icons[p]}
        </div>
      ))}
    </div>
  );
};

export default PlatformWatermark;
