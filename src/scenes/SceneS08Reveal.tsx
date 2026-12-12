/**
 * SceneS08Reveal — 1920..2220 (10 s)
 * ---------------------------------------------------------------------------
 * PURPOSE: the twist, made visual.
 *
 * "Yang mengetuk bukan dari dinding. Dia dari dalam kepalaku."
 *
 * The corridor behind the sixth door DISSOLVES and is replaced by a void, and
 * the void is shaped like a skull cavity — built from ~380 dust particles that
 * morph from random positions into that shape over 90 frames. No skull mesh, no
 * face: just particles finding a structure, which is far more unsettling than a
 * monster would be.
 *
 * Then the door opens and what comes out is not light. It is darkness.
 *
 * TIMING (local to 1920)
 *   +0    particles start morphing (90 frames, 'creep' easing)
 *   +120  the corridor walls have faded out completely
 *   +170  the door opens (anticipation 12 frames before)
 *   +258  the darkness floods out (18 frames)
 */
import React from 'react';
import { anticipate, ease, c01, heartbeat } from '../motion/primitives';
import type { SceneProps } from '../motion/cues';
import { at } from '../motion/cues';
import { Door, Dust, Wall, Floor } from '../components/3d/kit';
import { palette } from '../theme/horrorTheme';
import * as THREE from 'three';
import { useMemo } from 'react';

/* ---------------------------------------------------------------- particles */
/** A skull cavity as a point cloud. Deterministic, no textures needed. */
const useCavity = (count: number) =>
  useMemo(() => {
    const target = new Float32Array(count * 3);
    const origin = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = (i * 0.6180339887) % 1;
      const v = (i * 0.7548776662) % 1;
      const w = (i * 0.5698402909) % 1;

      // skull silhouette in 2D (side profile, facing left), extruded thinly
      // x in [-1,1], y in [-1.1,1.1]; the outline is a closed superellipse with
      // a jaw notch, which is what the eye reads as "head shape"
      const a = u * Math.PI * 2;
      const rx = 1.0, ry = 0.92;
      let x = Math.cos(a) * rx;
      let y = Math.sin(a) * ry;
      // chew the jaw: flatten and notch the lower third
      if (y < -0.32) {
        y = -0.32 - (Math.abs(y) - 0.32) * 0.35;
        x *= 0.72;
      }
      // eye socket: a dark hollow on the left
      const socketD = Math.hypot(x + 0.42, y - 0.18);
      if (socketD < 0.3) {
        x += (x + 0.42) * 0.9;
        y += (y - 0.18) * 0.9;
      }
      const shell = 0.86 + v * 0.22;
      target[i * 3 + 0] = x * 2.4 * shell;
      target[i * 3 + 1] = 1.62 + y * 1.5 * shell;
      target[i * 3 + 2] = -9.6 + (w - 0.5) * 0.55;

      origin[i * 3 + 0] = (u - 0.5) * 9;
      origin[i * 3 + 1] = 0.2 + v * 4.5;
      origin[i * 3 + 2] = -9.4 + (w - 0.5) * 3.5;
    }
    return { target, origin };
  }, [count]);

