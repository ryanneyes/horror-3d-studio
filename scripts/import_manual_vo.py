#!/usr/bin/env python3
"""Import a user-provided full narration MP3 without external APIs.

The single recording is converted to 48 kHz mono PCM. Since it is not word-aligned,
voice and subtitle timing is estimated proportionally to the Indonesian script text.
Provide an MP3 containing the complete episode narration in shot order.
"""
import json
import shutil
import subprocess
import sys
import wave
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
AUDIO_DIR = ROOT / "public/assets/audio"
TIMELINE = ROOT / "timeline.yaml"
OUT_WAV = AUDIO_DIR / "vo_full.wav"


def main():
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python scripts/import_manual_vo.py /path/to/vo_full.mp3")
    source = Path(sys.argv[1]).expanduser().resolve()
    if not source.is_file() or source.stat().st_size < 10_000:
        raise SystemExit(f"Manual VO MP3 is missing or too small: {source}")
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise SystemExit("ffmpeg is required to convert the uploaded manual MP3.")
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    subprocess.run([
        ffmpeg, "-y", "-v", "error", "-i", str(source), "-vn", "-ar", "48000",
        "-ac", "1", "-c:a", "pcm_s16le", str(OUT_WAV),
    ], check=True)
    with wave.open(str(OUT_WAV), "rb") as f:
        if (f.getframerate(), f.getnchannels(), f.getsampwidth()) != (48000, 1, 2):
            raise SystemExit("Converted VO did not meet 48 kHz, mono, signed 16-bit PCM requirements.")
        total_sec = f.getnframes() / f.getframerate()
    if total_sec < 5:
        raise SystemExit(f"Manual VO is only {total_sec:.2f}s; expected the complete episode narration.")

    timeline = yaml.safe_load(TIMELINE.read_text(encoding="utf-8"))
    scenes = timeline.get("scenes", [])
    if not scenes:
        raise SystemExit("timeline.yaml contains no scenes.")
    scene_weights = [max(1, len(scene.get("vo_text", "").strip())) for scene in scenes]
    weight_total = sum(scene_weights)
    cursor = 0.0
    report = {"episodeId": timeline["project"]["id"], "sampleRateHz": 48000,
              "source": str(source.name), "totalDurationSec": round(total_sec, 6), "scenes": {}}
    for scene, weight in zip(scenes, scene_weights):
        duration = total_sec * weight / weight_total
        words = scene.get("vo_text", "").split()
        word_weights = [max(1, len(word.strip(",.;:!?…—"))) for word in words]
        word_total = sum(word_weights) or 1
        local = 0.0
        aligned = []
        for word, w in zip(words, word_weights):
            end = local + duration * w / word_total
            aligned.append({"text": word, "startSec": round(local, 6), "endSec": round(end, 6)})
            local = end
        report["scenes"][scene["id"]] = {
            "durationSec": round(duration, 6), "padSec": 0.0,
            "words": aligned, "timingSource": "manual-full-mp3-proportional-estimate",
            "wav": "vo_full.wav",
        }
        cursor += duration
    (AUDIO_DIR / "word_boundaries.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    subprocess.run(["node", "scripts/sync_audio_timeline.mjs"], cwd=ROOT, check=True)
    print(f"[MANUAL_VO_IMPORTED] {OUT_WAV.relative_to(ROOT)} · {total_sec:.2f}s · 48kHz mono PCM")
    print("[TIMING_ESTIMATE] Proportional script-text timing only; review subtitle sync before release.")


if __name__ == "__main__":
    main()
