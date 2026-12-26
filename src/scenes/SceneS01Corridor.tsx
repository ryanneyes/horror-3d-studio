/**
 * SceneS01Corridor — 0..150 (5 s)
 * ---------------------------------------------------------------------------
 * PURPOSE: sell the video in half a second, then start the story with no seam.
 *
 * What the audience must feel: this corridor is longer than it should be, and
 * one door at the end is breathing.
 *
 * MOTION BUDGET
 *   primary   : camera creep (owned by CameraRig)
 *   secondary : bulb pendulum + cord follow-through, dust rising
 *   tertiary  : door slit heartbeat, floorboard sheen
 *
 * The old hook was a static corridor with a flickering bulb. Everything that
 * moves here moves for a reason: the bulb swings because it hangs, the dust
 * rises because the air is warm, the slit pulses because something is behind it
 * breathing.
 */
import React from 'react';
import { palette } from '../theme/horrorTheme';
import { heartbeat } from '../motion/primitives';
import { Bulb, Door, Dust, Floor, Skirting, Wall, flickerAt } from '../components/3d/kit';

export const SceneS01Corridor: React.FC<{ f: number }> = ({ f }) => {
  // the sixth door's slit breathes on a heartbeat curve, not a sine
  const pulse = heartbeat(f, 64);
  const slit = 0.22 + pulse * 0.5;

  return (
    <group>
      {/* ---------- architecture ---------- */}
      <Floor frame={f} length={34} count={20} />
      <Wall position={[-4.2, 3.2, -7]} size={[0.3, 7, 26]} dark />
      <Wall position={[4.2, 3.2, -7]} size={[0.3, 7, 26]} dark />
      <Wall position={[0, 3.4, -20]} size={[9, 7.6, 0.4]} />
      <Wall position={[0, 6.9, -7]} rotation={[Math.PI / 2, 0, 0]} size={[9, 26, 0.3]} dark />
      <Skirting z={-20} width={9} />

      {/* five ordinary doors, evenly spaced, all shut */}
      {[-13, -9.6, -6.2, -2.8, 0.6].map((z, i) => (
        <Door
          key={`l${i}`}
          position={[-4.0, 0, z]}
          rotationY={Math.PI / 2}
          open={0}
          glow={0.018}
          number={i + 1}
          numberOpacity={0}
        />
      ))}
      {[-11.4, -4.5].map((z, i) => (
        <Door key={`r${i}`} position={[4.0, 0, z]} rotationY={-Math.PI / 2} open={0} glow={0.014} />
      ))}

      {/* the door that is not on the plan: no number, and it is BREATHING */}
      <group position={[0.85, 0, -19.4]}>
        <Door position={[0, 0, 0]} open={0.06} glow={slit} width={1.42} height={2.95} />
      </group>

      {/* ---------- light ---------- */}
      <Bulb position={[0, 6.3, -3.4]} frame={f} intensity={flickerAt(f, 0)} cord={0.82} period={118} amp={0.06} seed={1} />
      <Bulb position={[0, 6.3, -12.6]} frame={f} intensity={flickerAt(f, 3) * 0.75} cord={0.74} period={132} amp={0.045} seed={4} />
      <pointLight position={[0, 5.1, -3.4]} color={palette.ember} intensity={flickerAt(f, 0) * 34} distance={12} decay={1.5} />
      <pointLight position={[0, 5.1, -12.6]} color={palette.ember} intensity={flickerAt(f, 3) * 20} distance={11} decay={1.55} />
      {/* the cold room beyond the far door */}
      <pointLight position={[0.85, 1.5, -19.1]} color={palette.blood} intensity={6 + pulse * 16} distance={10} decay={1.45} />
      {/* moonlight rim so the walls have an edge. Raised 4x: at 0.34 against a
          26-intensity warm point light the room was pure orange. */}
      <directionalLight position={[-7, 7.5, -4]} color={palette.moon} intensity={1.5} />
      <directionalLight position={[6, 3, -2]} color="#4C6EA8" intensity={1.1} />

      {/* ---------- atmosphere ---------- */}
      <Dust frame={f} count={240} area={[8, 4.6, 20]} center={[0, 2.2, -9]} speed={0.0038} size={0.013} opacity={0.42} />
    </group>
  );
};

export default SceneS01Corridor;
