#!/usr/bin/env python3
"""Pipeline Audio-First: edge-tts + SFX prosedural + BGM (-24dB) + FFmpeg mastering."""
import asyncio
import json
import math
import os
import random
import struct
import subprocess
import sys
import wave
from pathlib import Path

# Bootstrap: izinkan 'import config' saat skrip dieksekusi langsung dari pipeline/
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import edge_tts
from config import BUILD_DIR, FPS, SCENES, VOICE_ID

AUDIO_DIR = BUILD_DIR / "audio"
RAW_DIR = AUDIO_DIR / "raw"
SFX_DIR = AUDIO_DIR / "sfx"
SCENE_AUDIO_DIR = AUDIO_DIR / "scenes"

# Mode offline: dipakai otomatis bila layanan edge-tts tidak terjangkau.
OFFLINE_MODE = False

def ffprobe_duration(path: Path) -> float:
    cmd = [
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path),
    ]
    out = subprocess.check_output(cmd, text=True).strip()
    return float(out)

async def synth_line(text: str, rate: str, pitch: str, out_mp3: Path) -> list[dict]:
    """Generate MP3 via edge-tts dan tangkap WordBoundary untuk kinetic subtitle."""
    comm = edge_tts.Communicate(text=text, voice=VOICE_ID, rate=rate, pitch=pitch)
    word_events: list[dict] = []
    with open(out_mp3, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                word_events.append({
                    "word": chunk["text"],
                    "start": chunk["offset"] / 10_000_000.0,
                    "duration": chunk["duration"] / 10_000_000.0,
                })
    # Fallback jika server tidak mengirim WordBoundary
    if not word_events:
        dur = ffprobe_duration(out_mp3)
        words = text.split()
        step = dur / max(len(words), 1)
        for idx, w in enumerate(words):
            word_events.append({"word": w, "start": idx * step, "duration": step})
    return word_events

def estimate_speech_duration(text: str) -> float:
    """Estimasi durasi ucapan Indonesia (±150 kpm + jeda tanda baca)."""
    words = len(text.split())
    pauses = 0.22 * text.count(",") + 0.42 * sum(text.count(c) for c in ".!?")
    return max(1.2, words * 0.34 + pauses)

def synth_line_offline(text: str, out_mp3: Path, sr: int = 24000) -> list[dict]:
    """Fallback offline: placeholder 'gumaman' AM-tone per kata dengan timing estimasi presisi.

    Dipakai HANYA bila edge-tts tidak terjangkau (tanpa internet / endpoint diblokir),
    agar pipeline tetap bisa menghasilkan timeline & mixing yang utuh. Untuk suara
    id-ID-ArdiNeural asli, jalankan ulang di mesin dengan akses internet.
    """
    words = text.split()
    events: list[dict] = []
    samples: list[float] = []
    burst_s, gap_s = 0.27, 0.07
    for w in words:
        start = len(samples) / sr
        n_burst = int(burst_s * sr)
        for i in range(n_burst):
            t = i / sr
            env = math.sin(math.pi * min(1.0, t / burst_s)) ** 1.3
            am = 0.55 + 0.45 * math.sin(2 * math.pi * 4.3 * t)
            samples.append(0.16 * env * am * (math.sin(2 * math.pi * 210 * t) + 0.55 * math.sin(2 * math.pi * 316 * t)))
        samples.extend([0.0] * int(gap_s * sr))
        events.append({"word": w, "start": round(start, 4), "duration": round(burst_s, 4)})
    samples.extend([0.0] * int(0.25 * sr))  # ekor napas

    tmp = out_mp3.with_suffix(".tmp.wav")
    write_wav(tmp, samples, sr)
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(tmp), "-codec:a", "libmp3lame", "-b:a", "128k", str(out_mp3)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
    except Exception:
        # Encoder mp3 tidak ada -> simpan PCM utuh pada path tsb (ffmpeg/ffprobe tetap membaca)
        out_mp3.write_bytes(tmp.read_bytes())
    tmp.unlink(missing_ok=True)
    return events

def normalize_line_wav(src: Path, dst: Path) -> None:
    """Samakan semua baris ke PCM 48kHz mono sebelum concat (anti mismatch format)."""
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(src), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(dst)],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

def write_wav(path: Path, samples: list[float], sr: int = 48000) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        data = bytearray()
        for s in samples:
            clamped = max(-1.0, min(1.0, s))
            data.extend(struct.pack("<h", int(clamped * 32767)))
        wf.writeframes(bytes(data))

