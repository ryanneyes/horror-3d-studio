import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ProceduralBedroom3D} from './components/ProceduralBedroom3D';

export const Procedural3DTest: React.FC = () => <AbsoluteFill style={{background: '#101722'}}>
  <ProceduralBedroom3D width={1080} height={1920} />
</AbsoluteFill>;
