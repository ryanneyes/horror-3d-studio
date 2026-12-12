import React from 'react';
import { interpolate } from 'remotion';
import { ChibiCharacter } from '../components/ChibiCharacter';
import { ConversationBubble } from '../components/ConversationBubble';
import { RoomEnvironment } from '../components/RoomEnvironment';
import {
  SpeedLines, ImpactBurst, PopText, FloatingParticles, ShockRing,
} from '../components/MotionFX';
import {
  FONT_FAMILY, easeOutQuad, smoothClamp, squashStretch,
  arcMove, wobble, getCameraShake,
} from '../utils/motionMath';

export interface SceneProps {
  frame: number;
}

// Beat table (local frames, scene runs 0..307):
//  0-30   entrance + "TES SEKARANG!" flash
//  36-191 self-tickle demo ("Coba deh ngelitikin diri sendiri pake jari telunjukmu...")
//  196-212 anticipation shock ("Tapi")
//  203-228 friend's hand arcs in, IMPACT at 228 ("kenapa")
//  228-300 laugh + burst + shake ("nggak bisa geli ya...?")
const camZoom = (frame: number) => {
  const base = smoothClamp(frame, 30, 196, 1.0, 1.05);
  const punch = frame >= 228 && frame < 290
    ? 1 + 0.07 * Math.exp(-(frame - 228) / 12) * Math.cos((frame - 228) * 0.55)
    : 1;
  return base * punch;
};

