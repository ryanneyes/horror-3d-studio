/**
 * SceneS05Morning — 1020..1320 (10 s)
 * ---------------------------------------------------------------------------
 * PURPOSE: confirm that something changed while the narrator slept.
 *
 * The camera PANS from the empty right wall to the left wall where the chalk
 * mark now is. That pan is the whole scene: the audience is made to look at the
 * place where the mark used to be, and find nothing.
 *
 * MOTION BUDGET
 *   primary   : camera pan (CameraRig, pan-reveal)
 *   secondary : window light creeping across the floor, dust thickening as the
 *               sun rises
 *   tertiary  : the chalk mark's own faint shimmer — it is not quite "dry"
 *
 * No narration-driven motion here: this is a quiet shot on purpose, because the
 * line that follows is delivered flat and cold.
 */
import React from 'react';
import { drift } from '../motion/primitives';
import type { SceneProps } from '../motion/cues';
import { at } from '../motion/cues';
import { ChalkDoorMark, Door, Dust, Floor, Skirting, Wall, Window, hash } from '../components/3d/kit';
import { palette } from '../theme/horrorTheme';

export const SceneS05Morning: React.FC<SceneProps> = ({ f, cues }) => {
  const t = f;
  // the mark settles on the word "pindah"; the sub hit is on "Sendiri"
  const SLIDE = at(cues, 'chalk-slide', 0, 92);
  const glowAt = at(cues, 'sub-hit', 0, 131);
  const markGlow = glowAt > 0 ? 0.06 + 0.14 * Math.max(0, 1 - Math.abs(t - glowAt) / 22) : 0.06;
  // the sun moves ~4 px across the shot: time is passing inside the scene
  const sunShift = drift(t, 0.0016, 0, 1.4);

  return (
    <group>
      {/* ---------------- shell ---------------- */}
      <Floor frame={f} length={16} count={14} />
      <Wall position={[0, 1.68, -3.7]} size={[7.4, 3.45, 0.18]} plaster />
      <Wall position={[-3.7, 1.68, 0.4]} size={[0.18, 3.45, 8.6]} dark />
      <Wall position={[3.7, 1.68, 0.4]} size={[0.18, 3.45, 8.6]} dark />
      <Wall position={[0, 3.38, 0.4]} rotation={[Math.PI / 2, 0, 0]} size={[7.4, 8.6, 0.18]} dark />
      <Skirting z={-3.62} width={7.4} />

      {/* ---------------- window: hard morning light ---------------- */}
      <Window position={[-3.58, 2.15, -0.6]} rotationY={Math.PI / 2} frame={f} size={[1.55, 1.3]} intensity={1} />
      <spotLight
        position={[-3.34, 2.75, -0.6]}
        target-position={[2.4, 0.15, -2.2]}
        color="#CFE0F5"
        intensity={46}
        distance={11}
        angle={0.6}
        penumbra={0.7}
        decay={1.08}
      />

      {/* the window's light rectangle on the floor, sliding as the sun moves */}
      <mesh position={[1.35 + sunShift, 0.028, -1.5]} rotation={[-Math.PI / 2, 0, 0.62]}>
        <planeGeometry args={[2.5, 1.35]} />
        <meshBasicMaterial color="#B9CCE4" transparent opacity={0.1} depthWrite={false} />
      </mesh>
      {/* the mullion shadows inside it */}
      {[-0.34, 0, 0.34].map((o, i) => (
        <mesh key={i} position={[1.35 + sunShift + o * 1.2, 0.03, -1.5 + o]} rotation={[-Math.PI / 2, 0, 0.62]}>
          <planeGeometry args={[2.5, 0.05]} />
          <meshBasicMaterial color="#05070A" transparent opacity={0.5} depthWrite={false} />
        </mesh>
      ))}

      {/* ---------------- the RIGHT wall: where the mark used to be. Empty. ---------------- */}
      {/* the faint chalk residue is still there — but nothing else */}
      <mesh position={[2.2, 1.45, -3.58]}>
        <planeGeometry args={[0.62, 1.3]} />
        <meshBasicMaterial color="#D6CFBE" transparent opacity={0.05} depthWrite={false} />
      </mesh>

      {/* ---------------- the LEFT wall: the mark, moved ---------------- */}
      <group position={[-1.45 + Math.max(0, 0.02 * (1 - Math.min(1, Math.max(0, (t - SLIDE) / 18)))), 1.44, -3.56]}>
        <ChalkDoorMark opacity={0.52 + markGlow + Math.sin(f * 0.03) * 0.04} scale={0.92} />
      </group>

      {/* chalk dust on the floor beneath it — but no footprints leading to it */}
      {Array.from({ length: 22 }, (_, i) => (
        <mesh
          key={i}
          position={[-1.9 + hash(i, 61) * 1.0, 0.02, -3.3 + hash(i, 62) * 0.5]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <circleGeometry args={[0.012 + hash(i, 63) * 0.018, 8]} />
          <meshBasicMaterial color="#D6CFBE" transparent opacity={0.22} depthWrite={false} />
        </mesh>
      ))}

      {/* ---------------- the room's door, shut ---------------- */}
      <Door position={[1.55, 0, -3.62]} open={0} glow={0.012} width={1.1} height={2.7} />

      {/* ---------------- light: cold morning fill ---------------- */}
      <pointLight position={[-2.9, 2.2, -0.7]} color="#C7D8EE" intensity={5} distance={6.5} decay={1.4} />
      <directionalLight position={[2.5, 3.2, 3.5]} color="#8FA6C4" intensity={1.4} />

      {/* ---------------- dust, thick in the morning light ---------------- */}
      <Dust frame={f} count={190} area={[6, 3, 7]} center={[-0.6, 1.5, -1.8]} speed={0.0034} size={0.012} opacity={0.55} color="#DCE6F2" />
    </group>
  );
};

export default SceneS05Morning;
