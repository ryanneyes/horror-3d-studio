import React from 'react';
import { AbsoluteFill } from 'remotion';
import { tokens } from '../lib/tokens';

type ChannelBadgeProps = {
  accentBottom?: boolean;
  topPx?: number;
  rightPx?: number;
};

/**
 * Minimalist auto-contrast watermark huruf "U" pojok kanan atas
 * (putih polos di latar gelap / putih-oranye di latar terang — ala 7 referensi).
 */
export const ChannelBadge: React.FC<ChannelBadgeProps> = ({
  accentBottom = true,
  topPx = 112,
  rightPx = 68,
}) => {
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        style={{
          position: 'absolute',
          top: topPx,
          right: rightPx,
          filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.35))',
        }}
      >
        <path
          d="M16 12 H27 V34 C27 40 37 40 37 34 V12 H48 V34 C48 48 16 48 16 34 Z"
          fill={tokens.palette.brand.watermarkLight}
        />
        {accentBottom && (
          <path
            d="M16 34 C16 48 48 48 48 34 H37 C37 40 27 40 27 34 Z"
            fill={tokens.palette.brand.watermarkAccent}
          />
        )}
      </svg>
    </AbsoluteFill>
  );
};
