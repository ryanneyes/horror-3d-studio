# Manual GitHub Codespaces render

The GitHub integration in this session cannot enumerate or create Codespaces. If you choose to use one manually, open `ryanneyes/horror-3d-studio` on GitHub, select branch `arena/7c6bb2fe-horror-3d-studio`, then choose **Code → Codespaces → Create codespace on branch**. Once its terminal opens, run this single setup-and-render command from the repository root:

```bash
sudo apt-get update && sudo apt-get install -y blender ffmpeg python3-venv libxrender1 libxfixes3 libxi6 libxkbcommon0 libsm6 libice6 libgl1 libegl1 && python3 -m venv .venv && . .venv/bin/activate && python -m pip install --upgrade pip && pip install -r requirements.txt && npm ci && python scripts/synthesize_sfx.py && python scripts/generate_vo_and_timestamps.py && npm run storyboard:build && BLENDER_ENGINE=CYCLES BLENDER_CYCLES_DEVICE=CPU BLENDER_SAMPLES=8 bash scripts/render_final.sh
```

This uses free/no-key dependencies, but availability of Blender in the Codespaces apt repositories and free Codespaces compute is not guaranteed. It will stop if the Edge TTS voice cannot be generated or if required render tools/assets are missing. The final output, if the entire command succeeds, is `out/video_final.mp4`; verify the QA reports before treating it as approved. The Colab GPU route is documented in [`render_colab.ipynb`](render_colab.ipynb).
