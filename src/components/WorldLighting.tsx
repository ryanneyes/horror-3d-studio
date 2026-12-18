import React, { useLayoutEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import tokens from '../../design_tokens.json';

export type LightingPreset = keyof typeof tokens.lightingPresets;

interface WorldLightingProps {
  preset: LightingPreset;
}

/**
 * Preset-driven world lighting (SKILL.md §4).
 * Sky gradient dome (canvas texture) + fog matching the horizon color + ambient/hemi/key/rim
 * + ACESFilmicToneMapping with the preset exposure (1.0–1.15 clamp).
 * Deterministic: no lights animate; mood switches happen per scene Sequence.
 */
export const WorldLighting: React.FC<WorldLightingProps> = ({ preset }) => {
  const p = tokens.lightingPresets[preset];
  const { gl } = useThree();

  const skyTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 4;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, p.skyTop);
    g.addColorStop(0.62, p.skyBottom);
    g.addColorStop(1, p.fogColor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [p.skyTop, p.skyBottom, p.fogColor]);

  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = THREE.MathUtils.clamp(p.exposure, 1.0, 1.15);
  }, [gl, p.exposure]);

  const keyPos = p.keyPosition as [number, number, number];
  const rimPos: [number, number, number] = [
    -keyPos[0] * 0.85,
    keyPos[1] * 0.65,
    -keyPos[2] * 0.85,
  ];

  return (
    <>
      {/* Fog matching horizon color for atmospheric depth */}
      <fog attach="fog" args={[p.fogColor, p.fogNear, p.fogFar]} />

      {/* Gradient sky dome (unlit, unaffected by fog) */}
      <mesh renderOrder={-1000} frustumCulled={false}>
        <sphereGeometry args={[380, 24, 16]} />
        <meshBasicMaterial
          map={skyTexture}
          side={THREE.BackSide}
          fog={false}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <ambientLight color={p.ambientColor} intensity={p.ambientIntensity} />
      <hemisphereLight color={p.hemiSky} groundColor={p.hemiGround} intensity={p.hemiIntensity} />
      <directionalLight color={p.keyColor} intensity={p.keyIntensity} position={keyPos} />
      <directionalLight color={p.rimColor} intensity={p.rimIntensity} position={rimPos} />
    </>
  );
};
