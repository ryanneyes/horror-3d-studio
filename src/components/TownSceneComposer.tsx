import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { SceneDef } from '../episodes/ep01_turtle_town/timeline.generated';
import type { ShotDef } from '../lib/types';
import type { FaceExpression } from './FaceDecalCanvas';
import type { CharacterAnim, CharacterVariant } from './BlockyCharacter';
import { BlockyCharacter } from './BlockyCharacter';
import { CameraRig } from './CameraRig';
import { WorldLighting, LightingPreset } from './WorldLighting';
import { DiegeticSign } from './DiegeticSign';
import { ProceduralTurtleTown } from './environment/ProceduralTurtleTown';
import { HouseCluster } from './environment/HouseCluster';
import { GoldenReveal, LettuceField, Snail } from './environment/ProceduralProps';

const CHAR_ID_TO_VARIANT: Record<string, CharacterVariant> = {
  char_riko: 'riko',
  char_kimo_dog: 'kimo_dog',
  char_grandma: 'grandma',
  char_mayor: 'mayor',
};

/** Plaza railing ring radius (must match ProceduralTurtleTown). */
const FENCE_R = 8.1;

/**
 * Fence segments sitting BETWEEN the camera and the lookAt subject are hidden
 * (blockrig guardCamera/protectLens idea — REPO_REFERENCES.md): ray ∩ circle in
 * the xz-plane for both the `from` and `to` camera positions. Only close shots
 * (subject < 16u away) get arcs — wide shots keep the full ring intact because
 * the fence is too small there to block a lens.
 */
const fenceHideArcs = (from: number[], to: number[], lookAt: number[]): number[] => {
  const lx = lookAt[0];
  const lz = lookAt[2];
  if (Math.hypot(lx - from[0], lz - from[2]) >= 16) return [];
  const arcs: number[] = [];
  for (const c of [from, to]) {
    const dx = lx - c[0];
    const dz = lz - c[2];
    const a = dx * dx + dz * dz;
    if (a < 1e-6) continue;
    const b = 2 * (c[0] * dx + c[2] * dz);
    const cc = c[0] * c[0] + c[2] * c[2] - FENCE_R * FENCE_R;
    const disc = b * b - 4 * a * cc;
    if (disc <= 0) continue;
    const t = (-b - Math.sqrt(disc)) / (2 * a);
    // crossing must lie strictly between camera and subject (both inside ⇒ none)
    if (t <= 0.02 || t >= 0.98) continue;
    arcs.push(Math.atan2(c[0] + t * dx, c[2] + t * dz));
  }
  return arcs;
};

/**
 * One scene's 3D layer, mounted for the scene's window (including the hold tail
 * through comic silence beats). Camera progress uses the scene's own length so the
 * move lands at the cut and then freezes — no drift during silence.
 *
 * The whole world (turtle + plaza + characters + signs) lives in one group that
 * bobs with the giant's steps: everything stays grounded because they move together,
 * while the camera (outside the group) feels the rumble.
 */
export const TownSceneComposer: React.FC<{
  scene: SceneDef;
  shot: ShotDef;
  mountFrames: number;
}> = ({ scene, shot, mountFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const sceneLen = scene.endFrame - scene.startFrame;

  // Shell rumble: gentle sway + dip on every giant thud cue (deterministic)
  const thudOffsets = scene.sfx
    .filter((c) => c.assetId === 'sfx_thud_step')
    .map((c) => c.atSec - scene.startSec);
  let bob = -Math.abs(Math.sin(t * 1.6)) * 0.035;
  for (const th of thudOffsets) {
    const dt = t - th;
    if (dt >= 0 && dt < 0.6) bob -= Math.sin((dt / 0.6) * Math.PI) * 0.09;
  }

  const vfx = new Set(shot.vfx);
  const cam = shot.camera;
  const hideArcs = fenceHideArcs(cam.from, cam.to, cam.lookAt);

  return (
    <>
      <WorldLighting preset={scene.lighting as LightingPreset} />
      <CameraRig
        camera={{
          from: cam.from as [number, number, number],
          to: cam.to as [number, number, number],
          lookAt: cam.lookAt as [number, number, number],
          fov: cam.fov,
          rollDeg: cam.rollDeg,
          shakeAmp: cam.shakeAmp,
        }}
        durationInFrames={sceneLen}
        minFloorY={1.5}
      />

      {/* world bob group — everything grounded on the shell moves as one */}
      <group position={[0, bob, 0]}>
        <ProceduralTurtleTown lighting={scene.lighting} hideArcs={hideArcs} />
        <HouseCluster withRopes={vfx.has('red_rope_straps')} />
        <LettuceField />
        {shot.props.includes('prop_golden_lettuce') && <GoldenReveal />}
        {shot.id === 'SH11' && <Snail />}

        {/* diegetic signs */}
        {shot.signs.map((sign) => (
          <DiegeticSign
            key={sign.id}
            text={sign.text}
            bg={sign.bg}
            position={sign.pos as [number, number, number]}
            rotationYDeg={sign.rotYDeg ?? 0}
            scale={sign.scale ?? 1}
            groundY={4.0}
          />
        ))}

        {/* cast — external GLBs are optional; procedural BlockyCharacter is the active fallback */}
        {shot.characters.map((c, i) => {
          const variant = CHAR_ID_TO_VARIANT[c.id] ?? 'riko';
          return (
            <BlockyCharacter
              key={`${c.id}-${i}`}
              variant={variant}
              position={c.pos as [number, number, number]}
              rotationYDeg={c.rotYDeg ?? 0}
              anim={(c.anim ?? 'idle') as CharacterAnim}
              face={(c.face ?? 'neutral') as FaceExpression}
              outfit={c.outfit === 'winter' ? 'winter' : 'default'}
              holdingLantern={c.holding === 'prop_brass_lantern'}
            />
          );
        })}
      </group>
    </>
  );
};
