/**
 * src/config/horrorConfig.js
 * ---------------------------------------------------------------------------
 * SATU-SATUNYA file yang perlu disentuh user untuk mengganti merek, warna,
 * tipografi, dan tata letak HUD. Semua angka di sini adalah hasil FASE 1
 * (HORROR_ANALYSIS_REPORT.md) + spesifikasi produksi FASE 2–4.
 *
 * Nilai waktu (start/end adegan, timestamp kata) TIDAK ditulis di sini:
 * itu berasal dari src/data/timeline.json yang dihasilkan pipeline audio-first
 * (scripts/build_horror_audio.mjs -> scripts/build_timeline.mjs), supaya
 * animasi selalu sinkron dengan audio asli.
 */

/* ========================================================================== */
/* 1. MEREK / BRAND                                                           */
/* ========================================================================== */

/** Kata pertama nama kanal — selalu putih. Ganti di sini. */
export const CHANNEL_FIRST = 'arsip';
/** Kata kedua nama kanal — warna aksen (mudah diganti di satu file). */
export const CHANNEL_SECOND = 'malam';
/** Handle sosial, dipakai di watermark tengah-samping. */
export const CHANNEL_HANDLE = '@arsipmalam';

export const BRAND = {
  first: CHANNEL_FIRST,
  second: CHANNEL_SECOND,
  handle: CHANNEL_HANDLE,
  firstColor: '#FFFFFF',      // putih bersih
  secondColor: '#DC2626',     // merah darah — GANTI INI untuk rebranding
  pillBg: '#111318',          // kapsul gelap badge kanal
  pillBorder: 'rgba(255,255,255,0.10)',
  pillGlow: 'rgba(220,38,38,0.35)',
};

/* ========================================================================== */
/* 2. FORMAT VIDEO                                                            */
/* ========================================================================== */

export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 30,
  /** durasi final diisi ulang dari timeline.json; ini nilai desain. */
  durationSec: 88,
  devicePixelRatio: 1,        // wajib 1 di cloud Linux tanpa GPU fisik
};

/* ========================================================================== */
/* 3. PALET (hasil k-means 10 referensi — lihat laporan §3)                    */
/* ========================================================================== */

export const PALETTE = {
  void: '#030405',            // hitam dasar, 20–42% area referensi
  night: '#111318',           // interior malam (dinding, lantai)
  slateDeep: '#202731',       // kabut dingin / langit
  slate: '#3A4053',           // rim dingin, panel jauh
  moon: '#B2BCC6',            // highlight bulan (tak pernah putih murni)
  amberDeep: '#58341C',       // bayangan lampu tungsten
  amber: '#DFA664',           // lampu praktis / jendela hangat
  amberSoft: '#C6AE8B',       // pendar lampu menyebar
  rose: '#7C5853',            // kulit siluet, debu hangat
  roseLight: '#BD8E85',
  blood: '#DC2626',           // aksen teror (sama dengan CHANNEL_SECOND)
  danger: '#EF4444',          // kata berbahaya di subtitle
  highlight: '#FACC15',       // kata aktif di subtitle (kuning bahaya)
  cream: '#FFF6E8',           // teks narasi (referensi: serif krem)
  ink: '#FFFFFF',
};

/* ========================================================================== */
/* 4. TIPOGRAFI                                                               */
/* ========================================================================== */

export const TYPO = {
  display: '"HF Garamond", "Playfair Display", Georgia, serif',
  ui: '"HF Sans", Inter, system-ui, sans-serif',
  sizes: {
    coverKicker: 30,          // badge kategori di atas judul cover
    coverTitle: 152,          // judul thumbnail 00:00
    coverSub: 40,             // baris kedua cover
    brandPill: 30,            // kapsul kanal
    watermark: 22,            // @arsipmalam
    subtitle: 48,             // kata di subtitle (aman terbaca 9:16)
    endCard: 92,
  },
  tracking: {
    coverKicker: '0.42em',
    coverTitle: '-0.02em',
    brandPill: '0.02em',
    watermark: '0.16em',
    subtitle: '0.005em',
  },
};

/* ========================================================================== */
/* 5. TATA LETAK HUD (persis spesifikasi produksi)                            */
/* ========================================================================== */

