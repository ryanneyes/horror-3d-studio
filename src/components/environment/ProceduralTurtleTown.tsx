import React, { useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import tokens from '../../../design_tokens.json';

const E = tokens.palette.environment;

/**
 * Procedural fallback for `env_turtle_island` + `env_house_pack` (assets_manifest.json).
 * Colossal beveled-box turtle carrying a miniature village on a flat plaza at y = 4.0 —
 * the standing plane every storyboard character uses (pos.y = 4.0).
 * All motion is frame-derived (cloud drift) — no delta timers.
 */
export const ProceduralTurtleTown: React.FC<{ lighting: string; hideArcs?: number[] }> = ({
  lighting,
  hideArcs = [],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const geos = useMemo(
    () => ({
      shell: new THREE.SphereGeometry(1, 32, 20),
      plazaSkirt: new THREE.CylinderGeometry(8.8, 9.4, 2.0, 40),
      plazaTop: new THREE.CylinderGeometry(8.6, 8.6, 0.12, 40),
      rim: new THREE.TorusGeometry(8.85, 0.32, 10, 48),
      leg: new RoundedBoxGeometry(3.2, 3.6, 5.2, 3, 0.5),
      head: new RoundedBoxGeometry(4.2, 3.4, 4.6, 3, 0.6),
      neck: new RoundedBoxGeometry(2.6, 2.2, 3.0, 3, 0.4),
      eye: new THREE.SphereGeometry(0.66, 16, 16),
      pupil: new THREE.SphereGeometry(0.33, 12, 12),
      mouth: new RoundedBoxGeometry(2.0, 0.34, 0.22, 3, 0.1),
      post: new RoundedBoxGeometry(0.14, 0.9, 0.14, 2, 0.04),
      rail: new RoundedBoxGeometry(0.1, 0.1, 1, 2, 0.03),
      trunk: new THREE.CylinderGeometry(0.24, 0.3, 1.4, 10),
      leafA: new RoundedBoxGeometry(1.7, 1.1, 1.7, 3, 0.3),
      leafB: new RoundedBoxGeometry(1.15, 0.9, 1.15, 3, 0.25),
      hill: new THREE.SphereGeometry(1, 20, 12),
      cloud: new THREE.SphereGeometry(1, 14, 10),
      meadow: new THREE.CylinderGeometry(220, 220, 10, 48),
      patch: new THREE.CircleGeometry(1, 20),
    }),
    []
  );

  const brightSky =
    lighting === 'daylight_toy' || lighting === 'golden_bloom' || lighting === 'sunset_emotional';

  const railings = useMemo(() => {
    const n = 18;
    const r = 8.1;
    const step = (Math.PI * 2) / n;
    return Array.from({ length: n }, (_, i) => {
      const mid = (i + 0.5) * step;
      return {
        key: i,
        postA: [r * Math.cos(i * step), 4.45, r * Math.sin(i * step)] as [number, number, number],
        rail: {
          pos: [r * Math.cos(mid), 4.78, r * Math.sin(mid)] as [number, number, number],
          rotY: -mid,
          len: 2 * r * Math.sin(step / 2) + 0.1,
        },
      };
    });
  }, []);

  const trees = useMemo(
    () =>
      [
        [0.6, 7.4],
        [2.2, 7.2],
        [3.6, 7.5],
        [4.9, 7.1],
      ].map(([a, r], i) => ({
        key: i,
        pos: [r * Math.cos(a), 4.0, r * Math.sin(a)] as [number, number, number],
      })),
    []
  );

  const clouds = useMemo(
    () =>
      [
        { x0: -40, y: 26, z: -60, s: 7, speed: 0.7 },
        { x0: 25, y: 32, z: -75, s: 9, speed: 0.5 },
        { x0: -10, y: 24, z: 40, s: 6, speed: 0.9 },
        { x0: 55, y: 30, z: 20, s: 8, speed: 0.6 },
      ],
    []
  );

  return (
    <group>
      {/* ---------- meadow ground (top at y = -4) ---------- */}
      <mesh geometry={geos.meadow} position={[0, -9, 0]} receiveShadow>
        <meshStandardMaterial color={E.grassVibrant} roughness={0.95} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = i * 1.13 + 0.4;
        const r = 24 + (i % 3) * 14;
        return (
          <mesh
            key={i}
            geometry={geos.patch}
            position={[r * Math.cos(a), -3.97, r * Math.sin(a)]}
            rotation={[-Math.PI / 2, 0, a]}
            scale={[6 + (i % 4) * 3, 6 + (i % 3) * 4, 1]}
          >
            <meshStandardMaterial color={E.grassShadow} roughness={1} />
          </mesh>
        );
      })}

      {/* ---------- distant hills (fog eats the edges) ---------- */}
      {[
        [-70, -90, 26],
        [65, -95, 30],
        [-90, 40, 22],
        [95, 55, 26],
        [0, -120, 34],
      ].map(([x, z, s], i) => (
        <mesh key={i} geometry={geos.hill} position={[x, -8, z]} scale={[s, s * 0.45, s]}>
          <meshStandardMaterial color={E.grassShadow} roughness={1} />
        </mesh>
      ))}

      {/* ---------- the colossal turtle ---------- */}
      {/* shell dome (top ≈ y 3.6, hidden under the plaza skirt) */}
      <mesh geometry={geos.shell} position={[0, -2.9, 0]} scale={[14, 6.5, 17]} receiveShadow castShadow>
        <meshStandardMaterial color={E.turtleShellBase} roughness={0.88} />
      </mesh>
      {/* plaza skirt + cobble top → flat standing plane at y = 4.0
          (skirt cap sits 0.10 BELOW the cobble top to avoid coplanar z-fighting) */}
      <mesh geometry={geos.plazaSkirt} position={[0, 2.95, 0]} receiveShadow castShadow>
        <meshStandardMaterial color={E.turtleShellBase} roughness={0.9} />
      </mesh>
      <mesh geometry={geos.plazaTop} position={[0, 3.94, 0]} receiveShadow>
        <meshStandardMaterial color={E.turtleShellRim} roughness={0.85} />
      </mesh>
      <mesh geometry={geos.rim} position={[0, 4.0, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
        <meshStandardMaterial color={E.turtleShellRim} roughness={0.7} />
      </mesh>

      {/* legs */}
      {[
        [-8.5, -1.4, 10.5],
        [8.5, -1.4, 10.5],
        [-8.5, -1.4, -10.5],
        [8.5, -1.4, -10.5],
      ].map((p, i) => (
        <mesh key={i} geometry={geos.leg} position={p as [number, number, number]} rotation={[0, i < 2 ? 0.2 : -0.2, 0]} castShadow>
          <meshStandardMaterial color={E.turtleShellBase} roughness={0.92} />
        </mesh>
      ))}

      {/* head (front = +Z, faces the opening wide shot & the pull-back punchline) */}
      <group position={[0, 0.85, 19.5]}>
        <mesh geometry={geos.neck} position={[0, 0, -2.4]} castShadow>
          <meshStandardMaterial color={E.turtleShellBase} roughness={0.9} />
        </mesh>
        <mesh geometry={geos.head} position={[0, 0.4, 1.2]} castShadow>
          <meshStandardMaterial color={E.turtleShellBase} roughness={0.9} />
        </mesh>
        {[-1.3, 1.3].map((x) => (
          <group key={x} position={[x, 1.25, 3.22]}>
            <mesh geometry={geos.eye}>
              <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
            </mesh>
            <mesh geometry={geos.pupil} position={[0, 0, 0.56]}>
              <meshBasicMaterial color="#12151C" />
            </mesh>
          </group>
        ))}
        {/* wide friendly mouth proud of the front plane (head front = group z 3.5) */}
        <mesh geometry={geos.mouth} position={[0, -0.1, 3.42]}>
          <meshStandardMaterial color="#1C2B21" roughness={0.9} />
        </mesh>
      </group>

      {/* ---------- railings around the plaza ---------- */}
      {railings.map((seg) => {
        // hide rail segments sitting between the camera and the subject (anti-lens-block)
        const postAz = Math.atan2(seg.postA[0], seg.postA[2]);
        const railAz = Math.atan2(seg.rail.pos[0], seg.rail.pos[2]);
        const near = (az: number, half: number) =>
          hideArcs.some((a) => Math.abs(Math.atan2(Math.sin(az - a), Math.cos(az - a))) < half);
        if (near(railAz, 0.45)) return null;
        return (
          <group key={seg.key}>
            {!near(postAz, 0.24) && (
              <mesh geometry={geos.post} position={seg.postA} castShadow>
                <meshStandardMaterial color={E.woodWarm} roughness={tokens.materials.chalkWood.roughness} />
              </mesh>
            )}
            <mesh
              geometry={geos.rail}
              position={seg.rail.pos}
              rotation={[0, seg.rail.rotY, 0]}
              scale={[1, 1, seg.rail.len]}
              castShadow
            >
              <meshStandardMaterial color={E.woodWarm} roughness={tokens.materials.chalkWood.roughness} />
            </mesh>
          </group>
        );
      })}

      {/* ---------- plaza trees ---------- */}
      {trees.map((tr) => (
        <group key={tr.key} position={tr.pos}>
          <mesh geometry={geos.trunk} position={[0, 0.7, 0]} castShadow>
            <meshStandardMaterial color={E.woodDark} roughness={0.9} />
          </mesh>
          <mesh geometry={geos.leafA} position={[0, 2.0, 0]} castShadow>
            <meshStandardMaterial color={E.grassVibrant} roughness={0.9} />
          </mesh>
          <mesh geometry={geos.leafB} position={[0.4, 2.7, -0.2]} castShadow>
            <meshStandardMaterial color={E.grassShadow} roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* ---------- drifting puffy clouds (daytime presets only) ---------- */}
      {brightSky &&
        clouds.map((c, i) => {
          const span = 180;
          const x = ((c.x0 + t * c.speed + span / 2) % span) - span / 2;
          return (
            <group key={i} position={[x, c.y, c.z]} scale={c.s}>
              <mesh geometry={geos.cloud} position={[0, 0, 0]} scale={[1.6, 0.7, 1]}>
                <meshBasicMaterial color="#FFFFFF" fog={false} toneMapped={false} />
              </mesh>
              <mesh geometry={geos.cloud} position={[0.9, 0.25, 0.1]} scale={[0.9, 0.55, 0.8]}>
                <meshBasicMaterial color="#FFFFFF" fog={false} toneMapped={false} />
              </mesh>
              <mesh geometry={geos.cloud} position={[-0.95, 0.18, -0.1]} scale={[0.8, 0.5, 0.7]}>
                <meshBasicMaterial color="#FFFFFF" fog={false} toneMapped={false} />
              </mesh>
            </group>
          );
        })}
    </group>
  );
};
