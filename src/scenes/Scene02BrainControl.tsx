import React from 'react';
import { useCurrentFrame } from 'remotion';
import { SceneTimeline } from '../types/timeline';
import { BrainControlRoom } from '../components/BrainControlRoom';
import { TopHeaderTitle } from '../components/TopHeaderTitle';
import { CalloutLabel } from '../components/CalloutLabel';
import { snappySpring } from '../utils/motionMath';

export const Scene02BrainControl: React.FC<{ scene: SceneTimeline }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const localFrame = frame - scene.startFrame;
  const entrance = snappySpring(localFrame, 30, 2);
  const lookX = Math.sin(localFrame * 0.12);

  return (
    <g>
      <rect width={1080} height={1920} fill="#122842" />
      {/* Blueprint Grid */}
      <g opacity={0.35} stroke="#234975" strokeWidth={2}>
        {Array.from({ length: 12 }, (_, i) => (
          <line key={`v_${i}`} x1={i * 98} y1={0} x2={i * 98} y2={1920} />
        ))}
        {Array.from({ length: 20 }, (_, i) => (
          <line key={`h_${i}`} x1={0} y1={i * 98} x2={1080} y2={i * 98} />
        ))}
      </g>

      {/* Spotlight Cone */}
      <polygon points="540,260 140,1280 940,1280" fill="#38BDF8" opacity={0.11} />

      <TopHeaderTitle localFrame={localFrame} whiteText={scene.headerWhite} goldText={scene.headerGold} />

      <BrainControlRoom
        frame={localFrame}
        x={520}
        y={790}
        scale={1.38 * (entrance * 0.7 + 0.3)}
        leverProgress={0}
        lookX={lookX}
        showRadarHeadset={true}
        waveCancelled={false}
      />

      <CalloutLabel
        localFrame={localFrame}
        delayFrames={24}
        boxX={770}
        boxY={430}
        targetX={615}
        targetY={825}
        label="PUSAT KONTROL"
        variant="gold"
      />
    </g>
  );
};
