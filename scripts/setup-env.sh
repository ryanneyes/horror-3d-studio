#!/usr/bin/env bash
# -----------------------------------------------------------------------------
# scripts/setup-env.sh — siapkan lingkungan render HyperFrames "KAMAR 07"
#
# Dipakai di CI maupun di mesin tanpa GPU (headless Linux). Skrip ini:
#   1. cek Node >= 20
#   2. npm ci (dependensi: three, gsap, hyperframes, puppeteer-core)
#   3. pastikan ffmpeg + ffprobe tersedia (PATH sistem atau $HF_BIN_DIR)
#   4. pastikan Chrome headless-shell tersedia (HyperFrames browser ensure)
#   5. opsional: bangun timeline dari audio (--build)
#
# Contoh:
#   ./scripts/setup-env.sh             # cek + pasang dependensi
#   HF_BIN_DIR=/opt/hf-bin ./scripts/setup-env.sh --build
# -----------------------------------------------------------------------------
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

cyan() { printf '\033[36m%s\033[0m\n' "$*"; }
warn() { printf '\033[33m%s\033[0m\n' "$*"; }
die()  { printf '\033[31m%s\033[0m\n' "$*" >&2; exit 1; }

BUILD_TIMELINE=0
for arg in "$@"; do
  case "$arg" in
    --build) BUILD_TIMELINE=1 ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    *) die "argumen tidak dikenal: $arg" ;;
  esac
done

# 1. Node ---------------------------------------------------------------------
cyan "→ Node"
command -v node >/dev/null 2>&1 || die "node tidak ditemukan (butuh >= 20)"
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJOR" -ge 20 ] || die "Node $NODE_MAJOR terlalu tua; butuh >= 20"
node -v; npm -v

# 2. Dependensi ---------------------------------------------------------------
cyan "→ npm ci"
if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi

# 3. FFmpeg -------------------------------------------------------------------
cyan "→ FFmpeg"
HF_BIN_DIR="${HF_BIN_DIR:-}"
if [ -n "$HF_BIN_DIR" ] && [ -x "$HF_BIN_DIR/ffmpeg" ]; then
  export HYPERFRAMES_FFMPEG_PATH="$HF_BIN_DIR/ffmpeg"
  export HYPERFRAMES_FFPROBE_PATH="$HF_BIN_DIR/ffprobe"
elif command -v ffmpeg >/dev/null 2>&1 && command -v ffprobe >/dev/null 2>&1; then
  export HYPERFRAMES_FFMPEG_PATH="$(command -v ffmpeg)"
  export HYPERFRAMES_FFPROBE_PATH="$(command -v ffprobe)"
else
  warn "  ffmpeg/ffprobe tidak ditemukan. Pasang dulu (mis. 'apt-get install -y ffmpeg'"
  warn "  atau unduh build statis lalu set HF_BIN_DIR=/path/ke/bin)."
fi
[ -n "${HYPERFRAMES_FFPROBE_PATH:-}" ] && "$HYPERFRAMES_FFPROBE_PATH" -version | head -n 1

# 4. Chrome -------------------------------------------------------------------
cyan "→ Chrome headless-shell"
if [ -n "${HYPERFRAMES_BROWSER_PATH:-}" ] && [ -x "$HYPERFRAMES_BROWSER_PATH" ]; then
  echo "  memakai HYPERFRAMES_BROWSER_PATH=$HYPERFRAMES_BROWSER_PATH"
else
  npx hyperframes browser ensure || warn "  browser ensure gagal — set HYPERFRAMES_BROWSER_PATH manual"
fi

# Di mesin tanpa GPU, SwiftShader butuh flag ini agar WebGL2 tidak kehabisan memori.
if [ -z "${VK_ICD_FILENAMES:-}" ] && [ -f /opt/hf-browser/vk_swiftshader_icd.json ]; then
  export VK_ICD_FILENAMES=/opt/hf-browser/vk_swiftshader_icd.json
  export LD_LIBRARY_PATH="/opt/hf-browser/al2023/lib:/opt/hf-browser${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
fi

# 5. Timeline -----------------------------------------------------------------
if [ "$BUILD_TIMELINE" = "1" ]; then
  cyan "→ build timeline"
  node scripts/build_timeline.mjs
fi

cyan "✔ lingkungan siap"
cat <<'EOF'
Langkah berikutnya:
  python3 -m http.server 8123 --bind 127.0.0.1     # pratinjau di browser
  node scripts/capture_audit.mjs                    # 5 frame audit -> out/audit_*.png
  npx hyperframes check                             # gerbang kualitas
  npx hyperframes render --quality delivery -o out/kamar-07.mp4
EOF
