import React from 'react';
import { Composition } from 'remotion';
import { HorrorMain } from './HorrorMain';

/**
 * HorrorMain — 1080x1920, 30 fps, 2520 frames (84.0 s).
 * Duration and size come straight from STORYBOARD.json's meta block.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="HorrorMain"
        component={HorrorMain}
        durationInFrames={2520}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
