import React from 'react';
import { Composition } from 'remotion';
import { COMPOSITION_ID, EPISODE } from './episodes/ep01_turtle_town/timeline.generated';
import { TurtleTownEpisode } from './episodes/ep01_turtle_town/Episode';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id={COMPOSITION_ID}
      component={TurtleTownEpisode}
      durationInFrames={EPISODE.totalFrames}
      fps={EPISODE.fps}
      width={EPISODE.width}
      height={EPISODE.height}
    />
  );
};
