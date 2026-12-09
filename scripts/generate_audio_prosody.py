#!/usr/bin/env python3
"""
Indonesian Expressive Prosody TTS, Vocal Mastering, Procedural Foley SFX & Timeline Generator
Channel: Nalar Visual (@nalarvisual.id)

TTS engine notes (offline sandbox adaptation):
- Primary engine per spec: edge-tts (id-ID-ArdiNeural) with WordBoundary timestamps.
- This sandbox cannot reach Microsoft's TTS endpoint, so the pipeline automatically
  falls back to espeak-ng (Indonesian "id" voice, built offline from source) while
  preserving the exact same phrase-level prosody parameters (rate/pitch/pauses),
  FFmpeg mastering chain, and proportional word-timing fallback from the spec.
"""
import asyncio
import json
import math
import os
import subprocess
import wave
from pathlib import Path

import numpy as np
from scipy import signal

# --- Resolve bundled ffmpeg/ffprobe (npm-installed static builds) ---
_ROOT = Path(__file__).resolve().parent.parent
os.environ["PATH"] = str(_ROOT / ".tools" / "bin") + os.pathsep + os.environ.get("PATH", "")
ESPEAK_BIN = _ROOT / "tools" / "espeak-prefix" / "bin" / "espeak-ng"

FPS = 30
SAMPLE_RATE = 48000
VOICE_ID = "id-ID-ArdiNeural"


def run_cmd(cmd: list[str]) -> str:
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Command failed: {' '.join(cmd)}\nSTDERR: {res.stderr}")
    return res.stdout.strip()


def get_audio_duration(path: Path) -> float:
    out = run_cmd([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(path)
    ])
    return float(out)


