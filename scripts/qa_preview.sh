#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
command -v blender >/dev/null || { echo '[BLOCKED] Blender is not installed.' >&2; exit 1; }
command -v ffmpeg >/dev/null || { echo '[BLOCKED] FFmpeg is not installed.' >&2; exit 1; }
mkdir -p out public/renders
blender -b --factory-startup --python scripts/blender/render_episode.py -- --save-project out/episode.blend --render --resolution-scale 0.5 --frame-range 1 240 --output public/renders/blender_preview.mp4
npx remotion still src/index.ts MainVideo out/thumbnail.png --frame=0 --props='{"hasBlenderPlate":true,"blenderPlatePath":"blender_preview.mp4","includeAudio":false}' --gl=swangle
npx remotion render src/index.ts MainVideo out/preview_60fps.mp4 --frames=0-239 --scale=0.5 --codec=h264 --pixel-format=yuv420p --props='{"hasBlenderPlate":true,"blenderPlatePath":"blender_preview.mp4","includeAudio":false}' --gl=swangle
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,avg_frame_rate,pix_fmt -of json out/preview_60fps.mp4
