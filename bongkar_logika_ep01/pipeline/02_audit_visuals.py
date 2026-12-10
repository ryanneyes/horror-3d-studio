#!/usr/bin/env python3
"""Audit otomatis hasil test render: verifikasi geometri + cek piksel gambar (tidak hitam/kosong/terpotong)."""
import json
import sys
from pathlib import Path

# Bootstrap: izinkan 'import config' saat skrip dieksekusi langsung dari pipeline/
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from PIL import Image, ImageStat
from config import BUILD_DIR, HEIGHT, TEST_DIR, WIDTH

def main() -> int:
    geo_path = BUILD_DIR / "audit_geometry.json"
    if not geo_path.exists():
        print("[FAIL] File audit_geometry.json tidak ditemukan. Jalankan test render terlebih dahulu.")
        return 1

    reports = json.loads(geo_path.read_text(encoding="utf-8"))
    all_passed = True

    print("\n=== AUDIT ANTI-BUG & SELF-CHECK VISUAL ===")
    for item in reports:
        sid = item["scene_id"]
        png_path = TEST_DIR / f"{sid}_test.png"
        if not png_path.exists():
            print(f"[FAIL] {sid}: PNG uji coba tidak ditemukan.")
            all_passed = False
            continue

        img = Image.open(png_path).convert("RGB")
        size_ok = img.size == (WIDTH, HEIGHT)
        mean_luma = sum(ImageStat.Stat(img).mean) / 3.0
        exposure_ok = 12.0 < mean_luma < 245.0

        scene_ok = item["passed"] and size_ok and exposure_ok
        status = "PASS" if scene_ok else "FAIL"
        print(
            f"[{status}] {sid} | Kaki Z={item['feet_min_z']} ({item['feet_grounded_ok']}) "
            f"| CamClear={item['camera_clear_of_walls']} | SafeZone={item['target_in_safe_zone']} {item['target_ndc']} "
            f"| Room6={item['room_enclosed_ok']} | Luma={mean_luma:.1f}"
        )
        if not scene_ok:
            all_passed = False

    if not all_passed:
        print("\n[BLOCKED] Ditemukan anomali visual. Perbaiki koordinat kamera/objek di render_scenes.py sebelum render penuh!")
        return 1
    print("\n[AUDIT PASSED] Seluruh 6 adegan lolos pengecekan. Aman melanjutkan ke Full Render.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