def generate_procedural_sfx(kind: str, duration: float, out_wav: Path, sr: int = 48000) -> None:
    """Bangun SFX mekanik/listrik/klik murni secara prosedural."""
    n = int(duration * sr)
    samples = [0.0] * n
    rng = random.Random(42)

    if kind == "plug_hum":
        for i in range(n):
            t = i / sr
            hum = 0.08 * math.sin(2 * math.pi * 50 * t) + 0.04 * math.sin(2 * math.pi * 100 * t)
            samples[i] = hum
    elif kind == "click_soft":
        for i in range(min(int(0.06 * sr), n)):
            t = i / sr
            env = math.exp(-t * 90)
            samples[i] = 0.55 * env * math.sin(2 * math.pi * 1200 * t)
    elif kind == "mech_slice":
        for i in range(min(int(0.8 * sr), n)):
            t = i / sr
            env = math.sin(math.pi * t / 0.8)
            freq = 180 + 420 * (t / 0.8)
            samples[i] = 0.22 * env * (math.sin(2 * math.pi * freq * t) + 0.3 * rng.uniform(-1, 1))
    elif kind == "electric_loop":
        for i in range(n):
            t = i / sr
            buzz = 0.09 * math.sin(2 * math.pi * 50 * t) + 0.05 * math.sin(2 * math.pi * 150 * t)
            pulse = 0.5 + 0.5 * math.sin(2 * math.pi * 3.0 * t)
            samples[i] = buzz * pulse
    elif kind == "spark_heat":
        for i in range(n):
            t = i / sr
            sizzle = 0.06 * rng.uniform(-1, 1) * (0.4 + 0.6 * (t / max(duration, 0.1)))
            crackle = 0.45 * rng.uniform(-1, 1) if (i % 14000 < 240) else 0.0
            samples[i] = sizzle + crackle
    elif kind == "switch_click":
        # Bunyi "KLEK!" tegas di detik ke-1.2
        offset = int(min(1.2, duration * 0.3) * sr)
        for k in range(int(0.045 * sr)):
            idx = offset + k
            if idx < n:
                t = k / sr
                env = math.exp(-t * 130)
                samples[idx] = 0.8 * env * (math.sin(2 * math.pi * 2200 * t) + 0.4 * rng.uniform(-1, 1))
    write_wav(out_wav, samples, sr)

def generate_ambient_bgm(duration: float, out_wav: Path, sr: int = 48000) -> None:
    """BGM ambient edukasi lembut berbasis akor pad sinusoidal (akan di-mix di -24dB)."""
    n = int(duration * sr)
    freqs = [130.81, 196.00, 246.94, 293.66]  # Cmaj9 pad hangat
    samples = []
    for i in range(n):
        t = i / sr
        fade = min(1.0, t / 2.0) * min(1.0, (duration - t) / 2.5)
        lfo = 0.8 + 0.2 * math.sin(2 * math.pi * 0.15 * t)
        val = sum(math.sin(2 * math.pi * f * t) for f in freqs) / len(freqs)
        samples.append(0.25 * fade * lfo * val)
    write_wav(out_wav, samples, sr)

