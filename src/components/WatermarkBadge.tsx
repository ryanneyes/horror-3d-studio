import React from 'react';
import { FONT_FAMILY } from '../utils/motionMath';

export const WatermarkBadge: React.FC = () => {
  return (
    <g transform="translate(888, 500)">
      <rect
        x={-136}
        y={-22}
        width={272}
        height={44}
        rx={22}
        fill="rgba(24, 26, 32, 0.84)"
        stroke="rgba(255, 255, 255, 0.25)"
        strokeWidth={2}
      />
      <circle cx={-108} cy={0} r={12} fill="#4BA3E3" stroke="#FFFFFF" strokeWidth={2} />
      <circle cx={-108} cy={-2} r={5} fill="#FFD43B" />
      <text
        x={14}
        y={7}
        textAnchor="middle"
        fontFamily={FONT_FAMILY}
        fontWeight={700}
        fontSize={21}
        fill="#FFFFFF"
      >
        @nalarvisual.id
      </text>
    </g>
  );
};
