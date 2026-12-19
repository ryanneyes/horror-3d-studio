import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { tokens, dbToLin } from './lib/tokens';
import { ChannelBadge } from './components/ChannelBadge';
import { CalloutPill } from './components/CalloutPill';
import { DynamicSubtitle, SubtitlePhrase } from './components/DynamicSubtitle';
import { ThumbnailOverlay } from './components/ThumbnailOverlay';
import { WhipPanLayer, whipFovKickForFrame, ShotTiming } from './components/WhipPanLayer';
import { SceneRouter } from './scenes/ep01Scenes';
import timelineData from './data/timeline.json';
import subtitlesData from './data/subtitles.json';
import storyboardJson from '../storyboard.json';
import assetsManifest from '../assets_manifest.json';
import type { StoryboardShot, TimelineData, SubtitlesData } from './lib/types';

const timeline = timelineData as unknown as TimelineData;
const subtitles = subtitlesData as unknown as SubtitlesData;
const storyboard = storyboardJson as unknown as { shots: StoryboardShot[] };

type AudioManifestEntry = { id: string; file: string; gainDb?: number; role: string };
const audioManifest = (assetsManifest as unknown as { audio: AudioManifestEntry[] }).audio;
const audioById = new Map(audioManifest.map((a) => [a.id, a]));

/**
 * MainVideo — orkestrasi data-driven:
 * - timing adegan & audio : src/data/timeline.json (hasil audio-first sync)
 * - kamera/ring/pill/QA   : storyboard.json
 * - overlay UI            : design_tokens.json
 * Semua animasi deterministik dari useCurrentFrame() (SKILL.md §2).
 */
export const MainVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const shots: ShotTiming[] = storyboard.shots.map((s, i) => ({
    shotId: s.shotId,
    startFrame: s.frameRange[0],
    durationInFrames: s.frameRange[1] - s.frameRange[0],
    transitionOut: timeline.scenes[i]?.transitionOut ?? 'fade_out',
  }));

  const fovKick = whipFovKickForFrame(frame, shots);
  const total = timeline.totalDurationInFrames;

  // fade_out global di akhir episode (timeline s10 transition_out: fade_out)
  const fadeOut = interpolate(frame, [total - 12, total - 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const phrases = subtitles.phrases as SubtitlePhrase[];

  // SFX cues (timeline.yaml) → frame absolut + gain dari assets_manifest.json
  const sfxSequences = timeline.scenes.flatMap((sc, si) =>
    sc.sfxCues.map((cue, ci) => {
      const entry = audioById.get(cue.asset);
      if (!entry) return null;
      const from = Math.round((sc.startSec + cue.atOffsetSec) * fps);
      return (
        <Sequence key={`${si}-${ci}-${cue.asset}`} from={from} durationInFrames={Math.round(4 * fps)}>
          <Audio src={staticFile(`assets/${entry.file}`)} volume={dbToLin(entry.gainDb ?? -12)} />
        </Sequence>
      );
    })
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      <AbsoluteFill style={{ opacity: fadeOut }}>
        <WhipPanLayer shots={shots}>
          <ThreeCanvas
            width={width}
            height={height}
            shadows
            camera={{ fov: 42, position: [0, 1.4, 1.6], near: 0.01, far: 60 }}
            onCreated={({ gl }) => {
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              gl.toneMappingExposure = tokens.lighting.exposure;
            }}
          >
            {storyboard.shots.map((shot, i) => (
              <Sequence
                key={shot.shotId}
                from={shot.frameRange[0]}
                durationInFrames={shot.frameRange[1] - shot.frameRange[0]}
                layout="none"
              >
                <SceneRouter
                  shot={shot}
                  durationInFrames={shot.frameRange[1] - shot.frameRange[0]}
                  fovKick={fovKick}
                />
              </Sequence>
            ))}
          </ThreeCanvas>

          {/* ---------- Overlay UI (aman di zona safe 9:16) ---------- */}
          {storyboard.shots.map((shot) =>
            shot.thumbnailOverlay ? (
              <ThumbnailOverlay
                key={`thumb-${shot.shotId}`}
                enabledOnFrameRange={shot.thumbnailOverlay.enabledOnFrameRange}
                headlineTop={shot.thumbnailOverlay.headlineTop}
                headlineAccent={shot.thumbnailOverlay.headlineAccent}
              />
            ) : null
          )}
          {storyboard.shots.map((shot) =>
            (shot.pills ?? []).map((pill, pi) => (
              <CalloutPill
                key={`pill-${shot.shotId}-${pi}`}
                text={pill.text}
                startFrame={shot.frameRange[0] + pill.localFrameStart}
                endFrame={shot.frameRange[0] + pill.localFrameEnd}
              />
            ))
          )}
          <DynamicSubtitle phrases={phrases} />
          <ChannelBadge accentBottom />
        </WhipPanLayer>
      </AbsoluteFill>

      {/* ---------- Audio-first: VO master + ambience + foley cues ---------- */}
      <Audio src={staticFile('assets/audio/vo_full.wav')} />
      <Audio
        src={staticFile('assets/audio/amb_bedroom_night.wav')}
        volume={dbToLin(-26)}
        loop
      />
      {sfxSequences}
    </AbsoluteFill>
  );
};
