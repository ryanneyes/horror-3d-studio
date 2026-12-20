import React, { useMemo } from 'react';
import * as THREE from 'three';

export type FaceExpression =
  | 'neutral'
  | 'happy'
  | 'shock'
  | 'sad'
  | 'angry'
  | 'sleep'
  | 'cry_sweat';

interface FaceDecalProps {
  expression: FaceExpression;
  skinColor: string;
  isBlinking?: boolean;
  mouthOpen?: number; // 0.0 - 1.0 (lip-sync ready)
  hasBlush?: boolean;
  hasMustache?: boolean;
  hasGlasses?: boolean;
}

export function useFaceDecalTexture({
  expression,
  skinColor,
  isBlinking = false,
  mouthOpen = 0,
  hasBlush = true,
  hasMustache = false,
  hasGlasses = false,
}: FaceDecalProps): THREE.CanvasTexture {
  const mouthBucket = Math.round(mouthOpen * 4) / 4;

  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Base skin
    ctx.fillStyle = skinColor;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle rosy blush cheeks
    if (hasBlush) {
      ctx.fillStyle = 'rgba(255, 107, 107, 0.28)';
      ctx.beginPath();
      ctx.ellipse(135, 315, 42, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(377, 315, 42, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyes
    const drawEye = (cx: number, cy: number) => {
      if (isBlinking || expression === 'sleep') {
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        return;
      }

      if (expression === 'shock') {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 42, 50, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#111111';
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx - 6, cy - 8, 6, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      // Classic glossy toy oval eye
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 36, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#121318';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 22, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Catchlights
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx - 8, cy - 10, 9, 0, Math.PI * 2);
      ctx.arc(cx + 8, cy + 12, 4.5, 0, Math.PI * 2);
      ctx.fill();
    };

    drawEye(166, 246);
    drawEye(346, 246);

    // Eyebrows
    ctx.strokeStyle = '#2B1B12';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (expression === 'angry') {
      ctx.moveTo(132, 166);
      ctx.lineTo(222, 198);
      ctx.moveTo(380, 166);
      ctx.lineTo(290, 198);
    } else if (expression === 'sad' || expression === 'cry_sweat') {
      ctx.moveTo(132, 194);
      ctx.lineTo(218, 166);
      ctx.moveTo(380, 194);
      ctx.lineTo(294, 166);
    } else if (expression === 'shock') {
      ctx.moveTo(134, 162);
      ctx.lineTo(214, 152);
      ctx.moveTo(378, 162);
      ctx.lineTo(298, 152);
    } else {
      ctx.moveTo(138, 184);
      ctx.lineTo(216, 178);
      ctx.moveTo(374, 184);
      ctx.lineTo(296, 178);
    }
    ctx.stroke();

    // Comic blue sweat drop (as seen on Mayor crying beat)
    if (expression === 'cry_sweat') {
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(418, 128);
      ctx.quadraticCurveTo(448, 180, 418, 196);
      ctx.quadraticCurveTo(388, 180, 418, 128);
      ctx.fill();
      ctx.stroke();
    }

    // Optional grandma round glasses
    if (hasGlasses) {
      ctx.strokeStyle = '#7C4D2A';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(166, 246, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(346, 246, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(226, 246);
      ctx.lineTo(286, 246);
      ctx.stroke();
    }

    // Optional white mustache (Mayor)
    if (hasMustache) {
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(216, 336, 48, 22, -0.18, 0, Math.PI * 2);
      ctx.ellipse(296, 336, 48, 22, 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Mouth
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    if (expression === 'shock') {
      ctx.fillStyle = '#6E1423';
      ctx.beginPath();
      ctx.ellipse(256, 376, 34, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expression === 'happy' || mouthBucket > 0.2) {
      const h = 24 + mouthBucket * 40;
      ctx.fillStyle = '#8F1D2C';
      ctx.beginPath();
      ctx.moveTo(198, 358);
      ctx.quadraticCurveTo(256, 358 + h * 1.4, 314, 358);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // White teeth bar
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(216, 360, 80, 12);
    } else if (expression === 'sad' || expression === 'cry_sweat') {
      ctx.beginPath();
      ctx.arc(256, 405, 42, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    } else if (expression === 'angry') {
      ctx.beginPath();
      ctx.moveTo(212, 374);
      ctx.lineTo(300, 368);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(256, 352, 34, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }, [expression, skinColor, isBlinking, mouthBucket, hasBlush, hasMustache, hasGlasses]);
}
