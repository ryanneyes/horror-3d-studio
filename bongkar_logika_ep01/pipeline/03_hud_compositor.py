#!/usr/bin/env python3
"""Compositor 2D HUD & Kinetic Subtitle (Pillow -> FFmpeg RGBA Pipe -> out/final_episode_01.mp4)."""
import json
import subprocess
import sys
from pathlib import Path

# Bootstrap: izinkan 'import config' saat skrip dieksekusi langsung dari pipeline/
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from PIL import Image, ImageDraw, ImageFont
from config import BUILD_DIR, CHANNEL_HANDLE, COLORS, FPS, HEIGHT, OUT_DIR, WIDTH

def load_font(size: int) -> ImageFont.FreeTypeFont:
    for fp in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
    ):
        if Path(fp).exists():
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()

def chunk_words(words: list[dict], max_words: int = 4) -> list[list[dict]]:
    return [words[i:i + max_words] for i in range(0, len(words), max_words)]

def draw_top_pill(draw: ImageDraw.ImageDraw, text: str, font) -> None:
    """Top Pill Badge tepat di Y = 220px: kapsul #0F172A (90%) + border #38BDF8."""
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    pad_x, pad_y = 44, 22
    x0 = (WIDTH - tw) // 2 - pad_x
    x1 = (WIDTH + tw) // 2 + pad_x
    y0 = 220 - (th // 2) - pad_y
    y1 = 220 + (th // 2) + pad_y
    draw.rounded_rectangle((x0, y0, x1, y1), radius=38, fill=COLORS["badge_bg"], outline=COLORS["brand_blue"], width=4)
    draw.text(((WIDTH - tw) // 2, 220 - th // 2 - 4), text, font=font, fill=COLORS["sub_active"])

def draw_gauge(draw: ImageDraw.ImageDraw, gauge: dict, progress: float, font_sm) -> None:
    """Progress/Meter Gauge animasi untuk adegan kritis (standby wattage / suhu)."""
    bar_w, bar_h = 560, 26
    x0 = (WIDTH - bar_w) // 2
    y0 = 335
    draw.rounded_rectangle((x0 - 24, y0 - 44, x0 + bar_w + 24, y0 + bar_h + 20), radius=20, fill=COLORS["badge_bg"], outline=(51, 65, 85, 220), width=2)
    draw.text((x0, y0 - 34), f"{gauge['label']}: {gauge['value_text']}", font=font_sm, fill=COLORS["sub_active"])
    draw.rounded_rectangle((x0, y0, x0 + bar_w, y0 + bar_h), radius=13, fill=(30, 41, 59, 255))
    fill_ratio = max(0.0, min(1.0, gauge["ratio"] * min(1.0, progress * 1.6)))
    if fill_ratio > 0.01:
        fill_col = COLORS["danger_red"] if gauge["danger"] else COLORS["brand_blue"]
        draw.rounded_rectangle((x0, y0, x0 + int(bar_w * fill_ratio), y0 + bar_h), radius=13, fill=fill_col)

def draw_callouts(draw: ImageDraw.ImageDraw, callouts: list[dict], font_xs) -> None:
    """Callout Pointer: garis putih tipis + lingkaran putih kecil menunjuk komponen mesin."""
    for c in callouts:
        tx, ty = c["target"]
        bx, by = c["box"]
        mid_x = (tx + bx) // 2
        draw.line([(tx, ty), (mid_x, by + 22), (bx, by + 22)], fill=(255, 255, 255, 235), width=3)
        draw.ellipse((tx - 9, ty - 9, tx + 9, ty + 9), fill=(255, 255, 255, 255), outline=COLORS["brand_blue"], width=3)
        tb = draw.textbbox((0, 0), c["label"], font=font_xs)
        lw, lh = tb[2] - tb[0], tb[3] - tb[1]
        draw.rounded_rectangle((bx - 12, by, bx + lw + 18, by + lh + 18), radius=10, fill=COLORS["badge_bg"], outline=(255, 255, 255, 200), width=2)
        draw.text((bx + 3, by + 7), c["label"], font=font_xs, fill=COLORS["sub_active"])

def draw_dynamic_subtitle(draw: ImageDraw.ImageDraw, chunks: list[list[dict]], local_t: float, font_sub) -> None:
    """Subtitle Dinamis Y = 1420px: maks 4 kata, kata aktif putih tebal (#FFFFFF), berikutnya abu-abu (#CBD5E1).

    Font otomatis mengecil bila lebar baris melebihi margin aman (anti terpotong di tepi layar).
    """
    active_chunk = None
    for ch in chunks:
        if ch and (ch[0]["start"] - 0.05) <= local_t <= (ch[-1]["end"] + 0.15):
            active_chunk = ch
            break
    if not active_chunk:
        return

    space_w = 18
    max_w = WIDTH - 140  # margin aman kiri-kanan 70px

    def measure(font):
        widths = [draw.textbbox((0, 0), w["word"].upper(), font=font)[2] for w in active_chunk]
        total = sum(widths) + space_w * (len(widths) - 1)
        return widths, total

    font_fit = font_sub
    widths, total_w = measure(font_fit)
    if total_w > max_w and hasattr(font_sub, "font_variant"):
        scale = max_w / total_w
        font_fit = font_sub.font_variant(size=max(30, int(font_sub.size * scale)))
        widths, total_w = measure(font_fit)

    cur_x = (WIDTH - total_w) // 2
    y = 1420

    for idx, w in enumerate(active_chunk):
        token = w["word"].upper()
        is_spoken = local_t >= (w["start"] - 0.02)
        color = COLORS["sub_active"] if is_spoken else COLORS["sub_next"]
        # Shadow / outline hitam bersih agar terbaca tajam di atas 3D
        draw.text((cur_x + 3, y + 4), token, font=font_fit, fill=(0, 0, 0, 210))
        draw.text((cur_x, y), token, font=font_fit, fill=color, stroke_width=5, stroke_fill=(0, 0, 0, 255))
        cur_x += widths[idx] + space_w

def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    timeline = json.loads((BUILD_DIR / "timeline.json").read_text(encoding="utf-8"))
    frames_pattern = str(BUILD_DIR / "frames_3d" / "frame_%04d.png")
    master_audio = timeline["master_audio"]
    final_mp4 = OUT_DIR / "final_episode_01.mp4"

    font_pill = load_font(44)
    font_sub = load_font(56)
    font_sm = load_font(28)
    font_xs = load_font(24)

    # Bangun lookup frame -> scene
    scene_lookup = {}
    for sc in timeline["scenes"]:
        sc["chunks"] = chunk_words(sc["words"], max_words=4)
        for f in range(sc["start_frame"], sc["end_frame"] + 1):
            scene_lookup[f] = sc

    # Pipe overlay RGBA 2D langsung ke FFmpeg untuk compositing zero-temp-files
    cmd = [
        "ffmpeg", "-y",
        "-framerate", str(FPS), "-start_number", "1", "-i", frames_pattern,
        "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS), "-i", "-",
        "-i", master_audio,
        "-filter_complex", "[0:v][1:v]overlay=0:0:shortest=1[vout]",
        "-map", "[vout]", "-map", "2:a",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-movflags", "+faststart",
        str(final_mp4),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None

    for f in range(1, timeline["total_frames"] + 1):
        sc = scene_lookup[f]
        local_t = (f - sc["start_frame"]) / FPS
        progress = local_t / max(sc["duration"], 0.01)

        overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)

        draw_top_pill(draw, sc["badge"], font_pill)
        if sc["gauge"]:
            draw_gauge(draw, sc["gauge"], progress, font_sm)
        if sc["callouts"] and progress > 0.15:
            draw_callouts(draw, sc["callouts"], font_xs)
        draw_dynamic_subtitle(draw, sc["chunks"], local_t, font_sub)

        # Watermark identitas channel halus di sudut bawah
        draw.text((48, 1825), CHANNEL_HANDLE, font=font_xs, fill=(255, 255, 255, 165), stroke_width=2, stroke_fill=(0, 0, 0, 180))

        proc.stdin.write(overlay.tobytes())

    proc.stdin.close()
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"FFmpeg compositing gagal dengan exit code {ret}")
    print(f"[FINAL VIDEO READY] {final_mp4} (1080x1920, 30fps, H.264, AAC 48kHz)")

if __name__ == "__main__":
    main()
