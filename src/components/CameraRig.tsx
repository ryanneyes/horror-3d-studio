import React, { useLayoutEffect, useMemo } from 'react';
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import tokens from '../../design_tokens.json';

export interface ShotCamera {
  from: [number, number, number];
  to: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  rollDeg: number;
  shakeAmp: number;
}

interface CameraRigProps {
  camera: ShotCamera;
  /** Scene length in frames — camera progress 0..1 across this window (clamped on hold). */
  durationInFrames: number;
  /** Anti-nabrak: camera may never dip below this world Y (floor guard). */
  minFloorY?: number;
}

const V = {
  pos: new THREE.Vector3(),
  target: new THREE.Vector3(),
  dir: new THREE.Vector3(),
};

/**
 * Deterministic shot camera — patterns from CodebyCola CameraRig25D + blockrig
 * camera recipes (REPO_REFERENCES.md):
 *  - from → to eased with cubic in-out (design_tokens.motion.cameraDefaultEasing),
 *  - handheld micro-shake = sum of fixed-phase sines (seeded, never Math.random),
 *  - dutch roll applied AFTER lookAt (rotate about local view axis),
 *  - anti-clipping guards: floor clamp, minimum subject distance, near plane 0.1,
 *  - everything derives from useCurrentFrame() — scrub-safe under chunked rendering.
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  camera,
  durationInFrames,
  minFloorY = 1.0,
}) => {
  const frame = useCurrentFrame();
  const { camera: active, gl } = useThree();

  const p = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const { pos, target, shake, rollRad, fov } = useMemo(() => {
    const pos = new THREE.Vector3().fromArray(camera.from).lerp(new THREE.Vector3().fromArray(camera.to), p);
    const target = new THREE.Vector3().fromArray(camera.lookAt);

    // Fixed-phase handheld shake (deterministic): amplitude scales per shot
    const amp = camera.shakeAmp + tokens.motion.handheldMicroShakeAmp * 0.4;
    const f = frame;
    const shake = new THREE.Vector3(
      amp * (Math.sin(f * 0.9) + 0.5 * Math.sin(f * 2.3 + 1.7)) * 0.6,
      amp * (Math.sin(f * 1.1 + 0.4) + 0.5 * Math.sin(f * 2.9 + 2.1)) * 0.6,
      amp * 0.35 * Math.sin(f * 0.7 + 3.2)
    );

    const rollRad = THREE.MathUtils.degToRad(camera.rollDeg);
    const fov = camera.fov;
    return { pos, target, shake, rollRad, fov };
  }, [p, frame, camera]);

  useLayoutEffect(() => {
    // --- anti-clipping guards (blockrig guardCamera pattern) ---
    V.pos.copy(pos).add(shake);
    V.pos.y = Math.max(V.pos.y, minFloorY);
    V.target.copy(target);

    V.dir.subVectors(V.pos, V.target);
    const dist = V.dir.length();
    if (dist < 2.5) {
      // never sit inside the subject: push out along the view direction
      V.dir.normalize().multiplyScalar(2.5);
      V.pos.copy(V.target).add(V.dir);
      V.pos.y = Math.max(V.pos.y, minFloorY);
    }

    active.position.copy(V.pos);
    active.up.set(0, 1, 0);
    active.lookAt(V.target);
    active.rotateZ(rollRad); // dutch angle about the view axis

    const persp = active as THREE.PerspectiveCamera;
    persp.fov = THREE.MathUtils.clamp(fov, 20, 70);
    persp.near = 0.1;
    persp.far = 600;
    persp.updateProjectionMatrix();
  }, [pos, target, shake, rollRad, fov, active, minFloorY]);

  // keep renderer tone mapping in sync (ACES guard) — WorldLighting owns the preset value
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
  }, [gl]);

  return null;
};
