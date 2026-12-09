import React, { useId } from 'react';
import { FONT_FAMILY, getBreathingOffset } from '../utils/motionMath';

export interface BrainControlRoomProps {
  frame: number;
  x: number;
  y: number;
  scale?: number;
  leverProgress?: number; // 0 = OFF (up), 1 = ON (pulled down)
  lookX?: number; // -1 to +1
  showRadarHeadset?: boolean;
  waveCancelled?: boolean;
  panicked?: boolean;
  predictionText?: string;
}

export const BrainControlRoom: React.FC<BrainControlRoomProps> = ({
  frame,
  x,
  y,
  scale = 1,
  leverProgress = 0,
  lookX = 0,
  showRadarHeadset = false,
  waveCancelled = false,
  panicked = false,
  predictionText = 'PREDIKSI: 0.2s',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const floatY = getBreathingOffset(frame, 54, 4.5);
  const leverAngle = -36 + leverProgress * 72;

  // Build oscilloscope sine wave path
  const buildWavePath = (phaseShift: number, amp: number, cancelFactor: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 24; i++) {
      const px = -125 + i * 10.4;
      const effectiveAmp = amp * (1 - cancelFactor * 0.92);
      const py = 186 + Math.sin(i * 0.55 + phaseShift) * effectiveAmp;
      pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <defs>
        <radialGradient id={`brainGrad_${uid}`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FFC4D9" />
          <stop offset="58%" stopColor="#F48FB1" />
          <stop offset="100%" stopColor="#D15E86" />
        </radialGradient>
        <linearGradient id={`glassGrad_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#A5F3FC" stopOpacity="0.34" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#67E8F9" stopOpacity="0.30" />
        </linearGradient>
        <linearGradient id={`consoleMetal_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
      </defs>

      {/* Glass Bell Jar Back */}
      <path
        d="M -175 110 L -175 -110 C -175 -225 175 -225 175 -110 L 175 110 Z"
        fill={`url(#glassGrad_${uid})`}
        stroke="#67E8F9"
        strokeWidth={4}
      />

      {/* Expressive Pink Brain Inside Jar */}
      <g transform={`translate(0, ${floatY})`}>
        {/* Cerebellum (Little Brain at bottom-right) */}
        <ellipse
          cx={68}
          cy={26}
          rx={44}
          ry={30}
          fill="#E07398"
          stroke="#231F20"
          strokeWidth={4}
        />
        <path d="M 40 22 Q 68 14 96 22 M 42 32 Q 68 26 94 32" fill="none" stroke="#231F20" strokeWidth={2.5} strokeLinecap="round" />

        {/* Main Cerebrum Cloud Shape */}
        <path
          d="M -112 12 C -126 -24 -102 -64 -68 -72 C -54 -104 -10 -116 24 -98 C 64 -114 106 -92 114 -54 C 132 -24 120 18 88 26 C 46 34 -56 36 -112 12 Z"
          fill={`url(#brainGrad_${uid})`}
          stroke="#231F20"
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
        {/* Brain Folds (Sulci) */}
        <path
          d="M -68 -72 C -56 -52 -66 -32 -84 -28 M -18 -96 C -14 -68 -32 -54 -48 -58 M 36 -92 C 28 -66 44 -48 64 -52 M -44 -14 C -20 -26 12 -22 32 -10"
          fill="none"
          stroke="#B84A70"
          strokeWidth={4}
          strokeLinecap="round"
        />
        {/* Specular Highlight */}
        <path
          d="M -62 -82 Q -22 -96 16 -84"
          fill="none"
          stroke="#FFE4EE"
          strokeWidth={6}
          strokeLinecap="round"
          opacity={0.8}
        />

        {/* Brain Eyes */}
        <g transform={`translate(${lookX * 6}, 0)`}>
          <circle cx={-34} cy={-26} r={16} fill="#FFFFFF" stroke="#231F20" strokeWidth={3.5} />
          <circle cx={-31} cy={-26} r={panicked ? 5 : 8} fill="#231F20" />
          <circle cx={-34} cy={-29} r={2.5} fill="#FFFFFF" />

          <circle cx={22} cy={-26} r={16} fill="#FFFFFF" stroke="#231F20" strokeWidth={3.5} />
          <circle cx={25} cy={-26} r={panicked ? 5 : 8} fill="#231F20" />
          <circle cx={22} cy={-29} r={2.5} fill="#FFFFFF" />
        </g>

        {/* Brain Mouth */}
        {panicked ? (
          <ellipse cx={-6} cy={4} rx={14} ry={16} fill="#991B1B" stroke="#231F20" strokeWidth={3.5} />
        ) : (
          <path d="M -22 0 Q -6 14 10 0" fill="none" stroke="#231F20" strokeWidth={4} strokeLinecap="round" />
        )}

        {/* Radar Headset on Cerebellum */}
        {showRadarHeadset && (
          <g transform="translate(76, 12)">
            <circle cx={0} cy={0} r={18} fill="#FFD43B" stroke="#231F20" strokeWidth={3.5} />
            <line x1={0} y1={-18} x2={12} y2={-44} stroke="#231F20" strokeWidth={4} strokeLinecap="round" />
            <circle
              cx={12}
              cy={-44}
              r={7 + Math.sin(frame * 0.35) * 2.5}
              fill="#FF5A5F"
              stroke="#231F20"
              strokeWidth={3}
            />
          </g>
        )}
      </g>

      {/* Glass Specular Reflection Bars */}
      <path
        d="M -146 86 L -146 -98 C -146 -152 -112 -182 -76 -192"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={10}
        strokeLinecap="round"
        opacity={0.42}
      />

      {/* Control Desk Base */}
      <rect
        x={-205}
        y={104}
        width={410}
        height={146}
        rx={24}
        fill={`url(#consoleMetal_${uid})`}
        stroke="#231F20"
        strokeWidth={4.5}
      />
      {/* Hazard Stripe Trim */}
      <rect x={-188} y={114} width={376} height={14} rx={6} fill="#FFD43B" stroke="#231F20" strokeWidth={2.5} />

      {/* Green Oscilloscope Radar Screen */}
      <rect x={-145} y={140} width={290} height={92} rx={14} fill="#06281E" stroke="#231F20" strokeWidth={3.5} />
      <line x1={-135} y1={186} x2={135} y2={186} stroke="#14532D" strokeWidth={2} strokeDasharray="6 6" />
      <path
        d={buildWavePath(frame * 0.25, 22, waveCancelled ? 1 : 0)}
        fill="none"
        stroke="#FFD43B"
        strokeWidth={4}
        strokeLinecap="round"
      />
      {waveCancelled && (
        <path
          d={buildWavePath(frame * 0.25 + Math.PI, 22, 1)}
          fill="none"
          stroke="#38BDF8"
          strokeWidth={4}
          strokeLinecap="round"
        />
      )}
      <text
        x={0}
        y={160}
        textAnchor="middle"
        fontFamily={FONT_FAMILY}
        fontWeight={800}
        fontSize={16}
        fill="#4ADE80"
      >
        {waveCancelled ? 'SINYAL GELI DINEUTRALKAN (0)' : predictionText}
      </text>

      {/* Mechanical Lever Switch on Right Side (drawn last: must sit ON TOP of the console) */}
      <g transform="translate(198, 72)">
        <rect x={-16} y={-24} width={32} height={54} rx={10} fill="#334155" stroke="#231F20" strokeWidth={3.5} />
        <g transform={`rotate(${leverAngle}, 0, 4)`}>
          <rect x={-6} y={-76} width={12} height={80} rx={6} fill="#CBD5E1" stroke="#231F20" strokeWidth={3} />
          <circle cx={0} cy={-80} r={18} fill={leverProgress > 0.5 ? '#22C55E' : '#FF5A5F'} stroke="#231F20" strokeWidth={3.5} />
        </g>
        <rect x={-48} y={36} width={116} height={32} rx={10} fill={leverProgress > 0.5 ? '#22C55E' : '#FF5A5F'} stroke="#231F20" strokeWidth={3} />
        <text
          x={10}
          y={57}
          textAnchor="middle"
          fontFamily={FONT_FAMILY}
          fontWeight={800}
          fontSize={16}
          fill="#FFFFFF"
        >
          {leverProgress > 0.5 ? 'REDAM: ON' : 'REDAM: OFF'}
        </text>
      </g>
    </g>
  );
};
