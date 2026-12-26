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

/* `f` is the LOCAL frame inside the scene (HorrorStage3D passes `frame - scene.from`).
 * This used to be `f - 2460`, i.e. the absolute frame number of the scene in an
 * older 2520-frame cut, subtracted from a local frame — so `t` ran from -2460 and
 * every animation curve in the scene was pinned at its final value from frame
 * one: the door was already shut, the light already dead. Scenes receive local
 * frames; this one now trusts that. */
export const SceneS10End: React.FC<{ f: number }> = ({ f }) => {
  const t = f;
  const beat = heartbeat(t, 52);

  // the light in the gap dies across the scene, and the door closes on it
  const close = c01((t - 8) / 44);
  const slit = Math.max(0, (1 - c01((t - 34) / 24)) * (0.35 + beat * 0.4));

  return (
    <group>
      <Floor frame={f} length={26} count={16} />
      <Wall position={[-4.2, 3.2, -2]} size={[0.26, 7, 20]} dark />
      <Wall position={[4.2, 3.2, -2]} size={[0.26, 7, 20]} dark />
      <Wall position={[0, 3.4, -12.3]} size={[8.7, 7.6, 0.36]} plaster />
      <Wall position={[0, 3.4, 7.4]} size={[8.7, 7.6, 0.36]} plaster />

      {/* the same dead doors as S09 — the turn showed them, the last shot must
          still be the same corridor or the two scenes do not belong together */}
      {[-8.4, -5.6, -2.8, 0.0, 2.8, 5.6].map((z, i) => (
        <React.Fragment key={`d${i}`}>
          <Door position={[-3.99, 0, z]} rotationY={Math.PI / 2} open={0} glow={0.02} width={0.95} height={2.15} />
          <Door position={[3.99, 0, z]} rotationY={-Math.PI / 2} open={0} glow={0.02} width={0.95} height={2.15} />
        </React.Fragment>
      ))}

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
