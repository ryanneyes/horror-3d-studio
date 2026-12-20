import React from 'react';

type Layer = {name: string; thickness: number; color: string};
const DEFAULT_LAYERS: Layer[] = [
  {name: 'topsoil', thickness: 0.14, color: '#8C583B'},
  {name: 'subsoil', thickness: 0.36, color: '#6E3F27'},
  {name: 'bedrock', thickness: 0.35, color: '#473022'},
];

// This descriptive SVG block is used in the Remotion storyboard preview. Final layered geometry is created in Blender.
export const GroundCutaway: React.FC<{width?: number; height?: number; layers?: Layer[]}> = ({width = 680, height = 360, layers = DEFAULT_LAYERS}) => {
  const sum = layers.reduce((total, layer) => total + layer.thickness, 0) || 1;
  let offset = 0;
  return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Layered cutaway placeholder">
    {layers.map((layer) => {
      const layerHeight = height * layer.thickness / sum;
      const y = offset;
      offset += layerHeight;
      return <g key={layer.name}><rect x="0" y={y} width={width} height={layerHeight} fill={layer.color}/><text x="24" y={y + Math.min(layerHeight - 8, 36)} fill="#fff" fontSize="18">{layer.name}</text></g>;
    })}
  </svg>;
};
