import React from 'react';
import { useCurrentFrame } from 'remotion';
import { SceneTimeline } from '../types/timeline';
import { ChibiCharacter } from '../components/ChibiCharacter';
import { TopHeaderTitle } from '../components/TopHeaderTitle';
import { FONT_FAMILY, smoothClamp } from '../utils/motionMath';

export const Scene06BrainHackMachine: React.FC<{ scene: SceneTimeline }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const localFrame = frame - scene.startFrame;
  const triggerTickle = localFrame >= Math.floor(scene.durationFrames * 0.58);
  const armSweep = smoothClamp(
    localFrame,
    Math.floor(scene.durationFrames * 0.45),
    Math.floor(scene.durationFrames * 0.62),
    -42,
    18
  );

  return (
    <g>
      <rect width={1080} height={1920} fill="#122842" />
      <rect x={0} y={1220} width={1080} height={700} fill="#1E3A5F" stroke="#231F20" strokeWidth={4} />

      <TopHeaderTitle localFrame={localFrame} whiteText={scene.headerWhite} goldText={scene.headerGold} />

      {/* Delay Tickle Machine on Left */}
      <g transform="translate(250, 960)">
        <rect x={-120} y={-130} width={240} height={390} rx={26} fill="#475569" stroke="#231F20" strokeWidth={4.5} />
        {/* Rotating Gear (teeth make the rotation visible every frame) */}
        <g transform={`translate(0, -30) rotate(${localFrame * 5})`}>
          {Array.from({ length: 8 }, (_, i) => (
            <rect
              key={i}
              x={-9}
              y={-60}
              width={18}
              height={22}
              rx={5}
              fill="#FFD43B"
              stroke="#231F20"
              strokeWidth={3.5}
              transform={`rotate(${i * 45})`}
            />
          ))}
          <circle cx={0} cy={0} r={46} fill="#FFD43B" stroke="#231F20" strokeWidth={4} />
          <line x1={-30} y1={0} x2={30} y2={0} stroke="#D99B00" strokeWidth={5} strokeLinecap="round" />
          <line x1={0} y1={-30} x2={0} y2={30} stroke="#D99B00" strokeWidth={5} strokeLinecap="round" />
          <circle cx={0} cy={0} r={16} fill="#1E293B" stroke="#231F20" strokeWidth={3} />
        </g>
        {/* Digital Delay Timer */}
        <rect x={-90} y={55} width={180} height={54} rx={12} fill="#06281E" stroke="#231F20" strokeWidth={3} />
        <text x={0} y={91} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={26} fill="#4ADE80">
          DELAY: 0.2s
        </text>

        {/* Mechanical Arm with Yellow Feather */}
        <g transform={`translate(110, -20) rotate(${armSweep})`}>
          <rect x={0} y={-14} width={290} height={28} rx={14} fill="#CBD5E1" stroke="#231F20" strokeWidth={4} />
          <ellipse cx={315} cy={0} rx={44} ry={18} fill="#FFD43B" stroke="#231F20" strokeWidth={3.5} />
        </g>
      </g>

      {/* Main Character */}
      <ChibiCharacter
        frame={localFrame}
        x={710}
        y={1240}
        scale={1.95}
        expression={triggerTickle ? 'laugh_open' : 'smug'}
        bodyTiltDeg={triggerTickle ? Math.sin(localFrame * 0.9) * 8 : 0}
        leftShoulderDeg={triggerTickle ? 95 : -16}
        leftElbowDeg={triggerTickle ? -48 : -14}
        rightShoulderDeg={triggerTickle ? -60 : 16}
        rightElbowDeg={triggerTickle ? 48 : 14}
      />

      {/* Panicked Brain Reaction Bubble */}
      {triggerTickle && (
        <g transform="translate(760, 560)">
          <rect x={-165} y={-50} width={330} height={100} rx={28} fill="#FF5A5F" stroke="#231F20" strokeWidth={4.5} />
          <text x={0} y={10} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={32} fill="#FFFFFF">
            OTAK PANIK: SIAPA NIH?!
          </text>
        </g>
      )}
    </g>
  );
};
