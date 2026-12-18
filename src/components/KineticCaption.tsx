import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import type { WordTiming } from '../episodes/ep01_turtle_town/words.generated';
import tokens from '../../design_tokens.json';

interface KineticCaptionProps {
  words: WordTiming[];
  /** Bottom-third placement (percent of canvas height) — per-shot from storyboard. */
  yPercent?: number;
}

/**
 * Word-level karaoke caption (SKILL.md §5):
 *  - 1 active word per beat, Fredoka bold, fill #FFE600, thick #0F1117 stroke,
 *  - 1.0 → 1.18 → 1.0 pop over 4 frames when a new word activates,
 *  - positioned in the bottom caption band (design_tokens safeArea.captionSafeYRangePx).
 * Pure frame math — no timers, no setTimeout.
 */
export const KineticCaption: React.FC<KineticCaptionProps> = ({ words, yPercent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (!words || words.length === 0) return null;

  const nowMs = (frame / fps) * 1000;

  // Active word = last word whose start has passed (hold the final word to scene end)
  let activeIdx = -1;
  for (let i = 0; i < words.length; i++) {
    if (nowMs >= words[i].startMs) activeIdx = i;
    else break;
  }
  if (activeIdx === -1) return null;

  const active = words[activeIdx];
  // guard: hide right after the final word finishes (0.35s tail beat)
  if (activeIdx === words.length - 1 && nowMs > active.endMs + 350) return null;

  const wordStartFrame = (active.startMs / 1000) * fps;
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
