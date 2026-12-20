import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';

export const TargetRing: React.FC<{double?: boolean; x?: number; y?: number; radius?: number}> = ({double = false, x = 540, y = 980, radius = 130}) => {
  const frame = useCurrentFrame();
  const phaseA = (frame % 84) / 84;
  const phaseB = ((frame + 42) % 84) / 84;
  const scaleA = interpolate(phaseA, [0, 1], [0.82, 1.38]);
  const opacityA = interpolate(phaseA, [0, 0.18, 1], [0, 0.9, 0]);
  const scaleB = interpolate(phaseB, [0, 1], [0.82, 1.48]);
  const opacityB = interpolate(phaseB, [0, 0.18, 1], [0, 0.58, 0]);
  return <AbsoluteFill style={{pointerEvents: 'none'}}><svg width="100%" height="100%" viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
    <circle cx={x} cy={y} r={radius * scaleA} fill="none" stroke="#FACC15" strokeWidth="5" opacity={opacityA} />
    {double ? <circle cx={x} cy={y} r={radius * scaleB} fill="none" stroke="#FDE047" strokeWidth="3" opacity={opacityB} /> : null}
  </svg></AbsoluteFill>;
};
