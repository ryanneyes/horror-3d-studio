# PBR 3D Documentary Shorts Engine — ep01 "Kenapa Nyamuk Selalu Milih Gigit Kamu?"

Engine produksi video edukasi vertikal **9:16 (1080×1920, 30fps)** bergaya *Semi-Realistic PBR 3D Fact Explainer* — pipeline **data-driven**, deterministik per-frame, dengan 6 QA Gate berlapis. Dibangun dengan **Remotion 4.0.550 + React Three Fiber 9.8.2 + Three.js 0.187** (lihat `RESEARCH_LOCK.md` untuk kunci versi & riset repo).

## Struktur

```
├── SKILL.md                  # Standar produksi mutlak (hukum koordinat, determinisme, QA)
├── RESEARCH_LOCK.md          # Hasil Repo Research Gate (versi terkunci + alasan)
├── design_tokens.json        # Palet, tipografi, lighting, safe-zone, motion (single source of truth)
├── assets_manifest.json      # Kontrak aset .glb/PBR/HDRI/audio/font + status jujur per file
├── timeline.yaml             # Timeline master audio-first (vo_text, transisi, sfx cue, pill)
├── storyboard.json           # Shot-by-shot: kamera, ring, pill, thumbnail, qaCheck
├── scripts/
│   ├── generate_vo_and_timestamps.py   # VO edge-tts (id-ID-GadisNeural) + WordBoundary/proporsional + sinkron timeline
│   ├── synthesize_sfx.py               # Foley 48kHz -3dBFS (whip/buzz/slap/blip/ambience), seeded
│   ├── verify_assets_and_sync.mjs      # Audit Gate 2/3/4 (--write memperbarui status manifest)
│   ├── render_qa.mjs                   # Gate 5: render 13 frame kunci
│   └── make_contact_sheet.py           # Grid 4x3 out/qa_contact_sheet.png
├── public/fonts/             # TTF statis OFL (Inter 800, Plus Jakarta Sans 600 — instancing dari google/fonts)
├── public/assets/audio/      # vo_full.wav + vo_scene_XX.wav + sfx/ambience (48kHz mono)
└── src/
    ├── Root.tsx / index.ts / MainVideo.tsx
    ├── lib/    motion.ts (Mulberry32, whip blur) · terrain.ts (sampleTerrainHeight) · tokens.ts
    ├── data/   timeline.json · subtitles.json (di-generate pipeline audio-first)
    ├── components/  AssetLoader · CameraRig · TargetRing · CalloutPill · DynamicSubtitle
    │               GroundCutaway · XRayGlowShader · ChannelBadge · ThumbnailOverlay · WhipPanLayer
    └── scenes/ kit.tsx (bangunan prosedural) · ep01Scenes.tsx (11 adegan)
```

## Perintah

```bash
npm install
npm run typecheck        # tsc --noEmit (harus 0 error)
npm run build            # remotion bundle
npm run dev              # Remotion Studio (preview interaktif)

python3 scripts/synthesize_sfx.py                      # foley deterministik
python3 scripts/generate_vo_and_timestamps.py          # VO + sinkron timeline (audio-first)
node scripts/verify_assets_and_sync.mjs --write        # audit Gate 2/3/4
node scripts/render_qa.mjs && python3 scripts/make_contact_sheet.py   # Gate 5
```

### Render final (Gate 6)

```bash
npx remotion render src/index.ts MainVideo out/video_final.mp4 \
  --codec=h264 --crf=18 --pixel-format=yuv420p --audio-codec=aac \
  --gl=angle --concurrency=2
npx remotion still src/index.ts MainVideo out/thumbnail.png --frame=0 --gl=angle
npx remotion ffprobe out/video_final.mp4
```

> **Catatan lingkungan CPU-only/sandbox:** download headless-shell Remotion terblokir jaringan, jadi dipakai Chromium 158 dari paket npm `@sparticuz/chromium` (binary + swiftshader ter-bundle):
> `node -e "require('@sparticuz/chromium').default.executablePath().then(console.log)"` → `/tmp/chromium`,
> lalu ekstrak `node_modules/@sparticuz/chromium/bin/al2023.tar.br` ke `/tmp/al2023` dan jalankan dengan
> `LD_LIBRARY_PATH=/tmp/al2023/lib:/tmp` + `--browser-executable=/tmp/chromium --gl=angle`
> (`--gl=swiftshader` GAGAL membuat WebGL context pada Chromium 158; `--gl=angle` terverifikasi jalan).

