import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {ProceduralBedroom3D} from './components/ProceduralBedroom3D';

export const Procedural3DTest: React.FC = () => <AbsoluteFill style={{background: '#101722'}}>
  <ProceduralBedroom3D width={1080} height={1920} />
  <Audio src={staticFile('assets/audio/amb_bedroom_night.wav')} volume={0.12} />
  <Sequence from={12} durationInFrames={72}>
    <Audio src={staticFile('assets/audio/sfx_mosquito_buzz.wav')} volume={0.2} />
  </Sequence>
</AbsoluteFill>;