export const LAYOUT = {
  /** Badge channel pojok kanan atas — tampil permanen. */
  topBrandPill: { top: 64, right: 44, z: 40, height: 62, padX: 24 },

  /** Watermark tengah-samping semi transparan + 4 ikon sosial. */
  centerSocialWatermark: {
    top: '44%',
    right: 32,
    z: 35,
    opacity: 0.22,
    iconSize: 30,
    gap: 14,
  },

  /** Subtitle kata-per-kata. */
  subtitle: {
    bottom: 260,
    z: 45,
    maxWidth: 880,
    padX: 34,
    padY: 26,
    lineHeight: 1.34,
    radius: 24,
    bg: 'rgba(10, 12, 16, 0.85)',
    blur: 'blur(10px)',
    maxWordsPerPhrase: 6,
    maxLines: 2,
  },

  /** Cover thumbnail 00:00 (aktif hanya pada frame 0 dan 1). */
  thumbnailCover: {
    windowSec: 0.07,          // display:none saat t >= 0.07
    z: 60,
  },

  /** End card penutup. */
  endCard: { z: 50 },

  /** Safe zone 9:16 (untuk referensi desain; caption sengaja di bawahnya). */
  safeZone: { top: 288, bottom: 1248, left: 120, right: 888 },
};

/* ========================================================================== */
/* 6. SUBTITLE — aturan gerak & warna                                         */
/* ========================================================================== */

export const SUBTITLE = {
  fadeInSec: 0.13,            // opacity 0 -> 1 + translateY 6px -> 0
  fadeOutSec: 0.16,           // seluruh frase memudar sebelum frase berikutnya
  wordYOffset: 6,
  idleColor: PALETTE.cream,
  activeColor: PALETTE.highlight,
  /** Kata-kata yang menyala merah darah saat diucapkan. */
  dangerWords: [
    'cermin', 'mata', 'berdiri', 'jawab', 'jam', 'berdentang', 'kosong',
    'belakangku', 'tiga', 'pagi', 'noleh', 'menghitung', 'mati',
  ],
};

/* ========================================================================== */
/* 7. MOTION CRAFT (aturan sinematik dari hasil analisis)                     */
/* ========================================================================== */

export const MOTION = {
  /** Easing GSAP yang dipakai untuk semua entrance 2D. */
  easeIn: 'power3.out',
  easePop: 'back.out(1.4)',
  easeOut: 'power2.in',
  /** Jeda *stagger* antar elemen sekelompok. */
  stagger: 0.12,
  /** Napas halus untuk elemen diam (radian/detik). */
  breathHz: 1.8,
  breathAmp: 0.012,
  /** Kamera. */
  cameraMinDistance: 4.2,     // jarak aman kamera -> lookAt
  dollyMaxSpeed: 0.55,        // unit/detik
  lookAtDrift: 0.15,
  tremorAmp: 0.012,
  tremorHz: 1.8,
  /** Kedipan lampu (detik) — tiga kedipan di adegan C. */
  flicker: [0.42, 0.26, 0.6, 0.22, 0.75],
  /** Cut keras antar adegan; tidak ada fade transition. */
  transition: 'hard-cut',
};

/* ========================================================================== */
/* 8. LAPISAN VISUAL (5 layer, bawah -> atas)                                 */
/* ========================================================================== */

export const LAYERS = [
  { id: 'stage-3d', z: 0, label: 'Three.js horror diorama' },
  { id: 'atmospheric-particles', z: 10, label: 'Kabut & debu 2D halus' },
  { id: 'hud-layer', z: 30, label: 'Thumbnail, brand, watermark, subtitle' },
  { id: 'color-grade-overlay', z: 55, label: 'Cold desaturated horror tint' },
  { id: 'film-grain-vignette', z: 70, label: 'Grain + deep radial vignette' },
];

export const GRADE = {
  /** Overlay warna dingin + pemisahan ton (mix-blend-mode). */
  coldTint: 'rgba(28, 44, 68, 0.30)',
  shadowTeal: 'rgba(10, 26, 34, 0.55)',
  highlightAmber: 'rgba(223, 166, 100, 0.10)',
  vignette:
    'radial-gradient(circle at 50% 46%, rgba(0,0,0,0) 42%, rgba(0,0,0,0.88) 100%)',
  bottomCrush: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0) 38%)',
  grainOpacity: 0.085,
  grainTiles: 5,
};

