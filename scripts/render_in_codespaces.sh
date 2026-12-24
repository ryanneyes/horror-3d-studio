#!/usr/bin/env bash
# Audio -> frame -> 8 chapter -> renders/final_birokratia_1080p.mp4. Jalankan ulang kapan saja: potongan yang sudah jadi dilewati.
#   VOICE=edge (seluruh suara Ardi/Gadis; tanpa ini hanya baris yang belum direkam)
#   ONLY=1,2 (chapter tertentu)  WORKERS=3  DRAFT=1 (izinkan baris tanpa rekaman)  UPLOAD=release|rclone:<remote:folder>
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d node_modules ] && command -v ffmpeg >/dev/null || bash scripts/codespaces_setup.sh
PY=python3; if [ -x .venv/bin/python ]; then PY=.venv/bin/python; fi
if [ -z "${SKIP_AUDIO:-}" ]; then
  if [ "${VOICE:-}" = edge ]; then $PY audio/tts_edge.py --all; $PY audio/build.py
  else
    $PY audio/split_takes.py
    if [ -n "${DRAFT:-}" ]; then $PY audio/build.py --draft; else $PY audio/tts_edge.py; $PY audio/build.py; fi
  fi
fi
node engine/run.mjs
F=renders/final_birokratia_1080p.mp4
if [ -n "${UPLOAD:-}" ] && [ -f "$F" ]; then
  case "$UPLOAD" in
    release) TAG=render-$(date +%Y%m%d-%H%M); gh release create "$TAG" --draft --title "Konoha Simulator EP1" --notes "Render 1080p30"; gh release upload "$TAG" "$F" --clobber; echo "Draft release: $TAG";;
    rclone:*) command -v rclone >/dev/null || sudo apt-get install -y -qq rclone; rclone copy -P "$F" "${UPLOAD#rclone:}";;
  esac
fi
