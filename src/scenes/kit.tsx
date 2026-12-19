import React, { useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { createSeededRandom } from '../lib/motion';
import { tokens, MoodName } from '../lib/tokens';
import { createXRayGlowMaterial } from '../components/XRayGlowShader';
import { sampleTerrainHeight } from '../lib/terrain';
import { CameraRig } from '../components/CameraRig';
import type { StoryboardShot, V3 } from '../lib/types';

/* =====================================================================
 * [FALLBACK_PROCEDURAL] — Material stand-in untuk aset .glb/PBR yang belum
 * terunduh (lihat assets_manifest.json status + Gate 2). Warna mood/brand/UI
 * tetap 100% dari design_tokens.json; warna di bawah adalah definisi material
 * aset prosedural (setara warna base-color map), bukan token UI.
 * ===================================================================== */
export const PROCEDURAL_MAT = {
  skin: '#C99070',
  skinDark: '#A9714F',
  hair: '#241A14',
  shirtDark: '#22252D',
  shirtWhite: '#E8E6E1',
  wood: '#7A5230',
  mosquitoBody: '#3A2C22',
  mosquitoWing: '#CFF3FF',
  mosquitoLeg: '#2B211A',
  fanBody: '#D9DDE3',
  fanBlade: '#B9C7D8',
  dropletRed: '#E2413C',
  pedestal: '#2B3352',
  microbeGlow: '#FFF066',
  sweat: '#BFE8FF',
  skinEpidermis: '#E7B698',
  skinDermis: '#D98C7A',
  skinCapillary: '#B4483C',
  skinSubcutis: '#E8C9A8',
} as const;

const v3 = (a: number[]): V3 => [a[0], a[1], a[2]];

/* ----------------------------- X-Ray helper ----------------------------- */
export function useXRayMaterial(opts: {
  coreColor?: string;
  rimColor?: string;
  power?: number;
  intensity?: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const key = JSON.stringify(opts);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mat = useMemo(() => createXRayGlowMaterial(opts), [key]);
  // Deterministik: uTime = frame / fps (SKILL.md §2) — dilarang delta/useFrame.
  (mat as THREE.ShaderMaterial).uniforms.uTime.value = frame / fps;
  return mat as THREE.ShaderMaterial;
}

/* --------------------------- Camera per shot ---------------------------- */
export const ShotCamera: React.FC<{
  shot: StoryboardShot;
  durationInFrames: number;
  fovKick?: number;
}> = ({ shot, durationInFrames, fovKick = 0 }) => (
  <CameraRig
    shotStartFrame={0}
    shotEndFrame={durationInFrames}
    fov={shot.camera.fov + fovKick}
    startPos={v3(shot.camera.startPos)}
    endPos={v3(shot.camera.endPos)}
    startTarget={v3(shot.camera.startTarget)}
    endTarget={v3(shot.camera.endTarget)}
  />
);

/* ---------------------------- Scene lighting ---------------------------- */
export const SceneEnvironment: React.FC<{ mood: MoodName }> = ({ mood }) => {
  const m = tokens.palette.environmentMoods[mood] as unknown as Record<string, string>;
  const L = tokens.lighting;

  const bg =
    mood === 'studioComparison'
      ? m.backdrop
      : mood === 'indoorNightBedroom'
        ? m.ambientDark
        : (m.ambientTint ?? '#141824');

  return (
    <>
      <color attach="background" args={[bg]} />
      <hemisphereLight
        args={[m.windowBeamColor ?? '#FFE9C4', '#2A2C33', L.defaultIndoor.hemisphereIntensity]}
      />
      {mood === 'studioComparison' ? (
        <>
          <directionalLight position={[2.4, 4.2, 3.2]} intensity={2.6} color={m.neutralWhite} />
          <directionalLight position={[-3, 2.2, 1.4]} intensity={0.9} color={m.highlightWarm} />
        </>
      ) : (
        <>
          {/* key light = bohlam plafon / matahari */}
          <pointLight
            position={[0, 2.75, -0.2]}
            intensity={L.defaultIndoor.keyLightIntensity}
            color={m.ceilingBulbWarm ?? m.windowBeamColor ?? L.defaultIndoor.keyLightTemp}
            distance={9}
            decay={1.7}
          />
          {/* rim light dingin dari jendela */}
          <directionalLight
            position={[-3.2, 2.1, -1.6]}
            intensity={L.defaultIndoor.rimLightIntensity}
            color={mood === 'indoorNightBedroom' ? L.defaultIndoor.rimLightTemp : m.windowBeamColor}
          />
          {mood !== 'indoorNightBedroom' && (
            <directionalLight
              position={[-2.6, 3.4, 1.8]}
              intensity={1.9}
              color={m.windowBeamColor}
            />
          )}
        </>
      )}
    </>
  );
};

/* ------------------------------ Struktur ------------------------------- */
export const FloorAndWalls: React.FC<{ mood: MoodName }> = ({ mood }) => {
  const m = tokens.palette.environmentMoods[mood] as unknown as Record<string, string>;
  const floorColor = m.tileFloor ?? '#D8D4CC';
  const wallColor = m.wallPlaster ?? '#C9BEB0';
  return (
    <group>
      {/* lantai keramik (groundY = 0; sampleTerrainHeight indoor = 0.000) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial color={floorColor} roughness={0.55} metalness={0.04} />
      </mesh>
      {/* dinding belakang + kiri */}
      <mesh position={[0, 1.5, -2.6]} receiveShadow>
        <boxGeometry args={[6, 3, 0.12]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      <mesh position={[-2.9, 1.5, 0]} receiveShadow>
        <boxGeometry args={[0.12, 3, 6]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
    </group>
  );
};

export const WindowFrame: React.FC<{ glow?: boolean }> = ({ glow = false }) => (
  <group position={[-2.82, 1.55, -1.15]} rotation={[0, Math.PI / 2, 0]}>
    <mesh>
      <boxGeometry args={[1.25, 1.35, 0.07]} />
      <meshStandardMaterial color="#8C7B66" roughness={0.8} />
    </mesh>
    <mesh position={[0, 0, 0.045]}>
      <boxGeometry args={[1.05, 1.15, 0.02]} />
      <meshStandardMaterial
        color={glow ? '#FFF1D0' : '#25324A'}
        emissive={glow ? '#FFDDA6' : '#101A2C'}
        emissiveIntensity={glow ? 1.15 : 0.35}
        roughness={0.25}
        metalness={0.1}
      />
    </mesh>
    {/* kusen silang */}
    <mesh position={[0, 0, 0.07]}>
      <boxGeometry args={[0.05, 1.15, 0.02]} />
      <meshStandardMaterial color="#6E5B45" />
    </mesh>
    <mesh position={[0, 0, 0.07]}>
      <boxGeometry args={[1.05, 0.05, 0.02]} />
      <meshStandardMaterial color="#6E5B45" />
    </mesh>
  </group>
);

export const CeilingLamp: React.FC<{ warm?: boolean }> = ({ warm = true }) => (
  <group position={[0, 2.78, -0.2]}>
    <mesh>
      <cylinderGeometry args={[0.16, 0.22, 0.1, 24]} />
      <meshStandardMaterial color="#B9BDC6" roughness={0.5} metalness={0.35} />
    </mesh>
    <mesh position={[0, -0.09, 0]}>
      <sphereGeometry args={[0.11, 20, 16]} />
      <meshStandardMaterial
        color={warm ? '#FFE9C4' : '#EAF2FF'}
        emissive={warm ? '#FFE9C4' : '#DCEBFF'}
        emissiveIntensity={2.2}
      />
    </mesh>
  </group>
);

/* ------------------------------ Bed + Sleeper --------------------------- */
export const Bed: React.FC<{
  x: number;
  shirtColor: string;
  showShirt?: boolean;
  thermal?: 'hot' | 'cool' | null;
}> = ({ x, shirtColor, showShirt = false, thermal = null }) => {
  const tx = useXRayMaterial(
    thermal
      ? thermal === 'hot'
        ? { coreColor: tokens.palette.scientificOverlays.thermalHeatOrange, rimColor: tokens.palette.scientificOverlays.thermalCoreRed, intensity: 1.9 }
        : { coreColor: tokens.palette.scientificOverlays.co2GasCyan, rimColor: '#7DA7D9', intensity: 0.85 }
      : {}
  );
  const useThermal = thermal !== null;
  const bodyMat = useThermal ? (
    <primitive object={tx} attach="material" />
  ) : (
    <meshStandardMaterial color={shirtColor} roughness={0.85} />
  );

  return (
    <group position={[x, 0, -0.55]}>
      {/* rangka kayu */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.12, 0.36, 2.16]} />
        <meshStandardMaterial color={PROCEDURAL_MAT.wood} roughness={0.75} />
      </mesh>
      {/* kasur + sprei */}
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.04, 0.18, 2.05]} />
        <meshStandardMaterial color={tokens.palette.environmentMoods.indoorNightBedroom.sheetFabric} roughness={0.92} />
      </mesh>
      {/* bantal */}
      <mesh position={[0, 0.57, -0.82]} castShadow>
        <boxGeometry args={[0.62, 0.13, 0.4]} />
        <meshStandardMaterial color="#EDE7DA" roughness={0.95} />
      </mesh>
      {/* kepala */}
      <mesh position={[0, 0.62, -0.62]} castShadow>
        <sphereGeometry args={[0.115, 22, 18]} />
        {useThermal ? <primitive object={tx} attach="material" /> : <meshStandardMaterial color={PROCEDURAL_MAT.skin} roughness={0.68} />}
      </mesh>
      {/* rambut */}
      {!useThermal && (
        <mesh position={[0, 0.685, -0.665]} scale={[1, 0.62, 1.05]} castShadow>
          <sphereGeometry args={[0.113, 18, 14]} />
          <meshStandardMaterial color={PROCEDURAL_MAT.hair} roughness={0.9} />
        </mesh>
      )}
      {/* torso (kaos) — di bawah selimut kecuali showShirt (ala kontras s08) */}
      <mesh position={[0, 0.545, -0.16]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.165, 0.155, 0.62, 18]} />
        {bodyMat}
      </mesh>
      {/* selimut menutup kaki */}
      <mesh position={[0, 0.575, 0.42]} castShadow receiveShadow>
        <boxGeometry args={[0.82, 0.13, 1.22]} />
        <meshStandardMaterial
          color={showShirt ? '#C8CFDA' : tokens.palette.environmentMoods.indoorNightBedroom.blanketStripe}
          roughness={0.95}
        />
      </mesh>
    </group>
  );
};

