#!/usr/bin/env python3
"""
make_contact_sheet.py — Gate 5: gabungkan frame QA ke out/qa_contact_sheet.png (grid 4x3)
dengan label keterbacaan subtitle / watermark / ring / pill.
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
QA_DIR = ROOT / "out" / "qa"
OUT = ROOT / "out" / "qa_contact_sheet.png"
COLS, ROWS = 4, 3
THUMB_W = 270  # 9:16 -> 270x480
THUMB_H = 480
LABEL_H = 26


def main() -> int:
    files = sorted(QA_DIR.glob("*.png"))
    if not files:
        print("[contact] tidak ada frame di out/qa/ — jalankan scripts/render_qa.mjs dulu")
        return 1
    files = files[: COLS * ROWS]
    canvas = Image.new("RGB", (COLS * THUMB_W, ROWS * (THUMB_H + LABEL_H)), (16, 16, 20))
    draw = ImageDraw.Draw(canvas)
    for i, f in enumerate(files):
        col, row = i % COLS, i // COLS
        img = Image.open(f).convert("RGB").resize((THUMB_W, THUMB_H))
        x, y = col * THUMB_W, row * (THUMB_H + LABEL_H)
        canvas.paste(img, (x, y))
        draw.text((x + 6, y + THUMB_H + 5), f.stem[:40], fill=(235, 235, 240))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(OUT)
    print(f"[contact] {len(files)} frame -> {OUT} ({canvas.size[0]}x{canvas.size[1]})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
