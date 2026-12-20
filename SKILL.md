---
name: pbr-3d-docu-shorts
description: Blender-first standards for vertical 9:16, 1080x1920, deterministic 60 fps documentary shorts, with data-driven timeline, PBR lighting, procedural fallbacks, safe UI and QA gates.
---

# PBR 3D Documentary Shorts Production Skill — Blender-first 60 FPS

## 1. Pipeline contract
- Primary renderer: Blender `bpy`; Remotion owns deterministic UI overlays, subtitles, callouts and the channel mark. FFmpeg performs final CFR encoding and audio mux.
- Canvas is 1080×1920, 9:16, 60 fps CFR; 1 Blender unit = 1 metre; Blender is Z-up. Set `scene.render.fps = 60`, `fps_base = 1.0` before animation keys.
- Source data is `design_tokens.json`, `assets_manifest.json`, `timeline.yaml`, and generated `storyboard.json`. Do not duplicate timing, typography or palette constants in UI components.
- Current environment does not ship Blender/FFmpeg. Render scripts must report missing binaries rather than implying a render was made.

## 2. Determinism and animation
- Never use wall-clock time or unseeded randomness. Seed all placement and procedural variation; derive motion from `frame / fps` or explicit frame keyframes.
- Key camera positions and aim targets per shot with smooth Bezier interpolation; avoid frame rounding in transforms.
- Motion blur uses Blender's shutter setting (0.5 frame default), with EEVEE accumulation or Cycles sampling where available. Keep draft previews motion-blur-free for speed.
- Configure engine defensively: Blender 5.x uses `BLENDER_EEVEE`; Blender 4.2–4.5 uses `BLENDER_EEVEE_NEXT`; use Cycles CPU as headless fallback. Verify the selected engine exists in `bpy.app.build_options` / scene enum before assigning.

## 3. Asset honesty and anti-artifact rules
- Every external model/map/audio/font is listed in `assets_manifest.json`, with source, license and local path. A missing asset is `[FALLBACK_PROCEDURAL]`; do not describe primitive stand-ins as realistic scans.
- For imported geometry, compute world bounds, scale to the manifest target height, and offset the lowest point to the shared terrain/surface height. Keep a per-asset QA report.
- Character slap motion must keep hand-to-chest distance >= 0.24 m; avoid arm/torso intersections. Prop contact uses `targetPoint + surfaceNormal * contactOffset`, with <= 0.003 m gap. Ground placement uses a shared height sampler.
- Underwater shots need a Fresnel/ripple boundary and depth fog `#195A62` below water level; do not use a flat opaque water boundary. Cross-sections use shared clipping planes or layered geometry without coplanar Z-fighting.

## 4. Visual and subtitle rules
- Semi-realistic PBR palette and lighting are data-driven. Focus zone is approximately y=230–1267; top-right channel mark is at (top 112, right 68); subtitles occupy the lower safe band, centered around y=1410 and above platform UI.
- Subtitles are white, sentence case, clean sans-serif, about 40 px, max two lines and 2–4 short words per line; soft 8-frame fade at 60 fps; dark shadow and stroke for contrast.
- Data callouts use a restrained white rounded pill with dark bold text, appearing only for key numbers/comparisons. Yellow is reserved for target rings and accents, never oversized center captions.
- Channel mark supports white-only and white/orange accent variants according to background contrast.
- Whip-pan transition overlays use a directional, deterministic 16-frame blur; no realtime accumulation state in frame-seekable UI.

## 5. Audio-first production
- Generate Indonesian narration before final timing lock; default selected profile is `id-ID-ArdiNeural`, +6%, +0 Hz. Request word-level `WordBoundary` explicitly. Store audio as 48 kHz mono WAV and metadata JSON.
- Boundary offsets use 100-ns ticks. If service metadata is empty, estimate timing proportionally from word lengths/punctuation and mark the output as estimated. Build subtitle phrase intervals from the boundaries, then set frame positions with `round(seconds * 60)`.
- Voice generation needs external access to the Edge TTS service; if unavailable, stop and report the reason. Do not silently ship empty audio or assert sync without measuring decoded audio duration.
- Procedural SFX must be deterministic and 48 kHz; normalize to a safe peak and list source/generation details in the manifest.

## 6. QA gates
1. Research lock and dependency pins exist; TypeScript check passes.
2. Manifest audit reports all absent external assets as procedural fallbacks and records available files/licences.
3. Audio duration, word boundaries and subtitle intervals are validated; no overlaps and <= 0.05 s A/V delta.
4. Blender audit checks target dimensions, bounds/grounding, camera frame, slap clearance and prop contact. If Blender is unavailable, mark this gate blocked, not passed.
5. Render a contact sheet and 0–240 frame motion preview; inspect contrast, silhouette, clipping and transitions.
6. Encode with FFmpeg `-r 60 -fps_mode cfr -pix_fmt yuv420p`, AAC 48 kHz; verify `r_frame_rate=60/1`, `avg_frame_rate=60/1`, 1080×1920 and A/V duration delta <=0.05s using ffprobe.

## 7. Episode update workflow
Edit the episode copy in `timeline.yaml`; run `npm run storyboard:build` to regenerate frame ranges; regenerate VO and boundary metadata; rerun asset/audio audits; render Blender plates; composite with Remotion; then perform all render gates. Never mark a gate complete without its actual report/artifact.
