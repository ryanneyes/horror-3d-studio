import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import type { WordTiming } from '../episodes/ep01_turtle_town/words.generated';
import tokens from '../../design_tokens.json';

interface KineticCaptionProps {
  words: WordTiming[];
  /** Bottom-third placement (percent of canvas height) — per-shot from storyboard. */
  yPercent?: number;
  /** Absolute ms of the owning scene's start — word timings are episode-absolute. */
  startMs?: number;
}

/**
 * Word-level karaoke caption (SKILL.md §5):
 *  - 1 active word per beat, Fredoka bold, fill #FFE600, thick #0F1117 stroke,
 *  - 1.0 → 1.18 → 1.0 pop over 4 frames when a new word activates,
 *  - positioned in the bottom caption band (design_tokens safeArea.captionSafeYRangePx).
 * Timing contract: words.generated timestamps are EPISODE-absolute ms, while
 * useCurrentFrame() inside a Sequence is scene-local — startMs bridges the two.
 * The first word is held from scene start and the last word until scene end, so
 * captions stay on every beat until real VO word timings arrive (never go dead).
 * Pure frame math — no timers, no setTimeout.
 */
export const KineticCaption: React.FC<KineticCaptionProps> = ({ words, yPercent, startMs = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (!words || words.length === 0) return null;

  const nowMs = (frame / fps) * 1000 + startMs;

  // Active = last word whose start has passed; clamp to first/last so the
  // caption is present for the whole scene window (hold, never vanish mid-beat).
  let activeIdx = 0;
  for (let i = 0; i < words.length; i++) {
    if (nowMs >= words[i].startMs) activeIdx = i;
    else break;
  }
  const active = words[activeIdx];

  const wordStartFrame = ((active.startMs - startMs) / 1000) * fps;
  const age = frame - wordStartFrame;
  const scale = interpolate(age, [0, 2, 4], [1, 1.18, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const y = yPercent ?? tokens.typography.caption.defaultYPercent;
  const style = tokens.typography.caption;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: `${y}%`,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 30,
      }}
    >
      <span
        style={{
          transform: `translateY(-50%) scale(${scale})`,
          fontFamily: style.fontFamily,
          fontWeight: style.fontWeight,
          fontSize: style.fontSizePx,
          lineHeight: style.lineHeight,
          color: tokens.palette.ui.captionActiveFill,
          WebkitTextStrokeWidth: style.strokeWidthPx,
          WebkitTextStrokeColor: tokens.palette.ui.captionStroke,
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(0px 8px 0px rgba(0,0,0,0.65))',
          textAlign: 'center',
          padding: '0 60px',
          whiteSpace: 'pre-wrap',
        }}
      >
        {active.w}
      </span>
    </div>
  );
};
