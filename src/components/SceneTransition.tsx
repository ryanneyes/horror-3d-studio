import React from 'react';
import { smoothClamp } from '../utils/motionMath';

export interface SceneTransitionProps {
  localFrame: number;
  type: string;
  children: React.ReactNode;
}

export const SceneTransition: React.FC<SceneTransitionProps> = ({
  localFrame,
  type,
  children,
}) => {
  if (type === 'pop-zoom') {
    const s = smoothClamp(localFrame, 0, 10, 0.92, 1.0);
    const op = smoothClamp(localFrame, 0, 6, 0, 1);
    return (
      <g transform={`translate(540, 960) scale(${s}) translate(-540, -960)`} opacity={op}>
        {children}
      </g>
    );
  }
  if (type === 'slide-left' || type === 'whip-pan') {
    const dur = type === 'whip-pan' ? 8 : 12;
    const tx = smoothClamp(localFrame, 0, dur, 1080, 0);
    return <g transform={`translate(${tx}, 0)`}>{children}</g>;
  }
  const op = smoothClamp(localFrame, 0, 8, 0, 1);
  return <g opacity={op}>{children}</g>;
};
