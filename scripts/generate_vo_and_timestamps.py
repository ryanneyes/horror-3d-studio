#!/usr/bin/env python3
"""Synthesize Indonesian scene VO and word timings; requires internet to Edge TTS and local FFmpeg."""
import asyncio
import json
import shutil
import subprocess
import sys
import wave
from pathlib import Path

import edge_tts
import yaml

ROOT = Path(__file__).resolve().parents[1]
AUDIO_DIR = ROOT / "public/assets/audio"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)
PAD_SEC = 0.02

async def synthesize_scene(scene, voice, rate, pitch, index):
    stem = f"vo_scene_{index:02d}"
    mp3 = AUDIO_DIR / f"{stem}.mp3"
    wav_path = AUDIO_DIR / f"{stem}.wav"
    boundaries = []
    try:
        communicate = edge_tts.Communicate(scene["vo_text"], voice, rate=rate, pitch=pitch, boundary="WordBoundary")
        with mp3.open("wb") as output:
            async for chunk in communicate.stream():
                if chunk.get("type") == "audio":
                    output.write(chunk["data"])
                elif chunk.get("type") == "WordBoundary":
                    text = chunk.get("text", "")
                    if isinstance(text, dict): text = text.get("text", "")
                    offset = chunk.get("offset", 0)
                    duration = chunk.get("duration", 0)
                    boundaries.append({"text": str(text).strip(), "startSec": float(offset)/10_000_000, "endSec": float(offset+duration)/10_000_000})
    except Exception as exc:
        raise RuntimeError(f"Edge TTS failed for {scene['id']}: {exc}. No silent/empty VO will be substituted.") from exc
    if not mp3.exists() or mp3.stat().st_size == 0:
        raise RuntimeError(f"Edge TTS returned no audio for {scene['id']}.")
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(mp3), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(wav_path)]
    subprocess.run(cmd, check=True)
    with wave.open(str(wav_path), "rb") as wav:
        duration = wav.getnframes() / wav.getframerate()
        if wav.getframerate() != 48000 or wav.getnchannels() != 1:
            raise RuntimeError(f"Invalid converted WAV format for {scene['id']}.")
    if not boundaries:
        # Explicit estimated fallback: proportional to word-character count and punctuation pauses.
        words = scene["vo_text"].split()
        weights = [max(1, len(w.strip(",.;:!?")) + (1.8 if w.endswith((",", ";", ":")) else 3.0 if w.endswith((".", "!", "?")) else 0)) for w in words]
        total = sum(weights) or 1
        cursor = 0.0
        for word, weight in zip(words, weights):
            end = cursor + duration * weight / total
            boundaries.append({"text": word, "startSec": cursor, "endSec": end})
            cursor = end
        source = "proportional-estimate"
    else:
        source = "edge-tts-word-boundary"
    return {"durationSec": duration, "padSec": PAD_SEC, "words": boundaries, "timingSource": source, "wav": wav_path}

async def main():
    if not shutil.which("ffmpeg"):
        raise RuntimeError("ffmpeg is required to convert Edge TTS audio to 48 kHz WAV.")
    timeline = yaml.safe_load((ROOT / "timeline.yaml").read_text(encoding="utf-8"))
    profile = timeline["project"]["voice_profile"]
    voice = profile["voice_id"]
    rate = profile["rate"]
    pitch = profile["pitch"]
    report = {"episodeId": timeline["project"]["id"], "sampleRateHz": 48000, "scenes": {}}
    wave_paths = []
    for i, scene in enumerate(timeline["scenes"]):
        info = await synthesize_scene(scene, voice, rate, pitch, i)
        wave_paths.append((info.pop("wav"), info["padSec"]))
        report["scenes"][scene["id"]] = info
        print(f"Generated {scene['id']}: {info['durationSec']:.3f}s VO, {len(info['words'])} word timings ({info['timingSource']}).")
    # Concatenate mono PCM and short deterministic silences, no lossy generation delay in the master WAV.
    combined = AUDIO_DIR / "vo_full.wav"
    with wave.open(str(combined), "wb") as out:
        out.setnchannels(1); out.setsampwidth(2); out.setframerate(48000)
        for wav_path, pad in wave_paths:
            with wave.open(str(wav_path), "rb") as source:
                if source.getframerate() != 48000 or source.getnchannels() != 1 or source.getsampwidth() != 2:
                    raise RuntimeError(f"Unexpected PCM format in {wav_path}")
                out.writeframes(source.readframes(source.getnframes()))
            out.writeframes(b"\0\0" * round(pad * 48000))
    (AUDIO_DIR / "word_boundaries.json").write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    subprocess.run(["node", "scripts/sync_audio_timeline.mjs"], cwd=ROOT, check=True)
    print(f"VO master written: {combined.relative_to(ROOT)}")

if __name__ == "__main__":
    try: asyncio.run(main())
    except Exception as error:
        print(f"[VO_GENERATION_BLOCKED] {error}", file=sys.stderr)
        raise SystemExit(1)
