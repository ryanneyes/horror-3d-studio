/** Structural types for storyboard.json (JSON import is cast through these). */

export interface ShotCameraDef {
  from: number[];
  to: number[];
  lookAt: number[];
  fov: number;
  rollDeg: number;
  shakeAmp: number;
}

export interface ShotCharacterDef {
  id: string;
  pos: number[];
  rotYDeg?: number;
  anim?: string;
  face?: string;
  holding?: string;
  outfit?: string;
}

export interface ShotSignDef {
  id: string;
  text: string;
  bg: string;
  pos: number[];
  rotYDeg?: number;
  scale?: number;
}

export interface ShotDef {
  id: string;
  sceneId: string;
  shotType: string;
  lighting: string;
  camera: ShotCameraDef;
  characters: ShotCharacterDef[];
  props: string[];
  signs: ShotSignDef[];
  vfx: string[];
  captionYPercent: number;
  visualNote: string;
}

export interface Storyboard {
  episodeId: string;
  shots: ShotDef[];
}