/* ------------------------------- Mosquito ------------------------------- */
export const Mosquito: React.FC<{
  position: V3;
  rotation?: [number, number, number];
  scale?: number;
  xrayAbdomen?: boolean;
  antennaGlow?: boolean;
  wingFreqHz?: number;
}> = ({
  position,
  rotation = [0, 0, 0],
  scale = 1,
  xrayAbdomen = false,
  antennaGlow = false,
  wingFreqHz = 8,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  // Deterministik: sin(frame-based) — dilarang useFrame/delta (SKILL.md §2).
  const flap = Math.sin(t * Math.PI * 2 * wingFreqHz) * 0.95;
  const hover = Math.sin(t * Math.PI * 2 * 1.1) * 0.012;

  const abdomenMat = useXRayMaterial(
    xrayAbdomen
      ? { coreColor: tokens.palette.scientificOverlays.xrayToxinYellow, rimColor: '#FF8A00', intensity: 1.7 }
      : {}
  );
  const antennaMat = useXRayMaterial(
    antennaGlow
      ? { coreColor: tokens.palette.scientificOverlays.xrayToxinYellow, rimColor: '#FFB020', intensity: 1.35 }
      : {}
  );

  return (
    <group position={[position[0], position[1] + hover, position[2]]} rotation={rotation} scale={[scale, scale, scale]}>
      {/* abdomen (X-ray opsional ala video_4 00:25) */}
      <mesh position={[-0.075, 0, 0]} scale={[1.22, 0.7, 0.7]} castShadow>
        <sphereGeometry args={[0.062, 20, 16]} />
        {xrayAbdomen ? (
          <primitive object={abdomenMat} attach="material" />
        ) : (
          <meshStandardMaterial color={PROCEDURAL_MAT.mosquitoBody} roughness={0.62} />
        )}
      </mesh>
      {/* thorax */}
      <mesh position={[0.01, 0.006, 0]} scale={[1.25, 0.95, 0.95]} castShadow>
        <sphereGeometry args={[0.052, 18, 14]} />
        <meshStandardMaterial color={PROCEDURAL_MAT.mosquitoBody} roughness={0.6} />
      </mesh>
      {/* kepala */}
      <mesh position={[0.085, 0.012, 0]} castShadow>
        <sphereGeometry args={[0.034, 16, 12]} />
        <meshStandardMaterial color={PROCEDURAL_MAT.mosquitoBody} roughness={0.55} />
      </mesh>
      {/* proboscis */}
      <mesh position={[0.165, -0.004, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[0.006, 0.0025, 0.13, 8]} />
        <meshStandardMaterial color={PROCEDURAL_MAT.mosquitoLeg} roughness={0.5} />
      </mesh>
      {/* antena (glow opsional ala s02) */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0.125, 0.045, 0.018 * s]} rotation={[-0.5 * s, 0, -0.9]}>
            <cylinderGeometry args={[0.004, 0.002, 0.085, 6]} />
            {antennaGlow ? (
              <primitive object={antennaMat} attach="material" />
            ) : (
              <meshStandardMaterial color={PROCEDURAL_MAT.mosquitoLeg} />
            )}
          </mesh>
          {antennaGlow && (
            <mesh position={[0.152, 0.078, 0.032 * s]}>
              <sphereGeometry args={[0.011, 10, 8]} />
              <primitive object={antennaMat} attach="material" />
            </mesh>
          )}
        </group>
      ))}
      {/* sayap — flutter deterministik sin(frame) */}
      {[-1, 1].map((s) => (
        <group key={`w${s}`} position={[0.005, 0.032, 0.035 * s]} rotation={[flap * s, 0, 0.28 * s]}>
          <mesh rotation={[-Math.PI / 2 + 0.35 * s, 0, 0]} position={[0, 0, 0.082 * s]}>
            <planeGeometry args={[0.21, 0.072]} />
            <meshStandardMaterial
              color={PROCEDURAL_MAT.mosquitoWing}
              transparent
              opacity={0.55}
              side={2}
              roughness={0.15}
              metalness={0.05}
            />
          </mesh>
        </group>
      ))}
      {/* 6 kaki — menapak proporsional (anti-floating) */}
      {[-1, 1].map((s) =>
        [0, 1, 2].map((i) => (
          <mesh
            key={`l${s}${i}`}
            position={[0.045 - i * 0.055, -0.045, 0.052 * s]}
            rotation={[0.85 * s, 0, 0.35 - i * 0.28]}
          >
            <cylinderGeometry args={[0.0045, 0.0028, 0.1, 6]} />
            <meshStandardMaterial color={PROCEDURAL_MAT.mosquitoLeg} />
          </mesh>
        ))
      )}
    </group>
  );
};

