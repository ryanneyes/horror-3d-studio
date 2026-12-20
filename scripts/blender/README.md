# Blender render pipeline

`render_episode.py` builds a single Blender project with per-shot collections, 60 fps keyframes, vertical camera moves and procedural stand-in geometry. These objects are schematic placeholders, not external PBR scans or rigged characters. The script does not download assets.

```sh
blender -b --factory-startup --python scripts/blender/render_episode.py -- \
  --save-project out/episode.blend
# After inspecting the project and confirming the output disk budget:
blender -b --factory-startup --python scripts/blender/render_episode.py -- \
  --save-project out/episode.blend --render --resolution-scale 0.5 \
  --frame-range 1 240 --output public/renders/blender_base.mp4
```

The generated scene is intended for look-development and pipeline integration first. Hand-to-chest clearance QA is a proxy point check only; it does not validate a skinned rig or prevent every possible mesh collision. Upgrade to verified rigged models and an IK/collision test before presenting the slap as production animation.
