/**
 * kit.tsx — the props every scene is built from.
 * ---------------------------------------------------------------------------
 * These are the "set dressing" primitives: walls, floorboards, doors, bulbs,
 * chalk, dust. They are deliberately dumb — they take a frame number and
 * compute their own motion from `motion/primitives`, so a scene reads as a list
 * of objects rather than a wall of interpolate() calls.
 *
 * Everything here is deterministic. `hash()` replaces Math.random() everywhere.
 */
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { palette } from '../../theme/horrorTheme';
import { breathe, drift, pendulum } from '../../motion/primitives';

/* stable 0..1 hash — the only source of "randomness" in the film */
export const hash = (a: number, b = 0): number => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return x - Math.floor(x);
};
export const jitter = (i: number, seed = 0): number => hash(i, seed) * 2 - 1;

/* ---------------------------------------------------------------- materials */
export const useMaterials = () =>
  useMemo(() => {
    const floor = new THREE.PlaneGeometry(80, 80, 1, 1);
    floor.rotateX(-Math.PI / 2);

    return {
      floorGeo: floor,
      wall: new THREE.MeshStandardMaterial({ color: '#4C5666', roughness: 0.93, metalness: 0.02 }),
      wallDark: new THREE.MeshStandardMaterial({ color: '#1C222C', roughness: 0.97 }),
      /** warm plaster, used for lit surfaces so they don't read as grey */
      // albedo is deliberately COLD: warm bulbs must be an accent on a night-coloured
      // wall, not the wall's own colour. `#6B6152` made every surface read sepia.
      plaster: new THREE.MeshStandardMaterial({ color: '#6E6A63', roughness: 0.9 }),
      wood: new THREE.MeshStandardMaterial({ color: '#2A211D', roughness: 0.85 }),
      woodLight: new THREE.MeshStandardMaterial({ color: '#4A3527', roughness: 0.8 }),
      door: new THREE.MeshStandardMaterial({ color: '#3A2A20', roughness: 0.78 }),
      metal: new THREE.MeshStandardMaterial({ color: '#8A9099', roughness: 0.34, metalness: 0.86 }),
      brass: new THREE.MeshStandardMaterial({ color: '#8C6B3F', roughness: 0.42, metalness: 0.7 }),
      chalk: new THREE.MeshBasicMaterial({ color: '#D6CFBE', transparent: true, opacity: 0.72, depthWrite: false }),
      crack: new THREE.MeshBasicMaterial({ color: '#05070A', transparent: true, opacity: 0.88, depthWrite: false }),
      blood: new THREE.MeshBasicMaterial({
        color: palette.blood,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
      /** the far side of an open doorway is a hole, never a lit panel */
      void: new THREE.MeshStandardMaterial({ color: '#06080D', roughness: 1, metalness: 0 }),
      paper: new THREE.MeshStandardMaterial({ color: '#C9C2B0', roughness: 0.95 }),
      glass: new THREE.MeshStandardMaterial({ color: '#A9BBD1', roughness: 0.22, metalness: 0.1, transparent: true, opacity: 0.55 }),
    };
  }, []);

/* ------------------------------------------------------------------ shells  */

/**
 * Material for a solid, with a translucent variant when `opacity < 1`.
 *
 * THE KIT'S MATERIALS ARE SHARED SINGLETONS. Setting `.opacity` on them to fade a
 * set would fade every other scene that uses the same object, because the stage
 * mounts all ten scenes at once. Clones are created per opacity value and cached
 * on it, so a fade costs one material per distinct value rather than one per mesh.
 */
const FADED_CACHE = new WeakMap<THREE.Material, Map<number, THREE.Material>>();
const useFadedMaterial = (base: THREE.Material, opacity: number): THREE.Material =>
  React.useMemo(() => {
    if (opacity >= 0.999) return base;
    const key = Math.round(Math.min(1, Math.max(0, opacity)) * 100) / 100;
    let perBase = FADED_CACHE.get(base);
    if (!perBase) FADED_CACHE.set(base, (perBase = new Map()));
    let mat = perBase.get(key);
    if (!mat) {
      mat = base.clone();
      mat.transparent = true;
      mat.opacity = key;
      mat.depthWrite = false;
      perBase.set(key, mat);
    }
    return mat;
  }, [base, opacity]);

/** A floor made of individual boards, so light falls across seams. */
export const Floor: React.FC<{ frame: number; length?: number; count?: number; y?: number; lit?: boolean; opacity?: number }> = ({
  length = 34,
  count = 18,
  y = 0,
  opacity = 1,
}) => {
  const m = useMaterials();
  const wood = useFadedMaterial(m.wood, opacity);
  const woodLight = useFadedMaterial(m.woodLight, opacity);
  const boards = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        z: -(i / count) * length + length / 2,
        w: 8.4,
        d: length / count - 0.035,
        tint: 0.82 + hash(i, 5) * 0.36,
      })),
    [count, length],
  );
  return (
    <group position={[0, y, 0]}>
      {boards.map((b, i) => (
        <mesh key={i} position={[0, 0, b.z]} material={i % 3 === 0 ? woodLight : wood}>
          <boxGeometry args={[b.w, 0.06, b.d]} />
        </mesh>
      ))}
    </group>
  );
};

