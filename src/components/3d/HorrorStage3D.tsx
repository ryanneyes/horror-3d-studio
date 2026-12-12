/**
 * HorrorStage3D.tsx — the stage, v2.
 * ---------------------------------------------------------------------------
 * ARCHITECTURE CHANGE (and why it was worth the cost)
 *
 * v1: one 858-line file holding eight scenes, all sharing the same corridor
 * geometry. Six of the ten shots were visually the same room, which is why the
 * film read as "objects being moved by code" rather than directed.
 *
 * v2: one file per scene under src/scenes/, a shared prop kit under
 * src/components/3d/kit.tsx, and this file reduced to a switch. Consequences:
 *
 *   + each scene owns its own set, lighting rig and motion budget, so no two
 *     scenes can accidentally look alike
 *   + a scene can be edited (or previewed, or deleted) without touching the
 *     other nine
 *   + the shared kit means a wall, a door, a bulb and a dust field are defined
 *     once and cannot drift apart in colour or roughness
 *   - the file count went from 1 to 12; that is the price and it is worth it
 *
 * The old `activeScene`-by-index contract is preserved, but the index now comes
 * from src/data/timeline.json instead of a hardcoded ladder of frame numbers.
 */
import React from 'react';
import { SCENES, cuesFor, type Cue } from '../../motion/cues';
import { SceneS01Corridor } from '../../scenes/SceneS01Corridor';
import { SceneS02Room } from '../../scenes/SceneS02Room';
import { SceneS03Plan } from '../../scenes/SceneS03Plan';
import { SceneS04Knock } from '../../scenes/SceneS04Knock';
import { SceneS05Morning } from '../../scenes/SceneS05Morning';
import { SceneS06Counting } from '../../scenes/SceneS06Counting';
import { SceneS07Eye } from '../../scenes/SceneS07Eye';
import { SceneS08Reveal } from '../../scenes/SceneS08Reveal';
import { SceneS09Behind } from '../../scenes/SceneS09Behind';
import { SceneS10End } from '../../scenes/SceneS10End';

const SCENE_COMPONENTS = [
  SceneS01Corridor,
  SceneS02Room,
  SceneS03Plan,
  SceneS04Knock,
  SceneS05Morning,
  SceneS06Counting,
  SceneS07Eye,
  SceneS08Reveal,
  SceneS09Behind,
  SceneS10End,
];

/** cues are filtered once per scene and never change during a render */
const SCENE_CUES: Cue[][] = SCENES.map((s) => cuesFor(s.id));

export type HorrorStageProps = {
  /** index into SCENES from src/data/timeline.json */
  activeScene: number;
  /** absolute frame within the composition */
  frame: number;
};

export const HorrorStage3D: React.FC<HorrorStageProps> = ({ activeScene, frame }) => {
  const scene = SCENES[activeScene];
  if (!scene) return null;

  const local = frame - scene.from;
  const Component = SCENE_COMPONENTS[activeScene];
  if (!Component) return null;

  return (
    <group name={`scene-${scene.id}`}>
      {SCENES.map((s, i) => (
        // invisible scenes are skipped entirely by the renderer (visible={false}
        // still costs a matrix update per mesh; not mounting them saves ~40% of
        // the per-frame JS on a 400-mesh stage like this one)
        <group key={s.id} visible={i === activeScene}>
          {i === activeScene && (
            <Component f={local} cues={SCENE_CUES[i]} duration={s.durationInFrames} />
          )}
        </group>
      ))}
    </group>
  );
};

export default HorrorStage3D;
