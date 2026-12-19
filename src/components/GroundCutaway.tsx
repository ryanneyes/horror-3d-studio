import React from 'react';

type LayerSpec = { name: string; thickness: number; color: string };

type GroundCutawayProps = {
  width?: number;
  depth?: number;
  position?: [number, number, number];
  layers?: LayerSpec[];
};

const DEFAULT_LAYERS: LayerSpec[] = [
  { name: 'topsoil', thickness: 0.14, color: '#8C583B' },
  { name: 'subsoil', thickness: 0.36, color: '#6E3F27' },
  { name: 'bedrock', thickness: 0.35, color: '#473022' },
];

/** Irisan tanah/kulit berlapis ala video_1 00:25–00:30 & video_4 (cutaway cross-section) */
export const GroundCutaway: React.FC<GroundCutawayProps> = ({
  width = 3.2,
  depth = 2.0,
  position = [0, 0, 0],
  layers = DEFAULT_LAYERS,
}) => {
  let cursorY = 0;
  return (
    <group position={position}>
      {layers.map((layer) => {
        const yCenter = cursorY - layer.thickness / 2;
        cursorY -= layer.thickness;
        return (
          <mesh key={layer.name} position={[0, yCenter, 0]} receiveShadow castShadow>
            <boxGeometry args={[width, layer.thickness, depth]} />
            <meshStandardMaterial color={layer.color} roughness={0.92} metalness={0.02} />
          </mesh>
        );
      })}
    </group>
  );
};
