import React from 'react';
import { BrainControlRoom } from '../components/BrainControlRoom';
import { ConversationBubble } from '../components/ConversationBubble';
import {
  FloatingParticles,
} from '../components/MotionFX';
import {
  FONT_FAMILY, easeOutBack, smoothClamp, wobble, arcMove,
} from '../utils/motionMath';

export interface SceneProps {
  frame: number;
}

// Beat table (local, scene 0..321):
//  0-26    room entrance with overshoot
//  26-78   grid self-draw
//  82-162  info particles stream into console ("nggak cuma nerima info doang...")
//  169-314 prediction stage, "RAMALAN GAK" stamp at 206 ("ramalan")
export const Scene02BrainControlRoom: React.FC<SceneProps> = ({ frame }) => {
  const entrance = easeOutBack(Math.min(1, frame / 26), 1.35);
  const roomScale = 0.35 + entrance * 1.03;
  const push = smoothClamp(frame, 30, 321, 1.0, 1.045);
  const zoom = roomScale * push;

  const lookTarget = Math.sin(frame * 0.018) * 0.85;
  const lookX = frame < 20 ? 0 : lookTarget;

  const bubbles = [100, 130, 160];

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <g transform={`translate(540, 960) scale(${zoom}) translate(-540, -960)`}>
        <BrainControlRoom
          frame={frame}
          x={540}
          y={1180}
          scale={1.38}
          leverProgress={0}
          lookX={lookX}
          showRadarHeadset={false}
          waveCancelled={false}
          panicked={false}
          predictionText=""
        />

        <FloatingParticles frame={frame} count={7} seed={5} y0={350} y1={1300} color="#7DD3FC" opacity={0.3} />

        {/* info particles arcing into the console ("nerima info") */}
        {[0, 1, 2, 3, 4].map((i) => {
          const cycle = ((frame - 82 + i * 17) % 68) / 68;
          if (frame < 82 || frame > 172 || cycle <= 0) return null;
          const p = arcMove(160 + i * 90, 1290, 540, 1150, cycle, 200);
          return (
            <circle
              key={i}
              cx={p.x} cy={p.y} r={9}
              fill="#7DD3FC" stroke="#231F20" strokeWidth={2.5}
              opacity={Math.sin(Math.PI * cycle)}
            />
          );
        })}

        {/* Thought "?" bubbles pop staggered */}
        {bubbles.map((start, i) => {
          const t = frame - start;
          if (t < 0 || t > 55) return null;
          const pop = easeOutBack(Math.min(1, t / 8));
          const y = 760 - i * 110 - Math.min(36, t * 0.7);
          return (
            <g key={i} transform={`translate(${840 + i * 26}, ${y}) scale(${pop})`} opacity={t > 42 ? (55 - t) / 13 : 1}>
              <circle r={44} fill="#FFFFFF" stroke="#231F20" strokeWidth={5} />
              <text textAnchor="middle" y={17} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={54} fill="#334155">?</text>
            </g>
          );
        })}

        <ConversationBubble
          x={130} y={415} width={520} height={185}
          appearFrame={22} exitFrame={321}
          tailX={640} tailY={520}
          animation="pop"
        >
          <text x={38} y={58} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
            Nggak cuma nerima info doang.
          </text>
          <text x={38} y={112} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
            Otakmu juga bikin ramalan
          </text>
          <text x={38} y={162} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
            soal gerak tubuhmu sendiri...
          </text>
        </ConversationBubble>

        {/* "RAMALAN GAK" stamp snaps in on the word "ramalan" */}
        {(() => {
          const t = frame - 206;
          if (t < 0) return null;
          const pop = easeOutBack(Math.min(1, t / 10), 2.0);
          return (
            <g transform={`translate(715, 648) rotate(${wobble(frame, 0.02, 4) - 6}) scale(${pop})`}>
              <rect x={-175} y={-42} width={350} height={84} rx={16} fill="#FFD43B" stroke="#231F20" strokeWidth={5} />
              <text textAnchor="middle" y={16} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={44} fill="#231F20">
                RAMALAN GAK
              </text>
            </g>
          );
        })()}
      </g>
    </svg>
  );
};
