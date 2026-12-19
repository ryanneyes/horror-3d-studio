import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { getWhipBlurPx, getWhipFovKick } from '../lib/motion';
import { tokens } from '../lib/tokens';
import type { SubtitlePhrase } from './DynamicSubtitle';

export type ShotTiming = {
  shotId: string;
  startFrame: number;
  durationInFrames: number;
  transitionOut: string;
};

type WhipPanLayerProps = {
  shots: ShotTiming[];
  children: React.ReactNode;
};

const AXIS_BY_TRANSITION: Record<string, [number, number]> = {
  whip_pan_right: [1, 0],
  whip_pan_left: [1, 0],
  whip_pan_down: [0, 1],
  whip_pan_up: [0, 1],
  macro_dive: [0.6, 0.6],
  macro_cutaway: [0.6, 0.6],
  fade_out: [0, 0],
};

/**
 * Whip-pan motion blur deterministik (SKILL.md §4):
 * filter: blur() isotropik DILARANG (membaca seperti out-of-focus, bukan kecepatan)
 * — dipakai SVG feGaussianBlur deviasi SATU SUMBU sesuai sumbu travel transisi.
 * Intensitas dari `getWhipBlurPx()` (motion.whipPan: 8 frame, max 22px).
 */
export const WhipPanLayer: React.FC<WhipPanLayerProps> = ({ shots, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const { maxDirectionalBlurPx, durationFrames } = tokens.motion.whipPan;

  // Cari shot aktif + hitung blur masuk/keluar berdasar transition_out-nya.
  let blurPx = 0;
  let axis: [number, number] = [1, 0];
  for (let i = 0; i < shots.length; i++) {
    const shot = shots[i];
    const local = frame - shot.startFrame;
    const inRange = local >= -durationFrames && local <= shot.durationInFrames + durationFrames;
    if (!inRange) continue;

    const prevTransition = i > 0 ? shots[i - 1].transitionOut : 'fade_out';
    const enterIsWhip = prevTransition.startsWith('whip') || prevTransition.startsWith('macro');
    const exitIsWhip = shot.transitionOut.startsWith('whip') || shot.transitionOut.startsWith('macro');

    const b = getWhipBlurPx(
      local,
      shot.durationInFrames,
      enterIsWhip,
      exitIsWhip,
      maxDirectionalBlurPx,
      durationFrames
    );
    if (b > blurPx) {
      blurPx = b;
      const exitPhase = local > shot.durationInFrames / 2;
      const tr = exitPhase ? shot.transitionOut : prevTransition;
      axis = AXIS_BY_TRANSITION[tr] ?? [1, 0];
    }
  }
  void fps;

  const bx = (blurPx * axis[0]).toFixed(2);
  const by = (blurPx * axis[1]).toFixed(2);
  const active = blurPx > 0.4;

  return (
    <AbsoluteFill>
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <defs>
          <filter id="whip-pan-blur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={`${bx} ${by}`} />
          </filter>
        </defs>
      </svg>
      <AbsoluteFill style={{ filter: active ? 'url(#whip-pan-blur)' : 'none' }}>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** FOV kick saat whip (motion.whipPan.fovKickDeg) — dipass ke CameraRig per shot. */
export function whipFovKickForFrame(frame: number, shots: ShotTiming[]): number {
  const { maxDirectionalBlurPx, durationFrames, fovKickDeg } = tokens.motion.whipPan;
  let best = 0;
  for (const shot of shots) {
    const local = frame - shot.startFrame;
    const inRange = local >= -durationFrames && local <= shot.durationInFrames + durationFrames;
    if (!inRange) continue;
    const b = getWhipBlurPx(local, shot.durationInFrames, true, true, maxDirectionalBlurPx, durationFrames);
    best = Math.max(best, getWhipFovKick(b, maxDirectionalBlurPx, fovKickDeg));
  }
  return best;
}

export type { SubtitlePhrase };
