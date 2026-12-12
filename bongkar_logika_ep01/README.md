# BONGKAR LOGIKA — Episode 1: "Masih Panas?!"

Pipeline produksi video edukasi 3D otomatis untuk **@BongkarLogika3D** — Episode 1 (±78 detik, 1080x1920, 30 fps, 6 adegan), dari naskah audio-first hingga video final ber-HUD 2D.

> **Premis Episode:** HP sudah 100% dan kabel dicabut, tapi kepala charger masih panas — kenapa? Jawabannya: *vampire power* pada sirkuit primer charger yang masih menancap di stop kontak.

## Struktur Proyek

```
bongkar_logika_ep01/
├── check_env.py                  # Audit dependensi (Blender, Python, edge-tts, Pillow, FFmpeg)
├── config.py                     # Spesifikasi proyek, palet warna brand, & naskah Episode 1
├── run_pipeline.py               # Orchestrator end-to-end (Check -> Audio -> Test -> Audit -> Render -> HUD)
├── pipeline/
│   ├── 01_audio_mastering.py     # edge-tts (ArdiNeural) + SFX prosedural + BGM + FFmpeg mastering + timeline.json
│   ├── 02_audit_visuals.py       # Audit otomatis PNG test frame & laporan geometri Blender
│   └── 03_hud_compositor.py      # Compositor 2D HUD (Pill Badge, Gauge, Callout, Kinetic Subtitle) via Pillow + FFmpeg pipe
└── blender_scripts/
    ├── materials_textures.py     # Procedural PBR BSDF + generator tekstur kaos "bongkar logika" (Pillow)
    ├── character_rig.py          # Base Rig Stylized Semi-Realistis (sendi lengkap + preset pose)
    ├── charger_cutaway.py        # Aset Charger 3D + Stop Kontak + Boolean Cross-Section + animasi arus & panas
    └── render_scenes.py          # Setup EEVEE Next/EEVEE, 6 adegan, mode --test (1 frame + audit) & --full
```

## Dependensi

| Komponen | Versi | Keterangan |
|---|---|---|
| Python | 3.10+ | `pip install edge-tts pillow` |
| Blender | 4.0 – 4.4+ | tersedia di `PATH` (EEVEE Next / EEVEE, headless `-b`) |
| FFmpeg + FFprobe | 4.x+ | mastering audio + compositing final |
| edge-tts | terbaru | suara `id-ID-ArdiNeural` + WordBoundary untuk subtitle sinkron |

## Cara Menjalankan

```bash
# 1. Pasang dependensi Python
pip install edge-tts pillow

# 2. Pastikan blender & ffmpeg tersedia di PATH, lalu jalankan seluruh pipeline
cd bongkar_logika_ep01
python3 run_pipeline.py
```

Atau jalankan per tahap:

```bash
python3 check_env.py                                            # audit dependensi
python3 pipeline/01_audio_mastering.py                          # audio -> build/timeline.json
blender -b --python-exit-code 1 -P blender_scripts/render_scenes.py -- --mode test   # 6 test frame + audit geometri
python3 pipeline/02_audit_visuals.py                            # audit anti-BUG (gate sebelum full render)
blender -b --python-exit-code 1 -P blender_scripts/render_scenes.py -- --mode full   # render 3D penuh
python3 pipeline/03_hud_compositor.py                           # compositing HUD + subtitle -> out/final_episode_01.mp4
```

Output akhir: **`out/final_episode_01.mp4`** (1080x1920, 30 fps, H.264 + AAC 48 kHz).

## Rencana Adegan Episode 1

| Scene | Durasi Est. | Emosi TTS | Visual 3D & Cutaway | Elemen 2D HUD |
|---|---|---|---|---|
| 01_hook | ~10 dtk | Penasaran (+5%, +3Hz) | Host berdiri di kamar, HP 100% dicabut, menyentuh kepala charger yang masih tertancap — pose kaget. | Pill: MASIH PANAS?! |
| 02_myth | ~12 dtk | Menjelaskan (+0%, +0Hz) | Kamera push-in ke kepala charger di stop kontak; host menunjuk kabel USB yang kosong menggantung. | Pill: HP SUDAH CABUT |
| 03_cutaway | ~16 dtk | Fokus (-3%, -2Hz) | Boolean Cross-Section membelah casing plastik charger; kamera makro memperlihatkan PCB, kapasitor, dan kumparan tembaga. | Pill: BONGKAR DALAM, Callout: KUMPARAN PRIMER, KAPASITOR |
| 04_vampire | ~16 dtk | Tegang (+4%, +4Hz) | Arus listrik emissive biru-oranye berputar terus di sirkuit primer (vampire power) meski port USB kosong. | Pill: VAMPIRE POWER, Gauge: 0,45 W STANDBY |
| 05_danger | ~13 dtk | Panik (+7%, +6Hz) | Simulasi charger murahan: kumparan & kapasitor membara merah-oranye, asap tipis naik; host berpose panik. | Pill: 68°C OVERHEAT!, Gauge: 68°C / BATAS 55°C |
| 06_solution | ~11 dtk | Solusi (-2%, +1Hz) | Tangan mencabut charger / menekan sakelar stop kontak (klik!); aliran listrik padam, suhu turun, host senyum menunjuk logo @BongkarLogika3D. | Pill: CABUT / SAKELAR!, Callout: AMAN & HEMAT |

