# SKILL.md — Blocky-Toy 3D Absurd Storytelling Studio (9:16 Vertical)

## 1. Identity & Core Format
- **Format:** Vertical 9:16 (`1080x1920`), `30 fps`, H.264 `yuv420p`, AAC `48kHz`.
- **Target Duration:** `70–90 seconds` per episode (tight retention, single file `< 60 MB`).
- **Aesthetic Pillar:** Stylized beveled-box toy 3D world (`RoundedBoxGeometry` aesthetic) + expressive 2D canvas face decals + rich PBR specular/roughness variation + dramatic lighting mood shifts.
- **Narrative Formula ("Di Kota Ini..."):**
  1. `00:00–00:04` **Absurd Scale Hook:** Open instantly with an extreme wide scale shot + 1 killer premise line.
  2. `00:04–00:25` **World Rules & Visual Gags:** Introduce hero, pet sidekick, quirky townsfolk, and diegetic signs.
  3. `00:25–00:48` **Escalation / Problem:** Absurd crisis or rule-breaking event; switch lighting preset + dynamic camera angles.
  4. `00:48–01:08` **Twist / Reveal:** Unexpected payoff (heartwarming or comedic); volumetric rays / light burst / music drop.
  5. `01:08–01:20` **Punchline Kicker / Loop:** Final ironic gag + optional silence beat + crisp audio stinger.

## 2. Deterministic Code Animation Rules (CRITICAL)
- **Single Source of Truth:** All motion MUST derive from `useCurrentFrame()` and `timeline.yaml` / `storyboard.json` + `design_tokens.json`.
- **NEVER use `useFrame((state, delta) => ...)`** inside Remotion `<ThreeCanvas>` — delta timers break determinism during headless Chromium chunk rendering!
- **NEVER use raw sharp cubes (`BoxGeometry`) for hero characters or foreground props.** Always use beveled/rounded boxes (`RoundedBoxGeometry`, radius `0.06–0.14`) so specular rim highlights catch edges naturally.
- **No Uncanny Valley:** Characters use blocky-toy anatomy (rounded torso, hinged box limbs rotating from shoulder/hip pivots, rounded head with dynamic `CanvasTexture` 2D face decals). Zero floating limbs, zero disconnected shoulders.

## 3. Camera, Staging & Composition Laws
- **Cut / Move Frequency:** Change framing, angle, or subject distance every `2.0–4.5 seconds`. Static locked camera > `5s` is forbidden unless strictly for deadpan comic pause.
- **Shot Variety Matrix:** Mix `extreme_wide`, `low_angle_hero`, `medium_tracking`, `dutch_angle` (`roll: ±10–16°`), `tight_closeup`, and `top_down_overview`.
- **Collision & Floor Grounding:** Character root origin MUST be at `y = 0.0` (sole bottom). Add soft radial contact shadow disc directly beneath every grounded character (`y = 0.008`) so nobody looks like a floating sticker.
- **Safe Area & Sign Occlusion:** Keep faces and diegetic text inside `X: [100..980]`, `Y: [180..1280]` on `1080x1920`. Leave `Y: [1300..1500]` clear for kinetic 1-word captions (or override `captionYPercent` per shot if hero is positioned low, avoiding mouth/chest overlap!).

## 4. Lighting, Materials & Atmosphere
- **Lighting Moods:** Driven exclusively by presets in `design_tokens.json` (`daylight_toy`, `golden_bloom`, `night_purple`, `vault_specular`, `sunset_emotional`, `void_credits`).
- **Exposure Guard:** Always apply `ACESFilmicToneMapping` (`exposure: 1.0–1.15`). Bloom/glow effects MUST NOT blow out hero facial decals into solid white/yellow blobs (keep peak emissive burst < 1.5s and clamped).
- **Atmospheric Depth:** Use scene fog matching horizon gradient color so foreground pops crisply against soft distant terrain.
- **Procedural + External Fallback:** Check `assets_manifest.json` first. If `path` `.glb`/`.gltf` exists and loads cleanly, mount `<primitive>`. If missing or `status: "procedural_fallback"`, silently mount the matching procedural beveled-box React component — never crash the build.

## 5. Audio-First Pipeline & Kinetic Captions
- **Word-Level Sync:** Generate TTS per sentence/beat (with voice emotion tags for `rate`/`pitch`, plus separate character pitch/timbre when dialogue happens), export exact `WordBoundary` millisecond timestamps (`words[]`), and lock `timeline.yaml` scene frame counts to `Math.ceil(audioEndSec * 30)`.
- **Comic Silence Beats:** Reserve `300ms–700ms` of music ducking or dead silence before major punchlines/twists, punctuated by clean SFX stingers (`boom`, `chime`, `whoosh`, `pop`, `vinyl_stop`).
- **Caption Spec:** 1 active word per beat (2 short words max when glued like `"di atas"`), centered bottom-third, bold rounded font (`Fredoka` / `Plus Jakarta Sans ExtraBold`), bright yellow `#FFE600` fill with thick `#111111` stroke and `1.0 -> 1.18 -> 1.0` pop spring over 4 frames.

## 6. Anti-Crash Rendering & QA Checklist
1. **Asset Check:** Validate `assets_manifest.json`, `design_tokens.json`, `timeline.yaml`, `storyboard.json` parse cleanly with zero missing IDs.
2. **Still Frame QC:** Render 1 PNG per shot at shot midpoint into `out/qa/` before full render. Verify:
   - Character feet touch floor + contact shadow visible.
   - Diegetic signs readable left-to-right (no mirrored UVs).
   - No camera clipping through walls, terrain, or trees.
   - Captions do NOT cover hero eyes/mouth or clip off-screen.
3. **Chunked Render:** Render `150–240 frames` per Chromium process (`--concurrency=1 --disable-dev-shm-usage`) then concatenate with uniform FFmpeg re-encode (`libx264 -pix_fmt yuv420p -r 30 -g 30 -crf 19 -movflags +faststart`).
4. **Integrity Gate:** Run `ffmpeg -v error -i out/final_episode.mp4 -f null -` (MUST return 0 errors) and verify `|video_duration - audio_duration| < 0.05s`.
