import React from 'react';
import {interpolate, spring} from 'remotion';
import {HEIGHT, WIDTH, type SceneDefinition} from '../data/episode';
import type {VoiceoverManifest, VoiceWord} from '../data/voiceover';
import {SceneArtwork} from './SceneArtwork';

interface SceneFrameViewProps {
  scene: SceneDefinition;
  frame: number;
  globalFrame: number;
  durationInFrames: number;
  voiceover: VoiceoverManifest;
}

interface CaptionState {
  words: string[];
  activeWord: number;
  wordStartFrame: number;
}

const cleanWord = (word: string) => word.replace(/\s+/g, ' ').trim();

const previewCaption = (scene: SceneDefinition, frame: number, durationInFrames: number): CaptionState => {
  const words = scene.narration.flatMap((beat) => beat.text.trim().split(/\s+/).map(cleanWord)).filter(Boolean);
  const safeWords = words.length > 0 ? words : ['Sriwijaya'];
  const relative = Math.max(0, Math.min(0.999, frame / Math.max(1, durationInFrames)));
  const wordIndex = Math.min(safeWords.length - 1, Math.floor(relative * safeWords.length));
  const wordFrames = durationInFrames / safeWords.length;
  return {
    words: safeWords,
    activeWord: wordIndex,
    wordStartFrame: Math.floor(wordIndex * wordFrames),
  };
};

const exactCaption = (
  scene: SceneDefinition,
  globalFrame: number,
  voiceover: VoiceoverManifest,
  fallback: CaptionState,
): CaptionState => {
  const beats = voiceover.beats.filter((beat) => beat.sceneId === scene.id && beat.words.length > 0);
  if (beats.length === 0) return fallback;

  const activeBeat = beats.find((beat) => globalFrame >= beat.startFrame && globalFrame < beat.startFrame + beat.durationInFrames)
    ?? [...beats].reverse().find((beat) => globalFrame >= beat.startFrame)
    ?? beats[0];
  const elapsedMs = Math.max(0, ((globalFrame - activeBeat.startFrame) * 1000) / voiceover.fps);
  const words: VoiceWord[] = activeBeat.words;
  let wordIndex = words.findIndex((word) => elapsedMs >= word.startMs && elapsedMs < word.endMs);
  if (wordIndex < 0) wordIndex = elapsedMs < words[0].startMs ? 0 : words.length - 1;
  const normalizedWords = words.map((word) => cleanWord(word.text));
  const visibleWords = normalizedWords.filter(Boolean);
  const activeInVisible = normalizedWords.slice(0, wordIndex).filter(Boolean).length;
  return {
    words: visibleWords,
    activeWord: activeInVisible,
    wordStartFrame: activeBeat.startFrame + Math.floor((words[wordIndex].startMs * voiceover.fps) / 1000),
  };
};

const captionWindow = (state: CaptionState) => {
  const start = Math.floor(state.activeWord / 3) * 3;
  const visible = state.words.slice(start, start + 3);
  const activeInWindow = Math.max(0, state.activeWord - start);
  return {visible, activeInWindow};
};

const estimatedTextWidth = (text: string, fontSize: number, averageEm = 0.55) => text.length * fontSize * averageEm;

