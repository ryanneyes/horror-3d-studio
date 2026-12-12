import React from 'react';
import { FONT_FAMILY, easeOutBack, easeOutQuad, smoothClamp, wobble } from '../utils/motionMath';

/** Motion streaks along a direction (principle #10 exaggeration / readability). */
export const SpeedLines: React.FC<{
  x: number; y: number; angleDeg: number; frame: number;
  start: number; length?: number; count?: number; color?: string;
}> = ({ x, y, angleDeg, frame, start, length = 160, count = 5, color = '#FFFFFF' }) => {
  const life = frame - start;
  if (life < 0 || life > 16) return null;
  const fade = 1 - life / 16;
  return (
    <g transform={`translate(${x}, ${y}) rotate(${angleDeg})`} opacity={fade * 0.85}>
      {Array.from({ length: count }, (_, i) => {
        const off = (i - (count - 1) / 2) * 26;
        const l = length * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.1)));
        return (
          <line
            key={i}
            x1={30 + life * 12}
            y1={off}
            x2={30 + life * 12 + l}
            y2={off}
            stroke={color}
            strokeWidth={5}
            strokeLinecap="round"
            opacity={0.9 - i * 0.08}
          />
        );
      })}
    </g>
  );
};

/** Comic impact burst: staggered stars + expanding ring. */
export const ImpactBurst: React.FC<{
  x: number; y: number; frame: number; start: number;
  color?: string; stars?: number; scale?: number;
}> = ({ x, y, frame, start, color = '#FFD43B', stars = 8, scale = 1 }) => {
  const life = frame - start;
  if (life < 0 || life > 26) return null;
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* expanding shock ring */}
      {(() => {
        const t = Math.min(1, life / 14);
        const r = 20 + easeOutQuad(t) * 130;
        return <circle cx={0} cy={0} r={r} fill="none" stroke="#FFFFFF" strokeWidth={7 * (1 - t)} opacity={0.85 * (1 - t)} />;
      })()}
      {/* staggered stars flying outward */}
      {Array.from({ length: stars }, (_, i) => {
        const delay = i * 1.6;
        const t = (life - delay) / 18;
        if (t <= 0 || t >= 1) return null;
        const ang = (i * (360 / stars) + 12) * (Math.PI / 180);
        const dist = 40 + easeOutQuad(t) * 190;
        const size = (13 - t * 6) ;
        return (
          <g key={i} transform={`translate(${Math.cos(ang) * dist}, ${Math.sin(ang) * dist}) rotate(${t * 120})`} opacity={1 - t}>
            <polygon
              points={`0,${-size} ${size * 0.32},${-size * 0.32} ${size},0 ${size * 0.32},${size * 0.32} 0,${size} ${-size * 0.32},${size * 0.32} ${-size},0 ${-size * 0.32},${-size * 0.32}`}
              fill={color}
              stroke="#231F20"
              strokeWidth={2.5}
            />
          </g>
        );
      })}
    </g>
  );
};

/** Comic pop text ("HAHA!", "GELI!", "!!") with squash-overshoot entrance. */
export const PopText: React.FC<{
  x: number; y: number; text: string; frame: number; start: number;
  size?: number; fill?: string; rotateDeg?: number; life?: number;
}> = ({ x, y, text, frame, start, size = 64, fill = '#FFD43B', rotateDeg = -8, life = 45 }) => {
  const t = frame - start;
  if (t < 0 || t > life) return null;
  const pop = easeOutBack(Math.min(1, t / 9));
  const fade = t > life - 12 ? (life - t) / 12 : 1;
  const drift = -t * 1.1;
  return (
    <g transform={`translate(${x}, ${y + drift}) rotate(${rotateDeg}) scale(${pop})`} opacity={fade}>
      <text
        x={0} y={0} textAnchor="middle"
        fontFamily={FONT_FAMILY} fontWeight={900} fontSize={size}
        fill={fill} stroke="#231F20" strokeWidth={9} strokeLinejoin="round"
        style={{ paintOrder: 'stroke fill' }}
      >
        {text}
      </text>
    </g>
  );
};

/** Expanding shock ring (one clean circle). */
export const ShockRing: React.FC<{
  x: number; y: number; frame: number; start: number;
  color?: string; maxR?: number;
}> = ({ x, y, frame, start, color = '#FF5A5F', maxR = 120 }) => {
  const t = (frame - start) / 18;
  if (t <= 0 || t >= 1) return null;
  const r = 15 + easeOutQuad(t) * maxR;
  return <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={8 * (1 - t)} opacity={0.9 * (1 - t)} />;
};

/** Ambient floating dust/pollen particles (secondary action layer). */
export const FloatingParticles: React.FC<{
  frame: number; count?: number; seed?: number;
  x0?: number; x1?: number; y0?: number; y1?: number;
  color?: string; opacity?: number;
}> = ({ frame, count = 9, seed = 1, x0 = 90, x1 = 990, y0 = 320, y1 = 1280, color = '#FFFFFF', opacity = 0.5 }) => {
  return (
    <g opacity={opacity}>
      {Array.from({ length: count }, (_, i) => {
        const s = seed * 13.7 + i * 7.31;
        const bx = x0 + ((s * 97.3) % (x1 - x0));
        const by = y0 + ((s * 51.7) % (y1 - y0));
        const speed = 0.25 + ((s * 17.9) % 10) / 28;
        const y = ((by - frame * speed - y0) % (y1 - y0) + (y1 - y0)) % (y1 - y0) + y0;
        const x = bx + wobble(frame + s, 0.045, 16);
        const r = 3 + ((s * 3.1) % 5);
        return <circle key={i} cx={x} cy={y} r={r} fill={color} />;
      })}
    </g>
  );
};

/** Pulsing alert rings around a point (danger indicator). */
export const PulseRings: React.FC<{
  x: number; y: number; frame: number; color?: string; count?: number;
}> = ({ x, y, frame, color = '#FF5A5F', count = 2 }) => {
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const t = ((frame * 0.033 + i / count) % 1);
        const r = 30 + easeOutQuad(t) * 70;
        return <circle key={i} cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={5} opacity={0.8 * (1 - t)} />;
      })}
    </g>
  );
};

/** Self-drawing dashed leader line with target lock brackets. */
export const TargetLock: React.FC<{
  x: number; y: number; size: number; frame: number; start: number; color?: string;
}> = ({ x, y, size, frame, start, color = '#FFD43B' }) => {
  const t = smoothClamp(frame, start, start + 10, 0, 1);
  if (t <= 0) return null;
  const s = size * (0.6 + 0.4 * easeOutBack(t));
  const arm = s * 0.38;
  const corner = (sx: number, sy: number) => (
    <path
      d={`M ${sx * (s - arm)} ${sy * s} L ${sx * s} ${sy * s} L ${sx * s} ${sy * (s - arm)}`}
      fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round"
    />
  );
  return (
    <g transform={`translate(${x}, ${y})`} opacity={t}>
      {corner(-1, -1)}{corner(1, -1)}{corner(-1, 1)}{corner(1, 1)}
    </g>
  );
};
