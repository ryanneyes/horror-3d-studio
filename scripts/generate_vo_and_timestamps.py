#!/usr/bin/env python3
"""generate_vo_and_timestamps.py — audio-first VO pipeline (SKILL.md §5).

For every scene in timeline.yaml:
  1. Synthesize narration with edge-tts (free neural TTS, no API key),
  2. Capture REAL WordBoundary events from the same synthesis stream,
  3. Write public/audio/vo/<scene_id>.mp3 + public/audio/vo/timings.json.

`npm run sync` then regenerates words.generated.ts as EXACT (replacing the
ESTIMATED placeholders) and re-locks caption timing to the measured audio.

Requires network access to the Edge TTS endpoints and `pip install -r requirements.txt`.

Usage:
  python3 scripts/generate_vo_and_timestamps.py
  python3 scripts/generate_vo_and_timestamps.py --scenes S01_hook_giant_turtle,S02_hero_intro_riko
  python3 scripts/generate_vo_and_timestamps.py --character riko   # apply character voice profile
"""
from __future__ import annotations

import argparse
import asyncio
import json
import sys
from pathlib import Path

try:
    import edge_tts
except ImportError:  # pragma: no cover
    print("edge-tts not installed — run: pip install -r requirements.txt", file=sys.stderr)
    raise SystemExit(2)

try:
    import yaml
except ImportError:  # pragma: no cover
    print("PyYAML not installed — run: pip install -r requirements.txt", file=sys.stderr)
    raise SystemExit(2)


async def synth_scene(
    scene: dict,
    voice: str,
    rate: str,
    pitch: str,
    out_mp3: Path,
) -> dict:
    """Synthesize one scene, collecting audio bytes + WordBoundary events."""
    text = scene["voText"]
    communicate = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)

    audio = bytearray()
    words: list[dict] = []
    last_end_ms = 0.0

    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio.extend(chunk["data"])
        elif chunk["type"] == "WordBoundary":
            # offsets/durations are in 100ns ticks
            start_ms = chunk["offset"] / 10_000
            end_ms = (chunk["offset"] + chunk["duration"]) / 10_000
            word = str(chunk["text"]).strip()
            if not word:
                continue
            words.append({"w": word, "startMs": round(start_ms), "endMs": round(end_ms)})
            last_end_ms = max(last_end_ms, end_ms)

    if not audio:
        raise RuntimeError(f"no audio returned for scene {scene['id']} (network?)")
    if not words:
        raise RuntimeError(f"no WordBoundary events for scene {scene['id']}")

    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    out_mp3.write_bytes(bytes(audio))

    duration_sec = last_end_ms / 1000.0 + 0.35
    return {"durationSec": round(duration_sec, 3), "words": words}


async def run(args: argparse.Namespace) -> int:
    root = Path(args.root).resolve()
    timeline = yaml.safe_load((root / "timeline.yaml").read_text(encoding="utf-8"))

    profile = timeline["episode"]["voiceProfile"]
    voice = args.voice or profile["narratorVoice"]
    rate = profile.get("defaultRate", "+0%")
    pitch = profile.get("defaultPitch", "+0Hz")

    if args.character:
        char = profile.get("characterVoices", {}).get(args.character)
        if not char or char.get("type") == "sfx_only":
            print(f"no usable character voice profile for '{args.character}'", file=sys.stderr)
            return 2
        voice = char.get("voice", voice)
        rate = char.get("rate", rate)
        pitch = char.get("pitch", pitch)

    wanted = set(s.strip() for s in args.scenes.split(",")) if args.scenes else None
    scenes = [s for s in timeline["scenes"] if wanted is None or s["id"] in wanted]
    if not scenes:
        print("no matching scenes", file=sys.stderr)
        return 2

    out_dir = root / "public" / "audio" / "vo"
    timings_path = out_dir / "timings.json"
    timings: dict = {}
    if timings_path.exists() and args.merge:
        timings = json.loads(timings_path.read_text(encoding="utf-8"))

    print(f"voice={voice} rate={rate} pitch={pitch}  scenes={len(scenes)}")
    failures = 0
    for scene in scenes:
        out_mp3 = out_dir / f"{scene['id']}.mp3"
        try:
            result = await synth_scene(scene, voice, rate, pitch, out_mp3)
        except Exception as exc:  # network / quota / parse errors
            print(f"  ✗ {scene['id']}: {exc}", file=sys.stderr)
            failures += 1
            continue
        timings[scene["id"]] = result
        print(
            f"  ✓ {scene['id']}: {len(result['words'])} words, "
            f"{result['durationSec']}s → {out_mp3.relative_to(root)}"
        )

    if not timings:
        print("nothing synthesized", file=sys.stderr)
        return 1

    timings_path.write_text(json.dumps(timings, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"wrote {timings_path.relative_to(root)} ({len(timings)} scenes)")

    if failures:
        print(f"{failures} scene(s) failed — existing timings kept for the rest", file=sys.stderr)
        return 1

    print("\nNext: npm run sync   # regenerate words.generated.ts from EXACT timings")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--root", default=".", help="project root (default: .)")
    parser.add_argument("--voice", default=None, help="override edge-tts voice")
    parser.add_argument("--character", default=None, help="apply characterVoices profile (riko|mayor)")
    parser.add_argument("--scenes", default=None, help="comma-separated scene ids (default: all)")
    parser.add_argument("--merge", action="store_true", help="merge into existing timings.json")
    args = parser.parse_args()
    return asyncio.run(run(args))


if __name__ == "__main__":
    raise SystemExit(main())
