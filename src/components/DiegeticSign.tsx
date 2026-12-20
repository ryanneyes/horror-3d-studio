import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import tokens from '../../design_tokens.json';

interface DiegeticSignProps {
  text: string;
  bg: string;
  position: [number, number, number];
  rotationYDeg?: number;
  /** Uniform scale — smaller boards for tight framings. */
  scale?: number;
  /** World Y the posts stand on (turtle plaza = 4.0 by default). */
  groundY?: number;
}

/**
 * In-world billboard sign — CanvasTexture text drawn LEFT-TO-RIGHT (no mirrored UVs),
 * board + posts as rounded boxes, font per design_tokens.typography.diegeticSign.
 */
export const DiegeticSign: React.FC<DiegeticSignProps> = ({
  text,
  bg,
  position,
  rotationYDeg = 0,
  scale = 1,
  groundY = 4.0,
}) => {
  const [resW, resH] = tokens.typography.diegeticSign.canvasResolution;

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = resW;
    canvas.height = resH;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, resW, resH);

    // inner border
    ctx.strokeStyle = '#12151C';
    ctx.lineWidth = 18;
    ctx.strokeRect(18, 18, resW - 36, resH - 36);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 5;
    ctx.strokeRect(40, 40, resW - 80, resH - 80);

    // text — drawn normally, canvas texture on a +Z facing plane ⇒ readable L→R
    const lines = text.split('\n');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${lines.length > 1 ? 118 : 150}px 'Montserrat ExtraBold', 'Arial Black', sans-serif`;
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#12151C';
    ctx.fillStyle = '#FFFFFF';
    const lineHeight = 138;
    const startY = resH / 2 - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, i) => {
      const y = startY + i * lineHeight;
      ctx.strokeText(line, resW / 2, y);
      ctx.fillText(line, resW / 2, y);
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [text, resW, resH]);

  const boardGeo = useMemo(() => new RoundedBoxGeometry(2.4, 1.2, 0.12, 3, 0.07), []);
  const postGeo = useMemo(() => new RoundedBoxGeometry(0.14, 1, 0.14, 2, 0.04), []);

  const signBottom = position[1] - 0.6;
  // under group scale the post must still reach the plaza: (0.6 + postLen) * scale
  const postLen = Math.max(0.05, (position[1] - groundY) / scale - 0.6);
  const rot = (rotationYDeg * Math.PI) / 180;

  return (
    <group position={position} rotation={[0, rot, 0]} scale={[scale, scale, scale]}>
      {/* board */}
      <mesh geometry={boardGeo} castShadow>
        <meshStandardMaterial color={bg} roughness={tokens.materials.chalkWood.roughness} />
      </mesh>
      {/* text plane proud of the board front (z = 0.06 + 0.006) */}
      <mesh position={[0, 0, 0.066]}>
        <planeGeometry args={[2.3, 1.1]} />
        <meshBasicMaterial
          map={texture}
          transparent
          toneMapped={false}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
      {/* posts down to the plaza (only when the sign floats above ground) */}
      {signBottom > groundY + 0.05 && (
        <>
          <mesh geometry={postGeo} position={[-0.8, -0.6 - postLen / 2, 0]} scale={[1, postLen, 1]}>
            <meshStandardMaterial color={tokens.palette.environment.woodWarm} roughness={0.8} />
          </mesh>
          <mesh geometry={postGeo} position={[0.8, -0.6 - postLen / 2, 0]} scale={[1, postLen, 1]}>
            <meshStandardMaterial color={tokens.palette.environment.woodWarm} roughness={0.8} />
          </mesh>
        </>
      )}
    </group>
  );
};
