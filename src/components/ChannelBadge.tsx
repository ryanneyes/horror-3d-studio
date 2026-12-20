import React from 'react';
import {AbsoluteFill} from 'remotion';

export const ChannelBadge: React.FC<{accentBottom?: boolean; topPx?: number; rightPx?: number}> = ({accentBottom = true, topPx = 112, rightPx = 68}) => <AbsoluteFill style={{pointerEvents: 'none'}}>
  <svg width="64" height="64" viewBox="0 0 64 64" style={{position: 'absolute', top: topPx, right: rightPx, filter: 'drop-shadow(0 2px 8px rgba(0,0,0,.45))'}} aria-label="Channel U">
    <path d="M16 12 H27 V34 C27 40 37 40 37 34 V12 H48 V34 C48 48 16 48 16 34 Z" fill="#FFFFFF" />
    {accentBottom ? <path d="M16 34 C16 48 48 48 48 34 H37 C37 40 27 40 27 34 Z" fill="#F59E0B" /> : null}
  </svg>
</AbsoluteFill>;
