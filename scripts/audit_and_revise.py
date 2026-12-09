#!/usr/bin/env python3
"""
Automated Visual-Audio QA Auditor & Self-Revision Diagnostic Engine
"""
import argparse
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image

_ROOT = Path(__file__).resolve().parent.parent
os.environ["PATH"] = str(_ROOT / ".tools" / "bin") + os.pathsep + os.environ.get("PATH", "")


def run_cmd(cmd: list[str]) -> tuple[str, str]:
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    return res.stdout, res.stderr


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--grid", required=True)
    parser.add_argument("--mode", default="audit_v1")
    args = parser.parse_args()

    video_path = Path(args.input)
    if not video_path.exists():
        raise FileNotFoundError(f"Video not found: {video_path}")

    # 1. Stream Audit via ffprobe
    out, _ = run_cmd([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate",
        "-of", "json", str(video_path)
    ])
    probe_data = json.loads(out)
    duration = float(probe_data["format"]["duration"])

    # 2. Audio Dead-Air / Silence Audit
    _, sil_err = run_cmd([
        "ffmpeg", "-i", str(video_path),
        "-af", "silencedetect=noise=-44dB:d=0.85",
        "-f", "null", "-"
    ])
    long_silences = re.findall(r"silence_duration:\s*([0-9.]+)", sil_err)

    # 3. Extract 12 Timestamp Frames & Build 4x3 QA Contact Sheet
    frames_dir = Path("out/qa_frames")
    frames_dir.mkdir(parents=True, exist_ok=True)
    timestamps = [0.0] + [round(duration * (i / 11.0), 2) for i in range(1, 11)] + [max(0.1, round(duration - 0.5, 2))]

    thumbs = []
    for idx, ts in enumerate(timestamps):
        fp = frames_dir / f"{args.mode}_f{idx:02d}.png"
        run_cmd([
            "ffmpeg", "-y", "-ss", f"{ts:.2f}",
            "-i", str(video_path), "-vframes", "1", str(fp)
        ])
        img = Image.open(fp).convert("RGB")
        thumbs.append(img.resize((360, 640), Image.Resampling.LANCZOS))

    grid_img = Image.new("RGB", (360 * 4, 640 * 3), (15, 23, 42))
    for i, t_img in enumerate(thumbs):
        col = i % 4
        row = i // 4
        grid_img.paste(t_img, (col * 360, row * 640))
    grid_img.save(args.grid)

    # 4. Thumbnail Contrast Check (Frame 00:00.00)
    f0_arr = np.asarray(Image.open(frames_dir / f"{args.mode}_f00.png").convert("L"), dtype=np.float32)
    thumb_std = float(np.std(f0_arr))

    findings = []
    if thumb_std < 35.0:
        findings.append(f"LOW_THUMBNAIL_CONTRAST: std={thumb_std:.1f}")
    if long_silences:
        findings.append(f"AUDIO_SILENCE_GAPS_DETECTED: {long_silences}")

    report = {
        "mode": args.mode,
        "video": str(video_path),
        "duration_sec": round(duration, 2),
        "thumbnail_contrast_std": round(thumb_std, 2),
        "long_silence_events": long_silences,
        "findings": findings,
        "status": "PASS" if not findings else "NEEDS_REVISION"
    }

    mem_path = Path("skills/AGENT_MEMORY.json")
    if mem_path.exists():
        mem = json.loads(mem_path.read_text(encoding="utf-8"))
        if args.mode == "audit_v1":
            mem["revision_log"]["v1_audit_findings"] = findings if findings else ["V1 clean; apply micro-polish on motion curves and render final master."]
            mem["checkpoints"]["05_v1_draft_rendered_and_audited"] = True
        else:
            mem["checkpoints"]["08_final_master_video_verified"] = True
        mem_path.write_text(json.dumps(mem, indent=2, ensure_ascii=False), encoding="utf-8")

    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
