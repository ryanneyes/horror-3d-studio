# Blocky Story Studio

**Blocky-Toy 3D Absurd Storytelling Studio** — pipeline untuk episode vertikal 9:16 (1080×1920, 30 fps) berbasis Remotion + React Three Fiber, dengan aturan determinisme ketat (semua animasi = fungsi murni `useCurrentFrame()`), karakter beveled-box + face decal canvas, lighting preset dari `design_tokens.json`, caption kata-per-beat berfont Fredoka, dan audio-first TTS (`edge-tts`) dengan word-boundary timestamps.

> Riset referensi repo nyata (dipelajari sebelum menulis kode): lihat [`REPO_REFERENCES.md`](./REPO_REFERENCES.md).
> Aturan produksi lengkap: lihat [`SKILL.md`](./SKILL.md).

## Struktur

```
├── SKILL.md / REPO_REFERENCES.md   # aturan studio + referensi riset
├── design_tokens.json              # palette, material, lighting presets, tipografi, motion
├── assets_manifest.json            # manifest aset (.glb/.hdr/audio) + fallback prosedural
├── timeline.yaml                   # sumber kebenaran timing episode (scene, BGM, SFX, VO)
├── storyboard.json                 # 12 shot (SH01–SH12): kamera, karakter, sign, vfx
├── public/
│   ├── models/…                    # .glb opsional (fallback prosedural aktif)
│   ├── fonts/Fredoka-Bold.ttf      # variabel Fredoka (OFL, dari google/fonts)
│   └── audio/{vo,sfx,bgm}/         # placeholder silent (npm run sync) / VO asli (npm run vo)
├── src/
│   ├── index.ts · Root.tsx         # registerRoot + <Composition id="ep01-turtle-town">
│   ├── components/                 # FaceDecal, BlockyCharacter, CameraRig, WorldLighting,
│   │                               # DiegeticSign, KineticCaption, TownSceneComposer, SceneVfx
│   ├── components/environment/     # ProceduralTurtleTown, HouseCluster, ProceduralProps
│   └── episodes/ep01_turtle_town/  # Episode.tsx + timeline/words/audio .generated.ts
├── scripts/
│   ├── sync_timeline.mjs           # validasi spec + generate TS + placeholder WAV
│   ├── generate_vo_and_timestamps.py  # edge-tts → mp3 + WordBoundary words
│   ├── render_chunked.ts           # render per-chunk 150–240 frame → concat re-encode
│   ├── qa_stills.mjs               # 1 PNG per shot ke out/qa/ (QC sebelum render penuh)
│   └── qa_audit.py                 # integrity gate: decode, durasi, frame count, black/white
└── out/                            # hasil render (gitignored)
```

## Quick start

```bash
npm install            # install dependensi (Remotion 4.0.550, React 19, three 0.187, R3F 9)
npm run sync           # validasi spec + generate timeline/words/audio TS + WAV placeholder
npm run typecheck      # tsc --noEmit
npm run build          # remotion bundle (verifikasi build tanpa browser)
npm run dev            # Remotion Studio (preview interaktif)
```

### Pipeline audio-first (produce VO asli)

```bash
pip install -r requirements.txt   # edge-tts + PyYAML
npm run vo                        # edge-tts per scene → mp3 + WordBoundary → words JSON
npm run sync                      # regenerate words.generated.ts dari timestamps asli
npm run stills                    # QC 1 PNG per shot ke out/qa/ (butuh browser Remotion)
npm run render                    # render penuh → out/final_episode.mp4
npm run render:chunked            # alternatif: render per-chunk + concat FFmpeg (CRF 19)
npm run qa                        # integrity gate → out/qa/qa_report.md
```

> **Catatan sandbox/jaringan:** `edge-tts` butuh akses ke server Microsoft; bila tidak tersedia,
> komposisi tetap ter-build dengan VO placeholder senyap + perkiraan word timing
> (`words.generated.ts` ditandai `ESTIMATED`), dan diganti otomatis oleh `npm run vo` + `npm run sync`.

## Format & aturan inti

- `1080×1920`, `30 fps`, H.264 `yuv420p` + AAC 48 kHz, episode `70–90 s` (< 60 MB).
- **Determinisme:** dilarang `useFrame((_, delta))`, `Date.now()`, `Math.random()` tanpa seed di dalam `<ThreeCanvas>`.
- **Karakter:** selalu `RoundedBoxGeometry` (radius 0.06–0.14), origin telapak `y = 0`, disc contact shadow `y = 0.008`, wajah = `CanvasTexture` di plane kepala (polygonOffset anti z-fighting).
- **Safe area 9:16:** wajah/teks `X [100..980]`, `Y [180..1280]`; caption 1 kata/beat di pita bawah (`captionYPercent` per shot).
- **Lighting:** hanya preset `design_tokens.json` (`daylight_toy`, `golden_bloom`, `night_purple`, `vault_specular`, `sunset_emotional`, `void_credits`) + `ACESFilmicToneMapping` exposure 1.0–1.15.
