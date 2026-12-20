# Candidate asset sources (not downloaded)

The repository currently contains only procedural geometry and procedural audio. These are candidate catalogs, not a claim that an asset has been acquired or validated:

- **PBR materials / HDRIs / models:** [Poly Haven](https://polyhaven.com/) — asset pages state CC0; check the individual asset and save provenance before use. [License](https://polyhaven.com/license)
- **PBR materials and HDRIs:** [ambientCG](https://ambientcg.com/list?date=all) — catalog describes assets as public domain/CC0; verify the per-file terms and retain source metadata.
- **Humanoid animation placeholders:** [Kenney Animated Characters](https://kenney.nl/assets?series=Animated+Characters) — low-poly, not semi-realistic; the series is represented as CC0 in the source catalog. Do not present as realistic humans.
- **Additional characters/props:** [Quaternius](https://quaternius.com/) — inspect the exact pack license; current packs may use either CC0 or Quaternius Asset License, whose terms differ for redistributing source assets.
- **Species-specific mosquito:** [Sketchfab](https://sketchfab.com/) — licenses are per model. A mosquito model surfaced in research was CC BY and described as fan art, so it was **not** downloaded or adopted. Search only with the downloadable CC0 filter, verify provenance/depicted IP and retain attribution if CC BY is selected.

No external asset file is installed by the build scripts. `assets_manifest.json` marks missing models with `[FALLBACK_PROCEDURAL]`; put approved files under `public/assets/` and update the manifest and this file with the exact creator, model URL, retrieval date and license.
