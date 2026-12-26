/**
 * HorrorMain.tsx — the composition root, v2.
 * ---------------------------------------------------------------------------
 * WHAT CHANGED FROM v1 AND WHY
 *
 * 1. Timing comes from src/data/timeline.json, which is generated from the
 *    narration's measured line durations. v1 hardcoded ten scene windows that
 *    summed to 2520 frames (84 s) while the voice ran 51 s; the film was 40%
 *    dead air and no cut agreed with a sentence. The composition is now 1866
 *    frames (62.2 s) and every boundary is a directorial choice made against a
 *    measured line, not a leftover from a storyboard table.
 *
 * 2. The camera comes from src/motion/camera.ts (12 shot signatures, animated
 *    fov, per-event shake) instead of the 11-key lerp rig that had a frozen
 *    fov 52 for the whole film.
 *
 * 3. Both canvases render in the same frame. There is still exactly ONE
 *    <ThreeCanvas>, never inside a <Sequence>, and scene switching is still
 *    `visible` on a group — those three constraints are load-bearing for
 *    Coldframe chunk rendering and none of them were relaxed.
 */
import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import * as THREE from 'three';

import { HorrorStage3D } from './components/3d/HorrorStage3D';
import { solveCamera, applyPose, SHOTS } from './motion/camera';
import { sceneIndexAt, TOTAL_FRAMES } from './motion/cues';
import { ColorGrade, Vignette } from './components/fx/ColorGrade';
import { FilmGrain } from './components/fx/FilmGrain';
import { BrandingBadge } from './components/hud/BrandingBadge';
import { PlatformWatermark } from './components/hud/PlatformWatermark';
import { WordByWordSubtitle } from './components/hud/WordByWordSubtitle';
import { ThumbnailCover00 } from './components/hud/ThumbnailCover00';
import { layout, palette } from './theme/horrorTheme';

/**
 * Global exposure.
 *
 * The first v2 render was ~2 stops under. The set was lit correctly in the sense
 * that every wall had a light on it, but the lights use decay 1.4-1.6 at 6-12
 * units so nothing arrived. Rather than inflate 40 separate intensities (which
 * makes the near-field blow out), the renderer's exposure is lifted once, here.
 * THREE's default is 1.0; 2.1 with ACES tone mapping puts the corridor walls at
 * roughly 12% grey — dark, readable, still horror.
 */
const Exposure: React.FC = () => {
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 2.15;
  }, [gl]);
  return null;
};

/**
 * The camera. Kept inside the canvas as a child so it can use useThree, but it
 * writes the pose imperatively in a layout effect keyed on `frame` — no useFrame,
 * which is what makes chunked rendering deterministic.
 */
const FilmCamera: React.FC<{ frame: number }> = ({ frame }) => {
  const camera = useThree((s) => s.camera);

  useLayoutEffect(() => {
    const pose = solveCamera(frame, SHOTS);
    // rails: never inside the set, never nose-to-nose with the subject
    applyPose(camera as THREE.PerspectiveCamera, pose, 4.2, 1.2);
  }, [camera, frame]);

  return null;
};

export const HorrorMain: React.FC = () => {
  const frame = useCurrentFrame();
  const activeScene = sceneIndexAt(frame);

  return (
    <AbsoluteFill style={{ backgroundColor: palette.void }}>
      {/* ---------------- layer 1: the single persistent 3D stage ------------ */}
      <AbsoluteFill>
        <ThreeCanvas
          width={layout.width}
          height={layout.height}
          dpr={1}
          gl={{
            preserveDrawingBuffer: true,
            antialias: true,
            powerPreference: 'low-power',
            alpha: false,
          }}
          shadows
          camera={{ fov: 52, near: 0.1, far: 140, position: [0, 1.75, 10] }}
          style={{ width: layout.width, height: layout.height }}
        >
          <color attach="background" args={[palette.void]} />
          {/* Fog at 0.028 over a 20-unit corridor removed ~43% of every surface
              and pushed the walls black. 0.012 still separates the depth planes
              (which is the only job fog has here) without eating the set. */}
          <fogExp2 attach="fog" args={[palette.void, 0.012]} />
          <Exposure />
          {/* A single, low, directional fill applied to the whole film. Without it
              every scene authored with decay-1.5 point lights renders its far
              surfaces at zero, which is what made v2 look black. Cold from above
              (moon through a window), warm from below (floor bounce) — so it adds
              readability without flattening the set or killing the key lights. */}
          {/* The global fill is deliberately LOW (0.22 -> 0.30): at 0.55 it lit every
              interior by itself and scene-level intensity changes stopped mattering,
              which sent an earlier lighting pass in circles. 0.30 keeps that lesson
              while lifting the S09 turn, which has no practical on its shadow side. */}
          <hemisphereLight args={['#6E86AC', '#2A1E18', 0.30]} />
          <FilmCamera frame={frame} />
          <HorrorStage3D activeScene={activeScene} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>

      {/* ---------------- layer 3: HUD ---------------------------------------- */}
      <BrandingBadge />
      <PlatformWatermark />
      <WordByWordSubtitle />

      {/* ---------------- layer 4: colour grade ------------------------------- */}
      <ColorGrade />

      {/* ---------------- layer 5: vignette + grain --------------------------- */}
      <Vignette />
      <FilmGrain />

      {/* thumbnail cover, frames 0-1 only (above everything except grain) */}
      <ThumbnailCover00 />

      {/* the master audio, mixed to exactly TOTAL_FRAMES by build_mix_v2.mjs */}
      <Audio src={staticFile('audio/horror_master_v2.mp3')} />
    </AbsoluteFill>
  );
};

export default HorrorMain;

/** re-exported so Root.tsx and the render scripts agree on length */
export const HORROR_DURATION_IN_FRAMES = TOTAL_FRAMES;
