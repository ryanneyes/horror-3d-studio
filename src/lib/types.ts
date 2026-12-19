/** Tipe data runtime untuk storyboard & timeline (single source of truth) */
export type V3 = [number, number, number];

export type StoryboardCamera = {
  fov: number;
  startPos: number[];
  endPos: number[];
  startTarget: number[];
  endTarget: number[];
  whipBlurOnExit: boolean;
};

export type StoryboardRing = {
  assetId: string;
  double: boolean;
  radius: number;
};

export type StoryboardPill = {
  text: string;
  localFrameStart: number;
  localFrameEnd: number;
};

export type StoryboardShot = {
  shotId: string;
  frameRange: [number, number];
  shotType: string;
  visibleAssets: string[];
  camera: StoryboardCamera;
  thumbnailOverlay?: {
    enabledOnFrameRange: [number, number];
    headlineTop: string;
    headlineAccent: string;
  };
  rings?: StoryboardRing[];
  pills?: StoryboardPill[];
  shaders?: string[];
  qaCheck: string;
};

export type TimelineScene = {
  id: string;
  startSec: number;
  durationSec: number;
  voText: string;
  transitionOut: string;
  mood: string;
  sfxCues: { asset: string; atOffsetSec: number }[];
  calloutPill: { text: string; showAtSec: number; durationSec: number } | null;
  targetRing: { enabled: boolean; targetAsset: string; doubleRing: boolean } | null;
};

export type TimelineData = {
  project: {
    id: string;
    title: string;
    fps: number;
    resolution: [number, number];
    audioSampleRate: number;
  };
  scenes: TimelineScene[];
  totalDurationInFrames: number;
};

export type SubtitlePhrase = {
  startFrame: number;
  endFrame: number;
  line1: string;
  line2?: string;
};

export type SubtitlesData = {
  phrases: SubtitlePhrase[];
  timestampSource: string;
  voiceId?: string;
};
