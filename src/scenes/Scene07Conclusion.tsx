import React from 'react';
import { ChibiCharacter } from '../components/ChibiCharacter';
import { ConversationBubble } from '../components/ConversationBubble';
import { RoomEnvironment } from '../components/RoomEnvironment';
import {
  SpeedLines, PopText, FloatingParticles,
} from '../components/MotionFX';
import {
  FONT_FAMILY, easeOutBack, easeOutQuint, smoothClamp, arcMove,
  wobble, followLag, easeOutQuad,
} from '../utils/motionMath';

export interface SceneProps {
  frame: number;
}

// Beat table (local, scene 0..347):
//  34-130  wave with wrist follow-through ("sekarang...geli")
//  211-229 dodge anticipation lean ("Nah,")
//  229-262 slide left + dust + streaks ("kalau mau")
//  262-316 guest hand arcs in ("coba yang lebih ekstrem")
//  320-347 "HAHA!" + closing star burst ("gimana?")
export const Scene07Conclusion: React.FC<SceneProps> = ({ frame }) => {
  const waveBase = Math.sin(frame * 0.11) * 16;
  const waveLag = followLag(frame, 3, (f) => Math.sin(f * 0.11) * 16);
  const waveDeg = frame < 211 ? 150 + waveBase : 28;

  const anticLean = smoothClamp(frame, 211, 229, 0, 7);
  const slideT = smoothClamp(frame, 229, 262, 0, 1);
  const slideX = -easeOutQuint(slideT) * 150;
  const slideStretch = frame >= 229 && frame < 276 ? { sx: 1.06, sy: 0.96 } : { sx: 1, sy: 1 };

  const handT = smoothClamp(frame, 262, 316, 0, 1);
  const handPos = arcMove(1180, 1150, 430, 1050, easeOutQuad(handT), 130);

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <RoomEnvironment frame={frame} />
      <g opacity={0.12} transform={`rotate(${wobble(frame, 0.008, 3)}, 830, 420)`}>
        <polygon points="830,420 200,900 380,1120" fill="#FDBA74" />
        <polygon points="830,420 420,1080 620,1180" fill="#FDBA74" opacity={0.8} />
      </g>

      <ChibiCharacter
        frame={frame}
        x={470 + slideX}
        y={1250}
        scale={1.32}
        expression={frame > 320 ? 'laugh_open' : frame >= 229 && frame < 282 ? 'shock_o' : 'smile'}
        leftShoulderDeg={frame >= 229 ? 20 : 12}
        leftElbowDeg={frame >= 229 ? -22 : -10}
        rightShoulderDeg={waveDeg}
        rightElbowDeg={waveDeg > 100 ? -24 + waveLag * 0.8 : 12}
        bodyTiltDeg={frame < 229 ? anticLean : frame < 282 ? -5 : 0}
        squashX={slideStretch.sx}
        squashY={slideStretch.sy}
        eyeLookX={frame >= 250 ? 0.8 : 0}
        sweat={frame >= 211 && frame < 290}
      />

      {frame >= 229 && frame < 300 && (
        <g>
          <SpeedLines x={560} y={1180} angleDeg={0} frame={frame} start={229} length={170} count={4} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={520 + i * 60 + (frame - 229) * 1.2} cy={1320 + i * 12} r={16 + (frame - 229) * 0.6} fill="#FFFFFF" opacity={0.5 - (frame - 229) * 0.006} />
          ))}
        </g>
      )}

      {frame >= 262 && (
        <g>
          {[1, 2].map((k) => {
            const gT = smoothClamp(frame - k * 4, 262, 316, 0, 1);
            const gp = arcMove(1180, 1150, 430, 1050, easeOutQuad(gT), 130);
            return (
              <g key={k} transform={`translate(${gp.x}, ${gp.y}) rotate(-30)`} opacity={0.14 * (3 - k)}>
                <ellipse rx={230} ry={58} fill="#E5B08B" />
              </g>
            );
          })}
          <g transform={`translate(${handPos.x}, ${handPos.y}) rotate(-30)`}>
            <path
              d="M -240 -48 C -130 -60 40 -56 140 -32 L 238 -16 C 260 -10 260 18 238 24 L 140 32 C 20 50 -150 46 -240 36 Z"
              fill="#E5B08B" stroke="#231F20" strokeWidth={5} strokeLinejoin="round"
            />
            <rect x={230} y={-15} width={110} height={32} rx={16} fill="#F3C29F" stroke="#231F20" strokeWidth={5} />
            <circle cx={344} cy={0} r={18} fill="#F3C29F" stroke="#231F20" strokeWidth={5} />
          </g>
        </g>
      )}

      <PopText x={620} y={900} text="HAHA!" frame={frame} start={320} size={72} fill="#FFD43B" rotateDeg={-9} life={30} />
      {frame > 322 && [0, 1, 2, 3, 4].map((i) => {
        const t = (frame - 322 - i * 3) / 18;
        if (t <= 0 || t >= 1) return null;
        const ang = (i * 72 + frame) * (Math.PI / 180);
        return (
          <polygon
            key={i}
            transform={`translate(${540 + Math.cos(ang) * (120 + t * 320)}, ${860 + Math.sin(ang) * (80 + t * 190)}) rotate(${frame * 3})`}
            points="0,-16 5,-5 16,0 5,5 0,16 -5,5 -16,0 -5,-5"
            fill="#FFD43B" stroke="#231F20" strokeWidth={2.5}
            opacity={1 - t}
          />
        );
      })}

      <FloatingParticles frame={frame} count={9} seed={19} y0={350} y1={1280} color="#FDE68A" opacity={0.4} />

      <ConversationBubble
        x={125} y={415} width={560} height={175}
        appearFrame={22} exitFrame={347}
        tailX={680} tailY={530}
        animation="pop"
      >
        <text x={38} y={56} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
          Nah, kalau mau coba yang lebih
        </text>
        <text x={38} y={110} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
          ekstrem, gimana?
        </text>
      </ConversationBubble>
    </svg>
  );
};