/* ========================================================================== */
/* 9. ADEGAN (metadata kreatif; waktu dari timeline.json)                     */
/* ========================================================================== */

/**
 * Setiap adegan punya rig kamera sendiri, satu sumber cahaya utama, dan
 * satu objek simbolik. Tidak ada karakter manusia utuh dari primitif 3D.
 */
export const SCENES = [
  {
    id: 'A',
    name: 'KORIDOR',
    caption: 'koridor kos tua',
    keyLight: { type: 'bulb', color: PALETTE.amber, intensity: 14, pos: [0, 3.05, 1.2] },
    camera: { from: [0.0, 1.52, 5.4], to: [0.0, 1.46, 4.0], lookAt: [0, 1.32, -3.2] },
    fogDensity: 0.042,
    symbols: ['lampu gantung berayun', 'pintu kayu setengah terbuka', 'nomor kamar 07'],
  },
  {
    id: 'B',
    name: 'KAMAR 07',
    caption: 'jam berhenti 02:17',
    keyLight: { type: 'window', color: PALETTE.moon, intensity: 3.2, pos: [-3.4, 2.6, -1.0] },
    camera: { from: [-0.15, 1.5, 6.2], to: [0.3, 1.42, 5.0], lookAt: [0.05, 1.5, -1.0] },
    fogDensity: 0.048,
    symbols: ['jam dinding 02:17', 'cermin retak', 'ponsel menyala di lantai'],
  },
  {
    id: 'C',
    name: 'TIGA KEDIPAN',
    caption: 'lampu berkedip tiga kali',
    keyLight: { type: 'bulb', color: PALETTE.amber, intensity: 11, pos: [0.2, 3.0, 0.4] },
    camera: { from: [0.1, 1.62, 5.6], to: [-0.15, 1.58, 4.35], lookAt: [0, 1.7, -1.4] },
    fogDensity: 0.055,
    symbols: ['lampu gantung', 'pintu yang mulai terbuka'],
  },
  {
    id: 'D',
    name: 'CERMIN',
    caption: 'cermin retak',
    keyLight: { type: 'bulb', color: PALETTE.amberSoft, intensity: 5.5, pos: [1.8, 2.7, 1.6] },
    camera: { from: [0.0, 1.62, 3.5], to: [0.0, 1.52, 2.55], lookAt: [0, 1.62, -2.4] },
    fogDensity: 0.042,
    symbols: ['bayangan di belakang bahu', 'sepasang mata menyala'],
  },
  {
    id: 'E',
    name: 'PUNCAK',
    caption: 'pintu terbuka penuh',
    keyLight: { type: 'door', color: PALETTE.blood, intensity: 2.4, pos: [0, 1.9, -3.2] },
    camera: { from: [0.0, 1.6, 4.6], to: [0.0, 1.5, 3.2], lookAt: [0, 1.74, -2.7] },
    fogDensity: 0.072,
    symbols: ['kegelapan di balik pintu', 'sepasang mata di kabut'],
  },
  {
    id: 'F',
    name: 'PENUTUP',
    caption: 'jam masih berdentang',
    keyLight: { type: 'bulb', color: PALETTE.amber, intensity: 9, pos: [-1.4, 3.0, 0.6] },
    camera: { from: [0.35, 1.56, 5.2], to: [0.12, 1.5, 4.1], lookAt: [0.1, 1.4, -3.4] },
    fogDensity: 0.045,
    symbols: ['jam dinding bercahaya', 'koridor memanjang ke gelap'],
  },
];

/* ========================================================================== */
/* 10. AUDIO                                                                  */
/* ========================================================================== */

export const AUDIO = {
  masterMix: 'public/audio/horror_master_mix.mp3',
  targetLufs: -14,
  truePeakDb: -1.5,
  droneHz: [55, 82.41],
};

export default {
  BRAND, VIDEO, PALETTE, TYPO, LAYOUT, SUBTITLE, MOTION, LAYERS, GRADE, SCENES, AUDIO,
};
