import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate, Easing } from 'remotion';
import { TargetRing } from '../components/TargetRing';
import {
  AirStreaks,
  Bed,
  BloodCompareSet,
  CO2Plume,
  CeilingLamp,
  FloorAndWalls,
  GoboBeams,
  Mosquito,
  SceneEnvironment,
  ShotCamera,
  SkinBlock,
  StandingFan,
  WindowFrame,
  PROCEDURAL_MAT,
} from './kit';
import type { StoryboardShot, V3 } from '../lib/types';

type SceneProps = {
  shot: StoryboardShot;
  durationInFrames: number;
  fovKick: number;
};

/** Positioning tetap (meter, Y-up) — dikunci agar kamera storyboard selalu pas. */
const POS = {
  mosquitoHero: [0, 1.02, -0.35] as V3,
  sleeperA: [-0.75, 0, 0] as V3,
  mouthA: [-0.75, 0.64, -1.02] as V3,
  // Kipas harus tetap terlihat sepanjang tracking kamera s09 (kamera lewat di
  // x -1.45..1.15, z=1.85) — taruh di depan-kanan subjek, bukan di jalur lensa.
  fan: [0.55, 0, 0.5] as V3,
};

const easeShot = (p: number) => Easing.bezier(0.22, 1, 0.36, 1)(p);

/* ============================ s00 — Hook / Thumbnail ==================== */
const S00Hook: React.FC<SceneProps> = ({ shot, durationInFrames, fovKick }) => {
  const ring = shot.rings?.[0];
  return (
    <>
      <SceneEnvironment mood="indoorNightBedroom" />
      <ShotCamera shot={shot} durationInFrames={durationInFrames} fovKick={fovKick} />
      <FloorAndWalls mood="indoorNightBedroom" />
      <WindowFrame />
      <CeilingLamp />
      <Bed x={POS.sleeperA[0]} shirtColor={PROCEDURAL_MAT.shirtDark} />
      <Bed x={0.75} shirtColor={PROCEDURAL_MAT.shirtWhite} />
      <Mosquito position={POS.mosquitoHero} rotation={[0, -0.5, 0.08]} scale={1} antennaGlow />
      {ring && <TargetRing position={POS.mosquitoHero} radius={ring.radius} double={ring.double} />}
    </>
  );
};

/* ============================ s01 — CO₂ magnet ========================= */
const S01Co2: React.FC<SceneProps> = ({ shot, durationInFrames, fovKick }) => (
  <>
    <SceneEnvironment mood="indoorNightBedroom" />
    <ShotCamera shot={shot} durationInFrames={durationInFrames} fovKick={fovKick} />
    <FloorAndWalls mood="indoorNightBedroom" />
    <WindowFrame />
    <CeilingLamp />
    <Bed x={POS.sleeperA[0]} shirtColor={PROCEDURAL_MAT.shirtDark} />
    <Bed x={0.75} shirtColor={PROCEDURAL_MAT.shirtWhite} />
    {/* plume CO₂ dari mulut karakter A — 3x lebih padat (storyboard qaCheck) */}
    <CO2Plume origin={POS.mouthA} count={230} height={0.95} spread={0.14} speed={0.3} seed={11} />
    <Mosquito position={[0.28, 1.18, -0.15]} rotation={[0, -2.2, 0.1]} scale={0.85} />
  </>
);

/* ============================ s02 — Radar antenna ====================== */
const S02Radar: React.FC<SceneProps> = ({ shot, durationInFrames, fovKick }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: easeShot,
  });
  // Jejak penerbangan deterministik menuju target kamera storyboard.
  const mx = interpolate(p, [0, 1], [0.35, -0.12]) + Math.sin(p * Math.PI * 3) * 0.08;
  const my = interpolate(p, [0, 1], [1.35, 1.12]) + Math.sin(p * Math.PI * 4) * 0.05;
  const mz = interpolate(p, [0, 1], [0.35, -0.22]);
  const pos: V3 = [mx, my, mz];
  const ring = shot.rings?.[0];
  return (
    <>
      <SceneEnvironment mood="indoorNightBedroom" />
      <ShotCamera shot={shot} durationInFrames={durationInFrames} fovKick={fovKick} />
      <FloorAndWalls mood="indoorNightBedroom" />
      <WindowFrame />
      <CeilingLamp />
      <Bed x={POS.sleeperA[0]} shirtColor={PROCEDURAL_MAT.shirtDark} />
      <Bed x={0.75} shirtColor={PROCEDURAL_MAT.shirtWhite} />
      <Mosquito position={pos} rotation={[0, -1.2 + p * 1.4, 0.12]} antennaGlow />
      {/* sonar emission lines dari antena */}
      <TargetRing position={pos} radius={0.075} double={false} pulsePeriodFrames={28} />
      {ring && <TargetRing position={pos} radius={ring.radius} double={ring.double} />}
    </>
  );
};

