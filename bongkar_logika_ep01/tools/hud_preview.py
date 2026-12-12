#!/usr/bin/env python3
"""Pratinjau HUD "audio-first": komposisikan HUD 2D asli ke latar adegan SEBELUM render 3D.

Berguna untuk merevisi timing subtitle, badge, gauge, dan callout tanpa menunggu render
Blender. Latar bisa berupa:
  - mock_bg/  : still konseptual per adegan (mode sandbox / pra-produksi), atau
  - frames_3d/: frame render Blender asli (hasil render_scenes.py --mode full).

Pemakaian:
  python3 tools/hud_preview.py --mode stills
  python3 tools/hud_preview.py --mode video --bg-dir build/frames_3d --bg-pattern frame_%04d.png
"""
import argparse
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from config import BUILD_DIR, CHANNEL_HANDLE, COLORS, FPS, HEIGHT, OUT_DIR, WIDTH

def load_compositor():
    spec = importlib.util.spec_from_file_location("hud_comp", ROOT_DIR / "pipeline" / "03_hud_compositor.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

def load_bg(path: Path) -> Image.Image:
    """Resize cover ke 1080x1920 (RGBA siap alpha_composite)."""
    img = Image.open(path).convert("RGBA")
    return ImageOps.fit(img, (WIDTH, HEIGHT), method=Image.LANCZOS)

def draw_overlay(comp, sc: dict, local_t: float) -> Image.Image:
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    progress = local_t / max(sc["duration"], 0.01)

    comp.draw_top_pill(draw, sc["badge"], FONTS["pill"])
    if sc["gauge"]:
        comp.draw_gauge(draw, sc["gauge"], progress, FONTS["sm"])
    if sc["callouts"] and progress > 0.15:
        comp.draw_callouts(draw, sc["callouts"], FONTS["xs"])
    comp.draw_dynamic_subtitle(draw, sc["chunks"], local_t, FONTS["sub"])
    draw.text((48, 1825), CHANNEL_HANDLE, font=FONTS["xs"], fill=(255, 255, 255, 165), stroke_width=2, stroke_fill=(0, 0, 0, 180))
    # Penanda jujur: latar simulasi, bukan render 3D final
    lbl = "PRATINJAU - LATAR SIMULASI"
    tb = draw.textbbox((0, 0), lbl, font=FONTS["xs"])
    lw = tb[2] - tb[0]
    draw.rounded_rectangle((WIDTH - lw - 78, 60, WIDTH - 42, 104), radius=12, fill=(180, 40, 40, 190))
    draw.text((WIDTH - lw - 60, 70), lbl, font=FONTS["xs"], fill=(255, 255, 255, 235))
    return overlay

def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["stills", "video", "both"], default="both")
    ap.add_argument("--bg-dir", default=str(OUT_DIR / "mock_bg"))
    ap.add_argument("--bg-pattern", default="{id}.png", help="pola nama latar; {id} = scene_01..scene_06")
    ap.add_argument("--out-dir", default=str(OUT_DIR / "hud_preview"))
    args = ap.parse_args()

    comp = load_compositor()
    global FONTS
    FONTS = {
        "pill": comp.load_font(44),
        "sub": comp.load_font(56),
        "sm": comp.load_font(28),
        "xs": comp.load_font(24),
    }

    timeline = json.loads((BUILD_DIR / "timeline.json").read_text(encoding="utf-8"))
    scenes = timeline["scenes"]
    for sc in scenes:
        sc["chunks"] = comp.chunk_words(sc["words"], max_words=4)

    bg_dir = Path(args.bg_dir)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    per_frame = "%" in args.bg_pattern  # mis. frame_%04d.png -> latar = frame render asli
    bg_cache: dict = {}

    def bg_for(sc_id: str, frame_no: int) -> Image.Image:
        if per_frame:
            return load_bg(bg_dir / (args.bg_pattern % frame_no))  # tanpa cache: anti boros RAM
        if sc_id not in bg_cache:
            bg_cache[sc_id] = load_bg(bg_dir / args.bg_pattern.format(id=sc_id))
        return bg_cache[sc_id]

    if args.mode in ("stills", "both"):
        for sc in scenes:
            local_t = sc["duration"] * 0.5
            mid_f = (sc["start_frame"] + sc["end_frame"]) // 2
            frame = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
            frame.alpha_composite(bg_for(sc["id"], mid_f))
            frame.alpha_composite(draw_overlay(comp, sc, local_t))
            out = out_dir / f"{sc['id']}_hud_preview.png"
            frame.convert("RGB").save(out)
            print(f"[STILL OK] {out}")

    if args.mode in ("video", "both"):
        out_mp4 = OUT_DIR / "episode_01_preview.mp4"
        master_audio = timeline["master_audio"]
        cmd = [
            "ffmpeg", "-y",
            "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS), "-i", "-",
            "-i", master_audio,
            "-map", "0:v", "-map", "1:a",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-movflags", "+faststart",
            str(out_mp4),
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        assert proc.stdin is not None

        scene_of_frame = {}
        for sc in scenes:
            for f in range(sc["start_frame"], sc["end_frame"] + 1):
                scene_of_frame[f] = sc

        for f in range(1, timeline["total_frames"] + 1):
            sc = scene_of_frame[f]
            local_t = (f - sc["start_frame"]) / FPS
            frame = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
            frame.alpha_composite(bg_for(sc["id"], f))
            frame.alpha_composite(draw_overlay(comp, sc, local_t))
            proc.stdin.write(frame.tobytes())
            if f % 300 == 0:
                print(f"[VIDEO] {f}/{timeline['total_frames']} frame...")

        proc.stdin.close()
        ret = proc.wait()
        if ret != 0:
            raise RuntimeError(f"FFmpeg gagal (exit {ret})")
        print(f"[VIDEO OK] {out_mp4} ({timeline['total_duration']:.1f}s, {timeline['total_frames']} frame @ {FPS}fps)")
    return 0

FONTS = {}
if __name__ == "__main__":
    sys.exit(main())
