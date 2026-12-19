import React from 'react';
import { useCurrentFrame, interpolate } from 'remotion';
import * as THREE from 'three';
import { tokens } from '../lib/tokens';

type TargetRingProps = {
  position: [number, number, number];
  rotation?: [number, number, number];
  radius?: number;
  double?: boolean;
  color?: string;
  pulsePeriodFrames?: number;
};

/** Glowing Yellow Sonar Ring ala video_1, video_4, video_5 */
export const TargetRing: React.FC<TargetRingProps> = ({
  position,
  rotation = [-Math.PI / 2, 0, 0],
  radius = 0.25,
  double = false,
  color = tokens.palette.brand.targetRingPrimary,
  pulsePeriodFrames = tokens.motion.targetRing.pulsePeriodFrames,
}) => {
  const frame = useCurrentFrame();
  const { scaleStart, scaleEnd } = tokens.motion.targetRing;
  const phaseA = (frame % pulsePeriodFrames) / pulsePeriodFrames;
  const phaseB =
    ((frame + pulsePeriodFrames * 0.5) % pulsePeriodFrames) / pulsePeriodFrames;

  const scaleA = interpolate(phaseA, [0, 1], [scaleStart, scaleEnd]);
  const alphaA = interpolate(phaseA, [0, 0.2, 1], [0.0, 0.95, 0.0]);
  const scaleB = interpolate(phaseB, [0, 1], [scaleStart, 1.52]);
  const alphaB = interpolate(phaseB, [0, 0.2, 1], [0.0, 0.65, 0.0]);

  return (
    <group
      position={[position[0], position[1] + 0.008, position[2]]}
      rotation={rotation}
    >
      <mesh scale={[scaleA, scaleA, 1]}>
        <ringGeometry args={[radius * 0.86, radius, 64]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={alphaA}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {double && (
        <mesh scale={[scaleB, scaleB, 1]}>
          <ringGeometry args={[radius * 0.9, radius * 1.02, 64]} />
          <meshBasicMaterial
            color={tokens.palette.brand.targetRingGlow}
            transparent
            opacity={alphaB}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}
    </group>
  );
};