/** A wall slab. `dark` gives the unlit back-of-house tone. */
export const Wall: React.FC<{
  position: [number, number, number];
  size: [number, number, number];
  rotation?: [number, number, number];
  dark?: boolean;
  plaster?: boolean;
  /** 0..1. <1 swaps in a translucent CLONE so the shared kit material is never mutated. */
  opacity?: number;
}> = ({ position, size, rotation = [0, 0, 0], dark, plaster, opacity = 1 }) => {
  const m = useMaterials();
  const base = dark ? m.wallDark : plaster ? m.plaster : m.wall;
  const mat = useFadedMaterial(base, opacity);
  return (
    <mesh position={position} rotation={rotation} material={mat} receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
};

/** Skirting board — the detail that makes a wall meet a floor convincingly. */
export const Skirting: React.FC<{ z: number; width?: number; y?: number }> = ({ z, width = 7.4, y = 0 }) => {
  const m = useMaterials();
  return (
    <mesh position={[0, y + 0.07, z + 0.03]} material={m.wood}>
      <boxGeometry args={[width, 0.14, 0.07]} />
    </mesh>
  );
};

/* -------------------------------------------------------------------- doors */

/**
 * A door with architrave, panels, handle, and an optional dark aperture.
 * `open` 0..1 rotates the leaf AWAY from the camera so the reveal can never be
 * occluded (the bug that made the old climax unreadable).
 */
export const Door: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  open?: number;
  /** 0..1 additive glow through the gap */
  glow?: number;
  width?: number;
  height?: number;
  /** draw a brass number plaque above the door */
  number?: number;
  numberOpacity?: number;
}> = ({ position, rotationY = 0, open = 0, glow = 0, width = 1.5, height = 3.1, number, numberOpacity = 0 }) => {
  const m = useMaterials();
  const swing = -open * 1.42;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* architrave: dark trim so the door reads as a recess */}
      <mesh position={[0, height / 2, 0.06]} material={m.wallDark}>
        <boxGeometry args={[width + 0.3, height + 0.24, 0.14]} />
      </mesh>
      {/* the hole behind the leaf */}
      <mesh position={[0, height / 2, 0.02]} material={m.void}>
        <planeGeometry args={[width, height]} />
      </mesh>

      {/* the leaf, hinged on its left edge */}
      <group position={[-width / 2, 0, 0.11]} rotation={[0, swing, 0]}>
        <mesh position={[width / 2, height / 2, 0]} material={m.door} castShadow>
          <boxGeometry args={[width, height, 0.08]} />
        </mesh>
        {/* two recessed panels */}
        {[0.34, 0.68].map((t, i) => (
          <mesh key={i} position={[width / 2, height * t, 0.05]} material={m.wood}>
            <boxGeometry args={[width * 0.66, height * 0.24, 0.02]} />
          </mesh>
        ))}
        {/* handle */}
        <mesh position={[width - 0.16, height * 0.46, 0.08]} material={m.brass}>
          <sphereGeometry args={[0.052, 12, 12]} />
        </mesh>
      </group>

      {/* light leaking through the gap */}
      {glow > 0.001 && (
        <mesh position={[width / 2 - 0.02, height / 2, 0.12]}>
          <planeGeometry args={[Math.max(0.018, width * 0.04), height * 0.94]} />
          <meshBasicMaterial
            color={palette.blood}
            transparent
            opacity={glow}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* brass number plaque (used by the counting scene) */}
      {number !== undefined && numberOpacity > 0.001 && (
        <mesh position={[0, height + 0.34, 0.1]}>
          <planeGeometry args={[0.42, 0.42]} />
          <meshBasicMaterial
            transparent
            opacity={numberOpacity}
            depthWrite={false}
            toneMapped={false}
            map={makeNumberTexture(number)}
          />
        </mesh>
      )}
    </group>
  );
};

