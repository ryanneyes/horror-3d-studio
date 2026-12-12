/**
 * SceneS10End — 2460..2520 (2 s)
 * ---------------------------------------------------------------------------
 * PURPOSE: end on an unbroken image. No text, no punchline — the last thing the
 * viewer sees must be the thing they cannot unsee.
 *
 * The camera pulls back from the ajar door. The gap narrows to a line. The line
 * goes out. The film ends on black, one frame after the light dies, so there is
 * no fade-to-black comfort.
 */
import React from 'react';
import { heartbeat, c01 } from '../motion/primitives';
import { Door, Dust, Floor, Skirting, Wall } from '../components/3d/kit';
import { palette } from '../theme/horrorTheme';

const T0 = 2460;

export const SceneS10End: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  const beat = heartbeat(t, 52);

  // the light in the gap dies across the scene, and the door closes on it
  const close = c01((t - 8) / 44);
  const slit = Math.max(0, (1 - c01((t - 34) / 24)) * (0.35 + beat * 0.4));

  return (
    <group>
      <Floor frame={f} length={26} count={16} />
      <Wall position={[-3.6, 3.2, -2]} size={[0.26, 7, 20]} dark />
      <Wall position={[3.6, 3.2, -2]} size={[0.26, 7, 20]} dark />
      <Wall position={[0, 3.4, -12.3]} size={[7.5, 7.6, 0.36]} plaster />
      <Wall position={[0, 3.4, 7.4]} size={[7.5, 7.6, 0.36]} plaster />

      <group position={[0, 0, -12.0]}>
        <Door position={[0, 0, 0]} open={0.1 * (1 - close)} glow={slit} width={1.5} height={3.1} />
      </group>

      {/* the last bulb dies as the door closes — that is the end of the film */}
      <pointLight position={[-1.5, 5.2, -5.6]} color={palette.ember} intensity={Math.max(0, 11 * (1 - close) - 1)} distance={9} decay={1.5} />
      <pointLight position={[0, 1.6, -11.3]} color={palette.blood} intensity={slit * 16} distance={7} decay={1.4} />
      <directionalLight position={[2, 5, 4]} color="#4C6488" intensity={1.2} />

      <Dust frame={f} count={90} area={[6, 3.6, 10]} center={[0, 1.6, -4]} speed={0.0018} size={0.01} opacity={0.22} />
    </group>
  );
};

export default SceneS10End;
