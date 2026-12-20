#!/usr/bin/env python3
"""Render one resumable frame interval from an already-built Blender .blend scene.

Run: blender -b out/episode.blend --python scripts/blender/render_chunk.py -- \
  --start 1 --end 300 --output out/chunks/0001-0300.mp4 --device GPU --samples 16
"""
import argparse
import sys
from pathlib import Path

import bpy


def cli_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--start", type=int, required=True)
    p.add_argument("--end", type=int, required=True)
    p.add_argument("--output", required=True)
    p.add_argument("--device", choices=["GPU", "CPU"], default="GPU")
    p.add_argument("--samples", type=int, default=16)
    p.add_argument("--resolution-percentage", type=int, default=100)
    p.add_argument("--motion-blur", action=argparse.BooleanOptionalAction, default=True)
    return p.parse_args(argv)


def configure_cycles(device):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = max(1, args.samples)
    scene.cycles.use_denoising = True
    scene.cycles.device = "CPU"
    if device == "CPU":
        return
    prefs = bpy.context.preferences.addons.get("cycles")
    if prefs is None:
        raise RuntimeError("Cycles add-on preferences unavailable in this Blender build")
    prefs = prefs.preferences
    errors = []
    for backend in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            devices = list(prefs.devices)
            for item in devices:
                item.use = item.type != "CPU"
            if any(item.type != "CPU" for item in devices):
                scene.cycles.device = "GPU"
                print(f"[GPU] backend={backend}; devices={[d.name for d in devices if d.type != 'CPU']}")
                return
        except (TypeError, RuntimeError) as exc:
            errors.append(f"{backend}: {exc}")
    raise RuntimeError("GPU requested, but Cycles found no usable device. " + "; ".join(errors))


args = cli_args()
if args.start < 1 or args.end < args.start:
    raise ValueError(f"Invalid inclusive frame interval: {args.start}-{args.end}")
scene = bpy.context.scene
configure_cycles(args.device)
scene.render.resolution_x = 1080
scene.render.resolution_y = 1920
scene.render.resolution_percentage = max(10, min(100, args.resolution_percentage))
scene.render.fps = 60
scene.render.fps_base = 1.0
scene.frame_start = args.start
scene.frame_end = args.end
scene.frame_step = 1
scene.render.use_motion_blur = bool(args.motion_blur)
scene.render.motion_blur_shutter = 0.5
scene.render.image_settings.file_format = "FFMPEG"
scene.render.ffmpeg.format = "MPEG4"
scene.render.ffmpeg.codec = "H264"
scene.render.ffmpeg.constant_rate_factor = "MEDIUM"
scene.render.ffmpeg.ffmpeg_preset = "GOOD"
scene.render.filepath = str(Path(args.output).resolve())
scene.frame_set(args.start)
print(f"[CHUNK] {args.start}-{args.end} inclusive ({args.end-args.start+1} frames), {scene.render.resolution_x}x{scene.render.resolution_y}@60, {scene.cycles.samples} samples, device={scene.cycles.device}")
bpy.ops.render.render(animation=True)
print(f"[CHUNK_DONE] {scene.render.filepath}")
