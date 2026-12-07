/**
 * horrorTheme.ts — the ONE theme object for the whole video.
 *
 * Rule 9 of the motion-craft skill: never inline a hex colour or an easing in a
 * component. Every value below is derived from HORROR_ANALYSIS_REPORT.md §3-§8
 * (dark palette, single danger accent, deterministic camera easing).
 */
import { Easing } from 'remotion';

export const palette = {
  /** deepest background, near-black blue */
  void: '#05070C',
  /** subtitle capsule / HUD panel */
  pitch: '#0A0C10',
  /** walls, floor, fog base */
  ash: '#141922',
  /** charred mid-tone for silhouettes */
  soot: '#080A0F',
  /** bone-white title (never pure #FFF) */
  bone: '#E7E2D6',
  /** cold moonlight rim */
  moon: '#8FA6C4',
  /** THE danger accent — max one blood element per frame */
  blood: '#DC2626',
  /** deep dried blood for gradients */
  bloodDeep: '#7F1D1D',
  /** warm bulb */
  ember: '#F97316',
  /** sickly pale green */
  sick: '#84A98C',
} as const;

export const typography = {
  /** hero title */
  display: 148,
  /** channel badge */
  badge: 40,
  /** watermark */
  watermark: 30,
  /** subtitles */
  subtitle: 52,
  titleLineHeight: 0.92,
  subtitleLetterSpacing: '-0.5px',
} as const;

/** Layout constants — used by HUD, subtitles, badge and watermark. */
export const layout = {
  width: 1080,
  height: 1920,
  /** subtitle capsule top edge, spec FASE 4: bottom 260px */
  subtitleBottom: 260,
  /** channel badge */
  badgeTop: 64,
  badgeRight: 44,
  /** side watermark */
  watermarkTop: '44%' as const,
  watermarkRight: 32,
  watermarkOpacity: 0.22,
  /** safe zone: platform UI covers 12% top / 18% bottom */
  safeTop: 0.12,
  safeBottom: 0.18,
} as const;

export const easings = {
  /** slow creeping dolly — the signature move */
  creep: Easing.bezier(0.16, 1, 0.3, 1),
  /** standard entrance */
  out: Easing.bezier(0.22, 1, 0.36, 1),
  /** exits are faster and sharper */
  in: Easing.bezier(0.4, 0, 1, 1),
  /** snap-fear on a sting */
  fear: Easing.bezier(0.7, 0, 0.84, 0),
  linear: (t: number) => t,
} as const;

export const springs = {
  /** entrances */
  entrance: { damping: 200, stiffness: 120, mass: 0.6 },
  /** stiff, for snap-fear scale pulses */
  snap: { damping: 14, stiffness: 320, mass: 0.5 },
} as const;

export const grade = {
  /** radial vignette from this opacity at the edges */
  vignette: 0.86,
  /** film grain opacity, deterministic from frame. Must survive H.264:
   *  below ~0.10 the encoder averages it away and dark gradients band. */
  grain: 0.16,
  /** PS1 dither strength */
  dither: 0.03,
  /** global contrast bump in the colour grade layer */
  contrast: 1.16,
  saturation: 0.74,
  brightness: 1.02,
} as const;

export const motion = {
  /** idle breathing frequency */
  breathe: 0.06,
  /** camera breath tremor amplitude (world units) */
  tremor: 0.035,
  /** minimum camera-to-lookAt distance, spec FASE 4 */
  minCameraDistance: 4.2,
  /** entrance stagger, spec: 3-6 frames */
  stagger: 4,
  /** subtitle phrase fade-out length, spec: 5 frames */
  subtitleFadeOut: 5,
  /** word fade-in length */
  wordFadeIn: 6,
} as const;

export const branding = {
  /** channel name split in two colours */
  nameA: 'arsip',
  nameB: 'malam',
  handle: '@arsipmalam',
  /** 4 platform vector icons, white */
  platforms: ['tiktok', 'youtube', 'instagram', 'facebook'] as const,
} as const;

export const theme = {
  palette,
  typography,
  layout,
  easings,
  springs,
  grade,
  motion,
  branding,
} as const;

export type HorrorTheme = typeof theme;
