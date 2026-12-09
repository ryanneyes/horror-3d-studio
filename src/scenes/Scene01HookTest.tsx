import React from 'react';
import { useCurrentFrame } from 'remotion';
import { SceneTimeline } from '../types/timeline';
import { ChibiCharacter } from '../components/ChibiCharacter';
import { TopHeaderTitle } from '../components/TopHeaderTitle';
import { CalloutLabel } from '../components/CalloutLabel';
import { getCameraShake, smoothClamp } from '../utils/motionMath';

export const Scene01HookTest: React.FC<{ scene: SceneTimeline }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const localFrame = frame - scene.startFrame;
  const progress = localFrame / Math.max(scene.durationFrames, 1);

  const isExternalTickle = progress >= 0.56;
  const selfTickleWiggle = Math.sin(localFrame * 0.55) * 14;
  const laughWiggle = isExternalTickle ? Math.sin(localFrame * 0.95) * 9 : 0;
  const shake = isExternalTickle ? getCameraShake(localFrame, 5.5) : { dx: 0, dy: 0 };

  const guestHandX = smoothClamp(
    localFrame,
    Math.floor(scene.durationFrames * 0.53),
    Math.floor(scene.durationFrames * 0.62),
    1180,
    635
  );

  return (
    <g transform={`translate(${shake.dx}, ${shake.dy})`}>
      {/* Warm Bedroom Background */}
      <rect width={1080} height={1920} fill="#FAF4EC" />
      <rect x={0} y={1210} width={1080} height={710} fill="#D6B892" stroke="#231F20" strokeWidth={4} />
      <line x1={0} y1={1265} x2={1080} y2={1265} stroke="#B8966C" strokeWidth={3} />

      {/* Bedroom Window */}
      <rect x={120} y={360} width={300} height={340} rx={20} fill="#B8E4FF" stroke="#231F20" strokeWidth={5} />
      <line x1={270} y1={360} x2={270} y2={700} stroke="#FFFFFF" strokeWidth={10} />
      <line x1={120} y1={530} x2={420} y2={530} stroke="#FFFFFF" strokeWidth={10} />
      {/* Drifting Cloud inside Window */}
      <ellipse cx={210 + Math.sin(localFrame * 0.03) * 18} cy={450} rx={48} ry={22} fill="#FFFFFF" opacity={0.9} />

      {/* Bookshelf Decoration (kept above the watermark badge zone) */}
      <rect x={710} y={415} width={250} height={24} rx={8} fill="#B8966C" stroke="#231F20" strokeWidth={3.5} />
      <rect x={740} y={335} width={32} height={80} rx={6} fill="#4BA3E3" stroke="#231F20" strokeWidth={3} />
      <rect x={776} y={347} width={28} height={68} rx={6} fill="#FFD43B" stroke="#231F20" strokeWidth={3} />
      <rect x={808} y={330} width={34} height={85} rx={6} fill="#FF5A5F" stroke="#231F20" strokeWidth={3} />

      <TopHeaderTitle localFrame={localFrame} whiteText={scene.headerWhite} goldText={scene.headerGold} />

      {/* Main Character */}
      <ChibiCharacter
        frame={localFrame}
        x={510}
        y={1245}
        scale={2.05}
        expression={isExternalTickle ? 'laugh_open' : 'neutral'}
        bodyTiltDeg={laughWiggle}
        leftShoulderDeg={isExternalTickle ? 128 + laughWiggle * 0.6 : -12 + selfTickleWiggle * 0.3}
        leftElbowDeg={isExternalTickle ? -38 : -8}
        rightShoulderDeg={isExternalTickle ? -128 + laughWiggle * 0.6 : 42 + selfTickleWiggle * 0.5}
        rightElbowDeg={isExternalTickle ? 38 : 20}
      />

      {!isExternalTickle ? (
        <CalloutLabel
          localFrame={localFrame}
          delayFrames={12}
          boxX={280}
          boxY={555}
          targetX={585}
          targetY={960}
          label="TANGAN SENDIRI = GARING"
          variant="white"
        />
      ) : (
        <>
          {/* Guest Hand Entering from Right */}
          <g transform={`translate(${guestHandX}, 1030)`}>
            <rect x={0} y={-20} width={460} height={40} rx={20} fill="#F3C29F" stroke="#231F20" strokeWidth={4} />
            <circle cx={0} cy={0} r={24} fill="#F3C29F" stroke="#231F20" strokeWidth={4} />
            <path d="M -18 -12 L -46 -22 M -22 0 L -52 0 M -18 12 L -46 22" stroke="#231F20" strokeWidth={4.5} strokeLinecap="round" />
          </g>
          {/* Comic Laugh Stars */}
          {[0, 1, 2, 3].map((idx) => {
            const ang = (idx * 90 + localFrame * 6) * (Math.PI / 180);
            const sx = 510 + Math.cos(ang) * 230;
            const sy = 760 + Math.sin(ang) * 160;
            return (
              <circle key={idx} cx={sx} cy={sy} r={14} fill="#FFD43B" stroke="#231F20" strokeWidth={3.5} />
            );
          })}
          <CalloutLabel
            localFrame={localFrame}
            delayFrames={Math.floor(scene.durationFrames * 0.58)}
            boxX={280}
            boxY={555}
            targetX={595}
            targetY={1030}
            label="ORANG LAIN = NGAKAK!"
            variant="gold"
          />
        </>
      )}
    </g>
  );
};
