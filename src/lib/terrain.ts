/** Shared deterministic surface helpers for procedural previews and placement tests. */
export type Vec3 = [number, number, number];

export function sampleTerrainHeight(x: number, z: number, seed = 17): number {
  // Gentle, deterministic height variation; set amplitude=0 for the flat bedroom floor.
  const waveA = Math.sin((x + seed * 0.013) * 1.7) * Math.cos((z - seed * 0.021) * 1.3);
  const waveB = Math.sin(x * 3.1 + z * 2.7) * 0.25;
  return (waveA + waveB) * 0.035;
}

export function snapBottomToGround(minYLocal: number, groundY: number): number {
  return groundY - minYLocal;
}

export function contactPoint(target: Vec3, normal: Vec3, offsetMeters: number): Vec3 {
  const length = Math.hypot(...normal) || 1;
  return [target[0] + normal[0] / length * offsetMeters, target[1] + normal[1] / length * offsetMeters, target[2] + normal[2] / length * offsetMeters];
}
