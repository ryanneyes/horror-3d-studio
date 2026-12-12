/**
 * SceneS03Plan — the floor plan, the five doors, the count, the drop.
 * ---------------------------------------------------------------------------
 * THIS SCENE WAS REBUILT, NOT TUNED
 *
 * The first version drew a 4.4 x 3.5 unit plan and put the camera at y = 2.6. On
 * a 9:16 frame with a 46 deg lens, y = 2.6 sees a ground patch of 1.24 x 2.21
 * units — so the audience was shown one corner of the drawing: two wall strokes
 * and a smear of blue, at life size. Nobody could have counted five doors, which
 * is the entire plot.
 *
 * Two changes fixed it, and they had to happen together:
 *   1. PLAN_SCALE 0.66 — the drawing is treated as a drawing, not as a floor. The
 *      numbers and glyphs scale with it so they stay legible.
 *   2. camera at y = 7.2 with a 46 deg lens, which frames 3.44 x 6.11 units: the
 *      whole plan plus the desk around it.
 *
 * The old "furniture outlines" were filled planes that rendered as blue slabs.
 * They are now hairlines (stroked boxes), which is what a draughtsman would draw.
 */
import React from 'react';
import * as THREE from 'three';
import type { SceneProps } from '../motion/cues';
import { at, countOf } from '../motion/cues';
import { squash, followThrough, c01 } from '../motion/primitives';

/** how big the drawing is on the desk */
const S = 0.66;
/** the flat's true size in metres; the drawing is this * S */
const W = 4.4;
const D = 3.5;

/** five doors: [x, z, facing] in plan coordinates (metres, origin = centre) */
const DOORS: { x: number; z: number; rot: number }[] = [
  { x: -1.45, z: -D / 2, rot: 0 }, // front
  { x: 1.15, z: -D / 2, rot: 0 }, // kitchen
  { x: -W / 2, z: 0.15, rot: 90 }, // bedroom
  { x: W / 2, z: -0.7, rot: 90 }, // bathroom
  { x: 0.6, z: D / 2, rot: 180 }, // back
];

const WALLS: { x: number; z: number; w: number; d: number }[] = [
  // OUTER BOUNDARY, drawn as four continuous runs. Punching door gaps out of the
  // top wall was tried twice and produced holes in the wrong places: deriving the
  // runs from the door list was correct arithmetic but visually the flat stopped
  // reading as a closed shape, and a plan that is not closed does not read as a
  // plan. The doorways are now expressed the way a draughtsman does it — the wall
  // stays whole and the opening is drawn ON it as a white plate plus a swing arc.
  { x: 0, z: -D / 2, w: W, d: 0.10 },
  { x: 0, z: D / 2, w: W, d: 0.10 },
  { x: -W / 2, z: 0, w: 0.10, d: D },
  { x: W / 2, z: 0, w: 0.10, d: D },
  // interior partition between the bedroom and the rest, with its own doorway
  { x: -0.68, z: -1.30, w: 0.10, d: 0.85 },
  { x: -0.68, z: 0.62, w: 0.10, d: 2.22 },
];

