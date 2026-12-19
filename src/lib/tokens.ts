import tokensJson from '../../design_tokens.json';

/**
 * Single source of truth untuk warna, tipografi, lighting, safe-zone & motion.
 * Komponen WAJIB membaca dari sini — dilarang hardcode angka/ warna sembarangan
 * (SKILL.md §4).
 */
export const tokens = tokensJson;

export type MoodName = keyof typeof tokensJson.palette.environmentMoods;

/** gainDb (assets_manifest.json) → linear volume untuk <Audio> Remotion */
export const dbToLin = (db: number): number => Math.pow(10, db / 20);

/** Subtitle bottom offset dalam px dari bawah layar (safe-zone 75%) */
export const subtitleBottomPx: number =
  tokens.canvas.height - tokens.canvas.safeZonesPx.subtitleCenterY - 55;
