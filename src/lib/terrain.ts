import { createSeededRandom } from './motion';

/**
 * Shared heightmap / ground snap helper (SKILL.md §3).
 *
 * Semua objek hero WAJIB ditempatkan via `sampleTerrainHeight(x, z)` sehingga
 * tidak ada kaki/tubuh yang menembus atau melayang di atas tanah
 * (anti-clipping fix video_1 01:25 & anti-floating fix video_7 01:05).
 *
 * Indoor set (ep01) memakai lantai datar: amplitude = 0 → hasil selalu 0.
 * Outdoor set dapat mengaktifkan undulasi deterministik seeded tanpa
 * melanggar aturan determinisme (tanpa Math.random).
 */
export function sampleTerrainHeight(
  x: number,
  z: number,
  opts: { seed?: number; amplitude?: number; frequency?: number } = {}
): number {
  const { seed = 1337, amplitude = 0, frequency = 0.35 } = opts;
  if (amplitude === 0) return 0;
  // Kombinasi dua sinus berbasis seed + posisi — deterministik murni.
  const rnd = createSeededRandom(seed);
  const p1 = rnd() * Math.PI * 2;
  const p2 = rnd() * Math.PI * 2;
  return (
    amplitude *
    (0.62 * Math.sin(x * frequency + p1) + 0.38 * Math.sin(z * frequency * 1.37 + p2))
  );
}
