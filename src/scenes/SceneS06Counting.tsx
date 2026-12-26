/**
 * SceneS06Counting — 1320..1650 (11 s)
 * ---------------------------------------------------------------------------
 * PURPOSE: this is the scene the whole film hangs on.
 *
 * The narration says "Denahnya cuma lima pintu. Malam itu, aku hitung enam."
 * The old build never showed a single door being counted, which is why the line
 * landed as information instead of horror. Here the audience counts WITH the
 * narrator: five brass number plaques light up one after another as the camera
 * walks past, each with its own click. Then the camera keeps walking — past where
 * the plan says the corridor ends — and there is a sixth door with NO NUMBER.
 *
 * The last beat: that sixth door shifts two centimetres. Somebody closed it.
 *
 * TIMING (local to 1320)
 *   +30   the count starts; each count is 38 frames apart (matches the VO)
 *   +30/68/106/144/182   plaques 1..5 light up
 *   +220  camera passes the fifth door
 *   +280  the sixth door is visible, unnumbered
 *   +300  it shifts (anticipation 3 frames before)
 *   +312  hold. Nothing moves.
 */
import React from 'react';
import { anticipate, followThrough, heartbeat, breathe, c01 } from '../motion/primitives';
import type { SceneProps } from '../motion/cues';
import { at, countOf } from '../motion/cues';
import { Bulb, Door, Dust, Floor, Wall, flickerAt } from '../components/3d/kit';
import { palette } from '../theme/horrorTheme';

/** the five numbered doors, in walk order */
const COUNT_DOORS = [
  { z: -2.0, side: -1, n: 1 },
  { z: -5.4, side: 1, n: 2 },
  { z: -8.8, side: -1, n: 3 },
  { z: -12.2, side: 1, n: 4 },
  { z: -15.6, side: -1, n: 5 },
] as const;

export const SceneS06Counting: React.FC<SceneProps> = ({ f, cues }) => {
  const t = f;

  // Five counts, spread across the whole "Denahnya cuma lima pintu... hitung"
  // span by build_timeline.mjs. Each door lights on its own click.
  const COUNT_START = at(cues, 'count', 0, 50);
  const COUNT_GAP =
    countOf(cues, 'count') > 1 ? at(cues, 'count', 1, 71) - COUNT_START : 21;

  // The sixth door does not appear. It SHIFTS — a 2 cm settle, with 3 frames of
  // anticipation first, exactly on the word "enam".
  const SIXTH = at(cues, 'sixth-door', 0, 165);
  const sixthShift = anticipate(t, SIXTH, 4, 9, -0.012, 1) * 0.02;
  const handleSwing = followThrough(t, SIXTH + 9, 0.02, 7, 1.4);
  // the heartbeat starts on "hitung" and accelerates as the count runs out
  const HB = at(cues, 'heartbeat-start', 0, 123);
  const hbRate = 66 - 18 * c01((t - HB) / Math.max(20, SIXTH - HB));
  const breath = t > HB ? heartbeat(t, hbRate) : 0;
  // the door itself leans open a hair when the count reaches six
  const sixthOpen = 0.03 + 0.05 * c01((t - SIXTH) / 30);

  return (
    <group>
      {/* ---------------- the corridor ---------------- */}
      <Floor frame={f} length={40} count={26} />
      <Wall position={[-4.1, 3.2, -9]} size={[0.28, 7, 30]} dark />
      <Wall position={[4.1, 3.2, -9]} size={[0.28, 7, 30]} dark />
      {/* the end wall sits BEHIND the sixth door so the door reads as extra */}
      <Wall position={[0.8, 3.4, -19.6]} size={[8.6, 7.6, 0.36]} plaster />
      <Wall position={[0, 6.9, -9]} rotation={[Math.PI / 2, 0, 0]} size={[8.6, 30, 0.28]} dark />

      {/* ---------------- the five counted doors ---------------- */}
      {COUNT_DOORS.map((d, i) => {
        const at = COUNT_START + i * COUNT_GAP;
        // plaque fades up and STAYS up — the count is cumulative, like a tally
        const lit = Math.min(1, Math.max(0, (t - at) / 8));
        // the door leaf twitches as we pass it
        const pass = followThrough(t, at + 6, 0.012, 9, 0.9);
        const swingOpen = breathe(t, 0.04, 0.004) + pass;

        return (
          <group key={d.n}>
            <Door
              position={[d.side * 3.95, 0, d.z]}
              rotationY={(d.side * Math.PI) / 2}
              open={Math.max(0, swingOpen)}
              glow={0.014 + lit * 0.03}
              width={1.35}
              height={3.0}
              number={d.n}
              numberOpacity={lit}
            />
            {/* a narrow pool of light under the lit plaque so the number reads */}
            {lit > 0.01 && (
              <pointLight
                position={[d.side * 3.4, 2.6, d.z]}
                color="#F3C98B"
                intensity={lit * 2.6}
                distance={2.4}
                decay={1.8}
              />
            )}
          </group>
        );
      })}

      {/* ---------------- the sixth door: no number, no light underneath ---------------- */}
      <group position={[0.8 + sixthShift, 0, -19.4]}>
        <Door position={[0, 0, 0]} open={sixthOpen} glow={0.02 + breath * 0.12} width={1.35} height={3.0} />
        {/* the handle is still moving after the door stopped: somebody let go */}
        <mesh position={[0.52, 1.48, 0.14]} rotation={[0, 0, handleSwing]}>
          <cylinderGeometry args={[0.018, 0.018, 0.12, 8]} />
          <meshStandardMaterial color="#8C6B3F" roughness={0.42} metalness={0.7} />
        </mesh>
      </group>

      {/* ---------------- light ---------------- */}
      <Bulb position={[-0.6, 6.2, -3.2]} frame={f} intensity={flickerAt(f, 2)} cord={0.68} period={116} amp={0.045} seed={2} />
      <Bulb position={[0.4, 6.2, -11.4]} frame={f} intensity={flickerAt(f, 5) * 0.8} cord={0.72} period={124} amp={0.05} seed={5} />
      <pointLight position={[-0.6, 5.2, -3.2]} color={palette.ember} intensity={flickerAt(f, 2) * 26} distance={10} decay={1.5} />
      <pointLight position={[0.4, 5.2, -11.4]} color={palette.ember} intensity={flickerAt(f, 5) * 18} distance={9} decay={1.55} />
      <directionalLight position={[-6, 7, -4]} color={palette.moon} intensity={1.5} />
      <directionalLight position={[5, 4, -2]} color="#4C6EA8" intensity={1.15} />
      {/* Two cold practicals at the far end. Without them the last 8 units of the
          corridor — including the sixth door, which is the whole scene — render as
          black. They are dim and blue so the warm bulbs still own the foreground. */}
      <pointLight position={[1.6, 3.0, -16.4]} color="#8FA6C4" intensity={22} distance={9} decay={1.35} />
      <pointLight position={[-1.6, 2.6, -20.2]} color="#6E8BB4" intensity={14} distance={7} decay={1.4} />
      {/* a hard rim on the sixth door itself */}
      <spotLight
        position={[0.8, 4.2, -14.6]}
        target-position={[0.8, 1.5, -19.4]}
        color="#A9BEDC"
        intensity={40}
        distance={9}
        angle={0.5}
        penumbra={0.7}
        decay={1.2}
      />

      {/* ---------------- atmosphere ---------------- */}
      <Dust frame={f} count={200} area={[7.5, 4.4, 24]} center={[0, 2.1, -9]} speed={0.003} size={0.012} opacity={0.36} />
    </group>
  );
};

export default SceneS06Counting;
