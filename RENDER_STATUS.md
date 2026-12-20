# Render status — Episode 01

## Environment check (2026-12-19)
- CPU: Intel Xeon @ 2.60 GHz, **2 vCPU**.
- Memory: **3.8 GiB RAM**, about **2.9 GiB available**, no swap.
- Disk: 21 GiB filesystem, about **17 GiB free**.
- GPU: no `/dev/dri` device; no hardware GPU exposed.
- Present: `apt-get`, npm/PyPI/GitHub access, a session-extracted headless Chromium at `/tmp/chromium`, extracted browser runtime libraries at `/tmp/al2023/lib`, and Remotion's bundled FFmpeg 7.1.
- Absent from system `PATH`: Blender, FFmpeg/ffprobe, Chromium, Xvfb/xvfb-run, and `glxinfo`; no Mesa/OSMesa/GL runtime libraries were found by `ldconfig`. The local apt cache has no Blender candidate. An installed `bpy==5.0.1` PyPI wheel still cannot import because `libXrender.so.1` and related X/GL libraries are missing.
- Network: GitHub, PyPI, and npm registry checks succeeded. The Blender official download host `download.blender.org` failed TLS (`SSL_ERROR_SYSCALL`). The sandbox network allowlist does not include Debian apt mirrors, so `apt-get` exists but package repository access was not established here. No Codespaces calls are made in this workflow.

## Local 3D feasibility test
- Added `src/components/ProceduralBedroom3D.tsx`, a headless Remotion/Three.js proof scene using lit 3D geometry, `MeshStandardMaterial` roughness/metalness, emissive practical lighting, and frame-derived mosquito motion. It is procedural blockout geometry, not an external or photoreal asset set.
- **Still test passed:** `preview/procedural_3d_test_frame_1080x1920.png`, 1080×1920.
- **Short A/V clip passed:** `preview/procedural_3d_test_4s_1080x1920_60fps.mp4`, 4.01 s, 1080×1920, H.264, 60 fps, AAC stereo 48 kHz. It was rendered by Remotion in headless Chromium with `--gl=swangle` (software SwiftShader); 240 frames took about **107 seconds**. The test includes procedural ambience from frame 0 and mosquito buzz from frame 12 (0.2 s); it does not include VO or validate final narration timing. Both this clip and `preview/procedural_3d_test_frame_1080x1920.png` were uploaded to Drive with `[TEST 3D LOKAL — BLOCKOUT]` labels; they are explicitly previews, not finals.
- Linear extrapolation for that exact small proof scene and audio is about **33 minutes** for 4,440 frames, excluding scene complexity and post-processing. This is not an estimate for the Blender production render. Rendering 74 seconds of the same single-scene proof would not satisfy the shot plan, VO, synchronized narration, or QA requirements, so it was intentionally not used as a fake final.
- The still and clip are workspace test artifacts only; they have not been uploaded to Drive.

## Production status
- `scripts/blender/render_episode.py` remains the 11-shot production scene builder with deterministic frame-based animation and procedural asset placeholders. It now accepts `--cycles-device GPU|CPU|AUTO` and `--samples` for a GPU-render host. The Blender scene itself has **not** been run in this sandbox.
- `render_colab.ipynb` provides a free/no-key Colab GPU route. It fetches the active branch, installs Blender 5.2.6 LTS, system/Python/npm/Remotion/FFmpeg dependencies, retries Edge TTS or imports a manually uploaded full narration MP3, then renders a 1080×1920 test frame and four-second A/V test. Blender and Remotion video are rendered in 5-second chunks; completed chunks are frame-count/format validated and checkpointed in Drive so Run All can skip them after reconnect. Audio is mixed as one continuous 48 kHz WAV after video concat; final MP4, preview frame and 12-frame contact sheet are copied to Drive. Colab Free GPU/T4 allocation and external Edge TTS reachability are not guaranteed. CPU sessions show a measured still-frame estimate and stop above the configured budget by default.
- `README_RENDER.md` documents the one-line manual Codespaces command without using the inaccessible Codespaces integration.
- The 74-second `preview/storyboard_animatic_60fps.mp4` remains a separate 540×960 silent SVG schematic animatic. Do not upload or present it as a substitute for the 3D final.

## Still pending
- Blender test frame and 3–5 second Blender render on a GPU host; inspect both before full render.
- Measure Blender plus final Remotion composite time; complete 74-second 1080×1920, 60-fps CFR render.
- Generate/verify `vo_full.wav`, align word-boundary subtitles, composite SFX, run all six final QA gates, and verify final codec/pixel format/audio.
- Upload only the verified final MP4 and its preview frame to Google Drive. No final video has been uploaded.
