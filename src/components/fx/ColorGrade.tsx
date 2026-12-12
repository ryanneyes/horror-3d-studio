/**
 * ColorGrade.tsx — layer 4 of the 5-layer stack.
 *
 * PERFORMANCE NOTE: this used to apply `backdropFilter: contrast(...) saturate(...)`
 * across the whole 1080x1920 frame. In SwiftShader (CPU) that re-reads and
 * re-processes ~2 M pixels *per frame on top of the WebGL pass*, and it was a
 * major cost on the 2-core sandbox. The grade is now stacked translucent
 * overlays with blend modes: same look, near-zero cost, and byte-identical
 * output on every runner (which Coldframe chunk stitching depends on).
 */
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { grade, palette } from '../../theme/horrorTheme';

export const ColorGrade: React.FC<{ stingFrames?: number[] }> = ({ stingFrames = [1968, 1969, 1970] }) => {
  const frame = useCurrentFrame();
  const isSting = stingFrames.includes(frame);
  // slow exposure breathing, never a hard cut
  const breathe = 1 + Math.sin(frame * 0.012) * 0.02;
  // This used to compute ~0.34 and multiply palette.void over the ENTIRE frame,
  // on top of a renderer that was already 2 stops under. It is the layer that
  // made the film black. Contrast is now handled by the tone curve in WebGL, so
  // the CSS multiply is capped at a whisper (0.05) purely to seat the blacks.
  const blackLift = 0.05;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(6,8,14,0.16) 0%, rgba(10,12,18,0.0) 42%, rgba(4,5,9,0.24) 100%)',
      }}
    >
      {/* contrast: crush the blacks slightly */}
      <div style={{ position: 'absolute', inset: 0, background: palette.void, opacity: blackLift, mixBlendMode: 'multiply' }} />
      {/* exposure breathing */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: '#101623',
          opacity: Math.max(0, (breathe - 1) * 0.5 + 0.035),
          mixBlendMode: 'screen',
        }}
      />
      {/* desaturated cool wash in the shadows */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(20,26,38,0.30) 0%, rgba(14,18,28,0.06) 50%, rgba(8,10,16,0.34) 100%)',
          opacity: Math.max(0, (1.12 - grade.saturation) * 0.8),
          mixBlendMode: 'color',
        }}
      />
      {/* blood-red bloom at the sting */}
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
        // NOTE: the inset boxShadow this used to carry was a second full-frame
        // blur pass in software rendering; the gradient alone reaches 82% at the
        // corners.
        background: `radial-gradient(ellipse 94% 80% at 50% 46%, rgba(0,0,0,0) 52%, rgba(2,3,6,0.22) 80%, rgba(1,2,4,0.62) 100%)`,
      }}
    />
  );
};

export default ColorGrade;
