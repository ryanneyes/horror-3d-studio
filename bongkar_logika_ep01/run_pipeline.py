#!/usr/bin/env python3
"""Eksekusi pipeline lengkap: Check -> Audio -> Test Render -> Audit Anti-Bug -> Full Render -> HUD Final."""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent

def run_step(title: str, cmd: list[str]) -> None:
    print(f"\n>>> [{title}] {' '.join(cmd)}")
    subprocess.run(cmd, cwd=ROOT, check=True)

def main() -> None:
    run_step("1/6 CEK DEPENDENSI", [sys.executable, "check_env.py"])
    run_step("2/6 AUDIO-FIRST & TIMELINE", [sys.executable, "pipeline/01_audio_mastering.py"])
    run_step("3/6 TEST RENDER STILL FRAME (6 SCENE)", [
        "blender", "-b", "--python-exit-code", "1", "-P", "blender_scripts/render_scenes.py", "--", "--mode", "test",
    ])
    run_step("4/6 AUDIT ANTI-BUG VISUAL & GEOMETRI", [sys.executable, "pipeline/02_audit_visuals.py"])
    run_step("5/6 FULL 3D RENDER (EEVEE HEADLESS)", [
        "blender", "-b", "--python-exit-code", "1", "-P", "blender_scripts/render_scenes.py", "--", "--mode", "full",
    ])
    run_step("6/6 COMPOSITING 2D HUD & SUBTITLE", [sys.executable, "pipeline/03_hud_compositor.py"])
    print("\n=== PRODUKSI EPISODE 1 SELESAI: out/final_episode_01.mp4 ===")

if __name__ == "__main__":
    main()
