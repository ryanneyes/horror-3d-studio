import React, { useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import tokens from '../../../design_tokens.json';

const E = tokens.palette.environment;

/**
 * Procedural props:
 *  - LettuceField  — the province-sized lettuce field beyond the cliff (always present).
 *  - GoldenReveal  — `prop_golden_lettuce` orb + soft glow sprites + gradient light
 *                    shafts for SH10 (no flat stripes — alpha-faded textures only).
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

/** Soft radial glow texture: warm core → transparent edge (no hard shapes). */
const makeGlowTexture = (): THREE.CanvasTexture => {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255, 246, 214, 1)');
  g.addColorStop(0.22, 'rgba(255, 226, 138, 0.6)');
  g.addColorStop(0.55, 'rgba(255, 196, 60, 0.18)');
  g.addColorStop(1, 'rgba(255, 196, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
};

/** Vertical light-shaft texture: alpha fades at left/right AND top/bottom edges. */
const makeShaftTexture = (): THREE.CanvasTexture => {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;
  const h = ctx.createLinearGradient(0, 0, 128, 0);
  h.addColorStop(0, 'rgba(255, 238, 178, 0)');
  h.addColorStop(0.5, 'rgba(255, 238, 178, 0.95)');
  h.addColorStop(1, 'rgba(255, 238, 178, 0)');
  ctx.fillStyle = h;
  ctx.fillRect(0, 0, 128, 512);
  ctx.globalCompositeOperation = 'destination-out';
  const v = ctx.createLinearGradient(0, 0, 0, 512);
  v.addColorStop(0, 'rgba(0, 0, 0, 1)');
  v.addColorStop(0.3, 'rgba(0, 0, 0, 0)');
  v.addColorStop(0.72, 'rgba(0, 0, 0, 0)');
  v.addColorStop(1, 'rgba(0, 0, 0, 1)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 128, 512);
  ctx.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
};

export const GoldenReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const geos = useMemo(
    () => ({
      orb: new THREE.SphereGeometry(1.7, 28, 20),
      shaft: new THREE.PlaneGeometry(1, 1),
    }),
    []
  );
  const glowTex = useMemo(makeGlowTexture, []);
  const shaftTex = useMemo(makeShaftTexture, []);

  // peak emissive burst < 1.6s, then settle — never blows out faces (ACES clamped)
  const burst = Math.max(0, 1 - t / 1.6);
  const orbEmissive = 0.85 + burst * 0.45; // ≤ 1.3
  const lightIntensity = 7 + burst * 13;
  const shaftOpacity = 0.1 + burst * 0.1; // ≤ 0.20

  return (
    <group>
      {/* glowing MacGuffin floating over the field — layered soft glow, no flat ball */}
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
        <sprite scale={[13 + burst * 5, 13 + burst * 5, 1]}>
          <spriteMaterial
            map={glowTex}
            transparent
            opacity={0.8}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
            fog={false}
          />
        </sprite>
        <sprite scale={[26, 26, 1]}>
          <spriteMaterial
            map={glowTex}
            transparent
            opacity={0.3}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
            fog={false}
          />
        </sprite>
        <pointLight color={E.goldHero} intensity={lightIntensity} distance={40} decay={2} />
      </group>

      {/* volumetric light shafts — gradient-textured, alpha-faded, clamped opacity */}
      {[-3, -2, -1, 0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          geometry={geos.shaft}
          position={[i * 3.6, 14, -30]}
          rotation={[0.45, 0, i * 0.05]}
          scale={[3.2 + (Math.abs(i) % 2) * 1.6, 44, 1]}
        >
          <meshBasicMaterial
            map={shaftTex}
            transparent
            opacity={shaftOpacity}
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
