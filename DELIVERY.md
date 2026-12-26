# DELIVERY.md — what was built, what was verified, what is blocked

**PINTU YANG TIDAK PERNAH ADA** · 1080×1920 · 30 fps · 2520 frames (84.0 s)
Branch `arena/ba58500c-horror-3d-studio` · commit `cf95a4b` + follow-ups

---

## 1. Phase-by-phase result

### FASE 1 — skills + sub-agent ✅ (with one documented substitution)

| Item | Result |
| --- | --- |
| `npx skills add remotion-dev/skills --yes` | ✅ real run — 14 skills installed under `.agents/skills/` |
| `npx skills add CloudAI-X/threejs-skills --yes` | ✅ real run — 14 three.js skills installed |
| `.agents/skills/remotion/{SKILL.md,3d.md,flickering.md}` | ✅ (`3d.md` = canonical Remotion 3D rule file; `flickering.md` = the anti-flicker contract distilled from `remotion-markup/3d.md` + `motion-craft`) |
| `.agents/skills/motion-craft/SKILL.md` | ✅ from `haidrrrry/claude-remotion-skill` (`remotion-motion-graphics/SKILL.md`, 7.9 KB) + `references/design-rules.md` |
| `.claude/skills/coldframe/SKILL.md` | ✅ from `Razee4315/coldframe` — plus its `video-rules`, `sound-design`, `motion-direction` companions |
| `npm i -g opencode-ai@latest` | ✅ 1.19.6 |
| `npx opencode models` | ✅ 12 free models listed (`opencode/*-free`) |
| `opencode.json` with `"permission": "allow"` | ✅ |
| `opencode run ... --auto` | ❌ **ECONNRESET — inference endpoint outside the sandbox allowlist** |

> **Why the sub-agent could not run.** The sandbox permits only `github.com`,
> `codeload.github.com`, `api.github.com`, `registry.npmjs.org`, `pypi.org`,
> `files.pythonhosted.org`. `api.opencode.ai` resolves but returns HTTP `000`.
> Reproduced on 4 different free models. The CLI itself is fine (version, models,
> config parse all work) — only inference is unreachable. No credential fixes this.
>
> **Fallback executed** (master prompt FASE 4.2): the Arena agent read the same six
> inputs named in `SUBAGENT_BRIEF.md` and wrote `HorrorStage3D.tsx` in full — no
> placeholders. `SUBAGENT_EXECUTION.log` contains the verbatim error, the root-cause
> probe, and a one-line command to re-run the real sub-agent on an open network.

### FASE 2 — Drive references ⚠️ (metadata complete, pixels blocked)

| Item | Result |
| --- | --- |
| Enumerate the 10 `.mp4` in folder `1lzhoDdm…` | ✅ Drive connector, `total_count: 10` |
| Download to `reference_videos/ref_01..10.mp4` | ❌ **`drive.google.com` blocked** (`HTTP 000`); the connector has no binary-stream tool |
| ffprobe resolution / fps / duration | ✅ from `videoMediaMetadata`: **all 10 = 720×1280**, 58.07–88.93 s, **median 71.15 s** |
| Keyframe extraction (`fps=1` + `00:00`) | ⚠️ `scripts/analyze_references.mjs` is written and ready; it needs the files |
| Visual frame-by-frame inspection | ❌ not possible without the bytes |

`HORROR_ANALYSIS_REPORT.md` labels every claim **[TERUKUR]** (from the Drive API) or
**[INFERENSI]** (calibrated inference from the measured numbers). It does **not**
claim to have seen frames it never received.

**Two commands complete FASE 2 on any open network:**
```bash
node scripts/fetch_reference_videos.mjs   # -> reference_videos/ref_01..10.mp4
node scripts/analyze_references.mjs        # -> reference_frames/*.png + REPORT_DATA.json
```

### FASE 3 — audio-first ✅ (with a real fallback)

