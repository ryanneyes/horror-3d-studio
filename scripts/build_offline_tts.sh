#!/usr/bin/env bash
# Builds espeak-ng 1.52 (Indonesian-capable offline TTS) from the GitHub source tarball.
# Needed because the sandbox has no outbound access to Microsoft's TTS endpoint (edge-tts).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p tools
cd tools
if [ ! -d espeak-ng-1.52.0 ]; then
  curl -sL "https://codeload.github.com/espeak-ng/espeak-ng/tar.gz/refs/tags/1.52.0" -o espeak-ng-1.52.0.tar.gz
  tar xzf espeak-ng-1.52.0.tar.gz
fi
cd espeak-ng-1.52.0
cmake -B build -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_POLICY_VERSION_MINIMUM=3.5 \
  -DCMAKE_INSTALL_PREFIX="$OLDPWD/espeak-prefix" \
  -DBUILD_SHARED_LIBS=OFF >/dev/null
cmake --build build -j"$(nproc)"
cmake --install build >/dev/null
../espeak-prefix/bin/espeak-ng --version
../espeak-prefix/bin/espeak-ng --voices=id | head -3
echo "TTS-BUILD-OK"
