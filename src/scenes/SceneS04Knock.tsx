/**
 * SceneS04Knock — 690..1020 (11 s)
 * ---------------------------------------------------------------------------
 * PURPOSE: the first incident, and it must be LOCATED. The narration says the
 * knocking comes from INSIDE THE WALL, not from a door — so the visual must make
 * the wall the active character.
 *
 * MOTION BUDGET
 *   The three knocks are the only primary motion, and each one is DIFFERENT:
 *     knock 1 (+48)  : small. The chalk outline squashes. A little dust falls.
 *     knock 2 (+96)  : bigger. The bulb dies for 14 frames (the room goes dark
 *                      at the exact moment the sound lands).
 *     knock 3 (+144) : biggest. A crack opens from the mark and runs toward the
 *                      camera.
 *   This escalation is the whole point: identical knocks would be boring.
 */
import React from 'react';
import { squash, followThrough } from '../motion/primitives';
import type { SceneProps } from '../motion/cues';
import { at } from '../motion/cues';
import { Bulb, ChalkDoorMark, Door, Dust, Floor, Skirting, Wall, flickerAt, hash } from '../components/3d/kit';
import { palette } from '../theme/horrorTheme';

export const SceneS04Knock: React.FC<SceneProps> = ({ f, cues }) => {
  const t = f;
  // The three knocks are timed by the VO: they land under "ada", "mengetuk" and
  // "Bukan". That is why they feel like an answer rather than a sound effect.
  const KNOCKS = [at(cues, 'knock', 0, 80), at(cues, 'knock', 1, 97), at(cues, 'knock', 2, 135)];
  const CRACK_AT = at(cues, 'crack', 0, 149);

  // which knock are we nearest to, and how far past it
  let lastKnock = -1;
  let lastAt = -999;
  for (let i = 0; i < KNOCKS.length; i++) {
    if (t >= KNOCKS[i]) {
      lastKnock = i;
      lastAt = KNOCKS[i];
    }
  }
  const since = t - lastAt;

  // the wall itself shudders, scaled by which knock it was
  const power = lastKnock < 0 ? 0 : [0.5, 0.75, 1][lastKnock];
  const wallShake = followThrough(t, lastAt, 0.012 * power, 6, 1.6);

  // the chalk mark compresses along the wall plane
  const sq = squash(t, lastAt, 13, 0.2 * power, 'x');

  // the bulb dies on the SECOND knock and comes back 14 frames later
  const deadWindow = t >= KNOCKS[1] && t < KNOCKS[1] + 14;
  const bulbIntensity = deadWindow ? 0 : flickerAt(f, 1);

  // the crack grows after the third knock
  const crack = Math.min(1, Math.max(0, (t - CRACK_AT) / 26));

  return (
    <group position={[wallShake, 0, wallShake * 0.4]}>
      {/* ---------------- shell ---------------- */}
      <Floor frame={f} length={16} count={12} />
      <Wall position={[0, 1.65, -3.7]} size={[7.4, 3.4, 0.18]} plaster />
      <Wall position={[-3.7, 1.65, 0.4]} size={[0.18, 3.4, 8.6]} dark />
      <Wall position={[3.7, 1.65, 0.4]} size={[0.18, 3.4, 8.6]} dark />
      <Wall position={[0, 3.32, 0.4]} rotation={[Math.PI / 2, 0, 0]} size={[7.4, 8.6, 0.18]} dark />
      <Skirting z={-3.62} width={7.4} />

      {/* ---------------- the marked wall ---------------- */}
      <group position={[0.35, 1.48, -3.58]} scale={[sq.x, sq.y, 1]}>
        <ChalkDoorMark opacity={0.42 + power * 0.3} crack={crack} scale={0.94} />
      </group>

      {/* plaster cracks elsewhere: the room is old */}
      {[
        { p: [-2.3, 2.35, -3.6], s: 0.7, seed: 3 },
        { p: [2.5, 2.7, -3.6], s: 0.55, seed: 5 },
        { p: [-2.9, 1.1, -3.6], s: 0.42, seed: 9 },
      ].map((c, i) => (
        <Crack key={i} position={c.p as [number, number, number]} scale={c.s} seed={c.seed} />
      ))}

      {/* ---------------- dust that falls WITH each knock ---------------- */}
      {KNOCKS.map((k, i) => {
        const age = t - k;
        if (age < 0 || age > 46) return null;
        const n = 26 + i * 10;
        return (
          <group key={i}>
            {Array.from({ length: n }, (_, j) => {
              const fall = age * (0.006 + hash(j, i) * 0.004);
              const x = 0.35 + (hash(j, 30 + i) - 0.5) * 2.6;
              const y = 2.2 - fall - hash(j, 40 + i) * 0.4;
              const drift = Math.sin(age * 0.09 + j) * 0.03;
              return (
                <mesh key={j} position={[x + drift, Math.max(0.03, y), -3.42]}>
                  <planeGeometry args={[0.007, 0.007]} />
                  <meshBasicMaterial color="#E8DFC9" transparent opacity={Math.max(0, 0.55 - age / 60)} depthWrite={false} />
                </mesh>
              );
            })}
          </group>
        );
      })}

      {/* ---------------- a door on the left wall, closed, in perspective ---------------- */}
      <Door position={[-3.6, 0, -1.4]} rotationY={Math.PI / 2} open={0} glow={0.03} width={1.1} height={2.7} />

      {/* ---------------- light ---------------- */}
      <Bulb position={[1.7, 3.1, -1.5]} frame={f} intensity={bulbIntensity} cord={0.62} period={108} amp={0.02} seed={3} />
      <pointLight
        position={[1.7, 2.6, -1.5]}
        color={palette.ember}
        intensity={bulbIntensity * 2.2}
        distance={7.2}
        decay={1.34}
      />
      {/* the cold key. A horror room is lit by a window, not by a bulb: the bulb
          is punctuation, the cold fill is what you actually see by. */}
      <spotLight
        position={[-3.0, 2.9, 2.2]}
        target-position={[0.4, 1.4, -3.6]}
        color="#8FA6C4"
        intensity={9}
        distance={9}
        angle={0.62}
        penumbra={0.9}
        decay={1.1}
      />
      <pointLight position={[-2.4, 1.7, 1.2]} color="#3E5A80" intensity={deadWindow ? 3 : 1.8} distance={5.5} decay={1.55} />
      <directionalLight position={[3, 2.4, 3]} color={palette.moon} intensity={0.45} />
      {/* the impact flash: red, tiny, brief — it marks the exact frame of the hit */}
      <pointLight
        position={[0.35, 1.45, -3.2]}
        color={palette.blood}
        intensity={since >= 0 && since < 8 ? (1 - since / 8) * 5.5 : 0}
        distance={2.6}
        decay={1.7}
      />

      {/* ---------------- atmosphere ---------------- */}
      <Dust frame={f} count={120} area={[6, 3, 6]} center={[0, 1.4, -1.6]} speed={0.0022} size={0.01} opacity={0.34} />
    </group>
  );
};

/** a hairline crack, deterministic, cheap */
const Crack: React.FC<{ position: [number, number, number]; scale: number; seed: number }> = ({ position, scale, seed }) => (
  <group position={position} scale={[scale, scale, 1]}>
    {Array.from({ length: 6 }, (_, i) => {
      const x = (hash(i, seed) - 0.5) * 0.9;
      const y = (hash(i, seed + 1) - 0.5) * 1.2;
      const r = hash(i, seed + 2) * Math.PI;
      const len = 0.12 + hash(i, seed + 3) * 0.3;
      return (
        <mesh key={i} position={[x, y, 0.002]} rotation={[0, 0, r]}>
          <planeGeometry args={[len, 0.006]} />
          <meshBasicMaterial color="#05070A" transparent opacity={0.8} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

export default SceneS04Knock;