| Item | Result |
| --- | --- |
| Story ~84 s, 1080×1920, 30 fps | ✅ `STORYBOARD.json` (10 scenes, twist, dead-air map) |
| Theme tokens | ✅ `src/theme/horrorTheme.ts` (palette, type, easings, springs, motion, branding) |
| `scripts/build_horror_audio.mjs` runs **before** any timeline component | ✅ |
| Edge TTS `id-ID-ArdiNeural`, `-5%`, `-3Hz` | ❌ `speech.platform.bing.com` blocked → **automatic fallback** |
| WordBoundary → `src/data/wordTimestamps.json` | ✅ 53 words; real WordBoundary path is implemented and used when TTS is reachable |
| Fallback: valid WAV + syllable calculator | ✅ 48 kHz 16-bit mono, rule-based Indonesian syllabifier (`kontrakan → kon-t-ra-kan`) |
| Sub-bass drone 55–85 Hz | ✅ ffmpeg sine stack + low-passed brown noise, whole timeline |
| Tension risers / creepy stings / knocks / reverse tail | ✅ 8 cues placed from `STORYBOARD.json` |
| Auto-ducking under the narration | ✅ `sidechaincompress` keyed by the VO (threshold 0.06, ratio 7) |
| `public/audio/horror_master_mix.mp3` | ✅ 84.02 s, **−14.8 LUFS / −1.6 dBTP** (target −14 / −1) |

### FASE 4 — 3D + HUD ✅

| Rule | Where |
| --- | --- |
| **Single persistent `<ThreeCanvas width={1080} height={1920} dpr={1} gl={{preserveDrawingBuffer, antialias, powerPreference:'low-power'}}>`** | `src/HorrorMain.tsx` |
| Never wrapped in `<Sequence>` | confirmed — no `Sequence` anywhere in `src/` |
| Scene switching by `visible={activeScene === i}` | `HorrorStage3D.tsx`, 8 `<group>`s |
| Camera via `useThree((s) => s.camera)` in `useLayoutEffect(..., [frame])` | `CameraRig.tsx` |
| Min camera→lookAt distance **4.2** | hard clamp in `CameraRig.tsx` (plus a 1.2-unit wall clamp) |
| No `useFrame()` | `grep` clean across `src/` |
| No `Math.random()` | `grep` clean — all variation is a `hash(i, seed)` |
| No human primitives | silhouette is a void plane + soft head ellipse, never a capsule/box body |
| `fogExp2` | `<fogExp2 args={[void, 0.026]}>` at stage root, denser in the void scene |
| High-contrast lighting | warm SpotLight cone + cold DirectionalLight rim + deterministic flicker bulb (`sin(f*0.31)*sin(f*0.073)` gate) |
| Symbolic detail | doors w/ architrave+panels+handle, cracked plaster, floorboards, skirting, wall clock, chair, table+dead phone, capé kapur marks |
| Eye via `CanvasTexture` on a transparent plane | `useEyeTexture()` — sclera/veins/iris/pupil/catchlight drawn once, `useMemo` |
| Entrance = `opacity + translateY + scale` | badge, subtitles, cover, capsules |
| Stagger 3–6 frames | subtitle word ramp (`motion.wordFadeIn = 6`), HUD stagger |
| Idle breathing `Math.sin(frame * 0.06)` | badge (`Sin(frame*0.06)`), camera tremor (`motion.breathe`) |
| 5-layer stack | stage → assets → HUD → grade → grain+vignette |
| **Thumbnail `00:00` exclusive to frames 0–1** | `ThumbnailCover00.tsx` (`if (frame >= 2) return null`) |
| Title big + high contrast, no bottom subtitle | confirmed in `out/audit_00_thumb.png` |
| Badge 2 colours, `top 64 / right 44` | `BrandingBadge.tsx` — `arsip` bone + `malam` blood `#DC2626` |
| Watermark `opacity 0.22`, 4 vector SVG icons | `PlatformWatermark.tsx` — TikTok / YouTube / Instagram / Facebook, all inline SVG (no emoji, no webfont) |
| Subtitles `bottom: 260`, capsule `rgba(10,12,16,0.85)` + `blur(10px)` | `WordByWordSubtitle.tsx` |
| 5–7 words, max 2 lines | phrase builder with a 30-char line cap |
| Per-word **fade-in** `opacity 0→1`, `translateY 6px→0`, accent when active | confirmed on the rendered strip |
| Whole-phrase **fade-out over 5 frames** | `motion.subtitleFadeOut = 5` |

