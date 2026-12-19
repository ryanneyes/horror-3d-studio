import React from 'react';
import { Composition } from 'remotion';
import { MainVideo } from './MainVideo';
import timelineData from './data/timeline.json';
import './fonts';

/**
 * Registrasi komposisi — durasi dihitung dari timeline.json hasil
 * audio-first sync (scripts/generate_vo_and_timestamps.py).
 */
export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MainVideo"
      component={MainVideo}
      durationInFrames={timelineData.totalDurationInFrames}
      fps={timelineData.project.fps}
      width={timelineData.project.resolution[0]}
      height={timelineData.project.resolution[1]}
    />
  );
};
