import React from 'react';
import {Composition} from 'remotion';
import {MainVideo} from './MainVideo';
import {Procedural3DTest} from './Procedural3DTest';
import storyboard from '../storyboard.json';

export const Root: React.FC = () => (
  <>
    <Composition
      id="MainVideo"
      component={MainVideo}
      durationInFrames={storyboard.totalFrames}
      fps={60}
      width={1080}
      height={1920}
      defaultProps={{hasBlenderPlate: false, includeAudio: false, blenderPlatePath: 'blender_base.mp4'}}
    />
    <Composition id="Procedural3DTest" component={Procedural3DTest} durationInFrames={240} fps={60} width={1080} height={1920} />
  </>
);
