import React from 'react';
import { Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from './utils/fontLoader';
import { BGM_SRC, SCENES_TIMELINE } from './data/timelineData';
import { SceneTimeline } from './types/timeline';
import { ThumbnailCover } from './components/ThumbnailCover';
import { DynamicSubtitles } from './components/DynamicSubtitles';
import { WatermarkBadge } from './components/WatermarkBadge';
import { SceneTransition } from './components/SceneTransition';
import { Scene01HookTest } from './scenes/Scene01HookTest';
import { Scene02BrainControl } from './scenes/Scene02BrainControl';
import { Scene03CerebellumRadar } from './scenes/Scene03CerebellumRadar';
import { Scene04DampeningSwitch } from './scenes/Scene04DampeningSwitch';
import { Scene05EvolutionAlarm } from './scenes/Scene05EvolutionAlarm';
import { Scene06BrainHackMachine } from './scenes/Scene06BrainHackMachine';
import { Scene07OutroChallenge } from './scenes/Scene07OutroChallenge';

// Plus Jakarta Sans served locally (see src/utils/fontLoader.ts).
// Production profile: import { loadFont } from '@remotion/google-fonts/PlusJakartaSans'.
loadFont();

const renderSceneNode = (scene: SceneTimeline): React.ReactNode => {
  switch (scene.component) {
    case 'Scene01HookTest':
      return <Scene01HookTest scene={scene} />;
    case 'Scene02BrainControl':
      return <Scene02BrainControl scene={scene} />;
    case 'Scene03CerebellumRadar':
      return <Scene03CerebellumRadar scene={scene} />;
    case 'Scene04DampeningSwitch':
      return <Scene04DampeningSwitch scene={scene} />;
    case 'Scene05EvolutionAlarm':
      return <Scene05EvolutionAlarm scene={scene} />;
    case 'Scene06BrainHackMachine':
      return <Scene06BrainHackMachine scene={scene} />;
    default:
      return <Scene07OutroChallenge scene={scene} />;
  }
};

export const MainComposition: React.FC = () => {
  const frame = useCurrentFrame();

  if (frame < 3) {
    return <ThumbnailCover />;
  }

  const activeScene =
    SCENES_TIMELINE.find((s) => frame >= s.startFrame && frame < s.endFrame) ||
    SCENES_TIMELINE[SCENES_TIMELINE.length - 1];

  const sceneIndex = SCENES_TIMELINE.indexOf(activeScene);
  const prevScene = sceneIndex > 0 ? SCENES_TIMELINE[sceneIndex - 1] : null;
  const localFrame = frame - activeScene.startFrame;
  const transitionDur =
    activeScene.transitionIn === 'whip-pan' ? 8 : activeScene.transitionIn === 'slide-left' ? 12 : 10;

  return (
    <div style={{ width: 1080, height: 1920, position: 'relative', overflow: 'hidden' }}>
      <Audio src={staticFile(BGM_SRC)} volume={0.08} />

      {SCENES_TIMELINE.map((scene) => (
        <React.Fragment key={scene.id}>
          <Sequence durationInFrames={scene.durationFrames} from={scene.startFrame}>
            <Audio src={staticFile(scene.audioSrc)} volume={1.0} />
          </Sequence>
          {scene.sfxCues.map((cue, idx) => (
            <Sequence durationInFrames={30} from={cue.frame} key={`${scene.id}_sfx_${idx}`}>
              <Audio src={staticFile(cue.src)} volume={cue.volume} />
            </Sequence>
          ))}
        </React.Fragment>
      ))}

      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        {/* Previous scene stays visible beneath slide/whip transitions (no black flash) */}
        {prevScene && localFrame < transitionDur ? renderSceneNode(prevScene) : null}
        <SceneTransition localFrame={localFrame} type={activeScene.transitionIn}>
          {renderSceneNode(activeScene)}
        </SceneTransition>
        <WatermarkBadge />
        <DynamicSubtitles chunks={activeScene.wordChunks} frame={frame} />
      </svg>
    </div>
  );
};
