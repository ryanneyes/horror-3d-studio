import React from 'react';
import { Composition } from 'remotion';
import { HorrorMain } from './HorrorMain';
import { TOTAL_FRAMES } from './motion/cues';

/**
 * HorrorMain — 1080x1920, 30 fps, 1852 frames (61.733 s).
 *
 * The duration is NOT a constant in this file any more. It is read from
 * src/data/timeline.json, which is generated from the narration's measured line
 * lengths. v1 shipped 2520 frames against a 51 s voice-over, which is where 34
 * seconds of dead air came from.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="HorrorMain"
        component={HorrorMain}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};

export default RemotionRoot;
