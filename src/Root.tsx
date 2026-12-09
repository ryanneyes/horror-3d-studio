import React from 'react';
import { Composition } from 'remotion';
import { MainComposition } from './MainComposition';
import { TOTAL_FRAMES, VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH } from './data/timelineData';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      component={MainComposition}
      durationInFrames={TOTAL_FRAMES}
      fps={VIDEO_FPS}
      height={VIDEO_HEIGHT}
      id="NalarVisualEp1"
      width={VIDEO_WIDTH}
    />
  );
};