def write_wav(path: Path, samples: np.ndarray, sr: int = SAMPLE_RATE):
    samples = np.clip(samples, -1.0, 1.0)
    int_samples = (samples * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(int_samples.tobytes())


def synthesize_all_sfx(sfx_dir: Path, total_duration_sec: float):
    sfx_dir.mkdir(parents=True, exist_ok=True)

    # 1. sfx_pop.wav
    t = np.linspace(0, 0.16, int(SAMPLE_RATE * 0.16), endpoint=False)
    freq = np.linspace(440.0, 980.0, len(t))
    phase = 2 * np.pi * np.cumsum(freq) / SAMPLE_RATE
    env = np.sin(np.pi * (t / 0.16)) ** 0.7
    write_wav(sfx_dir / "sfx_pop.wav", 0.65 * np.sin(phase) * env)

    # 2. sfx_whoosh.wav
    t = np.linspace(0, 0.28, int(SAMPLE_RATE * 0.28), endpoint=False)
    rng = np.random.default_rng(42)
    noise = rng.normal(0, 1, len(t))
    sos = signal.butter(4, [280, 2400], btype="bandpass", fs=SAMPLE_RATE, output="sos")
    filtered = signal.sosfilt(sos, noise)
    filtered = filtered / (np.max(np.abs(filtered)) + 1e-6)
    env = np.sin(np.pi * (t / 0.28)) ** 1.3
    write_wav(sfx_dir / "sfx_whoosh.wav", 0.65 * filtered * env)

    # 3. sfx_chime.wav
    t = np.linspace(0, 0.45, int(SAMPLE_RATE * 0.45), endpoint=False)
    env = np.exp(-7.5 * t) * (1 - np.exp(-120 * t))
    chime = 0.45 * np.sin(2 * np.pi * 1046.5 * t) + 0.30 * np.sin(2 * np.pi * 1567.98 * t)
    write_wav(sfx_dir / "sfx_chime.wav", chime * env)

    # 4. sfx_alarm.wav
    t = np.linspace(0, 0.50, int(SAMPLE_RATE * 0.50), endpoint=False)
    pulse = ((t * 8).astype(int) % 2 == 0).astype(float)
    f_alarm = np.where(pulse > 0.5, 880.0, 660.0)
    phase = 2 * np.pi * np.cumsum(f_alarm) / SAMPLE_RATE
    env = np.minimum(1.0, t * 40) * np.minimum(1.0, (0.50 - t) * 40)
    alarm = 0.45 * (np.sin(phase) + 0.3 * np.sin(2 * phase)) * env
    write_wav(sfx_dir / "sfx_alarm.wav", alarm)

    # 5. sfx_boing.wav
    t = np.linspace(0, 0.38, int(SAMPLE_RATE * 0.38), endpoint=False)
    carrier = np.linspace(260.0, 540.0, len(t)) + 65.0 * np.sin(2 * np.pi * 22.0 * t)
    phase = 2 * np.pi * np.cumsum(carrier) / SAMPLE_RATE
    env = np.exp(-5.0 * t) * (1 - np.exp(-150 * t))
    write_wav(sfx_dir / "sfx_boing.wav", 0.60 * np.sin(phase) * env)

    # 6. bgm_marimba_curious.wav
    dur = max(total_duration_sec + 2.0, 10.0)
    total_samples = int(SAMPLE_RATE * dur)
    bgm = np.zeros(total_samples, dtype=np.float64)
    bpm = 116.0
    step_sec = 60.0 / bpm / 2.0
    notes_hz = [261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 293.66, 392.00,
                261.63, 329.63, 440.00, 523.25, 440.00, 392.00, 329.63, 293.66]
    bass_hz = [130.81, 0, 196.00, 0, 146.83, 0, 196.00, 0]

    step_idx = 0
    while True:
        start_s = step_idx * step_sec
        if start_s >= dur:
            break
        start_idx = int(start_s * SAMPLE_RATE)
        note_len = min(int(0.32 * SAMPLE_RATE), total_samples - start_idx)
        if note_len <= 10:
            break
        nt = np.linspace(0, note_len / SAMPLE_RATE, note_len, endpoint=False)
        f0 = notes_hz[step_idx % len(notes_hz)]
        env = np.exp(-14.0 * nt) * (1 - np.exp(-250.0 * nt))
        marimba = (np.sin(2 * np.pi * f0 * nt) + 0.35 * np.sin(2 * np.pi * 4 * f0 * nt) * np.exp(-35 * nt)) * env
        bgm[start_idx:start_idx + note_len] += 0.045 * marimba

        bf = bass_hz[step_idx % len(bass_hz)]
        if bf > 0:
            b_env = np.exp(-9.0 * nt) * (1 - np.exp(-180.0 * nt))
            bgm[start_idx:start_idx + note_len] += 0.040 * np.sin(2 * np.pi * bf * nt) * b_env
        step_idx += 1

    write_wav(sfx_dir / "bgm_marimba_curious.wav", bgm)


# --------------------------------------------------------------------------------------
# TTS engine adapter: edge-tts (online) with espeak-ng (offline) fallback
# --------------------------------------------------------------------------------------

_EDGE_TTS_STATE = {"available": None}  # None = not probed yet


def _parse_rate_percent(rate: str) -> float:
    return float(rate.replace("%", "").replace("+", ""))


def _parse_pitch_hz(pitch: str) -> float:
    return float(pitch.lower().replace("hz", "").replace("+", ""))


def espeak_synth(text: str, rate: str, pitch: str, out_path: Path) -> None:
    """Offline fallback: espeak-ng Indonesian voice, mapped prosody parameters."""
    if not ESPEAK_BIN.exists():
        raise RuntimeError(f"espeak-ng not found at {ESPEAK_BIN}; run scripts/build_offline_tts.sh first")
    # Base 215 wpm calibrates the offline engine to the ~82s target runtime of the
    # online id-ID-ArdiNeural engine (espeak speaks more slowly at equal nominal rate).
    wpm = int(round(190.0 * (1.0 + _parse_rate_percent(rate) / 100.0)))
    wpm = max(80, min(320, wpm))
    pitch_val = int(round(50.0 + _parse_pitch_hz(pitch) * 2.0))
    pitch_val = max(0, min(99, pitch_val))
    run_cmd([
        str(ESPEAK_BIN), "-v", "id", "-s", str(wpm), "-p", str(pitch_val),
        "-a", "185", "-g", "0", "-w", str(out_path), text
    ])


async def _edge_tts_probe() -> bool:
    import edge_tts  # local import: package may be absent in some environments
    try:
        communicate = edge_tts.Communicate(text="tes", voice=VOICE_ID)
        with open(os.devnull, "wb") as devnull:
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    devnull.write(chunk["data"])
        return True
    except Exception:
        return False


async def synth_phrase(text: str, rate: str, pitch: str, out_mp3: Path) -> list[dict]:
    """Synthesize one emotional phrase. Returns WordBoundary list (may be empty)."""
    if _EDGE_TTS_STATE["available"] is None:
        try:
            _EDGE_TTS_STATE["available"] = await asyncio.wait_for(_edge_tts_probe(), timeout=6.0)
        except Exception:
            _EDGE_TTS_STATE["available"] = False
        print(f"[TTS] engine = {'edge-tts ' + VOICE_ID if _EDGE_TTS_STATE['available'] else 'espeak-ng id (offline fallback)'}")

    if _EDGE_TTS_STATE["available"]:
        import edge_tts
        communicate = edge_tts.Communicate(text=text, voice=VOICE_ID, rate=rate, pitch=pitch)
        boundaries = []
        with open(out_mp3, "wb") as f:
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    f.write(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    boundaries.append({
                        "text": chunk["text"],
                        "offsetSec": chunk["offset"] / 10_000_000.0,
                        "durationSec": chunk["duration"] / 10_000_000.0
                    })
        return boundaries

    espeak_synth(text, rate, pitch, out_mp3)
    return []  # triggers the spec's proportional word-timing fallback


def build_proportional_words(text: str, start_sec: float, end_sec: float) -> list[dict]:
    raw_words = [w for w in text.strip().split() if w]
    if not raw_words:
        return []
    weights = [max(len(w), 2) for w in raw_words]
    total_w = sum(weights)
    span = max(end_sec - start_sec, 0.2)
    cur = start_sec
    result = []
    for w, wt in zip(raw_words, weights):
        w_dur = span * (wt / total_w)
        result.append({
            "text": w,
            "startSec": round(cur, 4),
            "endSec": round(cur + w_dur, 4)
        })
        cur += w_dur
    return result


async def main_async():
    script = json.loads(Path("src/data/episode1_script.json").read_text(encoding="utf-8"))
    vo_dir = Path("public/audio/vo")
    tmp_dir = Path("out/tmp_audio")
    vo_dir.mkdir(parents=True, exist_ok=True)
    tmp_dir.mkdir(parents=True, exist_ok=True)

    current_frame = 3
    scenes_out = []

    for scene in script["scenes"]:
        sid = scene["id"]
        concat_list_path = tmp_dir / f"{sid}_concat.txt"
        concat_lines = []
        scene_words_sec = []
        cursor_sec = 0.0

        for idx, phrase in enumerate(scene["phrases"]):
            p_mp3 = tmp_dir / f"{sid}_p{idx}.mp3"
            p_wav = tmp_dir / f"{sid}_p{idx}.wav"
            sil_wav = tmp_dir / f"{sid}_sil{idx}.wav"

            boundaries = await synth_phrase(phrase["text"], phrase["rate"], phrase["pitch"], p_mp3)
            run_cmd(["ffmpeg", "-y", "-i", str(p_mp3), "-ar", str(SAMPLE_RATE), "-ac", "1", str(p_wav)])
            p_dur = get_audio_duration(p_wav)

            if boundaries:
                for b_i, b in enumerate(boundaries):
                    w_start = cursor_sec + b["offsetSec"]
                    if b_i + 1 < len(boundaries):
                        w_end = cursor_sec + boundaries[b_i + 1]["offsetSec"]
                    else:
                        w_end = cursor_sec + p_dur
                    scene_words_sec.append({
                        "text": b["text"],
                        "startSec": round(w_start, 4),
                        "endSec": round(max(w_end, w_start + 0.06), 4)
                    })
            else:
                scene_words_sec.extend(build_proportional_words(phrase["text"], cursor_sec, cursor_sec + p_dur))

            cursor_sec += p_dur
            concat_lines.append(f"file '{p_wav.resolve()}'")

            pause_sec = phrase.get("pauseAfterMs", 250) / 1000.0
            if pause_sec > 0:
                run_cmd([
                    "ffmpeg", "-y", "-f", "lavfi",
                    "-i", f"anullsrc=r={SAMPLE_RATE}:cl=mono",
                    "-t", f"{pause_sec:.3f}", str(sil_wav)
                ])
                concat_lines.append(f"file '{sil_wav.resolve()}'")
                cursor_sec += pause_sec

        concat_list_path.write_text("\n".join(concat_lines), encoding="utf-8")
        raw_scene_wav = tmp_dir / f"{sid}_raw.wav"
        mastered_scene_wav = vo_dir / f"{sid}.wav"

        run_cmd(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list_path), "-c", "copy", str(raw_scene_wav)])
        run_cmd([
            "ffmpeg", "-y", "-i", str(raw_scene_wav),
            "-af",
            "highpass=f=85,equalizer=f=180:width_type=h:width=140:g=3.5,equalizer=f=3400:width_type=h:width=1200:g=2.5,acompressor=threshold=-18dB:ratio=2.5:attack=15:release=120,loudnorm=I=-14:TP=-1.5:LRA=7",
            "-ar", str(SAMPLE_RATE), "-ac", "1",
            str(mastered_scene_wav)
        ])

        final_dur = get_audio_duration(mastered_scene_wav)
        duration_frames = max(30, math.ceil(final_dur * FPS))
        start_frame = current_frame
        end_frame = start_frame + duration_frames

        word_chunks = []
        i = 0
        while i < len(scene_words_sec):
            chunk_size = 3 if (len(scene_words_sec) - i) >= 3 else (len(scene_words_sec) - i)
            slice_words = scene_words_sec[i:i + chunk_size]
            mapped_words = []
            for w_obj in slice_words:
                ws = start_frame + int(round(w_obj["startSec"] * FPS))
                we = start_frame + int(round(w_obj["endSec"] * FPS))
                if we <= ws:
                    we = ws + 2
                mapped_words.append({
                    "text": w_obj["text"],
                    "startFrame": ws,
                    "endFrame": min(we, end_frame)
                })
            word_chunks.append({
                "startFrame": mapped_words[0]["startFrame"],
                "endFrame": mapped_words[-1]["endFrame"],
                "words": mapped_words
            })
            i += chunk_size

        sfx_cues_mapped = []
        for cue in scene.get("sfxCues", []):
            cue_frame = start_frame + int(round(cue["atRatio"] * duration_frames))
            sfx_cues_mapped.append({
                "src": f"audio/sfx/{cue['sfx']}",
                "frame": min(max(cue_frame, start_frame), end_frame - 5),
                "volume": cue["volume"]
            })

        scenes_out.append({
            "id": sid,
            "component": scene["component"],
            "headerWhite": scene["headerWhite"],
            "headerGold": scene["headerGold"],
            "transitionIn": scene["transitionIn"],
            "startFrame": start_frame,
            "endFrame": end_frame,
            "durationFrames": duration_frames,
            "audioSrc": f"audio/vo/{sid}.wav",
            "wordChunks": word_chunks,
            "sfxCues": sfx_cues_mapped
        })
        current_frame = end_frame

    total_frames = current_frame
    total_duration_sec = total_frames / FPS
    synthesize_all_sfx(Path("public/audio/sfx"), total_duration_sec)

    ts_content = (
        "// AUTO-GENERATED BY scripts/generate_audio_prosody.py — DO NOT EDIT MANUALLY\n"
        "import { SceneTimeline } from '../types/timeline';\n\n"
        f"export const VIDEO_FPS = {FPS};\n"
        f"export const VIDEO_WIDTH = 1080;\n"
        f"export const VIDEO_HEIGHT = 1920;\n"
        f"export const TOTAL_FRAMES = {total_frames};\n"
        f"export const BGM_SRC = 'audio/sfx/bgm_marimba_curious.wav';\n\n"
        f"export const SCENES_TIMELINE: SceneTimeline[] = {json.dumps(scenes_out, indent=2, ensure_ascii=False)};\n"
    )
    Path("src/data/timelineData.ts").write_text(ts_content, encoding="utf-8")

    mem_path = Path("skills/AGENT_MEMORY.json")
    if mem_path.exists():
        mem = json.loads(mem_path.read_text(encoding="utf-8"))
        mem["scene_timings"] = [
            {"id": s["id"], "startFrame": s["startFrame"], "endFrame": s["endFrame"], "durationSec": round(s["durationFrames"] / FPS, 2)}
            for s in scenes_out
        ]
        mem["checkpoints"]["03_prosody_audio_and_sfx_generated"] = True
        mem_path.write_text(json.dumps(mem, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"[OK] Generated {len(scenes_out)} mastered VO scenes, 6 SFX/BGM files, and src/data/timelineData.ts ({total_frames} frames / {total_duration_sec:.2f}s).")


if __name__ == "__main__":
    asyncio.run(main_async())
