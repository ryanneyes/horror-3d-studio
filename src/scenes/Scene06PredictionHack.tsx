import React from 'react';
import { ChibiCharacter } from '../components/ChibiCharacter';
import { ConversationBubble } from '../components/ConversationBubble';
import {
  SpeedLines, ImpactBurst, PopText, FloatingParticles,
} from '../components/MotionFX';
import {
  FONT_FAMILY, easeOutBack, smoothClamp, squashStretch, wobble,
  getCameraShake,
} from '../utils/motionMath';

export interface SceneProps {
  frame: number;
}

// Beat table (local, scene 0..399):
//  94-131  feather wind-up ("gerakan tanganmu")
//  131-165 sweep with speed lines ("bakal terdeteksi")
//  144-220 DELAY counter climbs 0.0→0.2s
//  169     contact + laugh ("duluan"), squash pulses 169-246
//  272     "OTAK PANIK" bubble ("Seolah-olah!")
export const Scene06PredictionHack: React.FC<SceneProps> = ({ frame }) => {
  const windup = smoothClamp(frame, 94, 131, 0, -1);
  const sweep = frame >= 131 ? easeOutBack(Math.min(1, (frame - 131) / 34), 1.8) : 0;
  const armAngle = frame < 131 ? windup * 36 : -36 + sweep * 54;
  const featherFlutter = wobble(frame, 0.35, 12);

  const delay = smoothClamp(frame, 144, 220, 0, 0.2);

  const laughing = frame >= 169 && frame < 280;
  const sq = laughing
    ? { sx: 1 + 0.035 * Math.sin((frame - 169) * 0.42), sy: 1 - 0.035 * Math.sin((frame - 169) * 0.42) }
    : squashStretch(frame, 171, 0.08, 6);
  const shake = frame >= 169 && frame < 224
    ? getCameraShake(frame, 5 * Math.exp(-(frame - 169) / 16))
    : { dx: 0, dy: 0 };

  const expression = frame >= 169 ? 'laugh_open' : frame >= 94 ? 'smile' : 'neutral';

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <rect width={1080} height={1920} fill="#0D1B2A" />
      <g opacity={0.2}>
        {Array.from({ length: 9 }, (_, i) => (
          <line key={`v${i}`} x1={i * 135} y1={0} x2={i * 135} y2={1920} stroke="#7DD3FC" strokeWidth={2} />
        ))}
        {Array.from({ length: 15 }, (_, i) => (
          <line key={`h${i}`} x1={0} y1={((i * 135 + frame * 1.2) % 1920)} x2={1080} y2={((i * 135 + frame * 1.2) % 1920)} stroke="#7DD3FC" strokeWidth={2} />
        ))}
      </g>

      <g transform={`translate(${shake.dx}, ${shake.dy})`}>
        <g transform="translate(262, 762)">
          <g transform={`rotate(${frame * 1.6})`}>
            <circle r={110} fill="#FFD43B" stroke="#231F20" strokeWidth={7} />
            {Array.from({ length: 10 }, (_, i) => (
              <rect key={i} x={-16} y={-148} width={32} height={44} rx={8} fill="#FFD43B" stroke="#231F20" strokeWidth={6}
                transform={`rotate(${i * 36})`} />
            ))}
            <circle r={36} fill="#0D1B2A" stroke="#231F20" strokeWidth={7} />
          </g>
          <rect x={-140} y={-6} width={280} height={64} rx={12} fill="#1E293B" stroke="#231F20" strokeWidth={6} />
          {Array.from({ length: 6 }, (_, i) => (
            <circle key={i} cx={-115 + ((i * 52 + frame * 2.2) % 240)} cy={26} r={10} fill="#7DD3FC" />
          ))}
          <g transform="translate(0, -172)">
            <rect x={-120} y={-40} width={240} height={78} rx={12} fill="#0F172A" stroke="#4ADE80" strokeWidth={5} />
            <text textAnchor="middle" y={14} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={40} fill="#4ADE80">
              DELAY {delay.toFixed(1)}s
            </text>
          </g>
          <g transform="translate(0, 100)">
            <rect x={-88} y={-36} width={176} height={72} rx={12} fill="#F8FAFC" stroke="#231F20" strokeWidth={5} />
            <circle cx={-40} cy={0} r={9} fill="#231F20" />
            <circle cx={0} cy={0} r={9} fill="#231F20" />
            <circle cx={40} cy={0} r={9} fill="#231F20" />
            <text textAnchor="middle" y={-48} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={26} fill="#F8FAFC">PREDIKSI</text>
          </g>
        </g>

        <ChibiCharacter
          frame={frame}
          x={700}
          y={1250}
          scale={1.32}
          expression={expression}
          leftShoulderDeg={frame >= 169 ? 148 : 12}
          leftElbowDeg={frame >= 169 ? -36 : -10}
          rightShoulderDeg={frame >= 169 ? -148 : -12}
          rightElbowDeg={frame >= 169 ? 36 : 10}
          bodyTiltDeg={frame >= 169 ? -2 + wobble(frame, 0.42, 2.2) : 0}
          squashX={sq.sx}
          squashY={sq.sy}
        />

        {/* Feather: wind-up then sweep toward face */}
        <g transform={`translate(430, ${860 + (frame >= 131 ? -10 : 0)}) rotate(${armAngle})`}>
          <rect x={-10} y={-210} width={20} height={230} rx={10} fill="#D6D3D1" stroke="#231F20" strokeWidth={5} />
          {[-1, 1].map((s) =>
            [0, 1, 2, 3, 4].map((k) => (
              <ellipse
                key={`${s}-${k}`}
                cx={s * 42}
                cy={-190 + k * 38}
                rx={44} ry={16}
                fill="#E5E7EB" stroke="#231F20" strokeWidth={4}
                transform={`rotate(${s * (24 + featherFlutter)} ${s * 42} ${-190 + k * 38})`}
              />
            ))
          )}
          <circle cx={0} cy={30} r={26} fill="#E5B08B" stroke="#231F20" strokeWidth={5} />
        </g>

        <SpeedLines x={520} y={880} angleDeg={-14} frame={frame} start={133} length={190} count={5} />
        <ImpactBurst x={620} y={800} frame={frame} start={170} color="#FFD43B" stars={8} scale={1} />
        <PopText x={760} y={640} text="HAHA WKWK" frame={frame} start={180} size={64} fill="#FFD43B" rotateDeg={-7} life={42} />
      </g>

      {/* Panic bubble on "Seolah-olah" */}
      {(() => {
        const t = frame - 272;
        if (t < 0 || t > 120) return null;
        const pop = easeOutBack(Math.min(1, t / 10), 2.1);
        return (
          <g transform={`translate(770, 380) scale(${pop})`} opacity={t > 96 ? (120 - t) / 24 : 1}>
            <rect x={-165} y={-52} width={330} height={104} rx={20} fill="#FF5A5F" stroke="#231F20" strokeWidth={5} />
            <text textAnchor="middle" y={18} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={46} fill="#FFFFFF">
              OTAK PANIK
            </text>
            <polygon points="-30,52 -6,52 -18,80" fill="#FF5A5F" stroke="#231F20" strokeWidth={5} strokeLinejoin="round" />
            <g transform="translate(190, -60) rotate(12)">
              <rect x={-12} y={-38} width={24} height={52} rx={10} fill="#FFD43B" stroke="#231F20" strokeWidth={5} />
              <circle cx={0} cy={30} r={11} fill="#FFD43B" stroke="#231F20" strokeWidth={5} />
            </g>
            <g transform="translate(236, -24) rotate(20)">
              <rect x={-10} y={-30} width={20} height={42} rx={8} fill="#FFD43B" stroke="#231F20" strokeWidth={5} />
              <circle cx={0} cy={24} r={9} fill="#FFD43B" stroke="#231F20" strokeWidth={5} />
            </g>
          </g>
        );
      })()}

      <ConversationBubble
        x={125} y={400} width={560} height={175}
        appearFrame={20} exitFrame={399}
        tailX={680} tailY={515}
        animation="pop"
      >
        <text x={38} y={56} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
          Seolah-olah otak kamu nge-hack
        </text>
        <text x={38} y={110} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
          dirimu sendiri...
        </text>
        <text x={38} y={160} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
          😂
        </text>
      </ConversationBubble>

      <FloatingParticles frame={frame} count={7} seed={17} y0={350} y1={1300} color="#7DD3FC" opacity={0.22} />
    </svg>
  );
};
