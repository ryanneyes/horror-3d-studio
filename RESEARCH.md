# Research before animation revision — Sriwijaya vertical explainer

**Snapshot checked:** 2026-12-18 UTC. This is a historical snapshot: the earlier note that Dec 20 was two days ahead described the review date, not a current observation. The research was not re-audited after Dec 18, so it makes no claim about the Dec 20 live-trend state. Only material available by Dec 18 is treated as evidence; future-dated live-page updates are excluded from trend claims. A live FYP feed is personalized and could not be audited without platform accounts or a recorded regional export.

## Research method and limits

- Reviewed GitHub repositories/skills and pinned cloned snapshots; repository details and reuse decisions are in [`REPO_REFERENCES.md`](REPO_REFERENCES.md).
- Searched public TikTok/Instagram/YouTube coverage, official platform reports, a public trend dashboard, and publicly indexed creator-community discussions. Opened official newsroom pages and representative secondary sources, rather than treating a search snippet as a measurement.
- TikTok Creative Center is public and supports region/time filters, but the accessible page is a changing dashboard, not a stable Dec 18 Indonesia export. I did not infer current Indonesian top sounds from a U.S.-default view.
- Public trend roundups often lack a transparent sample or use their own proprietary dataset. They are weak evidence for exact ranking; they can show an observed format, but not prove that a style is universally “viral.” Reddit search results were anecdotal creator experiences, not a representative style survey. Private Discord/closed creator groups were not accessible.
- GitHub stars, skills, and template popularity are not audience or virality metrics. Do not equate them.

## Social-platform and community findings

### Strongest fit: Indonesian history/culture is a relevant audience topic

