#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
command -v blender >/dev/null || { echo '[BLOCKED] blender executable is required.' >&2; exit 1; }
command -v ffmpeg >/dev/null || { echo '[BLOCKED] ffmpeg executable is required.' >&2; exit 1; }
command -v ffprobe >/dev/null || { echo '[BLOCKED] ffprobe executable is required.' >&2; exit 1; }
[[ -s public/assets/audio/vo_full.wav ]] || { echo '[BLOCKED] Generate public/assets/audio/vo_full.wav first.' >&2; exit 1; }
mkdir -p out/qa_frames out public/renders
blender_args=(--save-project out/episode.blend --render --output public/renders/blender_base.mp4 --engine "${BLENDER_ENGINE:-AUTO}" --cycles-device "${BLENDER_CYCLES_DEVICE:-AUTO}")
if [[ -n "${BLENDER_SAMPLES:-}" ]]; then
  blender_args+=(--samples "$BLENDER_SAMPLES")
fi
blender -b --factory-startup --python scripts/blender/render_episode.py -- "${blender_args[@]}"
npx remotion still src/index.ts MainVideo out/thumbnail.png --frame=0 --props='{"hasBlenderPlate":true,"includeAudio":false}' --gl=swangle
frames=(108 432 852 1221 1638 2124 2583 3024 3432 3846 4254 204)
for i in "${!frames[@]}"; do
  frame="${frames[$i]}"
  printf -v name 'frame_%02d.png' "$i"
  npx remotion still src/index.ts MainVideo "out/qa_frames/$name" --frame="$frame" --props='{"hasBlenderPlate":true,"includeAudio":false}' --gl=swangle
done
python3 scripts/build_contact_sheet.py out/qa_frames out/qa_contact_sheet.png
npx remotion render src/index.ts MainVideo out/preview_60fps.mp4 --frames=0-240 --scale=0.5 --codec=h264 --pixel-format=yuv420p --props='{"hasBlenderPlate":true,"includeAudio":false}' --gl=swangle
npx remotion render src/index.ts MainVideo out/ui_composite.mp4 --codec=h264 --pixel-format=yuv420p --props='{"hasBlenderPlate":true,"includeAudio":true}' --gl=swangle
ffmpeg -y -i out/ui_composite.mp4 -map 0:v:0 -map 0:a:0 -c:v libx264 -crf 18 -r 60 -fps_mode cfr -pix_fmt yuv420p -c:a aac -ar 48000 -movflags +faststart out/video_final.mp4
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,avg_frame_rate,pix_fmt -of json out/video_final.mp4 > out/ffprobe_video.json
ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,sample_rate -of json out/video_final.mp4 > out/ffprobe_audio.json
python3 scripts/verify_final_render.py out/video_final.mp4
