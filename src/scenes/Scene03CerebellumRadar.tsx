import React from 'react';
import { BrainControlRoom } from '../components/BrainControlRoom';
import { ConversationBubble } from '../components/ConversationBubble';
import {
  FloatingParticles, TargetLock, PulseRings,
} from '../components/MotionFX';
import {
  FONT_FAMILY, easeInOutCubic, smoothClamp,
} from '../utils/motionMath';

export interface SceneProps {
  frame: number;
}

// Beat table (local, scene 0..382):
//  30+    radar sweep + pulses live
//  134-198 path self-draws ("dia ngirim surat tembusan")
//  134-256 particle 1, 228-305 particle 2 (trailing dots)
//  228-266 "0.2s" counter climbs ("besar..."), blinks after
//  309+   target lock on TANGANMU card ("'Bro,")
const PATH_D = 'M 320 760 Q 520 590 780 720';

const pathPoint = (t: number) => {
  const p0 = { x: 320, y: 760 };
  const p1 = { x: 520, y: 560 };
  const p2 = { x: 780, y: 720 };
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
};

export const Scene03CerebellumRadar: React.FC<SceneProps> = ({ frame }) => {
  const zoom = smoothClamp(frame, 0, 382, 1.0, 1.06);

  const travelers = [
    { start: 134, end: 256 },
    { start: 228, end: 305 },
  ];

  const counterT = smoothClamp(frame, 228, 266, 0, 0.2);
  const counterBlink = frame > 266 && Math.floor(frame / 14) % 2 === 0;

  const activeT = frame >= 134 && frame < 310
    ? ((frame - 134) % 122) / 122
    : 0.5;
  const tracked = pathPoint(Math.min(1, activeT));
  const lookX = frame >= 134 ? (tracked.x - 570) / 260 : Math.sin(frame * 0.02) * 0.5;

  const draw = smoothClamp(frame, 134, 198, 1, 0);

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <g transform={`translate(540, 960) scale(${zoom}) translate(-540, -960)`}>
        <BrainControlRoom
          frame={frame}
          x={540}
          y={1180}
          scale={1.38}
          leverProgress={0}
          lookX={Math.max(-1, Math.min(1, lookX))}
          showRadarHeadset
          waveCancelled={false}
          panicked={false}
          predictionText=""
        />

        <FloatingParticles frame={frame} count={7} seed={7} y0={350} y1={1300} color="#7DD3FC" opacity={0.28} />

        <path
          d={PATH_D}
          fill="none"
          stroke="#EAB308"
          strokeWidth={7}
          strokeDasharray="16 12"
          strokeLinecap="round"
          opacity={0.92}
          pathLength={1}
          strokeDashoffset={draw}
        />

        {travelers.map((tr, ti) => {
          const t = (frame - tr.start) / (tr.end - tr.start);
          if (t <= 0 || t >= 1) return null;
          const eased = easeInOutCubic(t);
          return (
            <g key={ti}>
              {[0, 1, 2, 3, 4, 5].map((k) => {
                const tt = Math.max(0, eased - k * 0.045);
                const p = pathPoint(tt);
                return (
                  <circle
                    key={k}
                    cx={p.x} cy={p.y}
                    r={k === 0 ? 16 : 10 - k}
                    fill={k === 0 ? '#FFD43B' : '#FDE68A'}
                    stroke="#231F20"
                    strokeWidth={k === 0 ? 3.5 : 0}
                    opacity={k === 0 ? 1 : 0.8 - k * 0.13}
                  />
                );
              })}
            </g>
          );
        })}

        {/* Live "0.2s" counter */}
        <g transform="translate(430, 870)" opacity={frame > 190 ? 1 : 0}>
          <rect x={-70} y={-36} width={150} height={64} rx={12} fill="#0F172A" stroke="#FFD43B" strokeWidth={4} />
          <text
            x={5} y={10} textAnchor="middle"
            fontFamily={FONT_FAMILY} fontWeight={900} fontSize={38}
            fill={counterBlink ? '#FFD43B' : '#FDE68A'}
          >
            {counterT.toFixed(1)}s
          </text>
          <text x={5} y={-48} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={800} fontSize={22} fill="#334155">
            DELAY PREDIKSI
          </text>
        </g>

        <ConversationBubble
          x={665} y={862} width={305} height={175}
          appearFrame={20} exitFrame={382}
          tailX={665} tailY={948}
          animation="slide"
        >
          <text x={26} y={52} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={34} fill="#1E40AF">
            TANGANMU
          </text>
          <text x={26} y={104} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={32} fill="#1E40AF">
            GERAK →
          </text>
          <text x={26} y={150} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={32} fill="#1E40AF">
            0.2s
          </text>
        </ConversationBubble>
        <TargetLock x={817} y={948} size={190} frame={frame} start={309} color="#FFD43B" />
        {frame > 315 && <PulseRings x={817} y={948} frame={frame} color="#FFD43B" count={2} />}

        {/* LIVE sensor */}
        <g transform="translate(250, 1310)" opacity={frame > 120 ? 1 : 0}>
          <rect x={-90} y={-44} width={190} height={82} rx={16} fill="#FFFFFF" stroke="#231F20" strokeWidth={4} />
          <circle cx={-52} cy={-2} r={10} fill="#EF4444" opacity={0.6 + 0.4 * Math.sin(frame * 0.35)} />
          <text x={-28} y={10} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={34} fill="#231F20">
            LIVE
          </text>
          <rect x={48} y={-18} width={18} height={32} rx={9} fill="#231F20" />
          <path d="M 40 -2 Q 57 18 74 -2" fill="none" stroke="#231F20" strokeWidth={5} strokeLinecap="round" />
        </g>

        <ConversationBubble
          x={115} y={850} width={305} height={135}
          appearFrame={20} exitFrame={382}
          tailX={270} tailY={920}
          animation="slide"
        >
          <text x={26} y={52} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={33} fill="#1E40AF">
            OTAK KECIL
          </text>
          <text x={26} y={108} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={33} fill="#1E40AF">
            CEREBELLUM
          </text>
        </ConversationBubble>

        <ConversationBubble
          x={200} y={395} width={540} height={175}
          appearFrame={20} exitFrame={382}
          tailX={720} tailY={510}
          animation="pop"
        >
          <text x={38} y={56} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
            Jadi otak kecil alias otak
          </text>
          <text x={38} y={110} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
            belakangmu... dia ngirim
          </text>
          <text x={38} y={160} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
            surat tembusan ke otak besar...
          </text>
        </ConversationBubble>
      </g>
    </svg>
  );
};