/* --- number textures are cached: drawing four digits once, not per frame --- */
const numberCache = new Map<number, THREE.CanvasTexture>();
const makeNumberTexture = (n: number): THREE.CanvasTexture => {
  const hit = numberCache.get(n);
  if (hit) return hit;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, size, size);
  g.fillStyle = 'rgba(10,12,16,0.0)';
  g.fillRect(0, 0, size, size);
  g.font = '900 92px Inter, system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = 'rgba(220,38,38,0.85)';
  g.shadowBlur = 18;
  g.fillStyle = '#F3E9D8';
  g.fillText(String(n), size / 2, size / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  numberCache.set(n, tex);
  return tex;
};

/* -------------------------------------------------------------------- light */

/** Deterministic bulb flicker — a gate, not a sine, so it stutters like mains. */
export const flickerAt = (frame: number, seed = 0): number => {
  const a = Math.sin(frame * 0.31 + seed);
  const b = Math.sin(frame * 0.073 + seed * 2.7);
  const gate = a * b > 0.55 ? 1 : 0.12;
  return 0.35 + 0.65 * gate;
};

/** A hanging bulb that physically swings. `period` is the swing, in frames. */
export const Bulb: React.FC<{
  position: [number, number, number];
  frame: number;
  intensity?: number;
  cord?: number;
  period?: number;
  amp?: number;
  seed?: number;
  /** seconds-of-arc of the filament, 0 = dead bulb */
  alive?: boolean;
}> = ({ position, frame, intensity = 1, cord = 0.68, period = 114, amp = 0.055, seed = 0, alive = true }) => {
  const m = useMaterials();
  const swing = pendulum(frame, period, amp, 0.002);
  const tilt = swing + breathe(frame, 0.021, 0.006, seed);
  const lit = alive ? intensity : 0;

  return (
    <group position={position} rotation={[0, 0, tilt]}>
      <mesh position={[0, -cord / 2, 0]} material={m.wood}>
        <cylinderGeometry args={[0.006, 0.006, cord, 5]} />
      </mesh>
      <mesh position={[0, -cord, 0]}>
        <sphereGeometry args={[0.062, 14, 14]} />
        <meshStandardMaterial
          color={palette.ember}
          emissive={new THREE.Color(palette.ember)}
          emissiveIntensity={lit * 2.4}
          roughness={0.5}
          toneMapped={false}
        />
      </mesh>
      {lit > 0.01 && (
        <pointLight
          position={[0, -cord, 0]}
          color={palette.ember}
          intensity={lit * 22}
          distance={7.5}
          decay={1.35}
        />
      )}
    </group>
  );
};

/* ------------------------------------------------------------------- chalk */

/** A chalk door outline drawn on a wall, at true scale (roughly 0.72 u wide). */
export const ChalkDoorMark: React.FC<{
  opacity?: number;
  /** 0..1 progressive crack through the mark */
  crack?: number;
  scale?: number;
}> = ({ opacity = 0.6, crack = 0, scale = 1 }) => {
  const m = useMaterials();
  return (
    <group scale={[scale, scale, scale]}>
      {/* the door outline */}
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[0.72, 1.42]} />
        <meshBasicMaterial color="#D6CFBE" transparent opacity={0} depthWrite={false} />
      </mesh>
      {[
        { p: [-0.36, 0, 0], r: 0, s: [0.009, 1.42] },
        { p: [0.36, 0, 0], r: 0, s: [0.009, 1.42] },
        { p: [0, 0.71, 0], r: 90, s: [0.009, 0.73] },
        { p: [0, -0.71, 0], r: 90, s: [0.009, 0.73] },
      ].map((seg, i) => (
        <mesh key={i} position={[seg.p[0], seg.p[1], 0.002]} rotation={[0, 0, (seg.r * Math.PI) / 180]}>
          <planeGeometry args={[seg.s[0] as number, seg.s[1] as number]} />
          <meshBasicMaterial color="#D6CFBE" transparent opacity={opacity} depthWrite={false} />
        </mesh>
      ))}
      {/* handle scribble */}
      <mesh position={[0.24, 0.06, 0.003]}>
        <ringGeometry args={[0.026, 0.033, 16]} />
        <meshBasicMaterial color="#D6CFBE" transparent opacity={opacity * 0.9} depthWrite={false} />
      </mesh>
      {/* the crack that opens after the third knock */}
      {crack > 0.001 && (
        <mesh position={[0, -0.7 + (1.42 * crack) / 2, 0.004]} material={m.crack}>
          <planeGeometry args={[0.012, 1.42 * crack]} />
        </mesh>
      )}
    </group>
  );
};

