import React, { useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import tokens from '../../../design_tokens.json';

const E = tokens.palette.environment;

/**
 * Procedural props:
 *  - LettuceField  — the province-sized lettuce field beyond the cliff (always present).
 *  - GoldenReveal  — `prop_golden_lettuce` orb + clamped god rays for SH10.
 *  - Snail         — SH11 deadpan foreground gag.
 * Everything is a pure function of useCurrentFrame().
 */
export const LettuceField: React.FC = () => {
  const geos = useMemo(
    () => ({
      base: new RoundedBoxGeometry(1.4, 0.7, 1.4, 3, 0.3),
      top: new RoundedBoxGeometry(1.0, 0.55, 1.0, 3, 0.26),
    }),
    []
  );

  const rows = useMemo(() => {
    const out: { key: number; x: number; z: number; s: number }[] = [];
    let key = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = -6; c <= 6; c++) {
        out.push({ key: key++, x: c * 4.2 + (r % 2) * 2.1, z: -16 - r * 5.2, s: 1 + ((r * 13 + c * 7) % 5) * 0.12 });
      }
    }
    return out;
  }, []);

  return (
    <group>
      {rows.map((p) => (
        <group key={p.key} position={[p.x, -3.6, p.z]} scale={p.s}>
          <mesh geometry={geos.base}>
            <meshStandardMaterial color="#3F9E22" roughness={0.92} />
          </mesh>
          <mesh geometry={geos.top} position={[0, 0.5, 0]}>
            <meshStandardMaterial color="#6FD44A" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const GoldenReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const geos = useMemo(
    () => ({
      orb: new THREE.SphereGeometry(1.3, 24, 18),
      ray: new THREE.PlaneGeometry(1, 1),
    }),
    []
  );

  // peak emissive burst < 1.5s, then settle — never blows out faces (ACES clamped)
  const burst = Math.max(0, 1 - t / 1.5);
  const orbEmissive = 0.9 + burst * 0.5; // ≤ 1.4
  const lightIntensity = 6 + burst * 14;
  const rayOpacity = 0.1 + burst * 0.22; // ≤ 0.32

  return (
    <group>
      {/* glowing MacGuffin floating over the field */}
      <group position={[0, 7.5, -22]}>
        <mesh geometry={geos.orb}>
          <meshStandardMaterial
            color={E.goldHero}
            emissive={E.goldHero}
            emissiveIntensity={orbEmissive}
            roughness={tokens.materials.heroGold.roughness}
            metalness={tokens.materials.heroGold.metalness}
            toneMapped={false}
          />
        </mesh>
        <pointLight color={E.goldHero} intensity={lightIntensity} distance={40} decay={2} />
      </group>

      {/* volumetric god rays — additive, clamped opacity (never > 1.5s burst) */}
      {[-9, -4.5, 0, 4.5, 9].map((x, i) => (
        <mesh
          key={i}
          geometry={geos.ray}
          position={[x * 1.6, 14, -34]}
          rotation={[0.5, 0, x * 0.02]}
          scale={[2.4 + (i % 2), 46, 1]}
        >
          <meshBasicMaterial
            color="#FFF3B0"
            transparent
            opacity={rayOpacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      ))}
    </group>
  );
};

export const Snail: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const geos = useMemo(
    () => ({
      body: new RoundedBoxGeometry(0.7, 0.18, 0.3, 2, 0.08),
      shell: new THREE.SphereGeometry(0.24, 14, 12),
      eye: new THREE.SphereGeometry(0.04, 8, 8),
    }),
    []
  );

  const x = -7 + t * 1.1; // lazy slide across the foreground
  if (x > 8) return null;

  return (
    <group position={[x, 4.05, 8.2]} rotation={[0, 0, 0]}>
      <mesh geometry={geos.body} position={[0, 0.1, 0]}>
        <meshStandardMaterial color="#D9C6A5" roughness={0.85} />
      </mesh>
      <mesh geometry={geos.shell} position={[-0.08, 0.32, 0]} scale={[1, 1, 0.7]}>
        <meshStandardMaterial color="#B87338" roughness={0.6} metalness={0.05} />
      </mesh>
      <mesh geometry={geos.eye} position={[0.34, 0.26, 0.08]}>
        <meshBasicMaterial color="#12151C" />
      </mesh>
      <mesh geometry={geos.eye} position={[0.34, 0.26, -0.08]}>
        <meshBasicMaterial color="#12151C" />
      </mesh>
    </group>
  );
};