## Status aset (jujur — Gate 2)

Semua `.glb`/PBR texture/HDRI di `assets_manifest.json` berstatus **`FALLBACK_PROCEDURAL`**: sandbox ini tidak punya akses jaringan ke Poly Haven / AmbientCG / Sketchfab, jadi scene memakai stand-in prosedural ter-tag `[FALLBACK_PROCEDURAL]`. Untuk upgrade ke aset realistis, unduh manual lalu letakkan sesuai path di manifest:

| Aset | Sumber CC0 yang disarankan |
|---|---|
| `models/mosquito_realistic.glb` | Sketchfab CC0/CC-BY (search "mosquito rigged") |
| `models/human_*.glb` | Mixamo / Microsoft Rocketbox |
| `models/standing_fan.glb`, interior | Poly Haven / Quaternius / KayKit |
| `textures/*.jpg` | ambientCG.com (plaster, tile ceramic, wood oak, skin pore) |
| `hdri/*.hdr` | polyhaven.com HDRI "night interior" / "morning window" 1k |

`AssetLoader.tsx` otomatis men-normalisasi skala (`targetHeightMeters`) + ground-snap (`box.min.y = 0`) begitu file `.glb` asli tersedia.

## VO — "Kak Naya" (`id-ID-GadisNeural`, rate +4%, pitch +1Hz)

- 10 dari 11 VO scene ter-generate penuh (platform TTS suara feminin terpilih user).
- **`s10_punchline_outro` masih placeholder hening** (cap 10 klip TTS tercapai) — subtitle tetap tampil. Isi dengan menjalankan di mesin ber-internet:
  ```bash
  pip install edge-tts
  edge-tts --voice id-ID-GadisNeural --rate=+4% --pitch=+1Hz \
    --text "Jadi kalau tiap malam cuma kamu yang garuk-garuk, bukan salah nasib. Kamu memang menu favorit satu kamar." \
    --write-media public/assets/audio/vo_raw/s10_punchline_outro.mp3
  python3 scripts/generate_vo_and_timestamps.py   # re-sync otomatis (WordBoundary!)
  ```
  Setelah itu render ulang — durasi akan menyesuaikan sendiri (audio-first).

## Panduan Episode 2 (ganti naskah)

1. Edit `timeline.yaml`: ganti `project.id/title`, tulis `vo_text` baru per scene (tambah/hapus scene bebas), atur `mood`, `transition_out`, `callout_pill`, `sfx_cues`.
2. Edit `storyboard.json`: samakan jumlah `shots` dengan scene; atur `camera` (posisi meter, Y-up, fov 34–44°), `rings`, `pills`, `thumbnailOverlay`, `qaCheck`.
3. `python3 scripts/generate_vo_and_timestamps.py` (atau isi `public/assets/audio/vo_raw/` dulu) → timeline/subtitle/frameRange tersinkron otomatis ≤0.05s.
4. Tambah scene component baru di `src/scenes/ep01Scenes.tsx` (atau file episode baru) lalu daftarkan di `SCENES`.
5. `npm run verify:write` → `npm run qa:still` → render.

## Hasil QA episode ini

| Gate | Hasil |
|---|---|
| 1 Repo & Dependency Lock | ✅ `RESEARCH_LOCK.md`, `tsc --noEmit` 0 error, bundle sukses |
| 2 Asset & Manifest Audit | ✅ LULUS — 20 WARN terdokumentasi (`FALLBACK_PROCEDURAL`), audio+font 100% ada |
| 3 Audio & Timeline Sync | ✅ 11/11 scene delta 0.0ms, vo_full sinkron, 33 frasa subtitle tak tumpang tindih |
| 4 Anti-Clipping & Grounding | ✅ clearance tangan-dada 0.418m (≥0.24m), ground-snap 0.000m, fog-guard & prop-snap aktif |
| 5 Contact Sheet Visual | ✅ 13 frame kunci + 3 putaran perbaikan (thumbnail frame-0, framing s06/s07/s09) |
| 6 Final Render & ffprobe | → `out/video_final.mp4` (1080×1920, 30fps, h264, yuv420p, aac 48kHz) |
