# Sriwijaya Vertical Explainer — production rules

## Format and story
- Deliver one 1080×1920, 9:16, 30 fps H.264 MP4, 65–80 seconds. The fallback edit is 75 seconds / 2,250 frames across eight dense scenes.
- The 1509 premise is explicitly labelled **alternate-history fiction**, not a reconstruction or historical claim. Keep that disclaimer in narration and on screen.
- Each scene has its own layered SVG artwork (`background`, `midground`, `foreground`) and animation. The medical chart's 100 → 42 value is an explicitly labelled simulation; 1,500°C and the ~1,538°C pure-iron melting point are both spoken and shown together.

## Deterministic motion
- Scene motion is derived only from the local Remotion frame (`useCurrentFrame()` in the scene wrapper, passed as a number to SVG artwork). Do not use timers, `requestAnimationFrame`, `useFrame(delta)`, or `Math.random()`.
- Keep ships, wheels, chart changes, portal motion, smoke, flare paths, character gait, subtitles, and transitions frame-based.
- Do not use empty generic stick figures. SVG people have connected torso/limbs, visible elbow joints, clothes, headwear/hair, face details, and frame-driven movement.

## Typography and safe area
- Titles: max four words, 56–70 px, max width 920 px, left-aligned in the top safe area. Use the locally bundled Fraunces Variable display face; use DM Sans Variable for captions and labels. Both packages are OFL-1.1.
- Captions: at most three whitespace-separated words, centered inside the fixed 1080×164 px card at y≈1,567 px, white with a yellow active word and dark outline. Animate only the text, never the card bounds. A generated `voiceover-manifest.json` uses Edge-TTS word boundaries; the visible estimated-timing fallback is for silent preview only.
- Avoid a repeated dashboard/HUD. Put a numerical or factual label into the relevant scene artwork only where it helps explain the hero action. Every number shown must match narration, and the infection chart must say “SIMULASI.”
- The visual direction is restrained historical 2.5D editorial: distinct scene-specific compositions, one obvious hero action, depth by overlap/light, controlled palette, and a quiet phone-safe caption lane. No reusable avatar figures or decorative micro-grid that competes with the subject.

## Audio and timing
- `npm run tts` synthesizes short sentence/beat files with `node-edge-tts`, `id-ID-ArdiNeural`, mood-specific rate/pitch, 250–450 ms gaps, MP3 duration metadata, and streamed word-boundary timestamps.
- TTS is an online Microsoft Edge service. Run it where that service is reachable; the renderer itself does not fetch a voice. The generated files and manifest are the render input.
- The TTS generator rejects totals outside 65–80 seconds and never fabricates word timings. Regenerate narration after changing a beat.

## QA and export
1. `npm run typecheck` and `npm run qa` validate source, data, timeline alignment, explicit hero-frame alignment, on-screen factual labels, title/caption bounds, max three caption words, and server-rendered SVG output at entry, action, hold, caption-safe, and exit frames.
2. `npm run qa:stills` rasterizes those five samples for every scene at 1080×1920, plus 360×640 phone-size versions and a phone-size hero-action contact sheet under `out/qa/`.
3. `npm run qa:motion` builds a silent 360×640 / 6 fps review proxy of the entire cut for visual motion/transition inspection. It is not a final render.
4. `npm run render:final` requires generated voice assets and a compatible Chrome/Chromium binary. It renders one complete file to `out/sriwijaya_vertical_final.mp4` at concurrency 1, uses Remotion's bundled FFmpeg/FFprobe where available, and runs the integrity/duration gate.
5. Keep generated render artifacts in ignored `out/`; do not commit large MP4s or generated voice clips.
