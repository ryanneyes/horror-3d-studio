# PBR 3D Documentary Shorts Engine

Blender-first, data-driven 9:16 science/documentary short pipeline for the Indonesian Episode 1 topic, `Kenapa Nyamuk Selalu Milih Kamu?`: Blender `bpy` plates + Remotion overlays/audio, 1080×1920, 60 fps CFR.

## Current state (2026-12-19)
- A real procedural 3D WebGL2 proof was rendered locally through headless Chromium/SwiftShader: one 1080×1920 still and a 4-second 1080×1920, 60-fps H.264 clip. These are **blockout tests only**, not the final episode. The scene uses 3D meshes and PBR `MeshStandardMaterial` lighting, not the earlier SVG schematic.
- Local runtime: 2 vCPU, ~3.8 GiB RAM, ~17 GiB free disk, no `/dev/dri` GPU, and no installed Blender, system FFmpeg/ffprobe, Xvfb, or system Chromium. A temporary Chromium and Remotion-bundled FFmpeg work. `download.blender.org` TLS is unreachable from this sandbox; the PyPI `bpy` wheel import is blocked by absent system X/GL libraries. See [`RENDER_STATUS.md`](RENDER_STATUS.md).
- The complete Blender scene builder, data files, procedural audio assets, TTS/timestamp scripts, and render scripts remain in the repository. External GLB/HDRI/texture/font assets are not claimed as present; procedural fallbacks are explicitly labelled.
- `render_colab.ipynb` is the free/no-key Colab route. It clones this branch, installs Blender/FFmpeg/Node dependencies, requests the selected Indonesian Edge TTS voice, tests a full-resolution still plus a 4-second A/V clip, estimates full render time, renders and QA-checks the final, then copies the MP4 and preview frame to mounted Drive. Colab Free does not guarantee a T4 in every session; the notebook checks GPU availability and refuses a long CPU render by default.
- `README_RENDER.md` contains the one-line manual Codespaces setup/render command if you open a Codespace from the GitHub browser yourself.
- No Blender production render, generated VO master, or final 1080×1920 episode MP4 has been completed in this sandbox. The existing `preview/storyboard_animatic_60fps.mp4` is still a separate 2D SVG animatic and is **not** a substitute for the requested 3D final.

## Setup and project checks
```sh
npm ci
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
npm run storyboard:build
npm run typecheck
npm run assets:audit
```
Install Blender and FFmpeg/ffprobe on the render host. The production builder supports EEVEE and Cycles, with explicit `--cycles-device GPU|CPU|AUTO` and `--samples` selection. Full output is opt-in; first render a still and short clip, inspect them, and use their measured runtime to estimate the full 74-second render.

## Production workflow
1. Generate VO and word-boundary timing: `python scripts/generate_vo_and_timestamps.py` (requires Edge TTS network access, no API key, and FFmpeg).
2. Build the Blender scene: `blender -b --factory-startup --python scripts/blender/render_episode.py -- --save-project out/episode.blend`.
3. Render Blender plates and composite subtitles, callouts, watermark, VO, and SFX with `scripts/render_final.sh`.
4. Inspect the report and verify the final codec, dimensions, frame rate, pixel format, and audio; do not describe procedural proxy QA as a validated human rig or external asset.

See `PRODUCTION_READINESS.md` for the factual asset/scene audit and remaining gates, `SKILL.md` for six QA gates, `ASSET_SOURCES.md` for candidate licensed catalogs, and `RESEARCH_LOCK.md` for API/version notes. `storyboard.json` is generated from `timeline.yaml`; subtitle timings remain estimates until VO has been generated and aligned. The live Remotion development composition remains the SVG storyboard fallback unless Blender plates are explicitly enabled.
