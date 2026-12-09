import React from 'react';
import { ChibiCharacter } from './ChibiCharacter';
import { BrainControlRoom } from './BrainControlRoom';
import { FONT_FAMILY } from '../utils/motionMath';

export const ThumbnailCover: React.FC = () => {
  const rays = Array.from({ length: 16 }, (_, i) => i * (360 / 16));

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <defs>
        <radialGradient id="thumbSunburst" cx="50%" cy="48%" r="72%">
          <stop offset="0%" stopColor="#5BB8FF" />
          <stop offset="60%" stopColor="#2575C9" />
          <stop offset="100%" stopColor="#123D7A" />
        </radialGradient>
      </defs>

      {/* Vibrant Sunburst Background */}
      <rect width={1080} height={1920} fill="url(#thumbSunburst)" />
      <g transform="translate(540, 920)" opacity={0.18}>
        {rays.map((deg) => (
          <polygon
            key={deg}
            points="0,0 -90,-1400 90,-1400"
            fill="#FFFFFF"
            transform={`rotate(${deg})`}
          />
        ))}
      </g>

      {/* Diagonal Split Line */}
      <line x1={555} y1={520} x2={525} y2={1880} stroke="#FFD43B" strokeWidth={10} />

      {/* Left Character: Laughing Uncontrollably from External Feather */}
      <ChibiCharacter
        frame={15}
        x={295}
        y={1620}
        scale={1.85}
        expression="laugh_open"
        bodyTiltDeg={-7}
        leftShoulderDeg={128}
        leftElbowDeg={-35}
        rightShoulderDeg={-128}
        rightElbowDeg={35}
      />
      {/* Yellow Feather Tickling Left Character */}
      <g transform="translate(155, 1340) rotate(24)">
        <path
          d="M -60 0 Q 0 -28 64 0 Q 0 28 -60 0 Z"
          fill="#FFD43B"
          stroke="#231F20"
          strokeWidth={4}
        />
        <line x1={-75} y1={0} x2={58} y2={0} stroke="#231F20" strokeWidth={4} strokeLinecap="round" />
      </g>

      {/* Right Character: Poker Face Tickling Own Waist */}
      <ChibiCharacter
        frame={0}
        x={795}
        y={1620}
        scale={1.85}
        expression="smug"
        bodyTiltDeg={3}
        leftShoulderDeg={14}
        leftElbowDeg={-12}
        rightShoulderDeg={46}
        rightElbowDeg={18}
      />

      {/* Brain Control Console at Center-Top */}
      <BrainControlRoom
        frame={10}
        x={540}
        y={780}
        scale={1.08}
        leverProgress={1}
        lookX={0.4}
        showRadarHeadset={true}
        waveCancelled={true}
      />

      {/* Giant Question Exclamation */}
      <text
        x={875}
        y={650}
        textAnchor="middle"
        fontFamily={FONT_FAMILY}
        fontWeight={900}
        fontSize={128}
        fill="#FFD43B"
        stroke="#231F20"
        strokeWidth={14}
        transform="rotate(12, 875, 650)"
        style={{ paintOrder: 'stroke fill' }}
      >
        ?!
      </text>

      {/* High-CTR Bold Thumbnail Title */}
      <text
        x={540}
        y={235}
        textAnchor="middle"
        fontFamily={FONT_FAMILY}
        fontWeight={900}
        fontSize={92}
        fill="#FFFFFF"
        stroke="#231F20"
        strokeWidth={14}
        style={{ paintOrder: 'stroke fill' }}
      >
        NGGAK BISA
      </text>
      <text
        x={540}
        y={338}
        textAnchor="middle"
        fontFamily={FONT_FAMILY}
        fontWeight={900}
        fontSize={94}
        fill="#FFD43B"
        stroke="#231F20"
        strokeWidth={14}
        style={{ paintOrder: 'stroke fill' }}
      >
        GELI SENDIRI?!
      </text>

      {/* Red Alert Pill Badge */}
      <g transform="translate(540, 415)">
        <rect x={-260} y={-34} width={520} height={68} rx={34} fill="#FF5A5F" stroke="#231F20" strokeWidth={5} />
        <text
          x={0}
          y={11}
          textAnchor="middle"
          fontFamily={FONT_FAMILY}
          fontWeight={900}
          fontSize={34}
          fill="#FFFFFF"
        >
          OTAKMU NGERJAIN KAMU!
        </text>
      </g>
    </svg>
  );
};
