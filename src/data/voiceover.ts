import manifestJson from './voiceover-manifest.json';

export interface VoiceWord {
  text: string;
  startMs: number;
  endMs: number;
}

export interface VoiceBeatManifest {
  beatId: string;
  sceneId: string;
  audioPath: string;
  startFrame: number;
  durationInFrames: number;
  audioDurationMs: number;
  words: VoiceWord[];
}

export interface VoiceSceneManifest {
  sceneId: string;
  startFrame: number;
  durationInFrames: number;
}

export interface VoiceoverManifest {
  status: 'not_generated' | 'generated';
  fps: number;
  totalDurationInFrames: number;
  totalDurationSec: number;
  beats: VoiceBeatManifest[];
  scenes: VoiceSceneManifest[];
  generatedAt?: string;
  notes?: string[];
}

export const VOICEOVER = manifestJson as VoiceoverManifest;
