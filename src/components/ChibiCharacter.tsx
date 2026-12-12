import React, { useId } from 'react';
import { CharacterExpression } from '../types/timeline';
import { getBreathingOffset, isEyeBlinking, followLag, getBreathingOffset as breath } from '../utils/motionMath';

export interface ChibiCharacterProps {
  frame: number;
  x: number;
  y: number;
  scale?: number;
  expression?: CharacterExpression;
  leftShoulderDeg?: number;
  leftElbowDeg?: number;
  rightShoulderDeg?: number;
  rightElbowDeg?: number;
  bodyTiltDeg?: number;
  flipX?: boolean;
  /** Squash & stretch multiplier pair (1 = neutral). */
  squashX?: number;
  squashY?: number;
  /** Head turn offset in degrees (extra to body tilt). */
  headTurnDeg?: number;
  /** Eye pupil look direction -1 (left) .. +1 (right). */
  eyeLookX?: number;
  /** Show a sweat drop (shock/scared). */
  sweat?: boolean;
}

export const ChibiCharacter: React.FC<ChibiCharacterProps> = ({
  frame,
  x,
  y,
  scale = 1,
  expression = 'neutral',
  leftShoulderDeg = 12,
  leftElbowDeg = -10,
  rightShoulderDeg = -12,
  rightElbowDeg = 10,
  bodyTiltDeg = 0,
  flipX = false,
  squashX = 1,
  squashY = 1,
  headTurnDeg = 0,
  eyeLookX = 0,
  sweat = false,
}) => {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const breathY = getBreathingOffset(frame, 60, 3.2);
  const blinking = isEyeBlinking(frame, 105, 5);
  // Hair follow-through: hair swings opposite to recent head motion (lagged).
  const hairLag = followLag(frame, 3, (f) => breath(f, 60, 3.2) + Math.sin(f * 0.12) * 1.2);

  const renderEyebrows = () => {
    switch (expression) {
      case 'laugh_open':
        return (
          <>
            <path d="M -56 -246 Q -42 -258 -26 -248" fill="none" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />
            <path d="M 26 -248 Q 42 -258 56 -246" fill="none" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />
          </>
        );
      case 'shock_o':
        return (
          <>
            <path d="M -58 -254 Q -42 -268 -24 -254" fill="none" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />
            <path d="M 24 -254 Q 42 -268 58 -254" fill="none" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />
          </>
        );
      case 'smug':
        return (
          <>
            <path d="M -56 -240 Q -40 -244 -24 -238" fill="none" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />
            <path d="M 24 -246 Q 42 -258 58 -246" fill="none" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />
          </>
        );
      case 'grimace':
        return (
          <>
            <path d="M -56 -248 L -24 -236" fill="none" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />
            <path d="M 56 -248 L 24 -236" fill="none" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />
          </>
        );
      default:
        return (
          <>
            <path d="M -56 -244 Q -40 -250 -24 -244" fill="none" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />
            <path d="M 24 -244 Q 40 -250 56 -244" fill="none" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />
          </>
        );
    }
  };

  const renderEyes = () => {
    const look = eyeLookX * 4.5;
    if (expression === 'laugh_open') {
      return (
        <>
          <path d="M -54 -216 Q -40 -232 -24 -216" fill="none" stroke="#231F20" strokeWidth={5} strokeLinecap="round" />
          <path d="M 24 -216 Q 40 -232 54 -216" fill="none" stroke="#231F20" strokeWidth={5} strokeLinecap="round" />
        </>
      );
    }
    if (blinking) {
      return (
        <>
          <path d="M -54 -216 L -24 -216" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />
          <path d="M 24 -216 L 54 -216" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />
        </>
      );
    }
    return (
      <>
        <ellipse cx={-39} cy={-216} rx={12} ry={14} fill="#231F20" />
        <circle cx={-43 + look} cy={-221} r={4.2} fill="#FFFFFF" />
        <circle cx={-35 + look} cy={-212} r={2} fill="#FFFFFF" />
        <ellipse cx={39} cy={-216} rx={12} ry={14} fill="#231F20" />
        <circle cx={35 + look} cy={-221} r={4.2} fill="#FFFFFF" />
        <circle cx={43 + look} cy={-212} r={2} fill="#FFFFFF" />
      </>
    );
  };

  const renderMouth = () => {
    switch (expression) {
      case 'smile':
        return <path d="M -22 -184 Q 0 -164 22 -184" fill="none" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />;
      case 'laugh_open':
        return (
          <g>
            <path d="M -28 -188 Q 0 -184 28 -188 Q 24 -152 0 -152 Q -24 -152 -28 -188 Z" fill="#B91C1C" stroke="#231F20" strokeWidth={4} strokeLinejoin="round" />
            <path d="M -16 -162 Q 0 -170 16 -162 Q 12 -153 0 -153 Q -12 -153 -16 -162 Z" fill="#FB7185" />
          </g>
        );
      case 'shock_o':
        return <ellipse cx={0} cy={-174} rx={13} ry={17} fill="#991B1B" stroke="#231F20" strokeWidth={4} />;
      case 'smug':
        return <path d="M -18 -180 Q 4 -174 22 -186" fill="none" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />;
      case 'grimace':
        return (
          <rect x={-22} y={-186} width={44} height={16} rx={8} fill="#FFFFFF" stroke="#231F20" strokeWidth={3.5} />
        );
      default:
        return <path d="M -16 -180 L 16 -180" fill="none" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />;
    }
  };

  return (
    <g transform={`translate(${x}, ${y}) scale(${(flipX ? -scale : scale) * squashX}, ${scale * squashY})`}>
      <defs>
        <linearGradient id={`skinGrad_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F8CFAF" />
          <stop offset="68%" stopColor="#F3C29F" />
          <stop offset="100%" stopColor="#D69B74" />
        </linearGradient>
        <linearGradient id={`poloGrad_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6EC1F7" />
          <stop offset="60%" stopColor="#4BA3E3" />
          <stop offset="100%" stopColor="#2A74AB" />
        </linearGradient>
        <linearGradient id={`hairGrad_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#6B4C35" />
          <stop offset="55%" stopColor="#4A3525" />
          <stop offset="100%" stopColor="#2E1F14" />
        </linearGradient>
      </defs>

      {/* Ground Contact Shadow (Anti-Floating Anchor at y=0) */}
      <ellipse cx={0} cy={0} rx={78} ry={16} fill="rgba(35, 31, 32, 0.22)" />

      {/* Legs & Shoes */}
      <g id="LegsAndShoes">
        {/* Left Leg */}
        <path d="M -38 -64 L -38 -18 L -12 -18 L -12 -64 Z" fill="#363B48" stroke="#231F20" strokeWidth={3.5} strokeLinejoin="round" />
        {/* Right Leg */}
        <path d="M 12 -64 L 12 -18 L 38 -18 L 38 -64 Z" fill="#2B303B" stroke="#231F20" strokeWidth={3.5} strokeLinejoin="round" />
        {/* Left Shoe */}
        <path d="M -48 -18 C -48 -28 -10 -28 -10 -18 L -10 -4 L -48 -4 Z" fill="#2563EB" stroke="#231F20" strokeWidth={3.5} strokeLinejoin="round" />
        <rect x={-48} y={-8} width={38} height={6} rx={3} fill="#F8FAFC" stroke="#231F20" strokeWidth={2.5} />
        {/* Right Shoe */}
        <path d="M 10 -18 C 10 -28 48 -28 48 -18 L 48 -4 L 10 -4 Z" fill="#1D4ED8" stroke="#231F20" strokeWidth={3.5} strokeLinejoin="round" />
        <rect x={10} y={-8} width={38} height={6} rx={3} fill="#F8FAFC" stroke="#231F20" strokeWidth={2.5} />
      </g>

      {/* Upper Body Group with Breathing & Tilt */}
      <g transform={`translate(0, ${breathY}) rotate(${bodyTiltDeg}, 0, -64)`}>
        {/* Left Arm (Pivot at Shoulder -52, -138) */}
        <g transform={`translate(-52, -138) rotate(${leftShoulderDeg}) translate(52, 138)`}>
          <path
            d="M -64 -142 C -74 -124 -76 -104 -74 -88 L -52 -88 C -50 -104 -48 -124 -44 -142 Z"
            fill={`url(#skinGrad_${uid})`}
            stroke="#231F20"
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
          {/* Short Sleeve */}
          <path
            d="M -68 -144 C -76 -134 -78 -122 -76 -114 L -48 -110 L -44 -144 Z"
            fill={`url(#poloGrad_${uid})`}
            stroke="#231F20"
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
          {/* Left Forearm + Hand (Pivot at Elbow -63, -88) */}
          <g transform={`translate(-63, -88) rotate(${leftElbowDeg}) translate(63, 88)`}>
            <path
              d="M -73 -90 L -71 -46 L -53 -46 L -53 -90 Z"
              fill={`url(#skinGrad_${uid})`}
              stroke="#231F20"
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            <circle cx={-62} cy={-40} r={14} fill={`url(#skinGrad_${uid})`} stroke="#231F20" strokeWidth={3.5} />
          </g>
        </g>

        {/* Torso (Polo Shirt) */}
        <path
          d="M -48 -146 C -52 -118 -50 -84 -44 -60 L 44 -60 C 50 -84 52 -118 48 -146 Z"
          fill={`url(#poloGrad_${uid})`}
          stroke="#231F20"
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
        {/* Shirt Cel-Shadow */}
        <path
          d="M 28 -144 C 34 -116 34 -84 30 -62 L 42 -62 C 48 -84 50 -118 46 -144 Z"
          fill="#2A74AB"
          opacity={0.55}
        />
        {/* Polo Collar & Placket */}
        <rect x={-7} y={-146} width={14} height={36} rx={5} fill="#7EC4F7" stroke="#231F20" strokeWidth={2.5} />
        <circle cx={0} cy={-132} r={2.5} fill="#FFFFFF" />
        <circle cx={0} cy={-120} r={2.5} fill="#FFFFFF" />
        <path d="M -24 -148 L -4 -134 L -18 -124 Z" fill="#FFFFFF" stroke="#231F20" strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M 24 -148 L 4 -134 L 18 -124 Z" fill="#FFFFFF" stroke="#231F20" strokeWidth={2.5} strokeLinejoin="round" />

        {/* Right Arm (Pivot at Shoulder 52, -138) */}
        <g transform={`translate(52, -138) rotate(${rightShoulderDeg}) translate(-52, 138)`}>
          <path
            d="M 44 -142 C 48 -124 50 -104 52 -88 L 74 -88 C 76 -104 74 -124 64 -142 Z"
            fill={`url(#skinGrad_${uid})`}
            stroke="#231F20"
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
          {/* Short Sleeve */}
          <path
            d="M 44 -144 L 48 -110 L 76 -114 C 78 -122 76 -134 68 -144 Z"
            fill={`url(#poloGrad_${uid})`}
            stroke="#231F20"
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
          {/* Right Forearm + Hand (Pivot at Elbow 63, -88) */}
          <g transform={`translate(63, -88) rotate(${rightElbowDeg}) translate(-63, 88)`}>
            <path
              d="M 53 -90 L 53 -46 L 71 -46 L 73 -90 Z"
              fill={`url(#skinGrad_${uid})`}
              stroke="#231F20"
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            <circle cx={62} cy={-40} r={14} fill={`url(#skinGrad_${uid})`} stroke="#231F20" strokeWidth={3.5} />
          </g>
        </g>

        {/* Neck */}
        <rect x={-14} y={-162} width={28} height={22} rx={8} fill="#D69B74" stroke="#231F20" strokeWidth={3.5} />

        {/* Head Group (Pivot at Neck Base 0, -154) — extra head turn + hair follow-through */}
        <g transform={`translate(0, -154) rotate(${bodyTiltDeg * 0.4 + headTurnDeg}) translate(0, 154)`}>
          {/* Ears */}
          <ellipse cx={-82} cy={-212} rx={13} ry={18} fill="#E5B08B" stroke="#231F20" strokeWidth={3.5} />
          <ellipse cx={82} cy={-212} rx={13} ry={18} fill="#D69B74" stroke="#231F20" strokeWidth={3.5} />

          {/* Main Chibi Head */}
          <rect
            x={-80}
            y={-284}
            width={160}
            height={132}
            rx={62}
            fill={`url(#skinGrad_${uid})`}
            stroke="#231F20"
            strokeWidth={4}
          />

          {/* Warm Cheek Blush */}
          <ellipse cx={-52} cy={-194} rx={14} ry={8} fill="#FF8A8A" opacity={0.42} />
          <ellipse cx={52} cy={-194} rx={14} ry={8} fill="#FF8A8A" opacity={0.42} />

          {/* Layered Chibi Hair (follow-through lag on strand group) */}
          <g transform={`translate(${hairLag * 1.6}, ${hairLag * 0.8})`}>
            <path
              d="M -84 -234 C -90 -286 -48 -314 0 -312 C 52 -314 92 -284 84 -232 C 74 -256 56 -266 36 -258 C 18 -272 -6 -272 -24 -256 C -46 -268 -70 -258 -84 -234 Z"
              fill={`url(#hairGrad_${uid})`}
              stroke="#231F20"
              strokeWidth={4}
              strokeLinejoin="round"
            />
            {/* Hair Specular Highlight */}
            <path
              d="M -46 -288 Q -12 -300 26 -288"
              fill="none"
              stroke="#8C674B"
              strokeWidth={6}
              strokeLinecap="round"
              opacity={0.75}
            />
          </g>

          {/* Facial Features */}
          {renderEyebrows()}
          {renderEyes()}
          {/* Cute Small Nose */}
          <path d="M -4 -198 Q 0 -193 4 -198" fill="none" stroke="#B87A56" strokeWidth={3.5} strokeLinecap="round" />
          {renderMouth()}

          {/* Sweat Drop (shock) */}
          {sweat && (
            <g>
              <path
                d={`M 66 -258 C 74 -246 78 -238 78 -232 C 78 -226 72 -222 66 -222 C 60 -222 54 -226 54 -232 C 54 -238 58 -246 66 -258 Z`}
                fill="#A5F3FC"
                stroke="#231F20"
                strokeWidth={3}
              />
              <circle cx={62} cy={-236} r={3} fill="#FFFFFF" opacity={0.9} />
            </g>
          )}
        </g>
      </g>
    </g>
  );
};