/* ------------------------------- StandingFan ---------------------------- */
export const StandingFan: React.FC<{ position?: V3; rotationY?: number }> = ({
  position = [1.6, 0, 0.2],
  rotationY = -Math.PI / 2 + 0.25,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  // Baling-baling deterministik: angle = t * omega (tanpa delta/useFrame).
  const bladeAngle = t * 18;
  const oscillate = Math.sin(t * 0.9) * 0.3;

  return (
    <group position={position} rotation={[0, rotationY + oscillate, 0]}>
      {/* dudukan menempel lantai: y_min == 0.000 (Gate 4) */}
      <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.3, 0.05, 28]} />
        <meshStandardMaterial color={PROCEDURAL_MAT.fanBody} roughness={0.5} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.032, 1.05, 14]} />
        <meshStandardMaterial color={PROCEDURAL_MAT.fanBody} roughness={0.45} metalness={0.2} />
      </mesh>
      {/* kepala + kawat */}
      <group position={[0, 1.18, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.19, 20, 16]} />
          <meshStandardMaterial color={PROCEDURAL_MAT.fanBody} roughness={0.4} metalness={0.25} transparent opacity={0.32} />
        </mesh>
        {/* baling-baling 3 daun */}
        <group rotation={[0, 0, bladeAngle]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]} position={[0, 0, 0.02]} castShadow>
              <boxGeometry args={[0.32, 0.1, 0.012]} />
              <meshStandardMaterial color={PROCEDURAL_MAT.fanBlade} roughness={0.35} metalness={0.3} />
            </mesh>
          ))}
          <mesh position={[0, 0, 0.05]}>
            <sphereGeometry args={[0.05, 12, 10]} />
            <meshStandardMaterial color="#7C8794" metalness={0.5} roughness={0.35} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/* ------------------------------- SkinBlock ------------------------------ */
