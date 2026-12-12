/**
 * SceneS09Behind — 2220..2460 (8 s)
 * ---------------------------------------------------------------------------
 * PURPOSE: hand the threat to the audience.
 *
 * "Sekarang, tiap aku pejamkan mata, pintu itu ada di belakangku."
 *
 * The camera turns 180° on the spot. The whole shot is that turn: the audience
 * spends five seconds watching a corridor rotate, knowing that whatever is
 * behind them will be revealed at the end of it. Anticipation IS the scare.
 *
 * Then, as the turn completes, every bulb in the corridor comes on at once.
 *
 * The corridor here is NOT the same as S06: the numbered doors are gone. This
 * corridor has ONE door, at the end, and it is ajar.
 */
import React from 'react';
import { heartbeat, c01 } from '../motion/primitives';
import type { SceneProps } from '../motion/cues';
import { at } from '../motion/cues';
import { Bulb, Door, Dust, Floor, Skirting, Wall } from '../components/3d/kit';
import { palette } from '../theme/horrorTheme';

export const SceneS09Behind: React.FC<SceneProps> = ({ f, cues }) => {
  const t = f;

  // The lights snap on exactly on the word "belakangku" — the word that means
  // "behind me". The audience gets the image at the instant the sentence says
  // it, which is the difference between a cut and a hit.
  const LIGHTS = at(cues, 'lights-on', 0, 200);
  const lightsOn = t > LIGHTS ? Math.min(1, (t - LIGHTS) / 6) : 0;

  // the single door at the end: ajar, and the gap pulses faster and faster
  const beat = heartbeat(t, 46);
  const pulseRate = 0.5 + c01(t / Math.max(40, LIGHTS + 20)) * 0.8;
  const slit = (0.18 + beat * 0.55 * pulseRate) * (0.6 + lightsOn * 0.7);

  return (
    <group>
      {/* ---------------- corridor ----------------
          Runs from z = +7.4 (closed end, behind the camera at the start of the
          turn) down to z = -12 (the ajar door, revealed at the end). 20 m long so
          the turn has somewhere to go. */}
      <Floor frame={f} length={26} count={18} />
      <Wall position={[-3.6, 3.2, -2]} size={[0.28, 7, 20]} dark />
      <Wall position={[3.6, 3.2, -2]} size={[0.28, 7, 20]} dark />
      {/* the closed end the turn starts on */}
      <Wall position={[0, 3.4, 7.4]} size={[7.5, 7.6, 0.36]} plaster />
      <Skirting z={7.2} width={7.4} />
      {/* the far end, where the door is */}
      <Wall position={[0, 3.4, -12.3]} size={[7.5, 7.6, 0.36]} plaster />

      {/* the door that is behind you */}
      <group position={[0, 0, -12.0]}>
        <Door position={[0, 0, 0]} open={0.1 + lightsOn * 0.02} glow={slit} width={1.5} height={3.1} />
      </group>

      {/* ---------------- bulbs along the corridor ---------------- */}
      {[5.0, -0.4, -5.6, -10.4].map((z, i) => {
        const stutter = i === 1 && t >= LIGHTS && t < LIGHTS + 8 ? (t % 2 === 0 ? 0.2 : 1) : 1;
        const x = i % 2 === 0 ? -1.5 : 1.5;
        return (
          <group key={i}>
            <Bulb position={[x, 6.3, z]} frame={f} intensity={lightsOn * stutter} cord={0.7} period={118 + i * 9} amp={0.04} seed={i + 9} />
            <pointLight position={[x, 5.2, z]} color={palette.ember} intensity={lightsOn * stutter * 13} distance={9} decay={1.5} />
          </group>
        );
      })}

      {/* ---------------- the door's glow ---------------- */}
      <pointLight position={[0, 1.7, -11.4]} color={palette.blood} intensity={3 + beat * 12} distance={9} decay={1.42} />
      {/* before the lights snap on, one cold source keeps the corridor readable */}
      <directionalLight position={[0, 6, -4]} color={palette.moon} intensity={0.55 + lightsOn * 0.7} />
      {/* a light ON the closed end so the first second of the turn is not a void */}
      <pointLight position={[0, 3.0, 6.4]} color="#6C87AE" intensity={9} distance={9} decay={1.4} />
      {/* Two broad cold washes across the middle of the corridor. The 90-degree
          point of the turn has no practical anywhere near it, and that was where
          the shot went black; these give the pan something to reveal. */}
      <pointLight position={[-2.2, 3.4, 1.2]} color="#7E93B8" intensity={13} distance={11} decay={1.35} />
      <pointLight position={[2.2, 3.4, -4.0]} color="#6C87AE" intensity={11} distance={11} decay={1.35} />
      <ambientLight color="#33455F" intensity={0.6} />

      {/* ---------------- dust ---------------- */}
      <Dust frame={f} count={170} area={[7, 4.2, 18]} center={[0, 2.0, 2]} speed={0.0026} size={0.012} opacity={0.3} />
    </group>
  );
};

export default SceneS09Behind;
