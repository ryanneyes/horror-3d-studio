# Sriwijaya Vertical Explainer

An 8-scene, 75-second Remotion project with layered animated SVG illustrations, timed Indonesian narration, and karaoke-style captions. Its 1509 setting is **clearly alternate-history fiction**, not a historical reconstruction.

## Quick start

```bash
npm install
npm run dev
```

In a network environment where Microsoft's Edge TTS endpoint is reachable, generate Indonesian narration and real word boundaries:

```bash
npm run tts
npm run typecheck
npm run qa
npm run qa:stills
npm run render:final
```

`npm run tts` uses `node-edge-tts` / `id-ID-ArdiNeural`, creates one MP3 per short sentence, records streamed word boundaries, measures MP3 duration, and updates `src/data/voiceover-manifest.json`. TTS requires external service access; the silent Studio preview instead uses explicitly marked estimated caption timing until that command succeeds.

`npm run qa:stills` renders entry, hero-action, one-second hold, caption-safe, and exit frames for all eight scenes to `out/qa/`, plus 360×640 phone-size stills and an action contact sheet. Each scene has an explicit `heroFrame` mirrored in the episode, storyboard, and timeline. `npm run qa:motion` assembles a silent 360×640 / 6 fps review proxy for the full 75-second cut; it is for inspecting camera/action continuity only, not the final master. `npm run render:final` exports one H.264/yuv420p MP4 to `out/sriwijaya_vertical_final.mp4` with concurrency 1 and an FFmpeg integrity check (using Remotion's bundled FFmpeg/FFprobe where available). A compatible Chrome/Chromium binary is still needed by the Remotion renderer. Generated media stays in ignored `out/` / `public/audio/generated/` directories.

The editorial type uses the locally bundled, OFL-1.1 DM Sans Variable and Fraunces Variable fonts. See [`REPO_REFERENCES.md`](REPO_REFERENCES.md) for the GitHub craft audit, [`SKILL.md`](SKILL.md) for deterministic production rules, and `timeline.yaml` / `storyboard.json` for the complete eight-shot plan.

## Free Google Colab fallback

If Microsoft Edge-TTS is unreachable from your local environment, open [`render_colab.ipynb`](render_colab.ipynb) in Google Colab and choose **Runtime → Run all**. It clones the active branch, mounts Drive, installs dependencies/browser, retries real Indonesian Edge-TTS once, runs the gated final render, and copies the MP4 plus the actual word-boundary manifest to Drive. No paid API key is required. It stops instead of inventing word timings if synthesis fails. The notebook also documents the required word-level alignment workflow for a user-provided Indonesian VO MP3.
