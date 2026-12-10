#!/usr/bin/env python3
"""Audit ketersediaan Blender, Python 3, edge-tts, Pillow, dan FFmpeg."""
import shutil
import subprocess
import sys

def check_cmd(name: str, args: list[str]) -> bool:
    path = shutil.which(name)
    if not path:
        print(f"[FAIL] '{name}' tidak ditemukan di PATH.")
        return False
    try:
        res = subprocess.run([path, *args], capture_output=True, text=True, timeout=10)
        first_line = (res.stdout or res.stderr).strip().splitlines()[0]
        print(f"[OK]   {name}: {first_line}")
        return True
    except Exception as exc:
        print(f"[FAIL] {name} error saat verifikasi: {exc}")
        return False

def check_py_module(mod_name: str) -> bool:
    try:
        __import__(mod_name)
        print(f"[OK]   Python module '{mod_name}' tersedia.")
        return True
    except ImportError:
        print(f"[FAIL] Python module '{mod_name}' belum terpasang. Jalankan: pip install {mod_name}")
        return False

def main() -> int:
    print("=== BONGKAR LOGIKA — ENVIRONMENT CHECK ===")
    checks = [
        check_cmd("blender", ["--version"]),
        check_cmd("python3", ["--version"]),
        check_cmd("ffmpeg", ["-version"]),
        check_cmd("ffprobe", ["-version"]),
        check_py_module("edge_tts"),
        check_py_module("PIL"),
    ]
    if all(checks):
        print("\nSemua dependensi siap. Lanjutkan ke run_pipeline.py.")
        return 0
    print("\n[ACTION REQUIRED] Pasang komponen yang [FAIL] sebelum merender.")
    return 1

if __name__ == "__main__":
    sys.exit(main())