## Alur Audio-First & Sinkronisasi

1. **edge-tts** mensintesis suara per kalimat (rate/pitch emosi per baris) sambil menangkap event **WordBoundary** → timing kata presisi untuk kinetic subtitle (maks 4 kata per tampilan, kata aktif putih tebal).
2. **SFX prosedural** (`plug_hum`, `mech_slice`, `electric_loop`, `spark_heat`, `switch_click`, dll.) disintesis murni dari matematika sinus/noise — **tanpa file audio eksternal**.
3. **BGM ambient** pad Cmaj9 di-mix di **-24 dB**.
4. Mastering **FFmpeg**: `highpass → equalizer → acompressor → loudnorm` (suara broadcast -16 LUFS).
5. Durasi eksak audio menjadi patokan frame: `ceil(duration × 30)` → `build/timeline.json`, yang menggerakkan keyframe kamera, pose, Boolean cutaway, dan emisi material.

## Mode Offline (Resiliensi TTS)

Jika layanan `edge-tts` tidak terjangkau (tanpa internet / endpoint diblokir), pipeline **tidak crash**:
probe cepat saat start → otomatis pindah ke **mode offline** — suara placeholder "gumaman" ber-timing
estimasi (±150 kpm + jeda tanda baca) dengan event kata yang tetap presisi untuk kinetic subtitle.
`build/timeline.json` mencatat `voice_backend: "edge-tts"` atau `"offline_placeholder"`.

* Paksa mode offline: `BONGKAR_FORCE_OFFLINE=1 python3 pipeline/01_audio_mastering.py`
* Untuk suara **id-ID-ArdiNeural asli**, jalankan ulang di mesin ber-internet — tanpa perubahan kode.
* Semua baris dinormalisasi ke PCM 48 kHz mono sebelum concat (anti mismatch format antar file).

## Pratinjau Audio-First (`tools/hud_preview.py`)

Review HUD (badge, gauge, callout, subtitle) **sebelum** render 3D — komposit langsung ke latar:

```bash
# Latar konseptual per adegan (out/mock_bg/scene_XX.png) -> still + video pratinjau
python3 tools/hud_preview.py --mode both

# Atau langsung ke frame render Blender asli (per-frame):
python3 tools/hud_preview.py --mode video --bg-dir build/frames_3d --bg-pattern 'frame_%04d.png'
```

Output: `out/hud_preview/scene_XX_hud_preview.png` + `out/episode_01_preview.mp4`
(video penuh durasi episode + audio master). Subtitle otomatis mengecil bila baris terlalu lebar.

## Protokol Anti-Bug (Self-Check Sebelum Full Render)

`pipeline/02_audit_visuals.py` **menghentikan pipeline** sebelum render penuh bila menemukan:

- Kaki karakter melayang/tenggelam (sol sandal harus menapak Z = 0.0 ± 1.5 cm)
- Kamera menembus tembok (ray-cast dari kamera ke subjek)
- Target keluar zona aman layar (NDC X 0.12–0.88, Y 0.22–0.78)
- Ruangan tidak tertutup 6 sisi (anti void/dinding bolong)
- Frame PNG hitam/kosong/over-exposed (mean luma harus 12–245)

## Catatan Teknis

- Semua mesh **wajib** mendapat **Bevel + Shade Smooth** (tidak ada objek tajam polos).
- Render engine: **EEVEE Next** (Blender 4.2+) dengan fallback **EEVEE**; view transform **AgX** (fallback Filmic).
- Compositing HUD 2D dilakukan via **pipe RGBA langsung ke FFmpeg** (zero temp files, tanpa menumpuk PNG overlay).
- Artefak (`build/`, `out/`) di-`.gitignore`-kan — hanya kode yang masuk Git.
