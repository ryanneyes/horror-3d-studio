import React from 'react';
import { ChibiCharacter } from '../components/ChibiCharacter';
import { ConversationBubble } from '../components/ConversationBubble';
import { RoomEnvironment } from '../components/RoomEnvironment';
import {
  SpeedLines, ImpactBurst, PopText, FloatingParticles, PulseRings, ShockRing,
} from '../components/MotionFX';
import {
  FONT_FAMILY, easeOutBack, smoothClamp, squashStretch,
  arcMove, jumpArc, wobble, getCameraShake, easeRange, easeOutQuad,
} from '../utils/motionMath';

export interface SceneProps {
  frame: number;
}

// Beat table (local, scene 0..323):
//  24-70   friend's hand arcs in + contact tickle ("dicolek orang lain")
//  60-140  spider descends ("sistem alarm bahaya luar aktif")
//  93      alert rings + "!" pop ("alarm")
//  133-149 eyes track spider ("aktif.")
//  157-179 anticipation crouch ("Refleks")
//  205-240 JUMP parabola ("langsung"), landing squash + burst at 240 ("'Bahaya,")
//  261     "ANCAMAN LUAR!" stamp ("serangan")
export const Scene05ExternalTickle: React.FC<SceneProps> = ({ frame }) => {
  const spT = smoothClamp(frame, 60, 140, 0, 1);
  const spBase = arcMove(540, 330, 760, 830, easeOutQuad(spT), 220);
  const swing = wobble(frame, 0.06, 16) * (spT > 0.2 ? 1 : spT * 5);
  const spiderX = spBase.x + swing;
  const spiderY = spBase.y;
  const spiderRot = wobble(frame, 0.06, 8);

  const noticeStart = 133;
  const jumpStart = 205;
  const jumpEnd = 240;
  const jumpT = (frame - jumpStart) / (jumpEnd - jumpStart);
  const jumpY = jumpT > 0 && jumpT < 1 ? jumpArc(jumpT, 190) : 0;
  const anticip = frame >= noticeStart && frame < jumpStart;
  const sq = frame >= jumpEnd && frame < jumpEnd + 14
    ? squashStretch(frame, jumpEnd + 2, 0.11, 7)
    : frame >= jumpStart && frame < jumpEnd
      ? { sx: 0.94, sy: 1.07 }
      : { sx: 1, sy: 1 };

  const shake = frame >= jumpEnd && frame < jumpEnd + 26
    ? getCameraShake(frame, 6 * Math.exp(-(frame - jumpEnd) / 10))
    : { dx: 0, dy: 0 };

  const alert = frame >= 93;
  const expression = anticip ? 'shock_o' : frame >= jumpStart ? 'grimace' : frame >= 40 ? 'smile' : 'neutral';
  const eyeLook = anticip ? 0.85 : 0;
  const grassSway = (i: number) => wobble(frame + i * 40, 0.05, 5);

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      {/* sky */}
      <rect x={0} y={0} width={1080} height={740} fill="#BAE6FD" />
      <g transform="translate(880, 420)">
        <g transform={`rotate(${frame * 0.25})`}>
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x={-7} y={-128} width={14} height={42} rx={7} fill="#FDBA74" transform={`rotate(${i * 45})`} />
          ))}
        </g>
        <circle r={78} fill="#FFD43B" stroke="#231F20" strokeWidth={5} />
      </g>
      <ellipse cx={((frame * 0.35) % 1400) - 160} cy={380} rx={140} ry={48} fill="#FFFFFF" opacity={0.9} />
      <ellipse cx={((frame * 0.22 + 600) % 1400) - 160} cy={500} rx={110} ry={38} fill="#FFFFFF" opacity={0.75} />

      <rect x={0} y={700} width={1080} height={1220} fill="#86EFAC" />
      <path d="M 0 700 Q 270 640 540 700 T 1080 700 L 1080 800 L 0 800 Z" fill="#4ADE80" />
      {Array.from({ length: 14 }, (_, i) => {
        const gx = 60 + i * 74;
        return (
          <g key={i} transform={`translate(${gx}, 748) rotate(${grassSway(i)})`}>
            <path d="M 0 0 Q -8 -46 -2 -74" stroke="#166534" strokeWidth={7} fill="none" strokeLinecap="round" />
            <path d="M 6 0 Q 18 -38 14 -60" stroke="#15803D" strokeWidth={7} fill="none" strokeLinecap="round" />
          </g>
        );
      })}
      <ellipse cx={320} cy={1300} rx={110} ry={30} fill="#D6D3D1" opacity={0.55} />
      <ellipse cx={620} cy={1360} rx={150} ry={38} fill="#D6D3D1" opacity={0.5} />
      <rect x={40} y={520} width={70} height={230} rx={16} fill="#8B5A2B" stroke="#231F20" strokeWidth={5} />
      <circle cx={75} cy={470} r={120} fill="#22C55E" stroke="#231F20" strokeWidth={5} />
      <circle cx={160} cy={530} r={84} fill="#16A34A" stroke="#231F20" strokeWidth={5} />

      <g transform={`translate(${shake.dx}, ${shake.dy})`}>
        <ChibiCharacter
          frame={frame}
          x={420}
          y={1330 + jumpY}
          scale={1.35}
          expression={expression}
          leftShoulderDeg={frame >= jumpStart ? 150 : 12}
          leftElbowDeg={frame >= jumpStart ? -40 : -10}
          rightShoulderDeg={frame >= jumpStart ? -150 : -12}
          rightElbowDeg={frame >= jumpStart ? 40 : 10}
          bodyTiltDeg={anticip ? 6 : frame >= jumpStart ? -4 : 0}
          squashX={sq.sx}
          squashY={sq.sy}
          eyeLookX={eyeLook}
          sweat={anticip || frame >= jumpStart}
        />

        {frame >= jumpEnd && (
          <g>
            <ImpactBurst x={420} y={1332} frame={frame} start={jumpEnd} color="#FFFFFF" stars={7} scale={0.9} />
            <SpeedLines x={300} y={1250} angleDeg={-30} frame={frame} start={jumpEnd - 12} length={140} count={4} />
          </g>
        )}

        {/* Spider */}
        <line x1={spiderX} y1={330} x2={spiderX} y2={spiderY - 30} stroke="#9CA3AF" strokeWidth={3} />
        <g transform={`translate(${spiderX}, ${spiderY}) rotate(${spiderRot})`}>
          {[-1, 1].map((s) =>
            [0, 1, 2, 3].map((k) => (
              <path
                key={`${s}-${k}`}
                d={`M ${s * 18} ${-16 + k * 12} Q ${s * (46 + wobble(frame + k * 7, 0.22, 7))} ${-30 + k * 16} ${s * 58} ${-8 + k * 14}`}
                stroke="#231F20" strokeWidth={5} fill="none" strokeLinecap="round"
              />
            ))
          )}
          <ellipse rx={30} ry={26} fill="#4B5563" stroke="#231F20" strokeWidth={4} />
          <circle cx={0} cy={-26} r={17} fill="#374151" stroke="#231F20" strokeWidth={4} />
          <circle cx={-6} cy={-30} r={3.5} fill="#FFFFFF" />
          <circle cx={6} cy={-30} r={3.5} fill="#FFFFFF" />
          <path d="M -10 -2 L 0 -14 L 10 -2 Z" fill="#FF5A5F" />
        </g>

        {alert && <PulseRings x={spiderX} y={spiderY} frame={frame} color="#FF5A5F" count={3} />}
        <PopText x={spiderX + 90} y={spiderY - 90} text="!" frame={frame} start={93} size={86} fill="#FF5A5F" rotateDeg={10} life={44} />
        <ShockRing x={spiderX} y={spiderY} frame={frame} start={93} color="#FF5A5F" maxR={120} />

        {/* Friend's hand poking (24-70) */}
        {frame >= 24 && frame < 96 && (() => {
          const t = easeRange(frame, 24, 58, easeOutQuad);
          const p = arcMove(1160, 1100, 720, 1240, t, 120);
          return (
            <g opacity={frame > 78 ? (96 - frame) / 18 : 1}>
              <SpeedLines x={900} y={1120} angleDeg={168} frame={frame} start={24} length={150} count={4} />
              <g transform={`translate(${p.x}, ${p.y}) rotate(-30)`}>
                <path
                  d="M -190 -42 C -90 -54 60 -50 140 -28 L 220 -14 C 240 -8 240 16 220 22 L 140 30 C 30 46 -110 42 -190 32 Z"
                  fill="#E5B08B" stroke="#231F20" strokeWidth={5} strokeLinejoin="round"
                />
              </g>
            </g>
          );
        })()}
        {/* tickle wiggle at contact */}
        {frame >= 57 && frame < 92 && [0, 1, 2].map((i) => (
          <path
            key={i}
            d={`M ${700 + i * 30} ${1180 + i * 26} q 10 -16 20 0 q 10 16 20 0`}
            stroke="#FFD43B" strokeWidth={5} fill="none" strokeLinecap="round"
            opacity={0.8 * (0.5 + 0.5 * Math.sin(frame * 0.8 + i))}
          />
        ))}

        <FloatingParticles frame={frame} count={8} seed={13} y0={420} y1={1260} color="#FEF9C3" opacity={0.5} />
      </g>

      <ConversationBubble
        x={115} y={365} width={560} height={175}
        appearFrame={22} exitFrame={323}
        tailX={660} tailY={480}
        animation="pop"
      >
        <text x={38} y={56} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
          Sistem alarm bahaya luar aktif!
        </text>
        <text x={38} y={110} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
          Refleks tubuhmu langsung
        </text>
        <text x={38} y={160} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
          "Bahaya, ada serangan luar!"
        </text>
      </ConversationBubble>

      {(() => {
        const t = frame - 261;
        if (t < 0) return null;
        const pop = easeOutBack(Math.min(1, t / 9), 2.1);
        return (
          <g transform={`translate(852, 620) rotate(${7 + wobble(frame, 0.03, 3)}) scale(${pop})`}>
            <rect x={-160} y={-40} width={320} height={80} rx={16} fill="#FF5A5F" stroke="#231F20" strokeWidth={5} />
            <text textAnchor="middle" y={14} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={40} fill="#FFFFFF">
              ANCAMAN LUAR!
            </text>
          </g>
        );
      })()}
    </svg>
  );
};
