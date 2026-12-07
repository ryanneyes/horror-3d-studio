/**
 * HorrorMain.tsx — the composition root.
 * ---------------------------------------------------------------------------
 * SINGLE persistent <ThreeCanvas> (never wrapped in <Sequence>). Scenes are
 * switched purely by visibility flags inside HorrorStage3D.
 *
 * The 5-layer stack, bottom to top:
 *   1. 3D Stage           <ThreeCanvas> + HorrorStage3D
 *   2. Key Assets         vignette over the render (depth separation)
 *   3. HUD                badge, watermark, subtitles, thumbnail cover
 *   4. Colour Grade       ColorGrade
 *   5. Grain + Vignette   FilmGrain + deep radial vignette
 */
import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { HorrorStage3D } from './components/3d/HorrorStage3D';
import { CameraRig, defaultCameraKeys } from './components/three/CameraRig';
import { ColorGrade, Vignette } from './components/fx/ColorGrade';
import { FilmGrain } from './components/fx/FilmGrain';
import { BrandingBadge } from './components/hud/BrandingBadge';
import { PlatformWatermark } from './components/hud/PlatformWatermark';
import { WordByWordSubtitle } from './components/hud/WordByWordSubtitle';
import { ThumbnailCover00 } from './components/hud/ThumbnailCover00';
import { layout, palette } from './theme/horrorTheme';

/** scene boundaries — mirrors STORYBOARD.json */
const sceneOf = (frame: number): number => {
  if (frame < 270) return 0; // hook
  if (frame < 318) return 0; // dead air 1 still shows the corridor
  if (frame < 660) return 1; // knock
  if (frame < 720) return 5; // dead air 2 -> void
  if (frame < 1080) return 2; // chalk
  if (frame < 1500) return 4; // sixth door
  if (frame < 1572) return 5; // dead air 3 -> void pin
  if (frame < 1980) return 6; // climax
  return 7; // aftermath + end
};

export const HorrorMain: React.FC = () => {
  const frame = useCurrentFrame();
  const activeScene = useMemo(() => sceneOf(frame), [frame]);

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
          camera={{ fov: 52, near: 0.1, far: 120, position: [0, 1.85, 8.6] }}
          style={{ width: layout.width, height: layout.height }}
        >
          <color attach="background" args={[palette.void]} />
          <CameraRig frame={frame} keys={defaultCameraKeys} />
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

      {/* thumbnail cover, frames 0-1 only (drawn above everything but grain) */}
      <ThumbnailCover00 />

      {/* audio */}
      <Audio src={staticFile('audio/horror_master_mix.mp3')} />
    </AbsoluteFill>
  );
};

export default HorrorMain;