/* ============================ s03 — Slap miss ========================== */
const S03Slap: React.FC<SceneProps> = ({ shot, durationInFrames, fovKick }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const p = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  // Tangan menepak: lintasan membusur — WAJIB jarak ke pusat torso >= 0.24m
  // (pusat torso A = [-0.75, 0.55, -0.71]; jarak terdekat lintasan ≈ 0.42m ✓).
  const hand: V3 = [
    interpolate(p, [0, 1], [-0.55, -0.18]),
    interpolate(p, [0, 1], [0.9, 1.06]) + Math.sin(p * Math.PI) * 0.1,
    interpolate(p, [0, 1], [-0.6, -0.36]),
  ];
  // Nyamuk kabur duluan karena dorongan angin telapak (anti-clip: tangan tak pernah menyentuh badan).
  const dodge = interpolate(p, [0.25, 0.85], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const mos: V3 = [0.02 + dodge * 0.55, 1.02 + dodge * 0.12 + Math.sin(t * 6) * 0.015, -0.33 + dodge * 0.05];
  return (
    <>
      <SceneEnvironment mood="indoorNightBedroom" />
      <ShotCamera shot={shot} durationInFrames={durationInFrames} fovKick={fovKick} />
      <FloorAndWalls mood="indoorNightBedroom" />
      <CeilingLamp />
      <Bed x={POS.sleeperA[0]} shirtColor={PROCEDURAL_MAT.shirtDark} />
      {/* lengan + telapak (animasi aman, clearance 0.42m) */}
      <group position={hand} rotation={[0.35, 0, -0.7 + p * 1.1]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[-0.16, -0.1, -0.1]} castShadow>
          <cylinderGeometry args={[0.052, 0.046, 0.42, 14]} />
          <meshStandardMaterial color={PROCEDURAL_MAT.skin} roughness={0.7} />
        </mesh>
        <mesh scale={[1.15, 0.55, 0.9]} castShadow>
          <sphereGeometry args={[0.085, 18, 14]} />
          <meshStandardMaterial color={PROCEDURAL_MAT.skin} roughness={0.68} />
        </mesh>
      </group>
      <AirStreaks orientation="vertical" count={14} center={[0.15, 1.05, -0.3]} speed={1.6} areaWidth={1.2} />
      <Mosquito position={mos} rotation={[0, -0.9 - dodge * 0.8, 0.2]} scale={0.9} wingFreqHz={11} />
    </>
  );
};

/* ============================ s04 — Thermal & lactic =================== */
const S04Thermal: React.FC<SceneProps> = ({ shot, durationInFrames, fovKick }) => {
  const frame = useCurrentFrame();
  const glow = 1 + Math.sin((frame / 30) * Math.PI * 2 * 0.5) * 0.08;
  void glow;
  return (
    <>
      <SceneEnvironment mood="indoorNightBedroom" />
      <ShotCamera shot={shot} durationInFrames={durationInFrames} fovKick={fovKick} />
      <FloorAndWalls mood="indoorNightBedroom" />
      <CeilingLamp />
      {/* A panas (oranye-merah) vs B dingin (biru redup) — fresnel thermal x-ray */}
      <Bed x={POS.sleeperA[0]} shirtColor={PROCEDURAL_MAT.shirtDark} showShirt thermal="hot" />
      <Bed x={0.75} shirtColor={PROCEDURAL_MAT.shirtWhite} showShirt thermal="cool" />
      <CO2Plume origin={POS.mouthA} count={90} height={0.8} spread={0.12} speed={0.26} seed={21} size={0.026} />
      <Mosquito position={[0.1, 1.14, -0.18]} rotation={[0, -1.8, 0.1]} scale={0.8} xrayAbdomen />
    </>
  );
};

/* ============================ s05 — Skin cutaway ======================= */
const S05Skin: React.FC<SceneProps> = ({ shot, durationInFrames, fovKick }) => (
  <>
    <SceneEnvironment mood="studioComparison" />
    <ShotCamera shot={shot} durationInFrames={durationInFrames} fovKick={fovKick} />
    <SkinBlock position={[0, 0.6, 0]} showMicrobes />
  </>
);

/* ============================ s06 — Blood type compare ================= */
const S06Blood: React.FC<SceneProps> = ({ shot, durationInFrames, fovKick }) => (
  <>
    <SceneEnvironment mood="studioComparison" />
    <ShotCamera shot={shot} durationInFrames={durationInFrames} fovKick={fovKick} />
    <BloodCompareSet />
  </>
);

/* ============================ s07 — X-ray abdomen ====================== */
const S07Xray: React.FC<SceneProps> = ({ shot, durationInFrames, fovKick }) => {
  const ring = shot.rings?.[0];
  // Framing macro (audit proyeksi kamera menyeluruh): kamera storyboard (y≈0.55)
  // nyaris menyisir permukaan blok setinggi 0.60m — blok DITURUNKAN ke top
  // y=0.42 agar kamera memandang tepi irisan dari atas. Nyamuk berdiri tepat di
  // poros target [0,0.48,0]: center y=0.472, ujung kaki y≈0.420 menyentuh kulit.
  const mosPos: V3 = [0, 0.472, 0.02];
  return (
    <>
      <SceneEnvironment mood="indoorNightBedroom" />
      <ShotCamera shot={shot} durationInFrames={durationInFrames} fovKick={fovKick} />
      <SkinBlock position={[0, 0.42, 0]} showMicrobes={false} />
      <Mosquito position={mosPos} rotation={[0, 0.35, 0]} scale={0.55} xrayAbdomen antennaGlow />
      {ring && <TargetRing position={[0, 0.428, 0.02]} radius={ring.radius} double={ring.double} />}
    </>
  );
};

/* ============================ s08 — Dark clothes ======================= */
const S08Dark: React.FC<SceneProps> = ({ shot, durationInFrames, fovKick }) => (
  <>
    <SceneEnvironment mood="indoorNightBedroom" />
    <ShotCamera shot={shot} durationInFrames={durationInFrames} fovKick={fovKick} />
    <FloorAndWalls mood="indoorNightBedroom" />
    <CeilingLamp />
    <WindowFrame />
    {/* Kontras siluet: baju hitam (A) vs kaos putih (B) — terlihat jelas dari atas */}
    <Bed x={POS.sleeperA[0]} shirtColor={PROCEDURAL_MAT.shirtDark} showShirt />
    <Bed x={0.75} shirtColor={PROCEDURAL_MAT.shirtWhite} showShirt />
    <Mosquito position={[0.12, 1.15, -0.2]} rotation={[0, -1.1, 0.15]} scale={0.7} />
  </>
);

/* ============================ s09 — Fan solution ======================= */
const S09Fan: React.FC<SceneProps> = ({ shot, durationInFrames, fovKick }) => (
  <>
    <SceneEnvironment mood="morningTransition" />
    <ShotCamera shot={shot} durationInFrames={durationInFrames} fovKick={fovKick} />
    <FloorAndWalls mood="morningTransition" />
    <WindowFrame glow />
    <CeilingLamp warm={false} />
    <Bed x={POS.sleeperA[0]} shirtColor={PROCEDURAL_MAT.shirtDark} />
    <Bed x={0.75} shirtColor={PROCEDURAL_MAT.shirtWhite} />
    <StandingFan position={POS.fan} />
    {/* Arus angin kipas memecah & mendorong jejak CO₂ menjauh */}
    <group rotation={[0, Math.PI, 0]}>
      <AirStreaks orientation="horizontal" count={16} center={[0.55, 1.05, -0.25]} speed={1.5} areaWidth={1.9} />
    </group>
    <CO2Plume origin={POS.mouthA} count={70} height={0.7} spread={0.2} speed={0.5} seed={33} size={0.024} />
    <Mosquito position={[-0.35, 1.16, -0.1]} rotation={[0, 1.9, -0.18]} scale={0.72} wingFreqHz={10} />
  </>
);

/* ============================ s10 — Punchline outro ==================== */
const S10Outro: React.FC<SceneProps> = ({ shot, durationInFrames, fovKick }) => {
  const ring = shot.rings?.[0];
  return (
    <>
      <SceneEnvironment mood="morningWindow" />
      <ShotCamera shot={shot} durationInFrames={durationInFrames} fovKick={fovKick} />
      <FloorAndWalls mood="morningWindow" />
      <WindowFrame glow />
      <GoboBeams />
      <CeilingLamp warm={false} />
      <Bed x={POS.sleeperA[0]} shirtColor={PROCEDURAL_MAT.shirtDark} />
      <Bed x={0.75} shirtColor={PROCEDURAL_MAT.shirtWhite} />
      <Mosquito position={POS.mosquitoHero} rotation={[0, -0.35, 0.06]} scale={0.92} />
      {ring && <TargetRing position={POS.mosquitoHero} radius={ring.radius} double={ring.double} />}
    </>
  );
};

/* ------------------------------- Router -------------------------------- */
const SCENES: Record<string, React.FC<SceneProps>> = {
  s00_hook_thumbnail: S00Hook,
  s01_co2_magnet: S01Co2,
  s02_radar_antenna: S02Radar,
  s03_slap_miss: S03Slap,
  s04_thermal_and_lactic: S04Thermal,
  s05_skin_cutaway: S05Skin,
  s06_blood_type_compare: S06Blood,
  s07_only_female: S07Xray,
  s08_dark_clothes: S08Dark,
  s09_fan_solution: S09Fan,
  s10_punchline_outro: S10Outro,
};

export const SceneRouter: React.FC<SceneProps> = (props) => {
  const Comp = SCENES[props.shot.shotId];
  if (!Comp) {
    console.warn(`[scenes] shotId tak dikenal: ${props.shot.shotId}`);
    return null;
  }
  return <Comp {...props} />;
};
