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
        <ProceduralTurtleTown lighting={scene.lighting} />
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
