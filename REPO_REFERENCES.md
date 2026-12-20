# Repository reference audit — Sriwijaya vertical explainer

**Audited:** 2026-12-18 UTC. Four public GitHub repositories were shallow-cloned into `/tmp/remotion-research/` (the large shot-library repo was sparsely checked out). The relevant `SKILL.md` files and selected source files were read before revision. These are research inputs, not project dependencies. No code, art, or effects from those repositories have been copied into the project. The visual refresh adds two locally bundled Fontsource variable fonts (DM Sans and Fraunces), both OFL-1.1; see `assets_manifest.json`. No Remotion upgrade is proposed.

## Selected references

1. **[Vincentwei1021/video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft)** — Apache-2.0; metadata at lookup: 28,010 stars, pushed 2026-12-17; pinned shallow HEAD `94b1378`. GitHub reports a repository size of about 208.6 MB; the clone was filtered/sparse and is about 460 KB. Read the complete `SKILL.md` (299 lines), `references/aesthetic-rules.md`, `references/sequences/promo-energy-arc.md`, and cards for `spotlight-hero-card`, `depth-layer-moves`, `chart-live-moves`, `speed-ramp-freeze`, and `word-relay-geometry`, plus selected `Caption`/motion implementations.
   - **Adapt:** one clear hero action per scene; layered depth/parallax; nonlinear timing and stagger; visible impact/settle; rests/holds; big readable chart labels; review the rendered transitions as well as stills.
   - **Do not copy:** Ink Press/product UI language or branded assets; its cards are product-promo recipes and their exact timing/props require adapting to illustrated history.
2. **[haidrrrry/claude-remotion-skill](https://github.com/haidrrrry/claude-remotion-skill)** — MIT; metadata at lookup: 1,905 stars, pushed 2026-12-08; pinned shallow HEAD `f76b998`. Read the complete `remotion-motion-graphics/SKILL.md` (136 lines), `references/motion-patterns.md`, `references/design-rules.md`, and selected examples.
   - **Adapt:** multi-property entrances/exits, per-element stagger, a unified theme, visual depth, limited texture, one visual focal point, and render → inspect → fix.
   - **Do not copy blindly:** mandatory Ken Burns on every still, universal micro-breathing, or a flat “five-layer stack” in shots that need clean paper/ink or clear type. These are craft suggestions, not laws.
3. **[social-media-skills/remotion-shorts-skill](https://github.com/social-media-skills/remotion-shorts-skill)** — MIT; metadata at lookup: 36 stars, pushed 2026-11-11; pinned shallow HEAD `6a09634`. Read its full `SKILL.md` (191 lines), `writing-shorts.md`, `platform-specs.md`, `Short.tsx`, `Words.tsx`, timing/layout helpers and review-sheet renderer.
   - **Adapt:** hook begins on frame 0, one idea per beat, phone-safe title/captions, check actual timing/layout warnings, and render both per-scene and cut-contact sheets.
   - **Limit:** this preset targets kinetic-text shorts around 15–45s (hard warning at 59s); it is not a full illustrated 65–80s history-film template. Its template pins Remotion `4.0.536` / React `19.1.1`, older than this project, so it is not installed as a dependency and provides no reason to change versions.
4. **[Cuongyd196/remotion-cuongit-template](https://github.com/Cuongyd196/remotion-cuongit-template)** — MIT; metadata at lookup: 276 stars, pushed 2026-12-10; pinned shallow HEAD `07a9e3e`. Read the complete `remotion-topic-explainer/SKILL.md` (254 lines) and `papercraft-video/SKILL.md` (138 lines), plus `SceneShell`, `SubtitleBox`, `Words`, and the paper-layer examples.
   - **Adapt:** component-per-scene decomposition, frame-derived timing, subtitle hierarchy, and layered paper/diorama treatment where it strengthens a particular scene.
   - **Limit:** explainer skill is 50–60s and some of its sample visual rules (glass panels, centered layouts, one fixed header) are template-specific; papercraft skill is 30–60s and relies on a separate Python/Three.js pipeline. Neither should override this user’s 65–80s, layered SVG brief. Caption timing in the explainer sample is character/estimate driven, not a replacement for actual `WordBoundary` timestamps.

## Earlier subtitle reference retained

- **[ahgsql/remotion-subtitles](https://github.com/ahgsql/remotion-subtitles)** — MIT; package manifest declares Remotion peer support `^4.0.374`; source was inspected by GitHub API in the initial implementation. Its timestamp-to-frame SRT mapping is a useful baseline only. This repository was **not** cloned in the current research pass and is not a runtime dependency.

## Compatibility and installation decision

- Project baseline is Remotion / CLI `4.0.549`, React `19.2.3`; it remains unchanged. The nearest shorts template is pinned to `4.0.536`, so upgrading or transplanting its lockfile would be unnecessary risk.
- The reference repositories are skills/templates, not packages the production composition imports. They were cloned for inspection, not `npm install`-ed. Remotion continues to provide `spring`, `interpolate`, SVG, and frame-clock APIs; the only new packages are the two OFL-1.1 Fontsource font families documented in `assets_manifest.json`.
- Upstream code is not vendored. Only general techniques are adapted; the current implementation keeps its own licensed artwork, story, and deterministically keyed animation.
