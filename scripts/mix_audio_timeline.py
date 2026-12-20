#!/usr/bin/env python3
"""Create one resumable-friendly 48 kHz stereo WAV mix from the episode timeline.

Voiceover stays continuous; procedural ambience loops at low level; SFX cues are
placed from timeline.yaml offsets. No external API or service is used here.
"""
import json
import shutil
import subprocess
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / "public/assets/audio"
TIMELINE = ROOT / "timeline.yaml"
OUTPUT = ROOT / "out/audio_master.wav"
SFX = {
    "sfx_buzz": ("sfx_mosquito_buzz.wav", 0.20),
    "sfx_whip": ("sfx_whip_whoosh.wav", 0.25),
    "sfx_slap": ("sfx_hand_slap_miss.wav", 0.32),
    "sfx_blip": ("sfx_pill_blip.wav", 0.16),
}


def main():
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise SystemExit("[BLOCKED_AUDIO_MIX] ffmpeg is not installed.")
    vo = AUDIO / "vo_full.wav"
    ambience = AUDIO / "amb_bedroom_night.wav"
    if not vo.is_file():
        raise SystemExit("[BLOCKED_AUDIO_MIX] vo_full.wav is missing. Generate Edge TTS VO or import a manual MP3 first.")
    if not ambience.is_file():
        raise SystemExit("[BLOCKED_AUDIO_MIX] procedural ambience WAV is missing; run scripts/synthesize_sfx.py.")
    data = yaml.safe_load(TIMELINE.read_text(encoding="utf-8"))
    scenes = data.get("scenes", [])
    duration = float(data.get("project", {}).get("total_duration_sec") or sum(float(s["duration_sec"]) for s in scenes))
    if duration <= 0:
        raise SystemExit("[BLOCKED_AUDIO_MIX] timeline duration is invalid.")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)

    cmd = [ffmpeg, "-y", "-v", "error", "-i", str(vo), "-stream_loop", "-1", "-i", str(ambience)]
    entries = [("voice", 0, 1.0), ("ambience", 1, 0.075)]
    input_index = 2
    cue_report = []
    for scene in scenes:
        start = float(scene.get("start_sec", 0.0))
        for cue in scene.get("sfx_cues", []):
            asset = cue.get("asset")
            if asset not in SFX:
                continue
            filename, gain = SFX[asset]
            path = AUDIO / filename
            if not path.is_file():
                raise SystemExit(f"[BLOCKED_AUDIO_MIX] Required SFX asset missing: {path}")
            cmd += ["-i", str(path)]
            at = max(0.0, start + float(cue.get("at_offset_sec", 0.0)))
            entries.append((f"sfx{len(cue_report)}", input_index, gain))
            cue_report.append({"scene": scene["id"], "asset": asset, "startSec": round(at, 4), "gain": gain})
            input_index += 1

    filters = [
        f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=1,apad,atrim=duration={duration:.6f},asetpts=PTS-STARTPTS[voice]",
        f"[1:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=0.075,atrim=duration={duration:.6f},asetpts=PTS-STARTPTS[amb]",
    ]
    mix_labels = ["[voice]", "[amb]"]
    cue_index = 0
    for name, input_id, gain in entries[2:]:
        cue = cue_report[cue_index]
        delay_ms = round(cue["startSec"] * 1000)
        label = f"{name}mix"
        filters.append(
            f"[{input_id}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={gain},"
            f"adelay=delays={delay_ms}:all=1,apad,atrim=duration={duration:.6f},asetpts=PTS-STARTPTS[{label}]"
        )
        mix_labels.append(f"[{label}]")
        cue_index += 1
    filters.append(
        "".join(mix_labels)
        + f"amix=inputs={len(mix_labels)}:duration=longest:dropout_transition=0:normalize=0,"
        + f"loudnorm=I=-18:TP=-1.5:LRA=11,atrim=duration={duration:.6f},asetpts=PTS-STARTPTS[aout]"
    )
    cmd += ["-filter_complex", ";".join(filters), "-map", "[aout]", "-t", f"{duration:.6f}",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(OUTPUT)]
    subprocess.run(cmd, check=True)
    report = {"output": str(OUTPUT.relative_to(ROOT)), "durationSec": duration,
              "sampleRateHz": 48000, "channels": 2, "voice": "vo_full.wav",
              "ambienceGain": 0.075, "sfxCues": cue_report}
    (ROOT / "out/audio_mix_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[AUDIO_MIX_OK] {OUTPUT.relative_to(ROOT)} · {duration:.3f}s · 48kHz stereo · {len(cue_report)} timed SFX cues")


if __name__ == "__main__":
    main()
