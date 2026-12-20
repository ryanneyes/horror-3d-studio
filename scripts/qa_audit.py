#!/usr/bin/env python3
"""Dependency-light JSON/YAML timeline integrity gate for the vertical episode."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_json(name: str):
    with (ROOT / name).open(encoding="utf-8") as handle:
        return json.load(handle)


def parse_scene_rows(text: str):
    rows = []
    current = None
    for line in text.splitlines():
        match = re.match(r"^  - id: (S\d{2})$", line)
        if match:
            if current:
                rows.append(current)
            current = {"id": match.group(1)}
            continue
        if current is None:
            continue
        for key in ("startFrame", "endFrame", "heroFrame"):
            match = re.match(rf"^    {key}: (\d+)$", line)
            if match:
                current[key] = int(match.group(1))
        match = re.match(r"^    durationSec: ([\d.]+)$", line)
        if match:
            current["durationSec"] = float(match.group(1))
    if current:
        rows.append(current)
    return rows


def main() -> int:
    tokens = load_json("design_tokens.json")
    assets = load_json("assets_manifest.json")
    storyboard = load_json("storyboard.json")
    timeline_text = (ROOT / "timeline.yaml").read_text(encoding="utf-8")
    timeline = parse_scene_rows(timeline_text)
    fps = tokens["project"]["canvas"]["fps"]
    width = tokens["project"]["canvas"]["width"]
    height = tokens["project"]["canvas"]["height"]
    total = int(re.search(r"^  totalFrames: (\d+)$", timeline_text, re.M).group(1))
    shots = storyboard["shots"]
    errors = []

    if (width, height, fps) != (1080, 1920, 30):
        errors.append("design_tokens.json must describe 1080×1920 at 30 fps")
    if total < 65 * fps or total > 80 * fps:
        errors.append(f"timeline duration {total / fps:.2f}s falls outside 65–80s")
    if not (8 <= len(timeline) <= 9):
        errors.append(f"expected 8–9 scenes, found {len(timeline)}")
    if len(timeline) != len(shots):
        errors.append("timeline and storyboard scene counts differ")
    if assets.get("generatedAssets", {}).get("voiceover", {}).get("voice") != "id-ID-ArdiNeural":
        errors.append("asset manifest must target id-ID-ArdiNeural")

    cursor = 0
    for index, row in enumerate(timeline):
        shot = shots[index] if index < len(shots) else {}
        start = row.get("startFrame")
        end = row.get("endFrame")
        if start != cursor:
            errors.append(f"{row['id']} begins at {start}, expected contiguous frame {cursor}")
        if end is None or start is None or end <= start:
            errors.append(f"{row['id']} has invalid frame boundaries")
        elif abs((row.get("durationSec", 0) * fps) - (end - start)) > 0.01:
            errors.append(f"{row['id']} durationSec disagrees with frame count")
        if shot.get("sceneId") != row["id"]:
            errors.append(f"{row['id']} does not match its storyboard shot")
        if len(shot.get("title", "").split()) > 4:
            errors.append(f"{row['id']} title exceeds four words")
        duration = end - start if end is not None and start is not None else None
        if shot.get("durationInFrames") != duration:
            errors.append(f"{row['id']} storyboard duration does not match timeline")
        hero_frame = row.get("heroFrame")
        if hero_frame is None or hero_frame < 0 or duration is None or hero_frame >= duration:
            errors.append(f"{row['id']} has no valid hero action frame")
        if shot.get("heroFrame") != hero_frame:
            errors.append(f"{row['id']} storyboard hero action frame does not match timeline")
        if not {"background", "midground", "foreground"}.issubset(set(shot.get("layers", []))):
            errors.append(f"{row['id']} is missing layered-art metadata")
        cursor = end or cursor

    if cursor != total:
        errors.append(f"scene frame total {cursor} != episode total {total}")
    if "fiksi" not in storyboard.get("fictionDisclaimer", "").lower():
        errors.append("storyboard needs an explicit alternate-history fiction disclaimer")

    if errors:
        print("STRUCTURAL QA FAILED:")
        for error in errors:
            print(f"- {error}")
        return 1
    print(f"STRUCTURAL QA PASSED: {len(timeline)} scenes, {total} frames, 1080×1920 at {fps} fps.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
