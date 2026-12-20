export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const TARGET_DURATION_IN_FRAMES = 2250;

export type SceneId = 'S01' | 'S02' | 'S03' | 'S04' | 'S05' | 'S06' | 'S07' | 'S08';
export type ArtId = 'hook' | 'portal' | 'medical' | 'furnace' | 'steamship' | 'port' | 'ceasefire' | 'loop';
export type VoiceEmotion = 'curious' | 'tense' | 'wonder' | 'epic' | 'calm';

export interface NarrationBeat {
  id: string;
  text: string;
  emotion: VoiceEmotion;
  pauseAfterMs: number;
}

export interface SceneDefinition {
  id: SceneId;
  title: string;
  art: ArtId;
  startFrame: number;
  durationInFrames: number;
  heroFrame: number;
  eyebrow: string;
  hudMetric: string;
  hudLabel: string;
  altLabel?: string;
  visualNote: string;
  narration: NarrationBeat[];
}

export const EPISODE = {
  id: 'sriwijaya_alternate_timeline',
  title: 'Sriwijaya — Sejarah Alternatif 1509',
  language: 'id-ID',
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
  durationInFrames: TARGET_DURATION_IN_FRAMES,
  scenes: [
    {
      id: 'S01',
      title: 'Jika Kapal Masa Depan?',
      art: 'hook',
      startFrame: 0,
      durationInFrames: 255,
      heroFrame: 82,
      eyebrow: 'KISAH SEJARAH ALTERNATIF',
      hudMetric: '1509',
      hudLabel: 'TAHUN DALAM SKENARIO',
      visualNote: 'A future iron steamer appears above a stylized Musi River horizon; frame the year as explicit alternate history.',
      narration: [
        { id: 'S01_B01', text: 'Bagaimana jika pada tahun seribu lima ratus sembilan, kapal masa depan muncul di Sungai Musi?', emotion: 'curious', pauseAfterMs: 350 },
        { id: 'S01_B02', text: 'Ini skenario alternatif, bukan catatan sejarah.', emotion: 'calm', pauseAfterMs: 300 }
      ]
    },
    {
      id: 'S02',
      title: 'Gerbang di Rawa Musi',
      art: 'portal',
      startFrame: 255,
      durationInFrames: 255,
      heroFrame: 92,
      eyebrow: 'ANOMALI TERDETEKSI',
      hudMetric: 'SUNGAI MUSI',
      hudLabel: 'LOKASI PEMINDAIAN',
      visualNote: 'Layered mangrove swamp, ground-penetrating radar mast, and a rotating violet-cyan energy aperture in perspective.',
      narration: [
        { id: 'S02_B01', text: 'Di rawa mangrove dekat Sungai Musi, georadar menangkap lorong energi.', emotion: 'curious', pauseAfterMs: 300 },
        { id: 'S02_B02', text: 'Cincin ungu berputar, lalu membuka gerbang menuju Nusantara lain.', emotion: 'wonder', pauseAfterMs: 350 }
      ]
    },
    {
      id: 'S03',
      title: 'Jamur Mengubah Wabah',
      art: 'medical',
      startFrame: 510,
      durationInFrames: 285,
      heroFrame: 188,
      eyebrow: 'UJI LABORATORIUM • SIMULASI',
      hudMetric: '100 → 42',
      hudLabel: 'INDEKS INFEKSI SIMULASI',
      visualNote: 'Expedition tent, articulated medical researcher, microscope, Penicillium petri dish, and an animated falling simulation chart.',
      narration: [
        { id: 'S03_B01', text: 'Spora asing menyebar di perkemahan.', emotion: 'tense', pauseAfterMs: 300 },
        { id: 'S03_B02', text: 'Tim medis mengisolasi sampel; cawan petri menunjukkan Penicillium menahan pertumbuhan bakteri.', emotion: 'curious', pauseAfterMs: 350 },
        { id: 'S03_B03', text: 'Pada simulasi, indeks infeksi turun dari seratus menjadi empat puluh dua.', emotion: 'wonder', pauseAfterMs: 350 }
      ]
    },
    {
      id: 'S04',
      title: 'Tanur 1.500°C',
      art: 'furnace',
      startFrame: 795,
      durationInFrames: 255,
      heroFrame: 122,
      eyebrow: 'METALURGI • ADEGAN REKAAN',
      hudMetric: '1.500°C',
      hudLabel: 'SUHU TANUR DALAM SKENARIO',
      altLabel: '1.538°C • TITIK LELEH BESI MURNI',
      visualNote: 'Refractory-brick furnace cutaway, glowing molten alloy, rising sparks, a fully drawn foundry worker, and a rotating river wheel.',
      narration: [
        { id: 'S04_B01', text: 'Tanur menyala hingga seribu lima ratus derajat Celsius.', emotion: 'epic', pauseAfterMs: 300 },
        { id: 'S04_B02', text: 'Paduan baja tertentu mencair; besi murni memerlukan sekitar seribu lima ratus tiga puluh delapan derajat.', emotion: 'wonder', pauseAfterMs: 350 }
      ]
    },
    {
      id: 'S05',
      title: 'Kapal Uap Sriwijaya',
      art: 'steamship',
      startFrame: 1050,
      durationInFrames: 270,
      heroFrame: 108,
      eyebrow: 'DESAIN FIKSI SEJARAH',
      hudMetric: 'UAP • BESI • CADIK',
      hudLabel: 'TIGA GAGASAN UTAMA',
      visualNote: 'Armored Sriwijaya-inspired steamer with outrigger sails, rotating paddle wheels, layered decks, smoke, a curved steam-cannon flare, and a costumed captain.',
      narration: [
        { id: 'S05_B01', text: 'Dari logam itu lahir kapal uap Sriwijaya: lambung besi, layar bercadik, roda dayung bertenaga uap.', emotion: 'epic', pauseAfterMs: 350 },
        { id: 'S05_B02', text: 'Ini rekaan, bukan teknologi sejarah.', emotion: 'calm', pauseAfterMs: 300 }
      ]
    },
    {
      id: 'S06',
      title: 'Pelabuhan Masa Depan',
      art: 'port',
      startFrame: 1320,
      durationInFrames: 270,
      heroFrame: 120,
      eyebrow: 'PELABUHAN MUSI • SKENARIO 1509',
      hudMetric: 'ARMADA BESI',
      hudLabel: 'BERHADAPAN DENGAN KAPAL LAYAR PORTUGIS',
      visualNote: 'Monumental concrete harbor, lighthouse beam, iron fleet, wooden Portuguese-style sailships, and a fully articulated harbor officer.',
      narration: [
        { id: 'S06_B01', text: 'Pada tahun seribu lima ratus sembilan, pelabuhan beton dan mercusuar menyambut armada besi.', emotion: 'wonder', pauseAfterMs: 350 },
        { id: 'S06_B02', text: 'Kapal Portugis mendekat; kedua pihak menahan tembakan.', emotion: 'tense', pauseAfterMs: 350 }
      ]
    },
    {
      id: 'S07',
      title: 'Suar, Bukan Serangan',
      art: 'ceasefire',
      startFrame: 1590,
      durationInFrames: 330,
      heroFrame: 150,
      eyebrow: 'TITIK BALIK',
      hudMetric: 'SUAR ≠ PELURU',
      hudLabel: 'PILIH GENCATAN SENJATA',
      visualNote: 'A steamer launches an arcing warning flare, not a projectile; the two ship silhouettes stop before contact.',
      narration: [
        { id: 'S07_B01', text: 'Meriam uap meluncurkan suar melengkung, bukan peluru.', emotion: 'tense', pauseAfterMs: 300 },
        { id: 'S07_B02', text: 'Cahayanya menandai gencatan senjata, membuka jalur evakuasi, dan menahan dua armada sebelum bentrokan.', emotion: 'epic', pauseAfterMs: 450 }
      ]
    },
    {
      id: 'S08',
      title: 'Sejarah Berulang?',
      art: 'loop',
      startFrame: 1920,
      durationInFrames: 330,
      heroFrame: 292,
      eyebrow: 'PENUTUP • FIKSI SEJARAH ALTERNATIF',
      hudMetric: 'PORTAL: PADAM?',
      hudLabel: 'RADAR MASIH BERDETAK',
      visualNote: 'A paper map, darkened portal, fading steamer silhouette, and one final radar pulse form a visual loop back to the opening.',
      narration: [
        { id: 'S08_B01', text: 'Gerbang perlahan padam.', emotion: 'calm', pauseAfterMs: 300 },
        { id: 'S08_B02', text: 'Teknologi ini fiksi sejarah alternatif; tak tercatat pada tahun seribu lima ratus sembilan.', emotion: 'calm', pauseAfterMs: 350 },
        { id: 'S08_B03', text: 'Lalu radar berdetak lagi.', emotion: 'curious', pauseAfterMs: 300 }
      ]
    }
  ] satisfies SceneDefinition[]
} as const;

export const SCENES: SceneDefinition[] = [...EPISODE.scenes];

export const FALLBACK_SCENE_RANGES = SCENES.map(({id, startFrame, durationInFrames}) => ({
  sceneId: id,
  startFrame,
  durationInFrames
}));
