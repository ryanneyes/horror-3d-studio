import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';

// Camera motion is authored/keyframed in Blender. This typed record is used by any 2D preview tooling.
export type CameraKey = {frame: number; position: [number, number, number]; target: [number, number, number]; fov: number};
export const CameraRig: React.FC<{keys: CameraKey[]; onFrame: (key: CameraKey) => React.ReactNode}> = ({keys, onFrame}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const seconds = frame / fps;
  const left = [...keys].reverse().find((key) => key.frame <= frame) ?? keys[0];
  const right = keys.find((key) => key.frame >= frame) ?? keys.at(-1);
  if (!left || !right) return null;
  const t = right.frame === left.frame ? 0 : (frame - left.frame) / (right.frame - left.frame);
  const position = left.position.map((value, i) => value + (right.position[i] - value) * t) as [number, number, number];
  const target = left.target.map((value, i) => value + (right.target[i] - value) * t) as [number, number, number];
  return <>{onFrame({frame: Math.round(seconds * fps), position, target, fov: left.fov + (right.fov - left.fov) * t})}</>;
};
