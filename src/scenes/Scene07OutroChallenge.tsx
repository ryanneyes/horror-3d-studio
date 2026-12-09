import React from 'react';
import { useCurrentFrame } from 'remotion';
import { SceneTimeline } from '../types/timeline';
import { ChibiCharacter } from '../components/ChibiCharacter';
import { TopHeaderTitle } from '../components/TopHeaderTitle';
import { smoothClamp } from '../utils/motionMath';

export const Scene07OutroChallenge: React.FC<{ scene: SceneTimeline }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const localFrame = frame - scene.startFrame;
  const dodgeStart = Math.floor(scene.durationFrames * 0.70);
  const isDodging = localFrame >= dodgeStart;

  const charX = smoothClamp(localFrame, dodgeStart, dodgeStart + 12, 540, 390);
  const handX = smoothClamp(localFrame, dodgeStart - 4, dodgeStart + 10, 1180, 680);
  const waveDeg = -135 + Math.sin(localFrame * 0.35) * 18;

  return (
    <g>
      <rect width={1080} height={1920} fill="#FAF4EC" />
      <rect x={0} y={1210} width={1080} height={710} fill="#D6B892" stroke="#231F20" strokeWidth={4} />

      <TopHeaderTitle localFrame={localFrame} whiteText={scene.headerWhite} goldText={scene.headerGold} />

      <ChibiCharacter
        frame={localFrame}
        x={charX}
        y={1245}
        scale={2.05}
        expression={isDodging ? 'shock_o' : 'smile'}
        bodyTiltDeg={isDodging ? -10 : 0}
        leftShoulderDeg={isDodging ? -15 : 16}
        leftElbowDeg={isDodging ? -12 : -12}
        rightShoulderDeg={isDodging ? waveDeg : -15}
        rightElbowDeg={isDodging ? -65 : 30}
      />

      {isDodging && (
        <g transform={`translate(${handX}, 1010)`}>
          <rect x={0} y={-20} width={450} height={40} rx={20} fill="#F3C29F" stroke="#231F20" strokeWidth={4} />
          <circle cx={0} cy={0} r={24} fill="#F3C29F" stroke="#231F20" strokeWidth={4} />
        </g>
      )}
    </g>
  );
};
