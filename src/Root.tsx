import React from 'react';
import {Composition} from 'remotion';
import {HEIGHT, WIDTH, FPS} from './data/episode';
import {SriwijayaVertical, sriwijayaDurationInFrames} from './SriwijayaVertical';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="SriwijayaVertical"
    component={SriwijayaVertical}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={sriwijayaDurationInFrames}
  />
);
