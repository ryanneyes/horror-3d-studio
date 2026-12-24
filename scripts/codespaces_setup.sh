#!/usr/bin/env bash
# Pasang semua kebutuhan render. Aman dijalankan ulang.
# Chromium tidak dipasang: renderer memakai @napi-rs/canvas (Skia) langsung, tanpa browser.
set -euo pipefail
cd "$(dirname "$0")/.."
sudo apt-get update -qq
sudo apt-get install -y -qq ffmpeg python3-venv python3-pip fonts-dejavu-core >/dev/null
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -q --upgrade pip
.venv/bin/pip install -q edge-tts numpy scipy
npm ci --no-audit --no-fund
mkdir -p renders/tmp audio/cache audio/mix data
echo "Siap: $(ffmpeg -version | head -1) | node $(node -v) | $(nproc) core"
