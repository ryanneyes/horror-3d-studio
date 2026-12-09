import React from 'react';
import { useCurrentFrame } from 'remotion';
import { SceneTimeline } from '../types/timeline';
import { ChibiCharacter } from '../components/ChibiCharacter';
import { TopHeaderTitle } from '../components/TopHeaderTitle';
import { CalloutLabel } from '../components/CalloutLabel';
import { FONT_FAMILY, smoothClamp } from '../utils/motionMath';

export const Scene05EvolutionAlarm: React.FC<{ scene: SceneTimeline }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const localFrame = frame - scene.startFrame;
  const triggerFrame = Math.floor(scene.durationFrames * 0.48);
  const spiderDetected = localFrame >= triggerFrame;

  const spiderY = smoothClamp(localFrame, Math.floor(scene.durationFrames * 0.35), triggerFrame + 10, 320, 955);
  const jumpOffset = spiderDetected ? -Math.abs(Math.sin((localFrame - triggerFrame) * 0.45)) * 28 : 0;

  return (
    <g>
      {/* Bright Nature Park Background */}
      <rect width={1080} height={1920} fill="#AEE2FF" />
      <ellipse cx={260 + Math.sin(localFrame * 0.02) * 25} cy={430} rx={110} ry={42} fill="#FFFFFF" />
      <ellipse cx={820 - Math.sin(localFrame * 0.02) * 20} cy={490} rx={125} ry={46} fill="#FFFFFF" />
      <path d="M 0 1190 Q 540 1110 1080 1190 L 1080 1920 L 0 1920 Z" fill="#6BCB77" stroke="#231F20" strokeWidth={4} />

      <TopHeaderTitle localFrame={localFrame} whiteText={scene.headerWhite} goldText={scene.headerGold} />

      <ChibiCharacter
        frame={localFrame}
        x={470}
        y={1240 + jumpOffset}
        scale={2.0}
        expression={spiderDetected ? 'shock_o' : 'smile'}
        bodyTiltDeg={spiderDetected ? Math.sin((localFrame - triggerFrame) * 0.5) * 7 : 0}
        leftShoulderDeg={spiderDetected ? 125 : -14}
        leftElbowDeg={spiderDetected ? -45 : 10}
        rightShoulderDeg={spiderDetected ? -125 : 14}
        rightElbowDeg={spiderDetected ? 45 : -10}
      />

      {/* Silk Thread & Cute-Scary Cartoon Spider */}
      <line x1={610} y1={310} x2={610} y2={spiderY} stroke="#FFFFFF" strokeWidth={3} />
      <g transform={`translate(610, ${spiderY})`}>
        <circle cx={0} cy={0} r={22} fill="#231F20" />
        <circle cx={-7} cy={-4} r={5} fill="#FF5A5F" />
        <circle cx={7} cy={-4} r={5} fill="#FF5A5F" />
        <path d="M -20 -6 L -36 -16 M -22 2 L -38 2 M -20 10 L -36 18" stroke="#231F20" strokeWidth={4} strokeLinecap="round" />
        <path d="M 20 -6 L 36 -16 M 22 2 L 38 2 M 20 10 L 36 18" stroke="#231F20" strokeWidth={4} strokeLinecap="round" />
      </g>

      {!spiderDetected ? (
        <g transform="translate(240, 880)">
          <rect x={-110} y={-34} width={220} height={68} rx={22} fill="#22C55E" stroke="#231F20" strokeWidth={3.5} />
          <text x={0} y={10} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={26} fill="#FFFFFF">
            BAJU = AMAN
          </text>
        </g>
      ) : (
        <CalloutLabel
          localFrame={localFrame}
          delayFrames={triggerFrame}
          boxX={810}
          boxY={760}
          targetX={635}
          targetY={955}
          label="ANCAMAN LUAR!"
          variant="red"
        />
      )}
    </g>
  );
};
