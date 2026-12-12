import React from 'react';
import { Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from './utils/fontLoader';
import { BGM_SRC, SCENES_TIMELINE } from './data/timelineData';
import { SceneTimeline } from './types/timeline';
import { ThumbnailCover } from './components/ThumbnailCover';
import { DynamicSubtitles } from './components/DynamicSubtitles';
import { WatermarkBadge } from './components/WatermarkBadge';
import { SceneTransition } from './components/SceneTransition';
import { TopHeaderTitle } from './components/TopHeaderTitle';
import { Scene01SelfTickle } from './scenes/Scene01SelfTickle';
import { Scene02BrainControlRoom } from './scenes/Scene02BrainControlRoom';
import { Scene03CerebellumRadar } from './scenes/Scene03CerebellumRadar';
import { Scene04PredictionDampening } from './scenes/Scene04PredictionDampening';
import { Scene05ExternalTickle } from './scenes/Scene05ExternalTickle';
import { Scene06PredictionHack } from './scenes/Scene06PredictionHack';
import { Scene07Conclusion } from './scenes/Scene07Conclusion';

// Plus Jakarta Sans served locally (see src/utils/fontLoader.ts).
// Production profile: import { loadFont } from '@remotion/google-fonts/PlusJakartaSans';
loadFont();

export interface SceneProps {
  frame: number;
}

const renderSceneNode = (scene: SceneTimeline, localFrame: number): React.ReactNode => {
  switch (scene.component) {
    case 'Scene01SelfTickle':
      return <Scene01SelfTickle frame={localFrame} />;
    case 'Scene02BrainControlRoom':
      return <Scene02BrainControlRoom frame={localFrame} />;
    case 'Scene03CerebellumRadar':
      return <Scene03CerebellumRadar frame={localFrame} />;
    case 'Scene04PredictionDampening':
      return <Scene04PredictionDampening frame={localFrame} />;
    case 'Scene05ExternalTickle':
      return <Scene05ExternalTickle frame={localFrame} />;
    case 'Scene06PredictionHack':
      return <Scene06PredictionHack frame={localFrame} />;
    default:
      return <Scene07Conclusion frame={localFrame} />;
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
    activeScene.transitionIn === 'whip-pan' ? 12 : activeScene.transitionIn === 'slide-left' ? 13 : 12;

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

      {/* Previous scene stays visible beneath slide/whip transitions (no black flash) */}
      {prevScene && localFrame < transitionDur ? renderSceneNode(prevScene, prevScene.durationFrames - 1) : null}
      <SceneTransition frame={localFrame} durationInFrames={activeScene.durationFrames} type={activeScene.transitionIn}>
        {renderSceneNode(activeScene, localFrame)}
      </SceneTransition>

      <TopHeaderTitle whiteText={activeScene.headerWhite} goldText={activeScene.headerGold} localFrame={localFrame} />
      <WatermarkBadge />
      <DynamicSubtitles chunks={activeScene.wordChunks} scene={sceneIndex + 1} frame={frame} />
    </div>
  );
};
