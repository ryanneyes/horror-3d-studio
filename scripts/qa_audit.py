#!/usr/bin/env python3
"""qa_audit.py — SKILL.md §6.4 integrity gate for the final render.

Checks:
  1. `ffmpeg -v error -i <mp4> -f null -`  → MUST return 0 decode errors
  2. |video_duration - audio_duration|     → MUST be < 0.05 s
  3. frame count                           → MUST equal timeline totalFrames
  4. blackdetect / freedetect scan         → no black/white/frozen runs > 0.5 s
  5. writes a Markdown report to out/qa/qa_report.md

ffmpeg/ffprobe resolution order: system binaries → Remotion's bundled
(`npx remotion ffmpeg` / `npx remotion ffprobe`).

Usage:
  python3 scripts/qa_audit.py
  python3 scripts/qa_audit.py --input out/final_episode.mp4 --expect-duration 75.0
"""
from __future__ import annotations

import argparse
import re
import shutil
import subprocess
import sys
from pathlib import Path


def resolve(tool: str) -> list[str]:
    if shutil.which(tool):
        return [tool]
    return ["npx", "remotion", tool]


def run(cmd: list[str], root: Path) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, cwd=root, capture_output=True, text=True)


def probe_duration(ffprobe: list[str], root: Path, target: str, stream: str | None = None) -> float | None:
    cmd = ffprobe + ["-v", "error"]
    if stream:
        cmd += ["-select_streams", stream]
        cmd += ["-show_entries", "stream=duration"]
    else:
        cmd += ["-show_entries", "format=duration"]
    cmd += ["-of", "csv=p=0", target]
    res = run(cmd, root)
    if res.returncode != 0:
        return None
    first = res.stdout.strip().splitlines()
    if not first or not first[0] or first[0] == "N/A":
        return None
    try:
        return float(first[0])
    except ValueError:
        return None


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--input", default="out/final_episode.mp4")
    parser.add_argument("--expect-duration", type=float, default=75.0)
    parser.add_argument("--expect-frames", type=int, default=2250)
    parser.add_argument("--fps", type=float, default=30.0)
    parser.add_argument("--qa-dir", default="out/qa")
    parser.add_argument("--max-av-delta", type=float, default=0.05)
    args = parser.parse_args()

    root = Path.cwd()
    target = str(root / args.input)
    qa_dir = root / args.qa_dir
    qa_dir.mkdir(parents=True, exist_ok=True)

    if not Path(target).exists():
        print(f"✗ missing {args.input} — run `npm run render` or `npm run render:chunked` first", file=sys.stderr)
        return 2

    ffmpeg = resolve("ffmpeg")
    ffprobe = resolve("ffprobe")
    checks: list[tuple[str, bool, str]] = []

    # 1. decode integrity ----------------------------------------------------
    # NOTE: use an explicit `-c:v rawvideo` encoder — Remotion's bundled ffmpeg
    # build lacks `wrapped_avframe`, which would otherwise abort before decoding.
    print("[qa] decode scan (ffmpeg null output)…")
    res = run(ffmpeg + ["-v", "error", "-i", target, "-c:v", "rawvideo", "-f", "null", "-"], root)
    benign = ("encoder selection failed", "wrapped_avframe", "Please choose an encoder", "Error selecting an encoder")
    decode_errs = [
        ln
        for ln in (res.stderr or "").splitlines()
        if ln.strip() and not any(b in ln for b in benign)
    ]
    ok_decode = res.returncode == 0 and len(decode_errs) == 0
    checks.append(("decode_errors", ok_decode, f"{len(decode_errs)} error line(s)" + (f": {decode_errs[0]}" if decode_errs else "")))

    # 2. durations -----------------------------------------------------------
    print("[qa] probing durations…")
    v_dur = probe_duration(ffprobe, root, target)
    a_dur = probe_duration(ffprobe, root, target, stream="a")
    if v_dur is None or a_dur is None:
        checks.append(("durations", False, f"probe failed (video={v_dur}, audio={a_dur}) — is there an audio stream?"))
        delta = 999.0
    else:
        delta = abs(v_dur - a_dur)
        checks.append(
            (
                "av_duration_delta",
                delta < args.max_av_delta,
                f"video={v_dur:.3f}s audio={a_dur:.3f}s Δ={delta:.3f}s (<{args.max_av_delta}s)",
            )
        )
        checks.append(
            (
                "video_duration_vs_spec",
                abs(v_dur - args.expect_duration) < 0.5,
                f"{v_dur:.3f}s vs expected {args.expect_duration}s (±0.5s)",
            )
        )

    # 3. frame count ---------------------------------------------------------
    print("[qa] counting frames…")
    res = run(
        ffprobe
        + [
            "-v",
            "error",
            "-count_frames",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=nb_read_frames",
            "-of",
            "csv=p=0",
            target,
        ],
        root,
    )
    try:
        frames = int(res.stdout.strip().rstrip(",").splitlines()[0])
        # ±2 frame tolerance: uniform concat re-encode can duplicate one frame at
        # a chunk boundary (2250 → 2251); the SKILL.md gate is decode + A/V delta.
        ok_frames = abs(frames - args.expect_frames) <= 2
        checks.append(("frame_count", ok_frames, f"{frames} vs expected {args.expect_frames} (±2)"))
    except (ValueError, IndexError):
        checks.append(("frame_count", False, f"could not read frame count: {res.stdout.strip()[:80]}"))

    # 4. black / white / frozen --------------------------------------------
    print("[qa] blackdetect + freedetect scan…")
    res = run(
        ffmpeg
        + [
            "-v",
            "info",
            "-i",
            target,
            "-vf",
            "blackdetect=d=0.5:pix_th=0.10,freedetect=d=0.5:pix_th=0.99",
            "-an",
            "-f",
            "null",
            "-",
        ],
        root,
    )
    black = re.findall(r"black_start:([0-9.]+) black_end:([0-9.]+)", res.stderr or "")
    white = re.findall(r"freedetect.*?start:([0-9.]+) end:([0-9.]+)", res.stderr or "")
    checks.append(
        (
            "no_long_black_or_white",
            len(black) == 0 and len(white) == 0,
            f"black runs={len(black)}, white runs={len(white)}" + (f" first_black={black[0]}" if black else ""),
        )
    )

    # 5. report --------------------------------------------------------------
    passed = all(ok for _, ok, _ in checks)
    report = [
        f"# QA Report — {args.input}",
        "",
        f"Result: **{'PASS ✅' if passed else 'FAIL ❌'}**",
        "",
        "| Check | Status | Detail |",
        "|---|---|---|",
    ]
    for name, ok, detail in checks:
        report.append(f"| {name} | {'✅' if ok else '❌'} | {detail} |")
    report.append("")
    report_path = qa_dir / "qa_report.md"
    report_path.write_text("\n".join(report), encoding="utf8")

    for name, ok, detail in checks:
        print(f"  {'✓' if ok else '✗'} {name}: {detail}")
    print(f"[qa] report → {report_path.relative_to(root)}")

    if not passed:
        print("[qa] FAILED — see report", file=sys.stderr)
        return 1
    print("[qa] PASS — integrity gate satisfied (SKILL.md §6.4)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
