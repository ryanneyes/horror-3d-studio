import React from 'react';
import { useCurrentFrame } from 'remotion';
import { SceneTimeline } from '../types/timeline';
import { BrainControlRoom } from '../components/BrainControlRoom';
import { TopHeaderTitle } from '../components/TopHeaderTitle';
import { CalloutLabel } from '../components/CalloutLabel';
import { FONT_FAMILY } from '../utils/motionMath';

export const Scene03CerebellumRadar: React.FC<{ scene: SceneTimeline }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const localFrame = frame - scene.startFrame;

  return (
    <g>
      <rect width={1080} height={1920} fill="#0F233A" />
      <g opacity={0.35} stroke="#234975" strokeWidth={2}>
        {Array.from({ length: 12 }, (_, i) => (
          <line key={`v_${i}`} x1={i * 98} y1={0} x2={i * 98} y2={1920} />
        ))}
        {Array.from({ length: 20 }, (_, i) => (
          <line key={`h_${i}`} x1={0} y1={i * 98} x2={1080} y2={i * 98} />
        ))}
      </g>

      <TopHeaderTitle localFrame={localFrame} whiteText={scene.headerWhite} goldText={scene.headerGold} />

      <BrainControlRoom
        frame={localFrame}
        x={440}
        y={740}
        scale={1.22}
        leverProgress={0}
        lookX={0.75}
        showRadarHeadset={true}
        predictionText="PREDIKSI: 0.2 DETIK"
      />

      {/* Glowing Neural Signal Path to Hand Icon */}
      <path
        d="M 535 760 Q 760 720 845 960"
        fill="none"
        stroke="#FFD43B"
        strokeWidth={7}
        strokeDasharray="14 10"
        strokeDashoffset={-localFrame * 6}
      />

      {/* Moving Signal Pulse Particle */}
      {(() => {
        const t = (localFrame % 36) / 36;
        const px = (1 - t) * (1 - t) * 535 + 2 * (1 - t) * t * 760 + t * t * 845;
        const py = (1 - t) * (1 - t) * 760 + 2 * (1 - t) * t * 720 + t * t * 960;
        return <circle cx={px} cy={py} r={14} fill="#FFD43B" stroke="#231F20" strokeWidth={3.5} />;
      })()}

      {/* Target Hand Card */}
      <g transform="translate(855, 1020)">
        <rect x={-105} y={-85} width={210} height={170} rx={24} fill="#1E3A5F" stroke="#FFD43B" strokeWidth={4} />
        <circle cx={0} cy={-12} r={34} fill="#F3C29F" stroke="#231F20" strokeWidth={3.5} />
        <text x={0} y={56} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={800} fontSize={22} fill="#FFD43B">
          TANGANMU
        </text>
      </g>

      <CalloutLabel
        localFrame={localFrame}
        delayFrames={16}
        boxX={765}
        boxY={435}
        targetX={535}
        targetY={755}
        label="SINYAL PREDIKSI"
        variant="white"
      />
    </g>
  );
};