export const SkinBlock: React.FC<{ position?: V3; showMicrobes?: boolean }> = ({
  position = [0, 0.6, 0],
  showMicrobes = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Titik mikroba & keringat — seeded PRNG (deterministik, SKILL.md §2).
  const { microbes, sweat } = useMemo(() => {
    const rnd = createSeededRandom(4242);
    const ms: V3[] = [];
    for (let i = 0; i < 26; i++) {
      ms.push([(rnd() - 0.5) * 1.5, -0.1 - rnd() * 0.28, 0.505 + rnd() * 0.012]);
    }
    const sw: V3[] = [];
    for (let i = 0; i < 10; i++) {
      sw.push([(rnd() - 0.5) * 1.5, 0.012 + rnd() * 0.01, (rnd() - 0.5) * 0.9]);
    }
    return { microbes: ms, sweat: sw };
  }, []);

  return (
    <group position={position}>
      {/* irisan berlapis (GroundCutaway ala video_1 00:25) — total 0.60m */}
      <group position={[0, 0, 0]}>
        {[
          { name: 'epidermis', thickness: 0.12, color: PROCEDURAL_MAT.skinEpidermis },
          { name: 'dermis', thickness: 0.24, color: PROCEDURAL_MAT.skinDermis },
          { name: 'capillary', thickness: 0.08, color: PROCEDURAL_MAT.skinCapillary },
          { name: 'subcutis', thickness: 0.16, color: PROCEDURAL_MAT.skinSubcutis },
        ].reduce<{ nodes: React.ReactNode[]; cursor: number }>(
          (acc, layer) => {
            const yCenter = acc.cursor - layer.thickness / 2;
            acc.cursor -= layer.thickness;
            acc.nodes.push(
              <mesh key={layer.name} position={[0, yCenter, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.7, layer.thickness, 1.0]} />
                <meshStandardMaterial color={layer.color} roughness={0.82} metalness={0.02} />
              </mesh>
            );
            return acc;
          },
          { nodes: [], cursor: 0 }
        ).nodes}
      </group>
      {/* pori-pori halus di permukaan */}
      <mesh position={[0, 0.004, 0]} receiveShadow>
        <boxGeometry args={[1.7, 0.008, 1.0]} />
        <meshStandardMaterial color="#D8A183" roughness={0.95} />
      </mesh>
      {showMicrobes &&
        microbes.map((p, i) => {
          const pulse = 0.75 + 0.25 * Math.sin(t * 4 + i * 1.7);
          return (
            <mesh key={`m${i}`} position={p} scale={[pulse, pulse, pulse]}>
              <sphereGeometry args={[0.016, 8, 6]} />
              <meshStandardMaterial
                color={PROCEDURAL_MAT.microbeGlow}
                emissive={PROCEDURAL_MAT.microbeGlow}
                emissiveIntensity={1.6}
                transparent
                opacity={0.85}
              />
            </mesh>
          );
        })}
      {sweat.map((p, i) => (
        <mesh key={`s${i}`} position={p} scale={[1, 0.7, 1]}>
          <sphereGeometry args={[0.013, 10, 8]} />
          <meshStandardMaterial color={PROCEDURAL_MAT.sweat} roughness={0.08} metalness={0.1} transparent opacity={0.8} />
        </mesh>
      ))}
    </group>
  );
};

/* ------------------------------- CO2 Plume ------------------------------ */
export const CO2Plume: React.FC<{
  origin: V3;
  count?: number;
  height?: number;
  spread?: number;
  speed?: number;
  seed?: number;
  size?: number;
}> = ({ origin, count = 110, height = 0.85, spread = 0.16, speed = 0.32, seed = 7, size = 0.032 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    return g;
  }, [count]);

  const phases = useMemo(() => {
    const rnd = createSeededRandom(seed);
    return Array.from({ length: count }, () => ({
      phase: rnd(),
      jx: (rnd() - 0.5) * spread,
      jz: (rnd() - 0.5) * spread,
      wobble: rnd() * Math.PI * 2,
    }));
  }, [count, seed, spread]);

  const arr = geom.getAttribute('position') as THREE.BufferAttribute;
  const data = arr.array as Float32Array;
  for (let i = 0; i < count; i++) {
    const p = phases[i];
    const yProgress = (p.phase + t * speed) % 1;
    data[i * 3 + 0] = origin[0] + p.jx * (0.4 + yProgress * 1.6) + Math.sin(t * 1.3 + p.wobble) * 0.03;
    data[i * 3 + 1] = origin[1] + yProgress * height;
    data[i * 3 + 2] = origin[2] + p.jz * (0.4 + yProgress * 1.6) + Math.cos(t * 1.1 + p.wobble) * 0.03;
  }
  arr.needsUpdate = true;

  return (
    <points geometry={geom} frustumCulled={false}>
      <pointsMaterial
        color={tokens.palette.scientificOverlays.co2GasCyan}
        size={size}
        transparent
        opacity={0.42}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
};

/* ------------------------------- AirStreaks ----------------------------- */
export const AirStreaks: React.FC<{
  orientation?: 'vertical' | 'horizontal';
  count?: number;
  seed?: number;
  areaWidth?: number;
  speed?: number;
  color?: string;
  center?: V3;
}> = ({
  orientation = 'vertical',
  count = 12,
  seed = 99,
  areaWidth = 1.6,
  speed = 1.15,
  color = tokens.palette.scientificOverlays.coolAirStreak,
  center = [0, 1.1, -0.25],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const streaks = useMemo(() => {
    const rnd = createSeededRandom(seed);
    return Array.from({ length: count }, () => ({
      x: (rnd() - 0.5) * areaWidth,
      z: (rnd() - 0.5) * areaWidth * 0.8,
      phase: rnd(),
      len: 0.32 + rnd() * 0.5,
    }));
  }, [count, seed, areaWidth]);

  return (
    <group position={center}>
      {streaks.map((s, i) => {
        const travel = ((s.phase + t * speed * 0.55) % 1) - 0.5;
        const pos: V3 =
          orientation === 'vertical'
            ? [s.x, travel * 1.7, s.z]
            : [travel * 2.3, (s.phase - 0.5) * 0.9, s.z];
        return (
          <mesh key={i} position={pos} rotation={orientation === 'vertical' ? [0, 0, 0] : [0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.009, s.len, 0.009]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.24}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        );
      })}
    </group>
  );
};

/* --------------------- Blood Type Compare (s06, ala video_6) -------------- */
export const BloodCompareSet: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const bobA = Math.sin(t * 1.4) * 0.02;
  const bobB = Math.sin(t * 1.4 + 1.2) * 0.02;

  const { swarmO, swarmA } = useMemo(() => {
    const rnd = createSeededRandom(777);
    const mk = (n: number, cx: number): V3[] =>
      Array.from({ length: n }, () => [
        cx + (rnd() - 0.5) * 0.55,
        0.72 + rnd() * 0.62,
        (rnd() - 0.5) * 0.55,
      ]);
    // Catatan framing 9:16: horizontal FOV hanya ±0.57m @ 2.9m — pedestal di ±0.42
    // agar split-compare (O vs A) terbaca penuh dalam frame.
    return { swarmO: mk(14, -0.42), swarmA: mk(4, 0.42) };
  }, []);

  const Drop: React.FC<{ x: number; bob: number; label: string }> = ({ x, bob, label }) => (
    <group position={[x, 0, 0]}>
      {/* pedestal */}
      <mesh position={[0, 0.11, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.4, 0.22, 26]} />
        <meshStandardMaterial color={PROCEDURAL_MAT.pedestal} roughness={0.55} metalness={0.3} />
      </mesh>
      {/* tetes darah */}
      <group position={[0, 0.62 + bob, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.17, 22, 18]} />
          <meshStandardMaterial color={PROCEDURAL_MAT.dropletRed} roughness={0.22} metalness={0.12} />
        </mesh>
        <mesh position={[0, -0.2, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.11, 0.22, 18]} />
          <meshStandardMaterial color={PROCEDURAL_MAT.dropletRed} roughness={0.22} metalness={0.12} />
        </mesh>
      </group>
      {/* plat label */}
      <mesh position={[0, 0.27, 0.34]} rotation={[-0.5, 0, 0]}>
        <boxGeometry args={[0.34, 0.16, 0.02]} />
        <meshStandardMaterial color={tokens.palette.environmentMoods.studioComparison.neutralWhite} roughness={0.6} />
      </mesh>
      <group position={[0, 0, 0]} name={label} />
    </group>
  );

  return (
    <group>
      <Drop x={-0.42} bob={bobA} label="O" />
      <Drop x={0.42} bob={bobB} label="A" />
      {/* gerombolan mini nyamuk: sisi O jauh lebih ramai (storyboard qaCheck) */}
      {swarmO.map((p, i) => (
        <MiniSkeeter key={`o${i}`} position={p} phase={i * 1.31} />
      ))}
      {swarmA.map((p, i) => (
        <MiniSkeeter key={`a${i}`} position={p} phase={i * 2.17} />
      ))}
    </group>
  );
};

const MiniSkeeter: React.FC<{ position: V3; phase: number }> = ({ position, phase }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <mesh
      position={[
        position[0] + Math.sin(t * 1.8 + phase) * 0.06,
        position[1] + Math.sin(t * 2.3 + phase * 1.7) * 0.05,
        position[2] + Math.cos(t * 1.5 + phase) * 0.06,
      ]}
      rotation={[0, phase, Math.sin(t * 3 + phase) * 0.3]}
    >
      <boxGeometry args={[0.055, 0.02, 0.022]} />
      <meshStandardMaterial color={PROCEDURAL_MAT.mosquitoBody} roughness={0.6} />
    </mesh>
  );
};

