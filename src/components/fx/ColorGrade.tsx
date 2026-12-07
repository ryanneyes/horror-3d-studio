/**
 * ColorGrade.tsx — layer 4 of the 5-layer stack.
 * Contrast/saturation pull, a cold shadow wash and a blood-red bloom at the
 * sting frames. All CSS, all driven by frame.
 */
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { grade, palette } from '../../theme/horrorTheme';

export const ColorGrade: React.FC<{ stingFrames?: number[] }> = ({ stingFrames = [1968, 1969, 1970] }) => {
  const frame = useCurrentFrame();
  const isSting = stingFrames.includes(frame);
  // slow exposure breathing, never a hard cut
  const breathe = 1 + Math.sin(frame * 0.012) * 0.02;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(6,8,14,0.26) 0%, rgba(10,12,18,0.0) 42%, rgba(4,5,9,0.38) 100%)',
        backdropFilter: `contrast(${grade.contrast}) saturate(${grade.saturation}) brightness(${(grade.brightness * breathe).toFixed(3)})`,
        WebkitBackdropFilter: `contrast(${grade.contrast}) saturate(${grade.saturation}) brightness(${(grade.brightness * breathe).toFixed(3)})`,
        mixBlendMode: 'normal',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: isSting
            ? 'radial-gradient(circle at 50% 46%, rgba(255,240,240,0.20) 0%, rgba(220,38,38,0.16) 38%, rgba(0,0,0,0) 68%)'
            : 'radial-gradient(circle at 50% 44%, rgba(143,166,196,0.045) 0%, rgba(0,0,0,0) 62%)',
          mixBlendMode: 'screen',
        }}
      />
    </div>
  );
};

export const Vignette: React.FC = () => {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: `radial-gradient(ellipse 86% 72% at 50% 46%, rgba(0,0,0,0) 42%, rgba(2,3,6,0.38) 76%, rgba(1,2,4,0.82) 100%)`,
        boxShadow: `inset 0 0 200px 40px ${palette.void}`,
      }}
    />
  );
};

export default ColorGrade;
