import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import tokens from '../../design_tokens.json';
import type { SceneDef } from '../episodes/ep01_turtle_town/timeline.generated';
import type { ShotDef } from '../lib/types';

/**
 * Deterministic DOM overlay VFX layer (sits above the ThreeCanvas, below captions).
 * Each effect derives purely from the local scene frame — no timers, no Math.random
 * (fixed pseudo-random offsets are constants baked into the layout).
 */
export const SceneVfx: React.FC<{ scene: SceneDef; shot: ShotDef }> = ({ scene, shot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const sceneLen = scene.endFrame - scene.startFrame;
  const vfx = new Set(shot.vfx);

  const leaves = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({
    x: 120 + i * 137,
    off: i * 271,
    phase: i * 1.7,
    hue: i % 3 === 0 ? '#E8871E' : i % 3 === 1 ? '#9BC53D' : '#F2C14E',
  }));

  const bokeh = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => ({
    x: 80 + ((i * 173) % 940),
    off: i * 211,
    size: 34 + ((i * 37) % 60),
    phase: i * 0.9,
  }));

  const thuds = scene.sfx.filter((c) => c.assetId === 'sfx_thud_step');

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 20, overflow: 'hidden' }}>
      {/* ---- radial speed lines (SH03 / SH07 / SH09) ---- */}
      {vfx.has('radial_speed_lines') && (
        <svg
          width="1080"
          height="1920"
          viewBox="0 0 1080 1920"
          style={{ position: 'absolute', inset: 0, opacity: 0.16 + 0.1 * Math.sin(t * 17) }}
        >
          {Array.from({ length: 26 }, (_, i) => {
            const a = (i / 26) * Math.PI * 2 + t * 0.35;
            const inner = 430;
            const outer = 780;
            return (
              <line
                key={i}
                x1={540 + Math.cos(a) * inner}
                y1={960 + Math.sin(a) * inner * 1.35}
                x2={540 + Math.cos(a) * outer}
                y2={960 + Math.sin(a) * outer * 1.35}
                stroke="#FFFFFF"
                strokeWidth={i % 3 === 0 ? 6 : 3}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      )}

      {/* ---- purple clouds rush (SH07) ---- */}
      {vfx.has('purple_clouds_rush') &&
        [0, 1, 2, 3, 4].map((i) => {
          const span = 1700;
          const x = ((i * 420 + t * 1500) % span) - 500;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: x,
                top: 260 + i * 300,
                width: 340,
                height: 8 + (i % 3) * 5,
                borderRadius: 8,
                background: 'linear-gradient(90deg, rgba(192,132,252,0), rgba(192,132,252,0.55), rgba(192,132,252,0))',
                filter: 'blur(3px)',
              }}
            />
          );
        })}

      {/* ---- falling leaves (SH04) ---- */}
      {vfx.has('falling_leaf_particles') &&
        leaves.map((l, i) => {
          const y = ((t * 150 + l.off) % 2300) - 300;
          const x = l.x + Math.sin(t * 2 + l.phase) * 46;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: 20,
                height: 12,
                borderRadius: '50% 10% 50% 10%',
                background: l.hue,
                transform: `rotate(${t * 140 + l.off * 0.4}deg)`,
                opacity: 0.9,
              }}
            />
          );
        })}

      {/* ---- golden bokeh (SH06 / SH10) ---- */}
      {vfx.has('golden_bokeh_particles') &&
        bokeh.map((b, i) => {
          const y = 1750 - ((t * 60 + b.off) % 2000);
          const op = 0.16 + 0.14 * Math.sin(t * 3 + b.phase);
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: b.x + Math.sin(t * 1.2 + b.phase) * 30,
                top: y,
                width: b.size,
                height: b.size,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(255,224,130,0.9), rgba(255,196,0,0))',
                filter: 'blur(4px)',
                opacity: op,
              }}
            />
          );
        })}

      {/* ---- comic sweat drop (SH08 mayor) ---- */}
      {vfx.has('sweat_drop_icon') && (
        <div
          style={{
            position: 'absolute',
            left: '72%',
            top: '17%',
            width: 54,
            height: 74,
            background: '#38BDF8',
            border: '5px solid #0369A1',
            borderRadius: '50% 50% 55% 55% / 30% 30% 70% 70%',
            transform: `rotate(12deg) scale(${1 + 0.14 * Math.sin(t * 6)})`,
            opacity: 0.95,
          }}
        />
      )}

      {/* ---- floating Zzz (SH11 grandma) ---- */}
      {vfx.has('zzz_floating_icons') &&
        ['Z', 'z', 'Z'].map((ch, i) => {
          const cycle = (t * 46 + i * 120) % 340;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: `${27 + i * 6}%`,
                top: `${30 - cycle / 16}%`,
                fontFamily: tokens.typography.heroTitle.fontFamily,
                fontWeight: 800,
                fontSize: 44 + i * 16,
                color: '#FFFFFF',
                WebkitTextStroke: '6px #0F1117',
                paintOrder: 'stroke fill',
                opacity: Math.max(0, 1 - cycle / 340),
              }}
            >
              {ch}
            </div>
          );
        })}

      {/* ---- dust puffs on every giant thud (SH01 / SH12) ---- */}
      {vfx.has('dust_puff_on_thud') &&
        thuds.flatMap((cue, ci) => {
          const dt = t - (cue.atSec - scene.startSec);
          if (dt < 0 || dt > 0.55) return [];
          const p = dt / 0.55;
          return [0, 1, 2, 3, 4].map((k) => {
            const a = (k / 5) * Math.PI * 2 + ci;
            const r = 70 + p * 210;
            return (
              <div
                key={`${ci}-${k}`}
                style={{
                  position: 'absolute',
                  left: 540 + Math.cos(a) * r - 45,
                  top: 1180 + Math.abs(Math.sin(a)) * r * 0.4 - 30,
                  width: 90 - p * 34,
                  height: 70 - p * 26,
                  borderRadius: '50%',
                  background: 'rgba(226,214,186,0.85)',
                  opacity: (1 - p) * 0.55,
                }}
              />
            );
          });
        })}

      {/* ---- hero title overlay (SH12 punchline) ---- */}
      {vfx.has('hero_title_overlay') && frame >= sceneLen - 84 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: '26%',
            textAlign: 'center',
            transform: `scale(${interpolate(frame - (sceneLen - 84), [0, 8, 22], [0.55, 1.1, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })})`,
            opacity: interpolate(frame - (sceneLen - 84), [0, 6], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          <div
            style={{
              fontFamily: tokens.typography.heroTitle.fontFamily,
              fontWeight: 900,
              fontSize: tokens.typography.heroTitle.fontSizePx,
              lineHeight: tokens.typography.heroTitle.lineHeight,
              color: tokens.palette.ui.heroTitleFill,
              WebkitTextStroke: `${tokens.typography.heroTitle.strokeWidthPx}px ${tokens.palette.ui.captionStroke}`,
              paintOrder: 'stroke fill',
              filter: 'drop-shadow(0px 10px 0px rgba(0,0,0,0.6))',
            }}
          >
            KOTA PENYU <span style={{ color: tokens.palette.ui.heroTitleAccent }}>#2</span>
          </div>
          <div
            style={{
              fontFamily: tokens.typography.heroTitle.fontFamily,
              fontWeight: 800,
              fontSize: 58,
              color: tokens.palette.ui.heroTitleAccent,
              WebkitTextStroke: '10px #0F1117',
              paintOrder: 'stroke fill',
              marginTop: 8,
            }}
          >
            SEGERA HADIR!
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
