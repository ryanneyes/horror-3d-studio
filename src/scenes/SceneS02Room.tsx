/**
 * SceneS02Room — 150..450 (10 s)
 * ---------------------------------------------------------------------------
 * PURPOSE: the room must look CHEAP and LIVED-IN-IN-A-HURRY. The horror is not
 * the decor, it is the detail: two glasses on the table and only one bed.
 *
 * The narration is "Kontrakan ini murah. Terlalu murah untuk kota ini." — so the
 * visual argument is: a room priced below the market because something already
 * lives here.
 *
 * MOTION BUDGET
 *   primary   : camera crane-down (CameraRig)
 *   secondary : glass on the table trembles on the word "murah"; suitcase lid
 *               settles as the camera passes; dust in the window shaft
 *   tertiary  : tree shadow on the floor moves (time passing)
 */
import React from 'react';
import type { SceneProps } from '../motion/cues';
import { at } from '../motion/cues';
import { squash, followThrough, breathe, drift } from '../motion/primitives';
import { ChalkDoorMark, Door, Dust, Floor, Skirting, Wall, Window, Bulb, hash } from '../components/3d/kit';
import { palette } from '../theme/horrorTheme';

export const SceneS02Room: React.FC<SceneProps> = ({ f, cues }) => {
  // the building shudders faintly on the stressed word ("Terlalu") — the cue is
  // derived from the VO, so this can never drift out of sync with the voice.
  const hit = at(cues, 'sub-hit', 0, 82);
  const shudder = followThrough(f, hit, 0.008, 7, 1.2);
  // the suitcase lid finishes settling a beat after the camera arrives
  const lidSettle = followThrough(f, 60, 0.03, 11, 0.7);
  const sq = squash(f, hit, 16, 0.14, 'x');

  return (
    <group position={[shudder, 0, 0]}>
      {/* ---------- shell: 7.4 x 3.4 x 9 ---------- */}
      <Floor frame={f} length={16} count={14} />
      <Wall position={[0, 1.7, -4.2]} size={[7.4, 3.5, 0.2]} plaster />
      <Wall position={[-3.7, 1.7, -0.2]} size={[0.2, 3.5, 8.4]} dark />
      <Wall position={[3.7, 1.7, -0.2]} size={[0.2, 3.5, 8.4]} dark />
      <Wall position={[0, 3.42, -0.2]} rotation={[Math.PI / 2, 0, 0]} size={[7.4, 8.4, 0.2]} dark />
      <Skirting z={-4.06} width={7.4} />

      {/* ---------- window: the only daylight, with bars ---------- */}
      <Window position={[-3.58, 2.05, 0.9]} rotationY={Math.PI / 2} frame={f} size={[1.5, 1.25]} intensity={0.9} />
      <spotLight
        position={[-3.3, 2.6, 0.9]}
        target-position={[1.6, 0.25, -2.6]}
        color="#C9DAF0"
        intensity={26}
        distance={10}
        angle={0.66}
        penumbra={0.85}
        decay={1.12}
      />

      {/* the bar shadows crawl across the floor: time passing inside one shot */}
      {[-0.55, 0.0, 0.55].map((o, i) => (
        <mesh
          key={i}
          position={[-2.2 + drift(f, 0.0009, i, 0.35), 0.032, -1.4 + o]}
          rotation={[-Math.PI / 2, 0, 0.34]}
        >
          <planeGeometry args={[2.4, 0.045]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.34} depthWrite={false} />
        </mesh>
      ))}

      {/* ---------- the bed: a mattress on the floor ---------- */}
      <group position={[-1.9, 0, -3.0]}>
        <mesh position={[0, 0.13, 0]} rotation={[0, 0.02, 0]}>
          <boxGeometry args={[1.15, 0.26, 2.0]} />
          <meshStandardMaterial color="#6E6552" roughness={0.95} />
        </mesh>
        {/* the sheet, rumpled: a second slab with a tilt reads as "slept in" */}
        <mesh position={[0.06, 0.29, -0.16]} rotation={[0.03, 0.04, -0.015]}>
          <boxGeometry args={[1.1, 0.07, 1.5]} />
          <meshStandardMaterial color="#8A8272" roughness={0.98} />
        </mesh>
        {/* pillow */}
        <mesh position={[0, 0.34, -0.78]} rotation={[0, 0.06, 0]}>
          <boxGeometry args={[0.5, 0.14, 0.3]} />
          <meshStandardMaterial color="#9A9384" roughness={0.96} />
        </mesh>
      </group>

      {/* ---------- the suitcase that was never unpacked ---------- */}
      <group position={[0.95, 0, -3.2]}>
        <mesh position={[0, 0.14, 0]}>
          <boxGeometry args={[1.0, 0.28, 0.62]} />
          <meshStandardMaterial color="#3A3F4A" roughness={0.7} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0.28 + lidSettle, -0.3]} rotation={[-0.12 + lidSettle * 2, 0, 0]}>
          <boxGeometry args={[1.0, 0.06, 0.62]} />
          <meshStandardMaterial color="#444A56" roughness={0.66} metalness={0.2} />
        </mesh>
      </group>

      {/* ---------- table with TWO glasses ---------- */}
      <group position={[2.1, 0, -2.0]}>
        {/* top */}
        <mesh position={[0, 0.72, 0]} material={undefined}>
          <boxGeometry args={[0.86, 0.055, 0.54]} />
          <meshStandardMaterial color="#4A3527" roughness={0.82} />
        </mesh>
        {[
          [-0.34, -0.2],
          [0.34, -0.2],
          [-0.34, 0.2],
          [0.34, 0.2],
        ].map(([x, z], k) => (
          <mesh key={k} position={[x, 0.36, z]}>
            <boxGeometry args={[0.045, 0.72, 0.045]} />
            <meshStandardMaterial color="#3A2A1F" roughness={0.85} />
          </mesh>
        ))}
        {/* glass one: full */}
        <mesh position={[-0.2, 0.8, 0.04]} scale={[sq.x, sq.y, sq.z]}>
          <cylinderGeometry args={[0.035, 0.03, 0.13, 14]} />
          <meshStandardMaterial color="#A9BBD1" roughness={0.2} metalness={0.1} transparent opacity={0.55} />
        </mesh>
        {/* glass two: DRY. This is the story beat. */}
        <mesh position={[0.22, 0.79, -0.05]}>
          <cylinderGeometry args={[0.035, 0.03, 0.13, 14]} />
          <meshStandardMaterial color="#8E9298" roughness={0.35} metalness={0.1} transparent opacity={0.4} />
        </mesh>
        {/* the chair pulled out, as if someone left in a hurry */}
        <group position={[0.1, 0, 0.62]} rotation={[0, 0.5, 0]}>
          <mesh position={[0, 0.44, 0]}>
            <boxGeometry args={[0.4, 0.045, 0.4]} />
            <meshStandardMaterial color="#4A3527" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.7, -0.18]}>
            <boxGeometry args={[0.4, 0.5, 0.04]} />
            <meshStandardMaterial color="#4A3527" roughness={0.85} />
          </mesh>
          {[
            [-0.16, -0.16],
            [0.16, -0.16],
            [-0.16, 0.16],
            [0.16, 0.16],
          ].map(([x, z], k) => (
            <mesh key={k} position={[x, 0.22, z]}>
              <boxGeometry args={[0.03, 0.44, 0.03]} />
              <meshStandardMaterial color="#3A2A1F" roughness={0.86} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ---------- the chalk door, faint, on the plaster ---------- */}
      <group position={[-0.35, 1.42, -4.08]} scale={[0.92, 0.92, 1]}>
        <ChalkDoorMark opacity={0.4 + Math.sin(f * 0.02) * 0.05} scale={0.86} />
      </group>

      {/* ---------- the room's own door (the way out) ---------- */}
      <Door position={[1.4, 0, -4.06]} open={0} glow={0.02} width={1.2} height={2.8} />

      {/* ---------- light ---------- */}
      <Bulb position={[1.6, 3.2, -0.6]} frame={f} intensity={0.5} cord={0.5} period={126} amp={0.03} seed={7} />
      <pointLight position={[1.6, 2.75, -0.6]} color="#FFC28A" intensity={13} distance={6.5} decay={1.42} />
      <directionalLight position={[2, 3, 4]} color="#7A8CA8" intensity={1.2} />

      {/* ---------- dust in the window shaft ---------- */}
      <Dust frame={f} count={150} area={[5, 2.8, 7]} center={[-1.2, 1.5, -1.6]} speed={0.0026} size={0.011} opacity={0.5} />
    </group>
  );
};

export default SceneS02Room;