export const SceneS03Plan: React.FC<SceneProps> = ({ f, cues }) => {
  const t = f;

  const TICK0 = at(cues, 'paper-tick', 0, 26);
  const TICK_GAP = countOf(cues, 'paper-tick') > 1 ? at(cues, 'paper-tick', 1, 37) - TICK0 : 11;
  const DROP = at(cues, 'blood-drop', 0, 70);

  const ink = c01((t - (TICK0 - 42)) / 46);
  const flinch = followThrough(t, DROP + 9, 0.0016, 8, 1.5);
  const dropT = c01((t - DROP) / 9);
  const splat = c01((t - DROP - 9) / 24);
  const sq = squash(t, DROP + 9, 18, 0.2, 'y');

  return (
    <group position={[flinch, 0, 0]}>
      {/* The flat is 4.4 x 3.5 m (landscape) but the video is 9:16. Drawing it
          upright puts 4.4 m on the vertical axis, which both fills the frame and
          matches how the audience imagines walking the corridor. */}
      <group rotation={[0, Math.PI / 2, 0]}>
      {/* ---------------- the desk ---------------- */}
      <mesh position={[0, -0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#241A14" roughness={0.88} />
      </mesh>
      {/* a few grain lines so the desk is not a flat colour */}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[0, -0.025, -4.2 + i * 0.82]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[14, 0.045]} />
          <meshBasicMaterial color="#150F0B" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      ))}

      {/* ---------------- the paper ---------------- */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[sq.x, sq.y, 1]}>
        <planeGeometry args={[(W + 1.3) * S, (D + 1.3) * S]} />
        <meshStandardMaterial color="#CDC5AF" roughness={0.96} />
      </mesh>
      {/* a slightly darker inner rectangle: printed border of the plan sheet */}
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[(W + 0.55) * S, (D + 0.55) * S]} />
        <meshBasicMaterial color="#C2B9A2" transparent opacity={0.28} depthWrite={false} />
      </mesh>

      {/* ---------------- walls, drawn as hairlines ---------------- */}
      {WALLS.map((w, i) => {
        const grow = c01((ink - i * 0.035) / 0.55);
        if (grow <= 0.001) return null;
        return (
          <mesh key={i} position={[w.x * S, 0.004, w.z * S]} rotation={[-Math.PI / 2, 0, 0]} scale={[grow, 1, 1]}>
            <planeGeometry args={[Math.max(0.001, w.w * S), Math.max(0.001, w.d * S)]} />
            <meshBasicMaterial color="#0C1826" transparent opacity={0.97} depthWrite={false} />
          </mesh>
        );
      })}

      {/* ---------------- furniture: OUTLINES, not fills ---------------- */}
      {ink > 0.2 && (
        <group>
          <Outline x={-1.32} z={-0.85} w={0.95} d={1.35} o={(ink - 0.2) * 0.5} label="bed" />
          <Outline x={1.28} z={-1.05} w={0.62} d={0.62} o={(ink - 0.2) * 0.5} label="table" />
          <Outline x={1.62} z={0.75} w={0.5} d={0.5} o={(ink - 0.2) * 0.45} label="stove" />
        </group>
      )}

      {/* ---------------- door glyphs + the count ---------------- */}
      {DOORS.map((d, i) => {
        const appear = c01((t - (TICK0 + i * TICK_GAP)) / 9);
        if (appear <= 0.001) return null;
        const pop = 1 + (1 - appear) * 0.4;
        return (
          <group key={i} position={[d.x * S, 0.006, d.z * S]} rotation={[-Math.PI / 2, 0, (d.rot * Math.PI) / 180]}>
            {/* the opening: a white gap in the dark wall line */}
            <mesh position={[0, 0, 0.003]} scale={[pop, pop, 1]}>
              <planeGeometry args={[0.30 * S, 0.14 * S]} />
              <meshBasicMaterial color="#F4EDDE" transparent opacity={appear} depthWrite={false} toneMapped={false} />
            </mesh>
            {/* the swing arc, the way an architect draws a door */}
            <mesh position={[0, -0.15 * S, 0]} scale={[pop, pop, 1]}>
              <ringGeometry args={[0.27 * S, 0.30 * S, 18, 1, 0, Math.PI / 2]} />
              <meshBasicMaterial color="#1B2C44" transparent opacity={appear * 0.7} depthWrite={false} />
            </mesh>
            {/* the number */}
            <mesh position={[0, 0.26 * S, 0.0005]} rotation={[0, 0, -Math.PI / 2]} scale={[pop, pop, 1]}>
              <planeGeometry args={[0.30, 0.30]} />
              <meshBasicMaterial transparent opacity={appear * 0.95} depthWrite={false} toneMapped={false} map={numTex(i + 1)} />
            </mesh>
          </group>
        );
      })}

      {/* ---------------- the blood drop ---------------- */}
      {dropT > 0 && splat < 1 && (
        <mesh position={[0.6 * S, 0.16 * (1 - dropT) + 0.02, (D / 2) * S]} scale={[1, 1 + dropT * 0.7, 1]}>
          <sphereGeometry args={[0.026, 10, 10]} />
          <meshBasicMaterial color="#8B1A1A" toneMapped={false} />
        </mesh>
      )}
      {splat > 0 && (
        <group position={[0.6 * S, 0.007, (D / 2) * S]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[splat, splat, 1]}>
            <circleGeometry args={[0.055 + splat * 0.045, 20]} />
            <meshBasicMaterial color="#6B1212" transparent opacity={0.93} depthWrite={false} toneMapped={false} />
          </mesh>
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2 + 0.7;
            const r = 0.07 + (i % 3) * 0.03;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * r * splat, 0.001, Math.sin(a) * r * splat]}
                rotation={[-Math.PI / 2, 0, 0]}
                scale={[splat, splat, 1]}
              >
                <circleGeometry args={[0.008 + (i % 2) * 0.005, 8]} />
                <meshBasicMaterial color="#6B1212" transparent opacity={0.85} depthWrite={false} toneMapped={false} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* ---------------- the pencil, lying across the corner ---------------- */}
      <group position={[-2.05, 0.012, 1.55]} rotation={[0, 0.62, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.78, 6]} />
          <meshStandardMaterial color="#C8A24A" roughness={0.6} />
        </mesh>
        <mesh position={[0.40, 0, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
          <coneGeometry args={[0.012, 0.09, 6]} />
          <meshStandardMaterial color="#D8CBB4" roughness={0.8} />
        </mesh>
      </group>

      {/* ---------------- light: one desk lamp, hard, from the upper left ---------------- */}
      <spotLight
        position={[-2.4, 4.4, 1.6]}
        target-position={[0.15, 0, -0.1]}
        color="#FFE9C6"
        intensity={13}
        distance={12}
        angle={0.78}
        penumbra={0.5}
        decay={1.15}
      />
      <directionalLight position={[3, 5, -3]} color="#6C87AE" intensity={0.16} />
      <pointLight position={[0, 1.2, 0]} color="#FFD9A8" intensity={2.2} distance={6} decay={1.7} />
      </group>
    </group>
  );
};

