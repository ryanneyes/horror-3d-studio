export type CharacterExpression =
  | 'neutral'
  | 'smile'
  | 'laugh_open'
  | 'shock_o'
  | 'smug'
  | 'grimace';

export interface TimedWord {
  text: string;
  startFrame: number;
  endFrame: number;
}

export interface WordChunk {
  startFrame: number;
  endFrame: number;
  words: TimedWord[];
}

export interface SfxCue {
  src: string;
  frame: number;
  volume: number;
}

export type TransitionType = 'pop-zoom' | 'whip-pan' | 'iris-wipe' | 'slide-left' | 'fade-black';

export interface SceneTimeline {
  id: string;
  component: string;
  headerWhite: string;
  headerGold: string;
  transitionIn: TransitionType;
  startFrame: number;
  endFrame: number;
  durationFrames: number;
  audioSrc: string;
  wordChunks: WordChunk[];
  sfxCues: SfxCue[];
}
