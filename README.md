# horror-3d-studio

Vertical Indonesian horror short built with **Remotion + Three.js**, rendered in the
cloud by **Coldframe** (parallel GitHub Actions). 1080×1920 · 30 fps · 84 s.

> **PINTU YANG TIDAK PERNAH ADA** — a psychology/urban-legend short about a rented room
> with one door too many.

## What is in here

| Path | What it is |
| --- | --- |
| `STORYBOARD.json` | the entire film as data: 10 scenes, camera moves, VO lines, SFX cues, branding |
| `HORROR_ANALYSIS_REPORT.md` | frame-by-frame breakdown of the 10 Drive references |
| `SUBAGENT_EXECUTION.log` | OpenCode sub-agent delegation record (and why it fell back) |
| `src/theme/horrorTheme.ts` | the single source of truth for colour, type, motion, branding |
| `src/components/3d/HorrorStage3D.tsx` | the whole 3D world, one `<group>` per scene |
| `src/components/three/CameraRig.tsx` | the deterministic protagonist camera |
| `src/components/hud/*` | badge, watermark, word-by-word subtitles, 00:00 cover |
| `src/components/fx/*` | colour grade, vignette, deterministic film grain |
| `scripts/build_horror_audio.mjs` | audio-first pipeline: VO + SFX + auto-ducking |
| `scripts/id_formant_tts.py` | offline Indonesian TTS fallback (valid WAV + syllable maths) |
| `scripts/fetch_reference_videos.mjs` | Drive folder → `reference_videos/ref_01..10.mp4` |
| `scripts/analyze_references.mjs` | ffprobe + keyframe extraction → `reference_frames/` |
| `scripts/contact_sheet.mjs` | render N frames and tile them — the QA loop |
| `.github/workflows/coldframe.yml` | 8 parallel runners, `swangle`, artifact upload |

## Commands

```bash
npm install
node scripts/build_horror_audio.mjs     # 1. audio first (WAV/MP3 + wordTimestamps.json)
npx tsc --noEmit                        # 2. types must be clean
npx remotion studio src/index.ts        # 3. preview
node scripts/contact_sheet.mjs --frames 0,330,750,1960 --scale 0.2   # 4. visual QA
npx remotion render src/index.ts HorrorMain out/horror_final.mp4 --gl=swangle --concurrency=1
```

Cloud render (no local CPU):

```bash
gh workflow run coldframe.yml -f composition=HorrorMain -f chunks=8
```

## Anti-flicker contract

The render is **deterministic**: no `Math.random()`, no `Date.now()`, no `useFrame()`.
Every animation is a pure function of `useCurrentFrame()`. That is what lets 8 runners
render 8 chunks that stitch without a single shimmering frame.

- one persistent `<ThreeCanvas>` in `HorrorMain.tsx`, never inside a `<Sequence>`
- scenes are `<group visible={activeScene === i}>`
- camera is driven only by `useLayoutEffect(..., [frame])`, min distance 4.2 units
- 5-layer stack: 3D stage → assets → HUD → colour grade → grain + vignette

## Environment notes

The Arena sandbox reaches only npm / PyPI / GitHub. Two consequences, both handled:

1. **Drive video bytes cannot be downloaded** (Google endpoints are blocked). The Drive
   *connector* does reach the folder, so all ten files were enumerated and their real
   duration/resolution recorded in `HORROR_ANALYSIS_REPORT.md`. Run
   `scripts/fetch_reference_videos.mjs` on an open network to complete the frame grab.
2. **Edge TTS cannot reach `speech.platform.bing.com`**, so `build_horror_audio.mjs`
   automatically falls back to the offline formant synthesiser and still emits
   `src/data/wordTimestamps.json`. On an open network the same script uses
   `id-ID-ArdiNeural` with real `WordBoundary` events and no code changes.

OpenCode CLI is installed and configured (`opencode.json`, `permission: allow`) but its
inference endpoint is outside the allowlist; the Arena agent completed the 3D stage
directly, as the master prompt's fallback clause requires. Details in
`SUBAGENT_EXECUTION.log`.