/* -------------------------------------------------------------------- dust */

/**
 * Dust motes. 220 instanced points on fixed deterministic orbits — they never
 * accumulate error because their position is a closed-form function of frame.
 * This is the single cheapest upgrade to perceived production value.
 */
export const Dust: React.FC<{
  frame: number;
  count?: number;
  area?: [number, number, number];
  center?: [number, number, number];
  speed?: number;
  size?: number;
  opacity?: number;
  color?: string;
  /** drift direction: 'up' for warm air, 'out' for wind from a door */
  dir?: 'up' | 'out';
}> = ({ frame, count = 220, area = [7, 3, 9], center = [0, 1.5, -2], speed = 0.0042, size = 0.012, opacity = 0.5, color = '#E8DFC9', dir = 'up' }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = (hash(i, 11) - 0.5) * area[0];
      pos[i * 3 + 1] = hash(i, 12) * area[1];
      pos[i * 3 + 2] = (hash(i, 13) - 0.5) * area[2];
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, [count, area[0], area[1], area[2]]);

  const mat = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: new THREE.Color(color),
        size,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      }),
    [color, size, opacity],
  );

  const yOffset = useMemo(() => {
    const arr = new Float32Array(count);
    for (let i = 0; i < count; i++) arr[i] = hash(i, 21) * area[1];
    return arr;
  }, [count, area[1]]);

  const points = React.useRef<THREE.Points>(null);
  React.useLayoutEffect(() => {
    const p = points.current;
    if (!p) return;
    const attr = p.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const ph = hash(i, 31);
      const sway = Math.sin(frame * 0.013 + ph * 6.283) * 0.09;
      const rise = drift(frame, speed, i, area[1]);
      arr[i * 3 + 0] = (hash(i, 11) - 0.5) * area[0] + sway;
      arr[i * 3 + 1] = dir === 'up' ? ((yOffset[i] + rise) % area[1]) : (yOffset[i] + rise * 0.4) % area[1];
      arr[i * 3 + 2] =
        (hash(i, 13) - 0.5) * area[2] + (dir === 'out' ? drift(frame, speed * 3.1, i + 7, 2.2) : Math.cos(frame * 0.011 + ph * 6.28) * 0.07);
    }
    attr.needsUpdate = true;
  }, [frame, count, area[0], area[1], area[2], speed, dir, yOffset]);

  return <points ref={points} geometry={geo} material={mat} position={center} frustumCulled={false} />;
};

/* ------------------------------------------------------------------ window */

/** A window with mullions, showing cold daylight. */
export const Window: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  frame: number;
  size?: [number, number];
  intensity?: number;
}> = ({ position, rotationY = 0, frame, size = [1.7, 1.3], intensity = 1 }) => {
  const m = useMaterials();
  const [w, h] = size;
  const shimmer = 0.94 + Math.sin(frame * 0.009) * 0.06;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color="#C6D8EC" transparent opacity={0.62 * intensity * shimmer} toneMapped={false} />
      </mesh>
      {/* mullions + bars */}
      <mesh position={[0, 0, 0.012]} material={m.wallDark}>
        <boxGeometry args={[0.035, h, 0.02]} />
      </mesh>
      <mesh position={[0, 0, 0.012]} material={m.wallDark}>
        <boxGeometry args={[w, 0.035, 0.02]} />
      </mesh>
      {[-0.3, -0.1, 0.1, 0.3].map((t, i) => (
        <mesh key={i} position={[t * w, 0, 0.018]} material={m.wallDark}>
          <boxGeometry args={[0.014, h, 0.014]} />
        </mesh>
      ))}
    </group>
  );
};

export const kitNoop = null;
