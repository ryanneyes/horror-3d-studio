import React, { useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import tokens from '../../design_tokens.json';
import { FaceExpression, useFaceDecalTexture } from './FaceDecalCanvas';

export type CharacterVariant = 'riko' | 'kimo_dog' | 'grandma' | 'mayor';
export type CharacterAnim =
  | 'idle'
  | 'walk'
  | 'panic_run'
  | 'wave'
  | 'jump_happy'
  | 'shock'
  | 'speech_megaphone'
  | 'cry_hold_hat'
  | 'sleep'
  | 'trot';

interface BlockyCharacterProps {
  variant: CharacterVariant;
  position: [number, number, number];
  rotationYDeg?: number;
  anim?: CharacterAnim;
  face?: FaceExpression;
  outfit?: 'default' | 'winter';
  mouthOpen?: number;
  holdingLantern?: boolean;
}

/**
 * Blocky-toy humanoid / quadruped rig.
 *
 * Rig rules (SKILL.md §2/§3, patterns from dimasma0305/blockrig — REPO_REFERENCES.md):
 *  - Root origin = SOLE BOTTOM at local y = 0 (storyboard pos.y is the floor underfoot).
 *  - All body parts are RoundedBoxGeometry (never raw BoxGeometry) so rim light catches bevels.
 *  - Joints pivot INSIDE the neighboring volume (hips y=0.82 inside leg/torso seam,
 *    shoulders y=0.52·x inside torso) so limbs never detach when bent (no clipping gaps).
 *  - Face = CanvasTexture on a plane just in front of the head (z-offset + polygonOffset
 *    => no z-fighting), unlit (toneMapped=false) so decals never blow out under bloom.
 *  - Every grounded pose draws a radial contact shadow disc at y = 0.008.
 *  - ALL motion = pure function of useCurrentFrame() — no delta timers, no Math.random().
 */
export const BlockyCharacter: React.FC<BlockyCharacterProps> = ({
  variant,
  position,
  rotationYDeg = 0,
  anim = 'idle',
  face = 'neutral',
  outfit = 'default',
  mouthOpen = 0,
  holdingLantern = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Deterministic blink cycle
  const blinkMod = frame % tokens.motion.blinkIntervalFrames;
  const isBlinking = blinkMod < tokens.motion.blinkDurationFrames;

  // Reusable beveled geometries (never sharp raw cubes!)
  const geos = useMemo(
    () => ({
      head: new RoundedBoxGeometry(0.68, 0.64, 0.62, 4, 0.06),
      torso: new RoundedBoxGeometry(0.86, 0.88, 0.44, 4, 0.08),
      arm: new RoundedBoxGeometry(0.32, 0.78, 0.34, 4, 0.07),
      leg: new RoundedBoxGeometry(0.38, 0.72, 0.42, 4, 0.07),
      shoe: new RoundedBoxGeometry(0.4, 0.18, 0.56, 3, 0.06),
      shadow: new THREE.CircleGeometry(0.66, 24),
      // face decal carrier sits proud of the head front plane (anti z-fighting)
      facePlane: new THREE.PlaneGeometry(0.58, 0.54),
      // accessories
      hatBrim: new RoundedBoxGeometry(0.5, 0.06, 0.5, 2, 0.02),
      hatCrown: new RoundedBoxGeometry(0.34, 0.3, 0.34, 3, 0.04),
      hatBand: new RoundedBoxGeometry(0.36, 0.08, 0.36, 2, 0.02),
      sash: new RoundedBoxGeometry(0.18, 1.0, 0.05, 2, 0.02),
      hairCap: new RoundedBoxGeometry(0.6, 0.17, 0.52, 3, 0.07),
      hairSpike: new RoundedBoxGeometry(0.15, 0.2, 0.15, 2, 0.05),
      scarf: new RoundedBoxGeometry(0.72, 0.14, 0.5, 3, 0.05),
      scarfTail: new RoundedBoxGeometry(0.15, 0.4, 0.09, 2, 0.04),
      emblem: new THREE.CircleGeometry(0.16, 24),
      pearl: new THREE.SphereGeometry(0.045, 10, 10),
      megaphone: new THREE.ConeGeometry(0.16, 0.32, 16, 1, true),
      lanternBody: new RoundedBoxGeometry(0.2, 0.26, 0.2, 3, 0.05),
      lanternGlass: new RoundedBoxGeometry(0.12, 0.16, 0.12, 2, 0.03),
      lanternHandle: new THREE.TorusGeometry(0.09, 0.02, 8, 16, Math.PI),
      lanternCone: new THREE.ConeGeometry(0.55, 1.2, 16, 1, true),
      // dog rig
      dogBody: new RoundedBoxGeometry(0.46, 0.36, 0.72, 3, 0.08),
      dogHead: new RoundedBoxGeometry(0.46, 0.42, 0.42, 3, 0.09),
      dogSnout: new RoundedBoxGeometry(0.24, 0.18, 0.18, 3, 0.05),
      dogNose: new RoundedBoxGeometry(0.1, 0.08, 0.06, 2, 0.02),
      dogCollar: new RoundedBoxGeometry(0.5, 0.09, 0.12, 2, 0.035),
      dogEar: new RoundedBoxGeometry(0.1, 0.34, 0.18, 3, 0.045),
      dogLeg: new RoundedBoxGeometry(0.14, 0.28, 0.14, 3, 0.04),
      dogEyeWhite: new THREE.SphereGeometry(0.058, 12, 12),
      dogEyePupil: new THREE.SphereGeometry(0.034, 10, 10),
      dogEyeGlint: new THREE.SphereGeometry(0.014, 8, 8),
    }),
    []
  );

  const isDog = variant === 'kimo_dog';

  const pal =
    variant === 'grandma'
      ? tokens.palette.characters.grandma
      : variant === 'mayor'
      ? tokens.palette.characters.mayor
      : tokens.palette.characters.riko;

  const skinColor = isDog ? tokens.palette.characters.kimo_dog.furMain : pal.skin;

  // Face decal hook MUST run unconditionally (rules of hooks) — dog simply ignores it.
  const faceTexture = useFaceDecalTexture({
    expression: face,
    skinColor,
    isBlinking,
    mouthOpen,
    hasBlush: true,
    hasMustache: variant === 'mayor',
    hasGlasses: variant === 'grandma',
  });

  // ------------------------------------------------------------------ DOG
  if (isDog) {
    const p = tokens.palette.characters.kimo_dog;
    const bounce =
      anim === 'jump_happy'
        ? Math.abs(Math.sin(t * 7.5)) * 0.055
        : anim === 'trot'
        ? Math.abs(Math.sin(t * 11)) * 0.045
        : Math.abs(Math.sin(t * 3.0)) * 0.01;
    const earFlap = Math.sin(t * (anim === 'jump_happy' ? 14 : 6)) * 0.35;

    return (
      <group
        position={[position[0], position[1], position[2]]}
        rotation={[0, (rotationYDeg * Math.PI) / 180, 0]}
      >
        {/* Contact Shadow — never bounces, keeps the dog grounded */}
        <mesh
          geometry={geos.shadow}
          position={[0, 0.008, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[0.85, 1.1, 1]}
        >
          <meshBasicMaterial color="#000000" transparent opacity={0.28} />
        </mesh>

        <group position={[0, 0.32 + bounce, 0]}>
          {/* Body */}
          <mesh geometry={geos.dogBody} castShadow receiveShadow>
            <meshStandardMaterial color={p.furMain} roughness={0.78} />
          </mesh>
          {/* Red Collar */}
          <mesh geometry={geos.dogCollar} position={[0, 0.14, 0.28]}>
            <meshStandardMaterial color={p.collar} roughness={0.4} />
          </mesh>
          {/* Head */}
          <group position={[0, 0.34, 0.36]}>
            <mesh geometry={geos.dogHead} castShadow>
              <meshStandardMaterial color={p.furMain} roughness={0.75} />
            </mesh>
            {/* Snout */}
            <mesh geometry={geos.dogSnout} position={[0, -0.08, 0.24]}>
              <meshStandardMaterial color={p.furSnout} roughness={0.8} />
            </mesh>
            <mesh geometry={geos.dogNose} position={[0, -0.02, 0.34]}>
              <meshStandardMaterial color={p.nose} roughness={0.25} />
            </mesh>
            {/* Eyes — sclera + inset pupil + catchlight (never hollow black dots) */}
            {[-0.13, 0.13].map((ex) => (
              <group key={ex} position={[ex, 0.09, 0.2]}>
                <mesh geometry={geos.dogEyeWhite}>
                  <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
                </mesh>
                <mesh geometry={geos.dogEyePupil} position={[0, 0, 0.05]}>
                  <meshBasicMaterial color="#121318" />
                </mesh>
                <mesh geometry={geos.dogEyeGlint} position={[-0.012, 0.016, 0.078]}>
                  <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
                </mesh>
              </group>
            ))}
            {/* Floppy Ears — hinged at the skull, bounce vertically */}
            <group position={[-0.27, 0.0, 0.0]} rotation={[0, 0, 0.3 + earFlap]}>
              <mesh geometry={geos.dogEar} position={[0, -0.17, 0]}>
                <meshStandardMaterial color={p.earInner} roughness={0.82} />
              </mesh>
            </group>
            <group position={[0.27, 0.0, 0.0]} rotation={[0, 0, -0.3 - earFlap]}>
              <mesh geometry={geos.dogEar} position={[0, -0.17, 0]}>
                <meshStandardMaterial color={p.earInner} roughness={0.82} />
              </mesh>
            </group>
          </group>
          {/* 4 Legs — counter-bobbed so rounded soles stay planted on the plaza */}
          {[
            [-0.15, -0.22 - bounce, 0.22],
            [0.15, -0.22 - bounce, 0.22],
            [-0.15, -0.22 - bounce, -0.22],
            [0.15, -0.22 - bounce, -0.22],
          ].map((lp, idx) => (
            <mesh key={idx} geometry={geos.dogLeg} position={lp as [number, number, number]} castShadow>
              <meshStandardMaterial color={p.furMain} roughness={0.8} />
            </mesh>
          ))}
        </group>
      </group>
    );
  }

  // -------------------------------------------------------------- HUMANOID
  const torsoColor =
    variant === 'grandma'
      ? tokens.palette.characters.grandma.sweater
      : variant === 'mayor'
      ? tokens.palette.characters.mayor.suit
      : outfit === 'winter'
      ? tokens.palette.characters.riko.winterJacket
      : tokens.palette.characters.riko.shirt;

  const pantsColor =
    variant === 'mayor'
      ? tokens.palette.characters.mayor.suit
      : variant === 'grandma'
      ? '#6A44A0' // derived: grandma sweater #8A5CC2 darkened for legs/skirt
      : tokens.palette.characters.riko.pants;

  const shoesColor =
    variant === 'mayor'
      ? tokens.palette.characters.mayor.topHat
      : variant === 'grandma'
      ? '#5B4A7A'
      : tokens.palette.characters.riko.shoes;

  const handColor =
    outfit === 'winter' && variant === 'riko'
      ? tokens.palette.characters.riko.winterMittens
      : pal.skin;

  // Deterministic motion curves (frame-derived only)
  let walkAmp = 0;
  let speed = 3;
  let bodyBob = Math.sin(t * 2.8) * 0.02;
  let rightArmRotX = 0;
  let leftArmRotX = 0;
  let rightArmRotZ = 0;
  let leftArmRotZ = 0;
  let headTiltX = 0;
  let headTiltZ = 0;
  let rootTiltX = 0;

  if (anim === 'walk' || anim === 'trot') {
    walkAmp = anim === 'walk' ? 0.45 : 0.35;
    speed = anim === 'walk' ? 7.5 : 9.5;
    bodyBob = Math.abs(Math.sin(t * speed)) * 0.06;
    rootTiltX = 0.04;
  } else if (anim === 'panic_run') {
    walkAmp = 0.6;
    speed = 12;
    bodyBob = Math.abs(Math.sin(t * speed)) * 0.09;
    headTiltX = 0.12;
    rootTiltX = 0.14;
  } else if (anim === 'wave') {
    rightArmRotX = -2.4 + Math.sin(t * 10) * 0.25;
    rightArmRotZ = -0.35 + Math.cos(t * 10) * 0.2;
    bodyBob = Math.sin(t * 4) * 0.03;
  } else if (anim === 'jump_happy') {
    bodyBob = Math.abs(Math.sin(t * 8)) * 0.3;
    rightArmRotX = -2.0;
    leftArmRotX = -2.0;
    rightArmRotZ = -0.3;
    leftArmRotZ = 0.3;
  } else if (anim === 'shock') {
    rightArmRotX = -2.1;
    leftArmRotX = -2.1;
    rightArmRotZ = -0.35;
    leftArmRotZ = 0.35;
    bodyBob = Math.abs(Math.sin(t * 9)) * 0.05;
    headTiltX = -0.08;
  } else if (anim === 'speech_megaphone') {
    rightArmRotX = -1.3;
    rightArmRotZ = 0.25;
    bodyBob = Math.sin(t * 5) * 0.025;
  } else if (anim === 'cry_hold_hat') {
    rightArmRotX = -1.0;
    leftArmRotX = -1.0;
    rightArmRotZ = 0.35;
    leftArmRotZ = -0.35;
    headTiltX = 0.18 + Math.sin(t * 12) * 0.03;
  } else if (anim === 'sleep') {
    headTiltX = 0.34;
    headTiltZ = 0.15;
    rootTiltX = 0.1;
    leftArmRotX = 0.14;
    rightArmRotX = 0.1;
    leftArmRotZ = 0.16;
    rightArmRotZ = -0.13;
    bodyBob = Math.sin(t * 1.4) * 0.018;
  }

  // Quarter-phase gait: when one leg is at max swing the other is vertical
  // (planted), so at least one shoe always kisses the floor — no float frames.
  const leftLegRot = Math.sin(t * speed) * walkAmp;
  const rightLegRot = Math.cos(t * speed) * walkAmp;
  if (anim === 'walk' || anim === 'panic_run' || anim === 'trot') {
    leftArmRotX = -Math.sin(t * speed) * walkAmp * 0.85;
    rightArmRotX = holdingLantern ? -1.15 : Math.sin(t * speed) * walkAmp * 0.85;
  }

  const yaw = (rotationYDeg * Math.PI) / 180;

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, yaw, 0]}>
      {/* Ground Contact Shadow (eliminates floating sticker look) */}
      <mesh
        geometry={geos.shadow}
        position={[0, 0.008, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <meshBasicMaterial color="#000000" transparent opacity={0.32} />
      </mesh>

      {/* Legs live at the ROOT (never bobbed): soles always kiss the plaza */}
      <group position={[-0.21, 0.82, 0]} rotation={[leftLegRot, 0, 0]}>
        <mesh geometry={geos.leg} position={[0, -0.36, 0]} castShadow>
          <meshStandardMaterial color={pantsColor} roughness={0.62} />
        </mesh>
        <mesh geometry={geos.shoe} position={[0, -0.72, 0.08]} castShadow>
          <meshStandardMaterial color={shoesColor} roughness={0.35} />
        </mesh>
      </group>

      <group position={[0.21, 0.82, 0]} rotation={[rightLegRot, 0, 0]}>
        <mesh geometry={geos.leg} position={[0, -0.36, 0]} castShadow>
          <meshStandardMaterial color={pantsColor} roughness={0.62} />
        </mesh>
        <mesh geometry={geos.shoe} position={[0, -0.72, 0.08]} castShadow>
          <meshStandardMaterial color={shoesColor} roughness={0.35} />
        </mesh>
      </group>

      {/* bodyBob shifts torso + head + arms only — feet stay planted */}
      <group position={[0, bodyBob, 0]} rotation={[rootTiltX, 0, 0]}>
        {/* Torso (spans y 0.80 .. 1.68 — shoulders and neck live inside this volume) */}
        <group position={[0, 1.24, 0]}>
          <mesh geometry={geos.torso} castShadow receiveShadow>
            <meshStandardMaterial
              color={torsoColor}
              roughness={tokens.materials.toyPlastic.roughness}
              metalness={tokens.materials.toyPlastic.metalness}
            />
          </mesh>

          {/* Hero Star Emblem (Riko default outfit) */}
          {variant === 'riko' && outfit === 'default' && (
            <mesh geometry={geos.emblem} position={[0, 0.14, 0.228]}>
              <meshStandardMaterial
                color={tokens.palette.characters.riko.emblem}
                roughness={0.3}
                emissive={tokens.palette.characters.riko.emblem}
                emissiveIntensity={0.12}
              />
            </mesh>
          )}

          {/* Mayor red diagonal sash */}
          {variant === 'mayor' && (
            <mesh geometry={geos.sash} position={[0, 0, 0.23]} rotation={[0, 0, 0.55]}>
              <meshStandardMaterial
                color={tokens.palette.characters.mayor.sash}
                roughness={0.6}
              />
            </mesh>
          )}

          {/* Grandma pearl necklace — rests on the upper chest, clear of the chin */}
          {variant === 'grandma' &&
            [-1.0, -0.5, 0, 0.5, 1.0].map((a, i) => (
              <mesh
                key={i}
                geometry={geos.pearl}
                position={[Math.sin(a) * 0.31, 0.36, Math.cos(a) * 0.31]}
              >
                <meshStandardMaterial
                  color={tokens.palette.characters.grandma.pearls}
                  roughness={0.15}
                  metalness={0.05}
                />
              </mesh>
            ))}

          {/* Winter scarf (Riko winter outfit) */}
          {variant === 'riko' && outfit === 'winter' && (
            <>
              <mesh geometry={geos.scarf} position={[0, 0.47, 0]}>
                <meshStandardMaterial
                  color={tokens.palette.characters.riko.winterScarf}
                  roughness={0.85}
                />
              </mesh>
              <mesh geometry={geos.scarfTail} position={[0.2, 0.28, 0.2]}>
                <meshStandardMaterial
                  color={tokens.palette.characters.riko.winterScarf}
                  roughness={0.85}
                />
              </mesh>
            </>
          )}

          {/* -------- Arms: shoulder pivots INSIDE the torso top corners (y≈1.58) -------- */}
          <group position={[-0.5, 0.34, 0]} rotation={[leftArmRotX, 0, leftArmRotZ]}>
            <mesh geometry={geos.arm} position={[0, -0.39, 0]} castShadow>
              <meshStandardMaterial color={torsoColor} roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.78, 0]} castShadow>
              <sphereGeometry args={[0.11, 12, 12]} />
              <meshStandardMaterial color={handColor} roughness={tokens.materials.skinVinyl.roughness} />
            </mesh>
          </group>

          <group position={[0.5, 0.34, 0]} rotation={[rightArmRotX, 0, rightArmRotZ]}>
            <mesh geometry={geos.arm} position={[0, -0.39, 0]} castShadow>
              <meshStandardMaterial color={torsoColor} roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.78, 0]} castShadow>
              <sphereGeometry args={[0.11, 12, 12]} />
              <meshStandardMaterial color={handColor} roughness={tokens.materials.skinVinyl.roughness} />
            </mesh>

            {/* Megaphone in the mayor's raised hand */}
            {anim === 'speech_megaphone' && (
              <group position={[0, -0.9, 0.18]} rotation={[-1.9, 0, 0]}>
                <mesh geometry={geos.megaphone}>
                  <meshStandardMaterial
                    color={tokens.palette.environment.dangerRed}
                    roughness={0.35}
                    metalness={0.15}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
            )}

            {/* Brass lantern in the right hand (night scenes) */}
            {holdingLantern && (
              <group position={[0, -0.9, 0.08]}>
                <mesh geometry={geos.lanternHandle} position={[0, 0.18, 0]}>
                  <meshStandardMaterial color={tokens.palette.environment.metalChrome} roughness={0.3} metalness={0.8} />
                </mesh>
                <mesh geometry={geos.lanternBody}>
                  <meshStandardMaterial color={tokens.palette.environment.metalChrome} roughness={0.25} metalness={0.85} />
                </mesh>
                <mesh geometry={geos.lanternGlass}>
                  <meshStandardMaterial
                    color={tokens.palette.environment.goldHero}
                    emissive={tokens.palette.environment.goldHero}
                    emissiveIntensity={1.2}
                    roughness={0.2}
                    toneMapped={false}
                  />
                </mesh>
                <pointLight
                  color={tokens.palette.environment.goldHero}
                  intensity={14}
                  distance={8}
                  decay={2}
                />
                {/* soft warm ground cone (clamped opacity — exposure guard) */}
                <mesh geometry={geos.lanternCone} position={[0, -0.66, 0]} rotation={[Math.PI, 0, 0]}>
                  <meshBasicMaterial
                    color={tokens.palette.environment.goldHero}
                    transparent
                    opacity={0.09}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                    blending={THREE.AdditiveBlending}
                  />
                </mesh>
              </group>
            )}
          </group>
        </group>

        {/* Head — neck overlaps torso top by 0.01 so there is never a gap */}
        <group position={[0, 1.99, 0]} rotation={[headTiltX, 0, headTiltZ]}>
          <mesh geometry={geos.head} castShadow>
            <meshStandardMaterial color={skinColor} roughness={tokens.materials.skinVinyl.roughness} />
          </mesh>

          {/* Face decal: plane proud of the head front (z=0.31) by 0.006 + polygonOffset */}
          <mesh geometry={geos.facePlane} position={[0, -0.01, 0.316]}>
            <meshStandardMaterial
              map={faceTexture}
              roughness={tokens.materials.skinVinyl.roughness}
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
            />
          </mesh>

          {/* Riko spiky hair */}
          {variant === 'riko' && (
            <>
              <mesh geometry={geos.hairCap} position={[0, 0.31, -0.03]}>
                <meshStandardMaterial color={tokens.palette.characters.riko.hair} roughness={0.8} />
              </mesh>
              <mesh geometry={geos.hairSpike} position={[-0.17, 0.4, 0.08]} rotation={[0, 0, 0.35]}>
                <meshStandardMaterial color={tokens.palette.characters.riko.hair} roughness={0.8} />
              </mesh>
              <mesh geometry={geos.hairSpike} position={[0, 0.43, 0.04]} rotation={[0.15, 0, 0]}>
                <meshStandardMaterial color={tokens.palette.characters.riko.hair} roughness={0.8} />
              </mesh>
              <mesh geometry={geos.hairSpike} position={[0.17, 0.4, 0.08]} rotation={[0, 0, -0.35]}>
                <meshStandardMaterial color={tokens.palette.characters.riko.hair} roughness={0.8} />
              </mesh>
            </>
          )}

          {/* Grandma silver bun */}
          {variant === 'grandma' && (
            <>
              <mesh geometry={geos.hairCap} position={[0, 0.31, -0.03]}>
                <meshStandardMaterial color={tokens.palette.characters.grandma.hair} roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.34, -0.26]}>
                <sphereGeometry args={[0.15, 14, 14]} />
                <meshStandardMaterial color={tokens.palette.characters.grandma.hair} roughness={0.85} />
              </mesh>
            </>
          )}

          {/* Mayor top hat with yellow band */}
          {variant === 'mayor' && (
            <>
              <mesh geometry={geos.hatBrim} position={[0, 0.35, 0]}>
                <meshStandardMaterial color={tokens.palette.characters.mayor.topHat} roughness={0.5} />
              </mesh>
              <mesh geometry={geos.hatBand} position={[0, 0.41, 0]}>
                <meshStandardMaterial color={tokens.palette.characters.mayor.hatBand} roughness={0.4} />
              </mesh>
              <mesh geometry={geos.hatCrown} position={[0, 0.53, 0]}>
                <meshStandardMaterial color={tokens.palette.characters.mayor.topHat} roughness={0.5} />
              </mesh>
            </>
          )}
        </group>
      </group>
    </group>
  );
};
