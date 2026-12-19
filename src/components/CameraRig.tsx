import React, { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import * as THREE from 'three';

type CameraRigProps = {
  shotStartFrame: number;
  shotEndFrame: number;
  fov: number;
  startPos: [number, number, number];
  endPos: [number, number, number];
  startTarget: [number, number, number];
  endTarget: [number, number, number];
  waterSurfaceY?: number;
  waterFogColor?: string;
};

/**
 * Kamera deterministik per-frame dengan guard transisi air (Fix video_2 00:45)
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  shotStartFrame,
  shotEndFrame,
  fov,
  startPos,
  endPos,
  startTarget,
  endTarget,
  waterSurfaceY,
  waterFogColor = '#195A62',
}) => {
  const frame = useCurrentFrame();
  const { camera, scene } = useThree();

  useLayoutEffect(() => {
    const t = interpolate(frame, [shotStartFrame, shotEndFrame], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });

    const pos = new THREE.Vector3().lerpVectors(
      new THREE.Vector3(...startPos),
      new THREE.Vector3(...endPos),
      t
    );
    const tgt = new THREE.Vector3().lerpVectors(
      new THREE.Vector3(...startTarget),
      new THREE.Vector3(...endTarget),
      t
    );

    camera.position.copy(pos);
    camera.lookAt(tgt);
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
      const pCam = camera as THREE.PerspectiveCamera;
      pCam.fov = fov;
      pCam.updateProjectionMatrix();
    }

    // Underwater boundary fog guard (mencegah garis air kaku seperti glitch video_2)
    if (waterSurfaceY !== undefined && pos.y < waterSurfaceY) {
      scene.fog = new THREE.FogExp2(waterFogColor, 0.14);
    } else {
      scene.fog = null;
    }
  }, [
    frame,
    shotStartFrame,
    shotEndFrame,
    fov,
    startPos,
    endPos,
    startTarget,
    endTarget,
    waterSurfaceY,
    waterFogColor,
    camera,
    scene,
  ]);

  return null;
};