def master_voice_ffmpeg(concat_list: Path, out_wav: Path) -> None:
    """Gabung kalimat per scene + mastering suara broadcast (48kHz)."""
    af = (
        "highpass=f=85,"
        "equalizer=f=280:t=q:w=1.2:g=-2.5,"
        "equalizer=f=3200:t=q:w=1.0:g=3.0,"
        "acompressor=threshold=-18dB:ratio=3.5:attack=8:release=120:makeup=3,"
        "loudnorm=I=-16:TP=-1.5:LRA=9"
    )
    subprocess.run([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list),
        "-af", af, "-ar", "48000", "-ac", "1", str(out_wav),
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

async def probe_tts() -> bool:
    """Uji koneksi singkat ke layanan edge-tts (fast-fail, tanpa menyimpan audio)."""
    try:
        comm = edge_tts.Communicate(text="tes", voice=VOICE_ID)
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                return True
        return False
    except Exception as exc:
        print(f"[WARN] Probe edge-tts gagal: {type(exc).__name__}: {exc}")
        return False

async def build_all_audio() -> None:
    for d in (RAW_DIR, SFX_DIR, SCENE_AUDIO_DIR):
        d.mkdir(parents=True, exist_ok=True)

    # Deteksi cepat: edge-tts asli atau mode offline (placeholder ber-timing estimasi)
    global OFFLINE_MODE
    if os.environ.get("BONGKAR_FORCE_OFFLINE") == "1":
        OFFLINE_MODE = True
    else:
        try:
            OFFLINE_MODE = not await asyncio.wait_for(probe_tts(), timeout=20)
        except (asyncio.TimeoutError, Exception):
            OFFLINE_MODE = True
    if OFFLINE_MODE:
        print("[WARN] edge-tts tidak terjangkau -> mode OFFLINE: suara placeholder ber-timing estimasi.")
        print("[WARN] Jalankan ulang di mesin ber-internet untuk suara id-ID-ArdiNeural asli.")

    timeline = {"fps": FPS, "total_frames": 0, "total_duration": 0.0, "scenes": [],
                "voice_backend": "offline_placeholder" if OFFLINE_MODE else "edge-tts"}
    global_t = 0.0
    global_frame = 1
    scene_mix_paths: list[Path] = []

    for scene in SCENES:
        sid = scene["id"]
        concat_entries = []
        scene_words = []
        local_offset = 0.0

        for idx, line in enumerate(scene["lines"]):
            raw_mp3 = RAW_DIR / f"{sid}_line_{idx:02d}.mp3"
            if OFFLINE_MODE:
                words = synth_line_offline(line["text"], raw_mp3)
            else:
                try:
                    words = await synth_line(line["text"], line["rate"], line["pitch"], raw_mp3)
                except Exception as exc:
                    print(f"[WARN] synth_line gagal ({type(exc).__name__}); fallback placeholder utk baris ini.")
                    words = synth_line_offline(line["text"], raw_mp3)
            dur = ffprobe_duration(raw_mp3)
            for w in words:
                scene_words.append({
                    "word": w["word"],
                    "start": round(local_offset + w["start"], 4),
                    "end": round(local_offset + w["start"] + max(w["duration"], 0.08), 4),
                })
            # Normalisasi ke WAV 48kHz mono -> concat dijamin seragam format
            norm_wav = RAW_DIR / f"{sid}_line_{idx:02d}.wav"
            normalize_line_wav(raw_mp3, norm_wav)
            concat_entries.append(f"file '{norm_wav.resolve()}'\n")
            local_offset += dur

        # Jeda napas 0.35 detik antar adegan
        pad_wav = RAW_DIR / f"{sid}_pad.wav"
        subprocess.run([
            "ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono",
            "-t", "0.35", str(pad_wav),
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        concat_entries.append(f"file '{pad_wav.resolve()}'\n")

        concat_txt = RAW_DIR / f"{sid}_concat.txt"
        concat_txt.write_text("".join(concat_entries), encoding="utf-8")

        voice_wav = SCENE_AUDIO_DIR / f"{sid}_voice.wav"
        master_voice_ffmpeg(concat_txt, voice_wav)
        scene_dur = ffprobe_duration(voice_wav)
        scene_frames = math.ceil(scene_dur * FPS)

        sfx_wav = SFX_DIR / f"{sid}_sfx.wav"
        generate_procedural_sfx(scene["sfx"], scene_dur, sfx_wav)

        # Mix Voice (0dB) + SFX (-14dB) per scene
        mixed_scene_wav = SCENE_AUDIO_DIR / f"{sid}_mix.wav"
        subprocess.run([
            "ffmpeg", "-y", "-i", str(voice_wav), "-i", str(sfx_wav),
            "-filter_complex", "[1:a]volume=-14dB[sfx];[0:a][sfx]amix=inputs=2:duration=first:normalize=0[out]",
            "-map", "[out]", "-ar", "48000", "-ac", "2", str(mixed_scene_wav),
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        scene_mix_paths.append(mixed_scene_wav)

        timeline["scenes"].append({
            "id": sid,
            "name": scene["name"],
            "pose": scene["pose"],
            "badge": scene["badge"],
            "gauge": scene["gauge"],
            "callouts": scene["callouts"],
            "duration": round(scene_dur, 4),
            "frames": scene_frames,
            "start_time": round(global_t, 4),
            "end_time": round(global_t + scene_dur, 4),
            "start_frame": global_frame,
            "end_frame": global_frame + scene_frames - 1,
            "words": scene_words,
        })
        global_t += scene_dur
        global_frame += scene_frames

    # Gabung semua scene audio + BGM ambient (-24dB) -> master_audio.wav
    all_concat = AUDIO_DIR / "all_scenes.txt"
    all_concat.write_text("".join(f"file '{p.resolve()}'\n" for p in scene_mix_paths), encoding="utf-8")
    narration_full = AUDIO_DIR / "narration_sfx_full.wav"
    subprocess.run([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(all_concat),
        "-c:a", "pcm_s16le", "-ar", "48000", str(narration_full),
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    total_dur = ffprobe_duration(narration_full)
    bgm_wav = AUDIO_DIR / "bgm_ambient.wav"
    generate_ambient_bgm(total_dur, bgm_wav)

    master_wav = AUDIO_DIR / "master_audio.wav"
    subprocess.run([
        "ffmpeg", "-y", "-i", str(narration_full), "-i", str(bgm_wav),
        "-filter_complex",
        "[1:a]volume=-24dB[bgm];[0:a][bgm]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-15:TP=-1.2:LRA=11[out]",
        "-map", "[out]", "-ar", "48000", "-ac", "2", str(master_wav),
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    timeline["total_duration"] = round(total_dur, 4)
    timeline["total_frames"] = sum(s["frames"] for s in timeline["scenes"])
    timeline["master_audio"] = str(master_wav)

    out_json = BUILD_DIR / "timeline.json"
    out_json.write_text(json.dumps(timeline, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[AUDIO OK] Total durasi: {total_dur:.2f}s | Total frame: {timeline['total_frames']} | Timeline: {out_json}")

if __name__ == "__main__":
    asyncio.run(build_all_audio())
