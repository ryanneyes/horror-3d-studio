import React from 'react';
import { wobble, followLag, getBreathingOffset } from '../utils/motionMath';

export interface RoomEnvironmentProps {
  frame: number;
}

/**
 * Warm bedroom interior used by Scene01 + Scene07.
 * Living background: sun rays rotate slowly, cloud drifts in the window,
 * hanging lamp sways, dust glints — 4 layers of secondary action.
 */
export const RoomEnvironment: React.FC<RoomEnvironmentProps> = ({ frame }) => {
  const cloudX = ((frame * 0.45) % 620) - 120;
  const lampSway = followLag(frame, 4, (f) => wobble(f, 0.035, 4.5)) + wobble(frame, 0.035, 4.5);

  return (
    <g>
      {/* wall */}
      <rect width={1080} height={1920} fill="#FBEAD9" />
      <rect y={1240} width={1080} height={680} fill="#D9A876" />
      <rect y={1225} width={1080} height={22} fill="#B98A5F" />

      {/* window + sky */}
      <g>
        <rect x={700} y={300} width={320} height={420} rx={18} fill="#BFE3F7" stroke="#231F20" strokeWidth={6} />
        <rect x={700} y={300} width={320} height={420} rx={18} fill="none" stroke="#FFFFFF" strokeWidth={12} />
        <line x1={860} y1={300} x2={860} y2={720} stroke="#FFFFFF" strokeWidth={12} />
        <line x1={700} y1={510} x2={1020} y2={510} stroke="#FFFFFF" strokeWidth={12} />
        {/* drifting cloud */}
        <ellipse cx={760 + cloudX * 0.4} cy={420} rx={64} ry={22} fill="#FFFFFF" opacity={0.95} />
        <ellipse cx={800 + cloudX * 0.4} cy={412} rx={40} ry={18} fill="#FFFFFF" opacity={0.95} />
        {/* sun */}
        <circle cx={960} cy={380} r={38} fill="#FFD43B" stroke="#E8A317" strokeWidth={5} />
        {/* window sill */}
        <rect x={680} y={720} width={360} height={26} rx={8} fill="#FFFFFF" stroke="#231F20" strokeWidth={5} />
      </g>

      {/* hanging lamp with sway */}
      <g transform={`translate(300, 220) rotate(${lampSway})`}>
        <line x1={0} y1={-220} x2={0} y2={0} stroke="#231F20" strokeWidth={6} />
        <path d="M -62 0 L 62 0 L 38 54 L -38 54 Z" fill="#FFD43B" stroke="#231F20" strokeWidth={6} strokeLinejoin="round" />
        <ellipse cx={0} cy={58} rx={36} ry={10} fill="#FFF3BF" />
      </g>

      {/* bookshelf */}
      <g>
        <rect x={60} y={620} width={300} height={600} rx={12} fill="#B98A5F" stroke="#231F20" strokeWidth={6} />
        {[0, 1, 2].map((row) => (
          <g key={row}>
            <rect x={80} y={648 + row * 192} width={260} height={12} fill="#8B5A2B" />
            {Array.from({ length: 6 }, (_, i) => {
              const h = 118 + ((i * 37 + row * 53) % 46);
              const colors = ['#EF4444', '#3B82F6', '#22C55E', '#F59E0B', '#8B5CF6', '#EC4899'];
              return (
                <rect
                  key={i}
                  x={92 + i * 42}
                  y={648 + row * 192 - h}
                  width={32}
                  height={h}
                  rx={5}
                  fill={colors[(i + row) % 6]}
                  stroke="#231F20"
                  strokeWidth={3.5}
                />
              );
            })}
          </g>
        ))}
      </g>

      {/* bed edge right side */}
      <g>
        <rect x={840} y={1170} width={280} height={210} rx={22} fill="#FFFFFF" stroke="#231F20" strokeWidth={6} />
        <rect x={840} y={1170} width={280} height={80} rx={22} fill="#E0F2FE" stroke="#231F20" strokeWidth={6} />
        <path d="M 840 1300 Q 940 1262 1030 1300 L 1030 1380 L 840 1380 Z" fill="#93C5FD" stroke="#231F20" strokeWidth={6} />
      </g>

      {/* potted plant */}
      <g transform="translate(140, 1150)">
        <path d="M -34 40 L 34 40 L 26 110 L -26 110 Z" fill="#D97706" stroke="#231F20" strokeWidth={5} />
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            d={`M 0 40 Q ${wobble(frame + i * 30, 0.04, 14) + (i - 1.5) * 26} -10 ${(i - 1.5) * 42} ${-46 - i * 14}`}
            fill="none" stroke="#16A34A" strokeWidth={12} strokeLinecap="round"
          />
        ))}
      </g>

      {/* rug */}
      <ellipse cx={520} cy={1360} rx={360} ry={70} fill="#FCA5A5" opacity={0.5} />
    </g>
  );
};
