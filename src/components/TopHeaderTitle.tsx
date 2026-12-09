import React from 'react';
import { FONT_FAMILY, snappySpring } from '../utils/motionMath';

export interface TopHeaderTitleProps {
  localFrame: number;
  whiteText: string;
  goldText: string;
}

export const TopHeaderTitle: React.FC<TopHeaderTitleProps> = ({
  localFrame,
  whiteText,
  goldText,
}) => {
  const pop = snappySpring(localFrame, 30, 0);
  const scale = 0.85 + pop * 0.15;

  return (
    <g transform={`translate(540, 178) scale(${scale})`}>
      <text
        x={0}
        y={0}
        textAnchor="middle"
        fontFamily={FONT_FAMILY}
        fontWeight={900}
        fontSize={58}
        fill="#FFFFFF"
        stroke="#231F20"
        strokeWidth={10}
        strokeLinejoin="round"
        style={{ paintOrder: 'stroke fill' }}
      >
        {whiteText}
      </text>
      <text
        x={0}
        y={68}
        textAnchor="middle"
        fontFamily={FONT_FAMILY}
        fontWeight={900}
        fontSize={62}
        fill="#FFD43B"
        stroke="#231F20"
        strokeWidth={10}
        strokeLinejoin="round"
        style={{ paintOrder: 'stroke fill' }}
      >
        {goldText}
      </text>
    </g>
  );
};