/** a furniture outline: four hairlines, the way a plan draws it */
const Outline: React.FC<{ x: number; z: number; w: number; d: number; o: number; label: string }> = ({ x, z, w, d, o }) => {
  if (o <= 0.01) return null;
  const t = 0.014;
  return (
    <group position={[x * S, 0.004, z * S]}>
      {[
        { p: [0, -d / 2], s: [w * S, t] },
        { p: [0, d / 2], s: [w * S, t] },
        { p: [-w / 2, 0], s: [t, d * S] },
        { p: [w / 2, 0], s: [t, d * S] },
      ].map((seg, i) => (
        <mesh key={i} position={[seg.p[0] * S, 0, seg.p[1] * S]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[seg.s[0] * S, seg.s[1] * S]} />
          <meshBasicMaterial color="#16233A" transparent opacity={o * 0.9} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

/* number glyphs 1..5, baked once per process */
const texCache = new Map<number, THREE.CanvasTexture>();
const numTex = (n: number): THREE.CanvasTexture | null => {
  if (typeof document === 'undefined') return null;
  const hit = texCache.get(n);
  if (hit) return hit;
  const SP = 128;
  const c = document.createElement('canvas');
  c.width = SP;
  c.height = SP;
  const g = c.getContext('2d')!;
  g.font = '900 96px Inter, system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#16233A';
  g.fillText(String(n), SP / 2, SP / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(n, tex);
  return tex;
};

export default SceneS03Plan;
