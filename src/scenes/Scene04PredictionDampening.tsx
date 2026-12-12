import React from 'react';
import { BrainControlRoom } from '../components/BrainControlRoom';
import { ConversationBubble } from '../components/ConversationBubble';
import {
  FloatingParticles, ShockRing, ImpactBurst,
} from '../components/MotionFX';
import {
  FONT_FAMILY, easeOutBack, easeOutElastic, smoothClamp,
  wobble,
} from '../utils/motionMath';

export interface SceneProps {
  frame: number;
}

// Beat table (local, scene 0..408):
//  86      spoiler card pops ("ditebak")
//  224-242 lever anticipation shake ("sinyal")
//  242-262 lever pulled w/ overshoot ("kejutnya"), shock ring 250
//  282-360 wave interference: yellow damped vs blue anti-wave ("diredam...gerbang peredam")
//  290-370 sensor meter drops 100%→0%
const camZoom = (frame: number) => {
  const base = smoothClamp(frame, 0, 408, 1.0, 1.035);
  const punch = frame >= 246 && frame < 310
    ? 1 + 0.05 * Math.exp(-(frame - 246) / 14) * Math.cos((frame - 246) * 0.5)
    : 1;
  return base * punch;
};

export const Scene04PredictionDampening: React.FC<SceneProps> = ({ frame }) => {
  const leverAntic = frame >= 224 && frame < 242 ? wobble(frame, 1.1, 2.6) : 0;
  const leverPull = smoothClamp(frame, 242, 262, 0, 1);
  const leverOvershoot = frame >= 242 ? easeOutBack(Math.min(1, (frame - 242) / 20), 1.9) : 0;
  const lever = frame < 242 ? 0 : leverOvershoot;

  const dampT = smoothClamp(frame, 282, 380, 0, 1);
  const yellowAmp = 1 - easeOutElastic(dampT) * 0.94;
  const antiAmp = easeOutElastic(dampT);
  const sumAmp = Math.max(0.04, yellowAmp * 0.9 + (1 - antiAmp) * 0.25);

  const meter = smoothClamp(frame, 290, 380, 1, 0);
  const meterPct = Math.round(meter * 100);

  const shake = frame >= 246 && frame < 300
    ? { dx: Math.sin(frame * 2.2) * 4.5, dy: Math.cos(frame * 2.7) * 3.2 }
    : { dx: 0, dy: 0 };

  const handY = 640 + leverPull * 120;

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <g transform={`translate(540, 960) scale(${camZoom(frame)}) translate(-540, -960) translate(${shake.dx}, ${shake.dy})`}>
        <BrainControlRoom
          frame={frame}
          x={540}
          y={1180}
          scale={1.38}
          leverProgress={Math.max(0, Math.min(1, lever))}
          lookX={0.6}
          showRadarHeadset={false}
          waveCancelled={frame >= 262}
          panicked={false}
          predictionText="SPESIAL"
        />

        <FloatingParticles frame={frame} count={8} seed={11} y0={350} y1={1300} color="#BAE6FD" opacity={0.3} />

        {frame >= 224 && frame < 244 && (
          <g opacity={0.8}>
            {[0, 1, 2].map((i) => (
              <line
                key={i}
                x1={318 + i * 22} y1={600 - i * 8}
                x2={306 + i * 22} y2={576 - i * 8}
                stroke="#FFD43B" strokeWidth={5} strokeLinecap="round"
              />
            ))}
          </g>
        )}
        <ShockRing x={378} y={700} frame={frame} start={244} color="#FFD43B" maxR={110} />
        <ImpactBurst x={378} y={700} frame={frame} start={244} color="#FDE68A" stars={6} scale={0.8} />

        {frame >= 232 && frame < 300 && (
          <g transform={`translate(${378 + leverAntic * 2}, ${handY})`}>
            <ellipse cx={0} cy={0} rx={42} ry={34} fill="#E5B08B" stroke="#231F20" strokeWidth={5} />
          </g>
        )}

        {/* Wave interference HUD */}
        <g transform="translate(540, 445)">
          <rect x={-455} y={-120} width={910} height={238} rx={18} fill="rgba(15,23,42,0.88)" stroke="#FFD43B" strokeWidth={4} />
          <text x={0} y={-78} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={30} fill="#FFD43B">
            SINYAL + ANTI-SINYAL = 0
          </text>
          <path
            d={(() => {
              let d = 'M -380 -28';
              for (let x = -380; x <= 380; x += 8) {
                d += ` L ${x} ${-28 + Math.sin(x * 0.02 + frame * 0.12) * 34 * yellowAmp}`;
              }
              return d;
            })()}
            fill="none" stroke="#FFD43B" strokeWidth={6}
          />
          <path
            d={(() => {
              let d = 'M -380 28';
              for (let x = -380; x <= 380; x += 8) {
                d += ` L ${x} ${28 - Math.sin(x * 0.02 + frame * 0.12) * 34 * antiAmp}`;
              }
              return d;
            })()}
            fill="none" stroke="#60A5FA" strokeWidth={6}
          />
          <path
            d={(() => {
              let d = 'M -380 88';
              for (let x = -380; x <= 380; x += 8) {
                d += ` L ${x} ${88 + Math.sin(x * 0.02 + frame * 0.12) * 34 * (sumAmp - 0.75)}`;
              }
              return d;
            })()}
            fill="none" stroke="#4ADE80" strokeWidth={7}
          />
          <text x={-380} y={-44} fontFamily={FONT_FAMILY} fontWeight={800} fontSize={22} fill="#FFD43B">PREDIKSI</text>
          <text x={-380} y={12} fontFamily={FONT_FAMILY} fontWeight={800} fontSize={22} fill="#60A5FA">ANTI-SINYAL</text>
          <text x={-380} y={112} fontFamily={FONT_FAMILY} fontWeight={800} fontSize={22} fill="#4ADE80">HASIL: DIREDAM</text>
        </g>

        {/* Sensor meter */}
        <g transform="translate(862, 750)">
          <rect x={-46} y={-160} width={92} height={320} rx={16} fill="#0F172A" stroke="#231F20" strokeWidth={5} />
          <rect
            x={-30} y={-160 + 296 * (1 - meter)} width={60} height={296 * meter} rx={10}
            fill={meter > 0.55 ? '#4ADE80' : meter > 0.25 ? '#FFD43B' : '#FF5A5F'}
          />
          <text x={0} y={200} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={36} fill="#231F20">
            {meterPct}%
          </text>
          <text x={0} y={-182} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={24} fill="#334155">
            SENSOR
          </text>
        </g>

        {/* Spoiler card — pops on "ditebak" */}
        {(() => {
          const t = frame - 86;
          if (t < 0 || t > 300) return null;
          const pop = easeOutBack(Math.min(1, t / 10), 2.0);
          return (
            <g transform={`translate(208, 740) rotate(${-5 + wobble(frame, 0.015, 2.5)}) scale(${pop})`} opacity={t > 268 ? (300 - t) / 32 : 1}>
              <rect x={-150} y={-115} width={300} height={230} rx={14} fill="#FFD43B" stroke="#231F20" strokeWidth={5} />
              <text x={0} y={-52} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={30} fill="#231F20">SPOILER:</text>
              <text x={0} y={2} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={38} fill="#231F20">Diredam</text>
              <text x={0} y={52} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={38} fill="#231F20">Duluan!</text>
              <rect x={-110} y={72} width={220} height={30} rx={15} fill="#EF4444" />
              <text x={0} y={95} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={22} fill="#FFFFFF">GAK SERU DEH</text>
            </g>
          );
        })()}

        <ConversationBubble
          x={145} y={400} width={560} height={175}
          appearFrame={22} exitFrame={408}
          tailX={700} tailY={510}
          animation="pop"
        >
          <text x={38} y={56} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
            Kalau semua gerakan udah bisa
          </text>
          <text x={38} y={110} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
            ditebak duluan... sinyal kejutnya
          </text>
          <text x={38} y={160} fontFamily={FONT_FAMILY} fontSize={31} fontWeight={800} fill="#334155">
            bakal diredam otak lewat gerbang
          </text>
        </ConversationBubble>
      </g>
    </svg>
  );
};
