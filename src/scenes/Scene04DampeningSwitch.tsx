import React from 'react';
import { useCurrentFrame } from 'remotion';
import { SceneTimeline } from '../types/timeline';
import { BrainControlRoom } from '../components/BrainControlRoom';
import { TopHeaderTitle } from '../components/TopHeaderTitle';
import { CalloutLabel } from '../components/CalloutLabel';
import { FONT_FAMILY, smoothClamp } from '../utils/motionMath';

export const Scene04DampeningSwitch: React.FC<{ scene: SceneTimeline }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const localFrame = frame - scene.startFrame;
  const leverProgress = smoothClamp(localFrame, 18, 36, 0, 1);
  const showSpoilerCard = localFrame >= Math.floor(scene.durationFrames * 0.55);

  return (
    <g>
      <rect width={1080} height={1920} fill="#122842" />
      <TopHeaderTitle localFrame={localFrame} whiteText={scene.headerWhite} goldText={scene.headerGold} />

      <BrainControlRoom
        frame={localFrame}
        x={490}
        y={750}
        scale={1.28}
        leverProgress={leverProgress}
        lookX={0.3}
        showRadarHeadset={true}
        waveCancelled={leverProgress > 0.7}
      />

      {showSpoilerCard && (
        <g transform="translate(830, 1130)">
          <rect x={-130} y={-70} width={260} height={140} rx={22} fill="#FF5A5F" stroke="#231F20" strokeWidth={4} />
          <text x={0} y={-10} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={28} fill="#FFFFFF">
            EFEK SPOILER!
          </text>
          <text x={0} y={32} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={700} fontSize={22} fill="#FFD43B">
            NGGAK KAGET LAGI
          </text>
        </g>
      )}

      <CalloutLabel
        localFrame={localFrame}
        delayFrames={28}
        boxX={290}
        boxY={1160}
        targetX={490}
        targetY={985}
        label="SENSOR DIBLOKIR"
        variant="gold"
      />
    </g>
  );
};
