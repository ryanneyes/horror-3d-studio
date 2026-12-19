import React, { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { SkeletonUtils } from 'three-stdlib';
import * as THREE from 'three';

type AssetLoaderProps = {
  url: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  targetHeightMeters?: number;
  groundY?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  onBoundsReady?: (size: THREE.Vector3, minYWorld: number) => void;
};

/**
 * Wrapper aman untuk aset .glb/.gltf:
 * - Clone tulang aman memakai SkeletonUtils.clone (mencegah karakter duplikat freeze/nabrak)
 * - Normalisasi skala sesuai tinggi meter di assets_manifest.json
 * - Auto ground-snap sehingga box.min.y menempel tepat di groundY (anti-floating!)
 */
export const AssetLoader: React.FC<AssetLoaderProps> = ({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  targetHeightMeters,
  groundY = 0,
  castShadow = true,
  receiveShadow = true,
  onBoundsReady,
}) => {
  const gltf = useGLTF(url);

  const { cloned, scaleFactor, yOffset, scaledSize } = useMemo(() => {
    const instance = SkeletonUtils.clone(gltf.scene) as THREE.Group;
    instance.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
      }
    });

    instance.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(instance);
    const size = new THREE.Vector3();
    box.getSize(size);

    const factor =
      targetHeightMeters && size.y > 0.0001 ? targetHeightMeters / size.y : 1;
    const offset = -box.min.y * factor;

    return {
      cloned: instance,
      scaleFactor: factor,
      yOffset: offset,
      scaledSize: size.clone().multiplyScalar(factor),
    };
  }, [gltf.scene, targetHeightMeters, castShadow, receiveShadow]);

  useEffect(() => {
    if (onBoundsReady) {
      onBoundsReady(scaledSize, groundY + position[1]);
    }
  }, [onBoundsReady, scaledSize, groundY, position]);

  return (
    <group
      position={[position[0], groundY + yOffset + position[1], position[2]]}
      rotation={rotation}
      scale={[scaleFactor, scaleFactor, scaleFactor]}
    >
      <primitive object={cloned} />
    </group>
  );
};