/* --------------------------- Gobo window beams --------------------------- */
export const GoboBeams: React.FC<{ alpha?: number }> = ({
  alpha = tokens.palette.environmentMoods.morningWindow.goboShadowAlpha,
}) => (
  <group>
    {/* berkas cahaya jendela diagonal */}
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[-1.35 + i * 0.55, 0.9, -0.75 + i * 0.4]} rotation={[0, 0, -0.62]}>
        <planeGeometry args={[0.34, 3.4]} />
        <meshBasicMaterial
          color={tokens.palette.environmentMoods.morningWindow.windowBeamColor}
          transparent
          opacity={0.16}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    ))}
    {/* bayangan gobo garis di lantai */}
    {[0, 1, 2, 3].map((i) => (
      <mesh key={`g${i}`} position={[-1.5 + i * 0.72, 0.012, -0.45 + i * 0.34]} rotation={[-Math.PI / 2, 0, -0.5]}>
        <planeGeometry args={[0.16, 3.2]} />
        <meshBasicMaterial color="#2B2118" transparent opacity={alpha} depthWrite={false} />
      </mesh>
    ))}
  </group>
);

/* --------------------------- Ground snap helper -------------------------- */
/** Penempatan objek hero di atas lantai — terikat sampleTerrainHeight (Gate 4). */
export function groundPlace(x: number, z: number, opts?: Parameters<typeof sampleTerrainHeight>[2]): V3 {
  return [x, sampleTerrainHeight(x, z, opts), z];
}
