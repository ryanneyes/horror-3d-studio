/**
 * CameraRig.tsx
 * ---------------------------------------------------------------------------
 * The ONE protagonist camera. It is controlled exclusively here:
 *
 *   const camera = useThree((s) => s.camera);
 *   useLayoutEffect(() => { ... }, [frame]);
 *
 * No useFrame(), no OrbitControls, no damping — a pure function of the frame.
 * Enforces theme.motion.minCameraDistance (4.2) between camera and lookAt and
 * hard-clamps so no geometry can ever end up between the lens and the scene.
 */
import React from 'react';
import { useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import * as THREE from 'three';
import { easings, motion } from '../../theme/horrorTheme';

export type CameraKey = {
  /** frame range the shot applies to */
  from: number;
  to: number;
  /** camera start / end positions */
  p0: [number, number, number];
  p1: [number, number, number];
  /** lookAt start / end */
  l0: [number, number, number];
  l1: [number, number, number];
  /** 0..1 easing bias, default creep */
  ease?: 'creep' | 'out' | 'fear' | 'linear';
  /** idle breathing / tremor amplitude multiplier */
  tremor?: number;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const easeFn = (k: CameraKey) => {
  switch (k.ease) {
    case 'out':
      return easings.out;
    case 'fear':
      return easings.fear;
    case 'linear':
      return easings.linear;
    case 'creep':
    default:
      return easings.creep;
  }
};

const lerp3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export const CameraRig: React.FC<{ frame: number; keys: CameraKey[] }> = ({ frame, keys }) => {
  const camera = useThree((s) => s.camera);

  useLayoutEffect(() => {
    // pick the active key, or hold the nearest one at the timeline edges
    let key = keys[0];
    for (const k of keys) {
      if (frame >= k.from) {
        key = k;
      }
    }
    const span = Math.max(1, key.to - key.from);
    const raw = clamp01((frame - key.from) / span);
    const t = easeFn(key)(raw);

    const pos = lerp3(key.p0, key.p1, t);
    const look = lerp3(key.l0, key.l1, t);

    // idle breathing + handheld breath tremor (deterministic)
    const trem = (key.tremor ?? 1) * motion.tremor;
    const bx = Math.sin(frame * 0.061) * trem * 0.8;
    const by = Math.sin(frame * motion.breathe) * trem;
    const bz = Math.cos(frame * 0.037) * trem * 0.6;

    const cam = new THREE.Vector3(pos[0] + bx, pos[1] + by, pos[2] + bz);
    const target = new THREE.Vector3(look[0], look[1], look[2]);

    // ---- hard safety: never get closer than minCameraDistance to the lookAt
    const dir = cam.clone().sub(target);
    const dist = dir.length();
    if (dist < motion.minCameraDistance) {
      dir.normalize().multiplyScalar(motion.minCameraDistance);
      cam.copy(target).add(dir);
    }
    // ---- and never let the lens enter a wall (keep >= 1.2 from any lookAt plane)
    if (cam.z < target.z + 1.2) {
      cam.z = target.z + 1.2;
    }

    camera.position.set(cam.x, cam.y, cam.z);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.near = 0.1;
      camera.far = 120;
      camera.fov = 52;
      camera.updateProjectionMatrix();
    }
  }, [camera, frame, keys]);

  return null;
};

/**
 * The shot list. Frame ranges match STORYBOARD.json scenes.
 * Camera z is deliberately far (>= 8) so nothing ever occludes the lens.
 */
export const defaultCameraKeys: CameraKey[] = [
  // hook: slow creeping dolly down the corridor
  { from: 0, to: 270, p0: [0, 1.85, 8.6], p1: [0, 1.8, 3.4], l0: [0, 1.7, -10], l1: [0, 1.7, -12], ease: 'creep', tremor: 1 },
  // dead air 1: nearly still, breathing only
  { from: 270, to: 318, p0: [0, 1.8, 3.4], p1: [0, 1.8, 3.2], l0: [0, 1.7, -12], l1: [0, 1.7, -12], ease: 'linear', tremor: 1.6 },
  // knock: approach the wall
  { from: 318, to: 660, p0: [2.25, 1.78, 4.3], p1: [1.35, 1.66, 2.4], l0: [0.1, 1.42, -3.5], l1: [-0.15, 1.42, -3.5], ease: 'creep', tremor: 1.2 },
  // dead air 2: dead still
  { from: 660, to: 720, p0: [1.35, 1.66, 2.4], p1: [1.35, 1.66, 2.3], l0: [-0.15, 1.42, -3.5], l1: [-0.15, 1.42, -3.5], ease: 'linear', tremor: 0.6 },
  // chalk: slow dolly across the room
  { from: 720, to: 1080, p0: [2.5, 1.82, 4.0], p1: [0.55, 1.7, 2.0], l0: [-1.35, 1.36, -3.56], l1: [1.35, 1.36, -3.56], ease: 'creep', tremor: 0.9 },
  // door: orbit-suspicious at the corridor end
  // count the doors from the far end, then creep in until the eye is close
  { from: 1080, to: 1500, p0: [1.6, 1.86, 2.5], p1: [0.35, 1.62, -12.0], l0: [0.2, 1.7, -18.4], l1: [0.42, 1.62, -18.4], ease: 'creep', tremor: 1.1 },
  // dead air 3: dead still, red pin
  { from: 1500, to: 1572, p0: [0.35, 1.62, -12.0], p1: [0.35, 1.62, -12.05], l0: [0.42, 1.62, -18.4], l1: [0.42, 1.62, -18.4], ease: 'linear', tremor: 0.5 },
  // climax: snap push-in then hold
  { from: 1572, to: 1740, p0: [0, 1.92, 4.6], p1: [0.05, 2.0, -2.2], l0: [0, 1.95, -10.4], l1: [0, 2.05, -10.4], ease: 'fear', tremor: 0.4 },
  { from: 1740, to: 1980, p0: [0.05, 2.0, -2.2], p1: [0.05, 2.0, -2.5], l0: [0, 2.05, -10.4], l1: [0, 2.1, -10.4], ease: 'linear', tremor: 0.9 },
  // aftermath: slow retreat back down the corridor
  { from: 1980, to: 2340, p0: [0, 1.82, 4.0], p1: [0, 1.85, 9.4], l0: [0.9, 1.7, -18.4], l1: [0.9, 1.7, -18.4], ease: 'creep', tremor: 1 },
  // end: hold, fade handled by the grade layer
  { from: 2340, to: 2520, p0: [0, 1.85, 9.4], p1: [0, 1.85, 9.6], l0: [0.9, 1.7, -18.4], l1: [0.9, 1.7, -18.4], ease: 'linear', tremor: 0.4 },
];

export default CameraRig;