export const Scene01SelfTickle: React.FC<SceneProps> = ({ frame }) => {
  const ticklePhase = smoothClamp(frame, 36, 60, 0, 1) * (frame < 196 ? 1 : 0);
  const selfElbow = -10 - 18 * ticklePhase + wobble(frame, 0.35, 10) * ticklePhase;
  const selfShoulder = -12 + 8 * ticklePhase + wobble(frame, 0.3, 5) * ticklePhase;
  const wiggle = wobble(frame, 0.28, 2.2) * ticklePhase;

  // external tickle: anticipation shock at 196, hand arrives 203→228, impact 228
  const handT = interpolate(frame, [203, 228], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOutQuad,
  });
  const handPos = arcMove(1210, 1180, 648, 1028, handT, 140);
  const anticipationShock = frame >= 196 && frame < 214;
  const external = frame >= 196;

  const sq = squashStretch(frame, 230, 0.09, 7);
  const shake = frame >= 228 && frame < 292
    ? getCameraShake(frame, 6.5 * Math.exp(-(frame - 228) / 16))
    : { dx: 0, dy: 0 };
  const zoom = camZoom(frame);

  const rightShoulder = external ? 26 + handT * 8 : selfShoulder;
  const rightElbow = external ? -34 : selfElbow;
  const expression = anticipationShock ? 'shock_o' : frame >= 228 ? 'laugh_open' : external ? 'shock_o' : 'neutral';

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <RoomEnvironment frame={frame} />

      <g opacity={0.13} transform={`rotate(${wobble(frame, 0.008, 3)}, 830, 420)`}>
        <polygon points="830,420 200,900 380,1120" fill="#FDBA74" />
        <polygon points="830,420 420,1080 620,1180" fill="#FDBA74" opacity={0.8} />
      </g>

      <g transform={`translate(540, 960) scale(${zoom}) translate(-540, -960) translate(${shake.dx}, ${shake.dy})`}>
        <FloatingParticles frame={frame} count={8} seed={3} y0={350} y1={1250} color="#FDE68A" opacity={0.35} />

        {/* "TES SEKARANG!" comic flash at the very start */}
        <PopText x={540} y={640} text="TES SEKARANG!" frame={frame} start={2} size={92} fill="#FFD43B" rotateDeg={-4} life={30} />

        <ConversationBubble
          x={565} y={430} width={455} height={150}
          appearFrame={30} exitFrame={307}
          tailX={470} tailY={500}
          animation="pop"
        >
          <text x={38} y={58} fontFamily={FONT_FAMILY} fontSize={30} fontWeight={800} fill="#334155">
            Coba deh ngelitikin
          </text>
          <text x={38} y={102} fontFamily={FONT_FAMILY} fontSize={30} fontWeight={800} fill="#334155">
            diri sendiri pake jari
          </text>
          <text x={38} y={146} fontFamily={FONT_FAMILY} fontSize={30} fontWeight={800} fill="#334155">
            telunjukmu...
          </text>
        </ConversationBubble>

        <ChibiCharacter
          frame={frame}
          x={390}
          y={1245}
          scale={1.38}
          expression={expression}
          leftShoulderDeg={14 + wiggle * 2}
          leftElbowDeg={-8}
          rightShoulderDeg={rightShoulder + wiggle * 3}
          rightElbowDeg={rightElbow}
          bodyTiltDeg={wiggle}
          squashX={sq.sx}
          squashY={sq.sy}
          headTurnDeg={anticipationShock ? -7 : external ? 5 : 0}
          eyeLookX={external ? 0.7 : anticipationShock ? 0.9 : 0}
          sweat={anticipationShock}
        />

        {/* Friend's hand on arc with ghost trails */}
        {frame >= 199 && (
          <g>
            {frame < 236 && [1, 2, 3].map((k) => {
              const gT = interpolate(frame - k * 3, [203, 228], [0, 1], {
                extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOutQuad,
              });
              const gp = arcMove(1210, 1180, 648, 1028, gT, 140);
              return (
                <g key={k} transform={`translate(${gp.x}, ${gp.y}) rotate(-38)`} opacity={0.16 * (4 - k)}>
                  <ellipse cx={0} cy={0} rx={250} ry={62} fill="#E5B08B" />
                </g>
              );
            })}
            <SpeedLines x={950} y={1080} angleDeg={162} frame={frame} start={203} length={190} count={5} />
            <g transform={`translate(${handPos.x}, ${handPos.y}) rotate(-38)`}>
              <path
                d="M -260 -50 C -140 -62 40 -60 150 -34 L 258 -18 C 282 -12 282 18 258 24 L 150 34 C 20 54 -160 50 -260 38 Z"
                fill="#E5B08B" stroke="#231F20" strokeWidth={5} strokeLinejoin="round"
              />
              <rect x={250} y={-16} width={120} height={34} rx={17} fill="#F3C29F" stroke="#231F20" strokeWidth={5} />
              <circle cx={372} cy={0} r={19} fill="#F3C29F" stroke="#231F20" strokeWidth={5} />
            </g>
            {/* tickle wiggle lines after contact */}
            {frame >= 228 && frame < 300 && [0, 1, 2].map((i) => (
              <path
                key={i}
                d={`M ${600 + i * 46} ${960 + i * 30} q 12 -18 24 0 q 12 18 24 0`}
                stroke="#FFD43B" strokeWidth={5} fill="none" strokeLinecap="round"
                opacity={0.8 * (0.5 + 0.5 * Math.sin(frame * 0.8 + i))}
              />
            ))}
          </g>
        )}

        {/* IMPACT FX */}
        <ImpactBurst x={652} y={1022} frame={frame} start={226} color="#FFD43B" stars={9} scale={1.15} />
        <ShockRing x={652} y={1022} frame={frame} start={228} color="#FF5A5F" maxR={150} />
        <PopText x={720} y={870} text="HAHA!" frame={frame} start={236} size={82} fill="#FFD43B" rotateDeg={-10} life={38} />
        {frame > 232 && frame < 300 && [0, 1, 2, 3].map((i) => {
          const ang = (frame - 232) * 0.09 + i * (Math.PI / 2);
          return (
            <polygon
              key={i}
              transform={`translate(${540 + Math.cos(ang) * 330}, ${760 + Math.sin(ang) * 130}) rotate(${frame * 2})`}
              points="0,-14 4,-4 14,0 4,4 0,14 -4,4 -14,0 -4,-4"
              fill="#FFD43B" stroke="#231F20" strokeWidth={2.5}
            />
          );
        })}
      </g>
    </svg>
  );
};
