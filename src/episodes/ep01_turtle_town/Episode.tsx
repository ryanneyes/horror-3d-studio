import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { loadFont } from '@remotion/fonts';
import storyboardJson from '../../../storyboard.json';
import tokens from '../../../design_tokens.json';
import { EPISODE, SCENES, BGM_TRACKS } from './timeline.generated';
import { WORDS } from './words.generated';
import { VO_AUDIO, SFX_AUDIO, BGM_AUDIO } from './audio.generated';
import { TownSceneComposer } from '../../components/TownSceneComposer';
import { SceneVfx } from '../../components/SceneVfx';
import { KineticCaption } from '../../components/KineticCaption';
import type { Storyboard } from '../../lib/types';

// Fredoka (variable, SIL OFL) — loaded before first paint via delayRender inside loadFont
loadFont({
  family: 'Fredoka',
  url: staticFile('fonts/Fredoka-Bold.ttf'),
  weight: '300 700',
  display: 'block',
});

const storyboard = storyboardJson as unknown as Storyboard;
const shotById = new Map(storyboard.shots.map((s) => [s.id, s]));

/** Scene windows extend to the next scene's start so holds cover comic silence beats. */
const mountWindow = (index: number): number => {
  const scene = SCENES[index];
  const nextStart =
    index + 1 < SCENES.length ? SCENES[index + 1].startFrame : EPISODE.totalFrames;
  return nextStart - scene.startFrame;
};

export const TurtleTownEpisode: React.FC = () => {
  const { width, height, fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: tokens.palette.ui.creditsBg }}>
      {/* ---------------- 3D world ---------------- */}
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: 42, near: 0.1, far: 600, position: [0, 14, 42] }}
        gl={{ antialias: true }}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {SCENES.map((scene, i) => {
          const shot = shotById.get(scene.storyboardRef);
          if (!shot) return null;
          return (
            <Sequence
              key={scene.id}
              from={scene.startFrame}
              durationInFrames={mountWindow(i)}
              layout="none"
            >
              <TownSceneComposer scene={scene} shot={shot} mountFrames={mountWindow(i)} />
            </Sequence>
          );
        })}
      </ThreeCanvas>

      {/* ---------------- DOM VFX overlay ---------------- */}
      {SCENES.map((scene, i) => {
        const shot = shotById.get(scene.storyboardRef);
        if (!shot) return null;
        return (
          <Sequence key={`${scene.id}-vfx`} from={scene.startFrame} durationInFrames={mountWindow(i)}>
            <SceneVfx scene={scene} shot={shot} />
          </Sequence>
        );
      })}

      {/* ---------------- kinetic captions (1 word / beat) ---------------- */}
      {SCENES.map((scene) => (
        <Sequence
          key={`${scene.id}-cap`}
          from={scene.startFrame}
          durationInFrames={scene.endFrame - scene.startFrame}
        >
          <KineticCaption
            words={WORDS[scene.id] ?? []}
            yPercent={scene.captionYPercent}
            startMs={scene.startSec * 1000}
          />
        </Sequence>
      ))}

      {/* ---------------- VO (audio-first: scene frames locked to audio) ---------------- */}
      {SCENES.map((scene) => {
        const audio = VO_AUDIO[scene.id];
        if (!audio) return null;
        return (
          <Sequence
            key={`${scene.id}-vo`}
            from={scene.startFrame}
            durationInFrames={scene.endFrame - scene.startFrame}
          >
            <Audio src={staticFile(audio.src)} />
          </Sequence>
        );
      })}

      {/* ---------------- SFX cues ---------------- */}
      {SCENES.flatMap((scene) =>
        scene.sfx.map((cue, ci) => {
          const audio = SFX_AUDIO[cue.assetId];
          if (!audio) return null;
          return (
            <Sequence
              key={`${scene.id}-sfx-${ci}`}
              from={cue.frame}
              durationInFrames={Math.round(fps * 2)}
            >
              <Audio src={staticFile(audio.src)} />
            </Sequence>
          );
        })
      )}

      {/* ---------------- BGM tracks (silence beats are simply absent) ---------------- */}
      {BGM_TRACKS.map((track) => {
        if (track.kind === 'silence') return null;
        const audio =
          track.kind === 'sfx'
            ? track.assetId && SFX_AUDIO[track.assetId]
            : track.assetId && BGM_AUDIO[track.assetId];
        if (!audio) return null;
        const dur = track.endFrame - track.startFrame;
        const base = Math.pow(10, (track.volumeDb ?? -16) / 20);
        const fin = track.fadeInSec > 0 ? track.fadeInSec * fps : 0;
        const fout = track.fadeOutSec > 0 ? track.fadeOutSec * fps : 0;
        return (
          <Sequence key={track.id} from={track.startFrame} durationInFrames={dur}>
            <Audio
              src={staticFile(audio.src)}
              volume={(f: number) => {
                const fadeIn = fin > 0 ? interpolate(f, [0, fin], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1;
                const fadeOut =
                  fout > 0
                    ? interpolate(f, [dur - fout, dur], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
                    : 1;
                return base * fadeIn * fadeOut;
              }}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