export const SceneFrameView: React.FC<SceneFrameViewProps> = ({scene, frame, globalFrame, durationInFrames, voiceover}) => {
  const safeFrame = Math.max(0, Math.min(frame, durationInFrames - 1));
  const fallback = previewCaption(scene, safeFrame, durationInFrames);
  const caption = voiceover.status === 'generated'
    ? exactCaption(scene, globalFrame, voiceover, fallback)
    : fallback;
  const {visible, activeInWindow} = captionWindow(caption);
  const visibleCaption = visible.length > 0 ? visible : ['Sriwijaya'];
  const captionText = visibleCaption.join(' ');
  const localPopFrame = Math.max(0, Math.min(5, globalFrame - caption.wordStartFrame));
  const captionSpring = spring({
    frame: localPopFrame,
    fps: 30,
    config: {damping: 14, stiffness: 230, mass: 0.72},
  });
  const captionScale = 1 + 0.065 * (1 - captionSpring);
  const captionFont = Math.max(34, Math.min(46, Math.floor(870 / Math.max(14, estimatedTextWidth(captionText, 1, 0.56)))));
  const titleFont = Math.max(56, Math.min(70, Math.floor(940 / Math.max(14, estimatedTextWidth(scene.title, 1, 0.55)))));
  const titleProgress = spring({
    frame: safeFrame,
    fps: 30,
    config: {damping: 18, stiffness: 180, mass: 0.86},
  });
  const artProgress = interpolate(safeFrame, [0, 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const titleTextLength = Math.min(920, estimatedTextWidth(scene.title, titleFont, 0.56));
  const captionTextLength = Math.min(810, Math.max(150, estimatedTextWidth(captionText, captionFont, 0.56)));
  const sceneNumber = `${scene.id.slice(1)} / 08`;
  const voiceLabel = voiceover.status === 'generated' ? 'voice synced to word boundaries' : 'silent preview; caption timing estimated';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={WIDTH}
      height={HEIGHT}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={`${scene.title}. ${scene.hudMetric}, ${scene.hudLabel}. ${voiceLabel}.`}
      data-scene-frame={`${scene.id}:${safeFrame}`}
      style={{display: 'block', width: WIDTH, height: HEIGHT, background: '#07111B'}}
    >
      <g opacity={0.84 + artProgress * 0.16} transform={`translate(0 ${Math.round((1 - artProgress) * 13)})`}>
        <SceneArtwork scene={scene} frame={safeFrame} />
      </g>
      <g data-safe-zone="title" data-bounds="72,72,936,216" opacity={0.72 + titleProgress * 0.28} transform={`translate(0 ${Math.round((1 - titleProgress) * 12)})`}>
        <text
          x="80"
          y="112"
          fill="#9BD7CC"
          fontFamily="DM Sans Variable, Arial, sans-serif"
          fontSize="16"
          fontWeight="800"
          letterSpacing="2.8"
        >
          {scene.eyebrow.toUpperCase()}
        </text>
        <text
          x="1000"
          y="112"
          textAnchor="end"
          fill="#C3B89D"
          fontFamily="DM Sans Variable, Arial, sans-serif"
          fontSize="15"
          fontWeight="700"
          letterSpacing="1.6"
        >
          {sceneNumber}
        </text>
        <text
          x="78"
          y="221"
          fill="#F5F0E4"
          stroke="#07111B"
          strokeWidth="3"
          paintOrder="stroke"
          fontFamily="Fraunces Variable, Georgia, serif"
          fontSize={titleFont}
          fontWeight="690"
          letterSpacing="-0.4"
          textLength={titleTextLength}
          lengthAdjust="spacingAndGlyphs"
          data-role="scene-title"
          data-text-width={titleTextLength}
        >
          {scene.title}
        </text>
        <path d="M80 267H1000" stroke="#D9D7C7" strokeOpacity="0.28" strokeWidth="2" />
        <path d="M80 267H252" stroke="#C99C5B" strokeOpacity="0.9" strokeWidth="3" />
      </g>
      <g data-safe-zone="caption" data-bounds="68,1454,944,164" data-max-words="3">
        <rect x="68" y="1454" width="944" height="164" rx="23" fill="#050C12" fillOpacity="0.92" stroke="#D5DED5" strokeOpacity="0.28" strokeWidth="2" />
        <path d="M103 1479H977" stroke="#C99B59" strokeOpacity="0.78" strokeWidth="3" strokeLinecap="round" />
        <g transform={`translate(540 1547) scale(${captionScale}) translate(-540 -1547)`}>
          <text
            x="540"
            y="1567"
            textAnchor="middle"
            fill="#FFFFFF"
            stroke="#02070B"
            strokeWidth="7"
            strokeLinejoin="round"
            paintOrder="stroke fill"
            fontFamily="DM Sans Variable, Arial, sans-serif"
            fontWeight="800"
            fontSize={captionFont}
            letterSpacing="-0.45"
            textLength={captionTextLength}
            lengthAdjust="spacingAndGlyphs"
            data-role="caption-text"
            data-visible-words={visibleCaption.length}
            data-text-width={captionTextLength}
          >
            {visibleCaption.map((word, index) => (
              <tspan key={`${index}-${word}`} xmlSpace="preserve" fill={index === activeInWindow ? '#F1C65F' : '#FFFFFF'}>
                {index > 0 ? ` ${word}` : word}
              </tspan>
            ))}
          </text>
        </g>
      </g>
    </svg>
  );
};