export const SceneS08Reveal: React.FC<SceneProps> = ({ f, cues }) => {
  const t = f;

  // The particle morph ENDS on the word "dinding" — i.e. the audience finishes
  // assembling the skull exactly as the narrator says the knocking is not from
  // the wall. The door then opens on "Dia", and the darkness floods out on the
  // sting at "kepalaku".
  const MORPH_END = at(cues, 'morph-end', 0, 91);
  const DOOR = at(cues, 'door-open', 0, 143);
  const STING = at(cues, 'sting', 0, 203);

  const morph = ease.creep(c01(t / Math.max(24, MORPH_END)));
  /* The corridor does NOT disappear.
   *
   * It used to fade to nothing between +10 and +90, and the "darkness floods
   * out" plane then covered the rest — so the whole last second of this scene
   * was a pure black frame with grain on it. Measured: YAVG 22.5 at the tail,
   * i.e. nothing but the grade's black lift. An audience reading a black frame
   * does not think "the void swallowed the corridor", they think the file is
   * broken. The walls now fade only to 0.42 and the flood stops at 0.55
   * opacity, so the corridor is always legible underneath: what fills the
   * frame is darkness WITH DEPTH, not absence of picture. */
  const corridorFade = 1 - c01((t - 10) / Math.max(30, MORPH_END - 10)) * 0.58;
  // door opens with 12 frames of anticipation before the word lands
  const doorOpen = anticipate(t, DOOR, 12, 34, -0.035, 1) * 0.85;
  // the dark creeps out AFTER the sting, and never fully hides the set
  const flood = c01((t - STING) / 90) * 0.55;
  const beat = heartbeat(t, 56);

  const { target, origin } = useCavity(380);
  const points = React.useRef<THREE.Points>(null);

  React.useLayoutEffect(() => {
    const p = points.current;
    if (!p) return;
    const attr = p.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < target.length; i++) {
      arr[i] = origin[i] + (target[i] - origin[i]) * morph;
    }
    // a slow breath across the whole cloud
    const drift = Math.sin(t * 0.03) * 0.03;
    for (let i = 0; i < target.length; i += 3) arr[i] += drift;
    attr.needsUpdate = true;
  }, [t, morph, target, origin]);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(target.length), 3));
    return g;
  }, [target]);

  return (
    <group>
      {/* ---------------- residue of the corridor, fading ---------------- */}
      {/* the corridor is ALWAYS present; corridorFade only takes it down to 42%,
          which keeps a floor line and two wall lines under everything else */}
      <group>
        <Floor frame={f} length={20} count={12} opacity={corridorFade} />
        <Wall position={[-3.4, 2.6, -9]} size={[0.2, 5.4, 16]} dark opacity={corridorFade} />
        <Wall position={[3.4, 2.6, -9]} size={[0.2, 5.4, 16]} dark opacity={corridorFade} />
      </group>

      {/* ---------------- the cavity ---------------- */}
      <points ref={points} geometry={geo} frustumCulled={false}>
        <pointsMaterial
          color="#B8C6DA"
          size={0.021}
          transparent
          opacity={0.16 + morph * 0.42}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>

      {/* ---------------- the door, floating inside the void ---------------- */}
      <group position={[0.15, 0, -10.1]}>
        <Door position={[0, 0, 0]} open={doorOpen} glow={0.12 + beat * 0.22} width={1.4} height={2.9} />

        {/* the darkness that comes out: a black plane expanding from the gap */}
        {flood > 0.001 && (
          <mesh position={[0, 1.45, 0.4 + flood * 2.0]} scale={[0.5 + flood * 2.2, 0.5 + flood * 2.0, 1]}>
            <planeGeometry args={[2.4, 3.2]} />
            <meshBasicMaterial color="#000000" transparent opacity={flood} depthWrite={false} />
          </mesh>
        )}
      </group>

      {/* ---------------- light: almost none, by design ---------------- */}
      <pointLight position={[0.15, 1.6, -9.3]} color={palette.blood} intensity={3 + beat * 9} distance={9} decay={1.4} />
      <pointLight position={[-2.2, 2.4, -6]} color="#4A6A99" intensity={9} distance={10} decay={1.35} />
      <directionalLight position={[0, 5, -3]} color="#33496E" intensity={1.0} />
      <ambientLight color="#2E3F5C" intensity={0.55} />

      {/* ---------------- motes still in the air, now sparse ---------------- */}
      <Dust frame={f} count={90} area={[7, 3.4, 6]} center={[0, 1.7, -7.4]} speed={0.0018} size={0.009} opacity={0.24} color="#8FA6C4" />
    </group>
  );
};

export default SceneS08Reveal;
