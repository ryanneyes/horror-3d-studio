import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {EPISODE, FALLBACK_SCENE_RANGES, SCENES, type SceneDefinition} from './data/episode';
import {VOICEOVER, type VoiceSceneManifest} from './data/voiceover';
import {SceneFrameView} from './components/SceneFrameView';

const generatedTimelineIsUsable = VOICEOVER.status === 'generated'
  && VOICEOVER.scenes.length === SCENES.length
  && VOICEOVER.totalDurationInFrames > 0;

const sceneRanges: VoiceSceneManifest[] = generatedTimelineIsUsable
  ? VOICEOVER.scenes
  : FALLBACK_SCENE_RANGES;

const totalDurationInFrames = generatedTimelineIsUsable
  ? VOICEOVER.totalDurationInFrames
  : EPISODE.durationInFrames;

const SceneLayer: React.FC<{scene: SceneDefinition; range: VoiceSceneManifest}> = ({scene, range}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <SceneFrameView
        scene={scene}
        frame={frame}
        globalFrame={range.startFrame + frame}
        durationInFrames={range.durationInFrames}
        voiceover={VOICEOVER}
      />
    </AbsoluteFill>
  );
};

export const SriwijayaVertical: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: '#07111F'}}>
      {sceneRanges.map((range) => {
        const scene = SCENES.find((entry) => entry.id === range.sceneId);
        if (!scene) return null;
        return (
          <Sequence key={range.sceneId} from={range.startFrame} durationInFrames={range.durationInFrames} name={scene.title}>
            <SceneLayer scene={scene} range={range} />
          </Sequence>
        );
      })}
      {VOICEOVER.status === 'generated' ? VOICEOVER.beats.map((beat) => (
        <Sequence key={beat.beatId} from={beat.startFrame} durationInFrames={beat.durationInFrames}>
          <Audio src={staticFile(beat.audioPath)} volume={1} />
        </Sequence>
      )) : null}
    </AbsoluteFill>
  );
};

export const sriwijayaDurationInFrames = totalDurationInFrames;