TikTok’s Indonesian newsroom says its 2026 Museum Insights launch included a Museum Tekstil Jakarta creator visit and reports that **51% of TikTok users in Indonesia are interested in history**. The newsroom attributes that interest result to GWI Consumer Survey Insights Indonesia (2025). TikTok’s own framing is that pop culture, humor, creator voices, and well-told stories can make history more approachable. This is an audience-interest signal, not a promise that a particular animation style will go viral: [TikTok Indonesia — Museum Insights / #MuseumTok](https://newsroom.tiktok.com/tiktok-rayakan-hari-museum-internasional-lewat-sesi-live-eksklusif-dan-akses-ke-sejumlah-museum-ternama-di-dunia?lang=id-ID).

A separate TikTok newsroom update reports global community growth: #HistoryTok passed 900,000 posts and more than doubled year over year; #Museum exceeded one million posts and grew 67%. The article advocates creator-led storytelling and culturally relevant presentation. The figures are global platform data, not Indonesia-only or Sriwijaya-video performance: [TikTok Philippines — arts and culture digital storytelling](https://newsroom.tiktok.com/tiktok-and-ayala-foundation-bring-arts-and-culture-into-digital-conversations?lang=en-PH).

### Platform-native format signals near Dec 18 (qualitative, not a ranked trend dataset)

- New Engen’s weekly TikTok roundup, updated **Dec 18**, observed short, participatory formats: group/duet actions, familiar audio, year-end nostalgia, deadpan text setups, and everyday chaos. It names examples such as “Huss Huss Huss,” “I’m With You” slow motion, and “A Random Day In…” recaps. It does not publish post counts or a full sample, so use this as a current-format watchlist rather than verified view ranking: [New Engen — TikTok Trends, Dec 2026](https://newengen.com/insights/tiktok-trends/).
- Its Instagram roundup, also updated **Dec 18**, highlights a “Photo Inside a Photo” recap that zooms from one frame into the next and returns to the starting image, plus other year-end recap formats. The transferable technique is a designed visual loop; the source offers no independent engagement sample: [New Engen — Instagram Trends, Dec 2026](https://newengen.com/insights/instagram-trends/).
- TikTok’s official Creative Center exposes current regional hashtag/song/video trends and period filters, but this review did not obtain a fixed Dec 18 Indonesia export. For a later posting decision, the live Indonesia filter must be checked again on the day of publication: [TikTok Creative Center](https://ads.tiktok.com/business/creativecenter/trends/hub/pc/en).

**Fit decision:** Borrow the readable *structure* (visual event begins immediately, one beat/action at a time, recognizable payoff, safe captions, optional loop) rather than pasting a Christmas dance, meme audio, or creator persona onto an alternate-history story. Keep any current audio out unless its commercial rights and availability on the target account are verified.

### Short-form history and animated-explainer signals

- YouTube’s official Culture & Trends team says APAC creators are using vertical Shorts as serialized microdrama; its platform data reports 6.5 billion microdrama views in H1 2026 and over 50% year-over-year watch-time growth. The article highlights emotional conflict within roughly 15 seconds, vertical-first compositions, and story arcs. This supports an immediate narrative hook and shot-specific beats—not a claim that every video must be 60 seconds or serialized: [YouTube — The evolution of web series: Microdramas](https://blog.youtube/culture-and-trends/the-evolution-of-web-series-on-youtube-microdramas/).
- FYPNow’s October 2026 education roundup uses a self-selected/tracked TikTok-video dataset and highlights niche history/engineering examples, including map-based explanations. The sample is not a platform-wide census and its scene attribution is not independently verified here. Treat it as a concrete visual reference lead, not a reliable universal ranking: [FYPNow — Educational TikTok Trends, October 2026](https://fypnow.com/blog/educational-tiktok-trends).
- Atlas Cloud’s **commercial** Dec 18 guide describes a 3D explainer format built from cutaway stills, voice-over, captions, and rapid shot changes. It reports one TikTok example at 20.3M views and viral imitation posts on X; it also explicitly notes that the example promoted as “Zack D Films” was actually from another creator, Mildly Elsewhere. This is one vendor’s account of a single viral example, with a product interest and attribution problem, not independent proof of a general trend. Adapt only broad craft—layered cutaways, a clean visual cause-and-effect, steady narration—not another creator’s signature character/model/style: [Atlas Cloud — How to Make Zack D Films Videos With AI](https://www.atlascloud.ai/blog/tips/how-to-make-zack-d-films-videos).
- Public Reddit searches did not surface a reliable, December 2026 consensus about one dominant motion-design aesthetic. Creator posts mostly describe uneven distribution/retention and are anecdotal. They reinforce the need to test the first frame and actual scene transitions, not a claim about a currently viral look.

### What “popular” can and cannot mean here

The strongest defensible signal is topic-level (Indonesian history/culture interest and growing HistoryTok/MuseumTok communities). The public Dec 18 platform roundups describe a mix of participatory memes, nostalgia, loops, and short visual narratives; they do **not** establish that a single 70-second, fully illustrated historical explainer style is currently viral. The revision should therefore be trend-aware but original, not a literal trend clone. This Dec 18 snapshot does not make a claim about what is popular on Dec 20; the date-specific live feed was not re-audited.

## Audit of the existing cut

Prior project checks found 8 structurally dense SVG scenes (over 200 SVG nodes each) and passing technical QA, but the user rejected the visual quality. Structural density is not the same as art direction. The key failure pattern is repetitive framing/HUD and similar scale/layout across scenes; small illustrative details compete with one another; motion does not yet feel tied to the main story action; the hold/cut timing and transition frames were not inspected as comprehensively as midpoint stills. Passing `qa` is not approval of the visual result.

## Visual direction and implementation decisions

**Premium historical 2.5D editorial film:** warm map-paper / charcoal / river-teal world, oxidized brass or ember as a single scene-specific signal color, sparse atmospheric specks and theatrical light only where the story calls for it. The bundled Fraunces Variable and DM Sans Variable packages are OFL-1.1 and provide the needed Latin-ext/Vietnamese glyph ranges. Remove the repeated decorative HUD frame; vary composition by beat while preserving a quiet phone-safe caption lane.

- Use scale, overlap, shadow, and selective frame-driven movement to create three clear depth planes. Enlarge the subject and crop with intent so mobile viewers read the portal, Petri dish/chart, forge, steamer, harbor, or flare before the ornament.
- Each beat gets one main verb and a specific motion arc: anticipation → reveal/action → impact → settle/hold. Use distinct transition grammar for scene changes; do not run the same pulse/glow loop under every shot.
- Hook with the anomaly already forming at frame 0. Keep one or two informative values visible at readable size; keep “SIMULASI” explicit on the infection chart and preserve the alloy-versus-pure-iron distinction in the 1,500°C/1,538°C display.
- Keep the suspense/story in 8 scenes, exact deterministic frame timing, and a restrained loop from the last radar pulse back to the opening portal. Current recap-loop trends are only a light reference, not a requirement.
- Keep captions word-timed from actual TTS boundaries, at most three words per display, with the requested white/gold outline style; reserve the bottom band for captions and avoid platform overlays.
- QA now samples scene entrance, explicit hero action, one-second hold, caption-safe frame, and exit/end for all scenes; adjacent portal-cut samples and a phone-scale silent motion proxy are also available before the final MP4.

## Implementation status (revision snapshot: 2026-12-18; TTS recheck: 2026-12-20)

- Reauthored all eight SVG scenes around distinct large-scale subjects and one key action each; removed the repeating micro-grid, generic avatar figures, and repeated HUD card. The 1509 premise remains visibly marked as a scenario/fiction, and the infection and temperature claims are labelled in-scene.
- Bundled Fraunces Variable for display headlines and DM Sans Variable for labels/captions; both are Fontsource packages licensed OFL-1.1.
- Added explicit hero-action frames to the episode, storyboard, and timeline. Structural QA now renders entry, action, hold, caption-safe, and exit frames, checks factual labels/caption bounds, and still QA also produces phone-scale key frames plus a 360×640, 6 fps motion-review proxy.
- `typecheck`, `qa`, `qa:stills`, `qa:motion`, and Remotion `build` passed. The actual scene stills and adjacent portal cut frames were inspected at phone scale. Full-rate browser playback has not been inspected.
- TTS recheck on 2026-12-20: DNS resolved both Edge endpoints; IPv4 TCP connected, but TLS was reset (`ECONNRESET` / `Client network socket disconnected before secure TLS connection was established`) before any handshake completed. IPv6 had no route. Forcing Node IPv4 order and retrying `npm run tts` did not help; a separate Python `edge-tts` 7.4.2 client also failed on default and forced-IPv4 routes with `ClientConnectorError` caused by connection reset. No proxy variables were configured. The manifest remains `not_generated`; no narration MP3 or final MP4 exists. This is an environment/service reachability failure, not proof of a certificate or voice-name problem. Use the no-key Colab notebook for a reachable environment; never invent WordBoundary timings.

## Licensing and dependency decision

The four code repositories were shallow-cloned for review, with licenses and exact commits documented in [`REPO_REFERENCES.md`](REPO_REFERENCES.md). No upstream code, illustration, or audio has been copied. Only the two OFL-1.1 Fontsource families listed in `assets_manifest.json` are added as production dependencies. Reference links to creators are for analysis only, not permission to reuse their videos, music, characters, fonts, or marks.