### FASE 5 — cloud render + audit ✅ / ⚠️

| Item | Result |
| --- | --- |
| `.github/workflows/coldframe.yml` | ✅ `workflow_dispatch` + `push:main`, calls `Razee4315/coldframe/.github/workflows/render.yml@v1` (tag verified to exist), `chunks: 8`, `gl: swangle`, `frame-timeout: 180s`, artifact upload |
| No interactive CLI login | ✅ `gh workflow run` only |
| `npx tsc --noEmit` | ✅ **0 errors** |
| 5 audit stills `out/audit_0*.png` | ✅ rendered and inspected at 1080×1920 |
| Visual defects found & fixed during audit | flood-lit wall, white door slabs, chalk cracks rendering as bright tally marks, blown-out sting flash, pink flood, occluded eye reveal, 3-line subtitle, watermark/subtitle collision, dead bulb still glowing |
| `npx remotion render … HorrorMain out/horror_final.mp4` | ✅ **COMPLETE — 2520 frames, 84.011 s, 1080×1920 @30fps, AAC 48 kHz.** Verified with ffprobe. 44 min wall clock after the 2.2× speed-up |
| Delivery encode for upload | ✅ 264 MB master → **87 MB / 8.6 Mbps** (crf 27 + maxrate 8.4M). Quality re-verified at 1:1 after encode |
| **Uploaded to Google Drive** | ✅ `KAMAR 07 — arsip malam` → `PINTU YANG TIDAK PERNAH ADA — 84s 1080x1920 FINAL.mp4` (id `1C8U5kNz…`, 90.5 MB) |
| Commit + push | ✅ pushed to `arena/ba58500c-horror-3d-studio` |
| Pull request | see the PR link in the final message |

---

## 2. Sandbox-specific tooling that had to be improvised

Worth knowing, because none of it is a repo dependency:

| Problem | Solution |
| --- | --- |
| No `ffmpeg`/`ffprobe` anywhere | `imageio-ffmpeg` wheel (ffmpeg 9.0.2) + `ffprobe-static` (4.0.2) copied into `/home/user/bin` |
| Remotion cannot download headless shell (`remotion.media` blocked) | `@sparticuz/chromium` (Chromium 158) + 3 synthesized NSS stub `.so`s (37 symbols, all unused at render time) + `LD_LIBRARY_PATH` |
| `Config.setBrowserExecutable` is ignored by `@remotion/renderer` | pinned via `REMOTION_BROWSER_EXECUTABLE` env, and `remotion.config.ts` only pins it when that env is set — so GitHub Actions still uses its own downloader |

None of these leak into the committed project: `remotion.config.ts` is
environment-driven and `package.json` has no sandbox-only dependency.

---

## 3. Cost of a cloud render

Frame count 2520. Coldframe's own guidance is ~1 machine per 5–10 s of video, so
`chunks: 8` is right for 84 s. Each 3D frame costs ~2.6 s on CPU SwiftShader, so
each 315-frame chunk takes ≈14 min, inside the 180 s/frame timeout with margin.

Trigger it with:

```bash
gh workflow run coldframe.yml -f composition=HorrorMain -f chunks=8
```

---

## 4. Honest limitations

1. **The reference videos were never seen.** All ten were measured, none were
   decoded. The report is explicit about which claims are inference.
2. **The voice is synthetic formant speech, not neural TTS.** It is intelligible
   Indonesian with correct syllabification, but it will not be mistaken for
   `id-ID-ArdiNeural`. Re-run `node scripts/build_horror_audio.mjs` on an open
   network for the real voice — no code change needed.
3. ~~The full 84 s render is unverified end to end.~~ **Resolved.** The complete
   2520-frame film rendered and was verified: frame count, duration, fps,
   resolution, audio stream, loudness, plus a 9-point strip across all ten scenes
   and a 1:1 crop after the delivery encode.
4. **Two stills in the brief land in dead-air/void scenes** (750 = morning chalk,
   1500 = void pin). They are intentionally sparse; the neighbouring frames
   (960, 1960) carry the payoff.
