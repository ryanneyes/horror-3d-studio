# EP01 production readiness audit

**Audited source baseline:** commit `ef73c85` on `arena/7c6bb2fe-horror-3d-studio`, plus the static/logic hardening currently in this branch. This is a code and on-disk asset audit; Blender 5.2.6/Colab has not been run in this sandbox.

## Honest status

| Area | Present in the project | Production readiness / remaining risk |
|---|---|---|
| Runtime plan | 11 shots, 74 s, 4,440 frames at 60 fps; storyboard and timeline data exist | Timeline is deterministic. TTS-generated lengths can change total runtime; the notebook rebuilds the board from measured narration. |
| Shot coverage | Bedroom hook, CO₂ trail, antenna radar, slap/dodge, thermal, skin layers/microbes, comparison, female-mosquito/x-ray, clothing contrast, fan airflow, outro | All shot keys now have corresponding procedural staging or a shared bedroom/fan/mosquito setup. These are illustrative proxies, not final art direction/animation. Inspect the Blender contact sheet. |
| Characters / mosquito / props | Scene builder creates room, two sleeper proxies, insect parts, fan, skin strata, particles and rings | **Not complete models:** external GLB/GLTF is absent; humans are ellipsoid/box stand-ins, not rigged/skinned characters; mosquito is assembled from primitives, not an anatomically validated insect model. No licensed model, HDRI, texture set, or photoreal material pack is present. |
| Light / camera | Warm area key, cool rim, scene world, per-shot camera position/target/FOV keyframes | API syntax was statically checked, not executed in Blender. Lighting is a basic procedural setup; no shot-by-shot lighting look-dev or real-world exposure review has passed. |
| VO script | Indonesian narration text for all 11 scenes in `timeline.yaml`; selected voice `id-ID-ArdiNeural`, +6%, +0 Hz | `vo_full.wav` is **not** checked in and was not generated locally. Edge TTS is remote and can fail. Notebook now retries, then accepts a single manually uploaded full narration MP3. Manual timing is only proportional estimation. |
| Subtitles | Sentence-case phrase grouping, safe-zone styling, word-boundary metadata support | Exact sync requires real Edge-TTS word boundaries. Manual MP3 fallback does not perform forced alignment; captions must be reviewed. |
| Sound | Five procedural 48 kHz WAV assets are present (ambience, mosquito buzz, whoosh, slap, blip) | These are synthesized placeholders, not recordings. Ambience looping and timed SFX mix are now included in the compositor/audio-mix path. Voice remains required. |
| Render pipeline | Blender base plates + Remotion overlay/composite + FFmpeg H.264/yuv420p verifier | Blender scene/script has not run on Blender in this environment. Notebook chunk renderer, GPU device selection, and Blender 5.2.6 archive URL are syntax/static checked but still require the user's first Colab runtime test. T4 allocation is not guaranteed by Colab Free. |
| QA gates | Grounding report, proxy hand-to-chest measure, final media verifier, asset audit, typecheck/build | Scene bounds, contact gaps, real rig collision, hand clearance on an animated rig, and six final production gates are **not** validated. The underwater fog/ripple boundary is not in the current storyboard; no underwater guard is implemented or applicable to these shots. Do not report proxy checks as final character/contact QA. |

## Fixes applied after the audit

- Added Blender scene handlers for CO₂ particles, mosquito antenna/radar, fan airflow, and thermal contour visuals, so those storyboard keys no longer fall through to only the room background.
- Corrected mosquito hover keys to use absolute positions rather than cumulative offsets; made the fan blades rotate around a shared rotor instead of spinning individually at their own origins.
- Made transparent material setup version-aware (`surface_render_method` vs legacy `blend_method`) to avoid assigning an invalid RNA property on newer Blender.
- Added a frame-range Blender chunk renderer and an FFmpeg audio mixer; the latter creates a single continuous 48 kHz WAV with voice, looping ambience and SFX offsets, avoiding per-chunk AAC timing/padding drift.
- Added `scripts/import_manual_vo.py` for a full-episode MP3 uploaded to Drive. It creates the required 48 kHz mono VO master and explicitly marks word/scene timings as proportional estimates.
- Reworked the Colab notebook to restore timing/VO state, retry Edge TTS, show a measured full-resolution still first on CPU, estimate before full rendering, checkpoint Blender and Remotion chunks to Drive, validate/skip completed chunks, and assemble a single final mix, verifier output, preview frame and contact sheet.
- Added low-level ambience to the normal Remotion audio composition (the WAV existed but was not previously mixed).

## Checks actually run in this sandbox

- `npm ci`, `npm run typecheck`, and `npm run build` pass; npm audit reports zero vulnerabilities.
- A local Remotion frame-range render (`--frames=12-23`) produced exactly a 12-frame 60-fps segment with a 48 kHz AAC stream, confirming the partial-frame-range path used by the resumable UI chunks.
- The FFmpeg concat-demuxer list format was exercised on two test MP4s and concatenated successfully.
- The audio mixer filter graph produced a 74.00-second 48 kHz stereo WAV with 15 scheduled SFX cues using a temporary test input. This checks filter syntax/routing, **not** the real VO mix.
- Manual VO conversion/timeline sync was exercised on a local test audio file; the report correctly labels timing as proportional estimates.
- A low-resolution four-second `MainVideo` audio test rendered successfully with a temporary VO test input and the actual ambience loop/SFX path. The real Indonesian narration is still absent.
- Notebook is valid nbformat JSON and all Python cells compile. `render_chunk.py` and Blender scene code pass Python syntax compilation only; no Blender runtime exists here.
- `npm run assets:audit` reports five audio files present and seven declared fallback/system assets absent (six external model slots plus VO); no undeclared missing assets.

## Remaining release blockers

1. Run the notebook on a real Colab T4 (or accept the CPU estimate) and confirm the Blender 5.2.6 download and Cycles GPU backend actually initialize.
2. Inspect the full-resolution Blender test still and short A/V composite; confirm camera framing, object visibility, materials, no clipping and audible timing. Any failure must stop before the full render.
3. Review the full contact sheet, including subtitle/callout safe zones, watermark contrast and continuity. The current procedural character and insect stand-ins are not semi-realistic final assets.
4. Check the Blender QA report and run the final 1080×1920, CFR 60 fps, yuv420p/AAC verifier. Resolve all FAIL/BLOCKED gates; do not infer a pass from the successful WebGL blockout test.
5. Only after user acceptance of the visuals and audio should the notebook's final MP4 and contact sheet be treated as production output.
