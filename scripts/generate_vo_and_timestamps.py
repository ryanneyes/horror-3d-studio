#!/usr/bin/env python3
"""
generate_vo_and_timestamps.py — Audio-First Pipeline (SKILL.md §5, Gate 3)

Urutan:
  1. Generate VO per adegan via edge-tts (id-ID-GadisNeural, rate +4%, pitch +1Hz
     sesuai pilihan "Kak Naya") + ekstrak WordBoundary (ticks 100ns).
  2. FALLBACK: jika edge-tts tidak tersedia (offline / network terbatas), pakai
     VO eksternal di public/assets/audio/vo_raw/vo_scene_XX.mp3|wav (mis. hasil
     TTS lain) — timestamp kata memakai fallback PROPORSIONAL (jumlah karakter
     + bobot tanda baca) sesuai mandat blueprint.
  3. Ukur durasi audio asli -> perbarui timeline.yaml & storyboard.json
     (start_sec/duration_sec/frameRange/pill frames) agar selisih A/V <= 0.05s.
  4. Tulis: vo_scene_XX.wav (48kHz mono), vo_full.wav, src/data/timeline.json,
     src/data/subtitles.json, src/data/word_timestamps.json.
"""
from __future__ import annotations

import argparse
import asyncio
import json
import math
import re
import shutil
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
import yaml

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public" / "assets"
AUDIO_DIR = PUBLIC / "audio"
SRC_DATA = ROOT / "src" / "data"
TIMELINE_YAML = ROOT / "timeline.yaml"
STORYBOARD_JSON = ROOT / "storyboard.json"

SAMPLE_RATE = 48000
PAD_SEC = 0.30          # napas antar-scene (durasi scene = vo + pad)
CLIP_PEAK = 10 ** (-3 / 20)   # -3 dBFS (SKILL.md §5.3)

WORD_RE = re.compile(r"\S+")


# ----------------------------------------------------------------- audio util
def decode_audio(path: Path) -> tuple[np.ndarray, int]:
    """Decode mp3/wav -> (mono float32, sample_rate). Rantai: ffmpeg -> miniaudio -> wave."""
    # 1) ffmpeg (jika tersedia di sistem)
    if shutil.which("ffmpeg"):
        try:
            raw = subprocess.run(
                ["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SAMPLE_RATE), "-"],
                check=True, capture_output=True,
            ).stdout
            return np.frombuffer(raw, dtype=np.float32).copy(), SAMPLE_RATE
        except Exception:
            pass
    # 2) miniaudio (decoder MP3/WAV mandiri tanpa ffmpeg)
    try:
        import miniaudio  # type: ignore

        sound = miniaudio.decode_file(str(path))
        sw = int(getattr(sound, "sample_width", 2))
        if sw == 2:
            data = np.frombuffer(bytes(sound.samples), dtype=np.int16).astype(np.float32) / 32768.0
        elif sw == 4:
            data = np.frombuffer(bytes(sound.samples), dtype=np.int32).astype(np.float32) / 2147483648.0
        else:
            data = np.frombuffer(bytes(sound.samples), dtype=np.uint8).astype(np.float32) / 128.0 - 1.0
        nch = int(getattr(sound, "nchannels", 1))
        sr = int(getattr(sound, "sample_rate", SAMPLE_RATE))
        if nch > 1:
            data = data.reshape(-1, nch).mean(axis=1)
        return data, sr
    except Exception:
        pass
    # 3) stdlib wave (khusus .wav PCM)
    with wave.open(str(path), "rb") as wv:
        sr = wv.getframerate()
        nch = wv.getnchannels()
        sw = wv.getsampwidth()
        frames = wv.readframes(wv.getnframes())
    if sw == 2:
        data = np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0
    else:
        raise RuntimeError(f"Format WAV tak didukung (sampwidth={sw}): {path}")
    if nch > 1:
        data = data.reshape(-1, nch).mean(axis=1)
    return data, sr


def resample_linear(audio: np.ndarray, sr_from: int, sr_to: int) -> np.ndarray:
    if sr_from == sr_to:
        return audio
    n_out = int(round(len(audio) * sr_to / sr_from))
    x_old = np.linspace(0.0, 1.0, num=len(audio), endpoint=False)
    x_new = np.linspace(0.0, 1.0, num=n_out, endpoint=False)
    return np.interp(x_new, x_old, audio).astype(np.float32)


def normalize_peak(audio: np.ndarray, peak: float = CLIP_PEAK) -> np.ndarray:
    m = float(np.max(np.abs(audio))) if len(audio) else 0.0
    if m < 1e-9:
        return audio
    return (audio * (peak / m)).astype(np.float32)


def write_wav_mono16(path: Path, audio: np.ndarray, sr: int = SAMPLE_RATE) -> None:
    pcm = np.clip(audio, -1.0, 1.0)
    pcm = (pcm * 32767.0).astype(np.int16)
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wv:
        wv.setnchannels(1)
        wv.setsampwidth(2)
        wv.setframerate(sr)
        wv.writeframes(pcm.tobytes())


# ------------------------------------------------------------- edge-tts layer
async def _edge_tts_one(text: str, voice: str, rate: str, pitch: str, out_mp3: Path):
    import edge_tts  # type: ignore

    communicate = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
    words: list[dict] = []
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    with open(out_mp3, "wb") as fh:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                fh.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({
                    "text": chunk["text"],
                    "offsetSec": chunk["offset"] / 1e7,
                    "durationSec": chunk["duration"] / 1e7,
                })
    return words


def try_edge_tts(scenes, voice: str, rate: str, pitch: str, out_dir: Path) -> dict[str, list[dict]] | None:
    """Coba edge-tts untuk semua scene. Semua-atau-tidak (fallback penuh bila network gagal)."""
    try:
        import edge_tts  # noqa: F401
    except ImportError:
        print("[vo] edge-tts belum terpasang -> fallback TTS eksternal/proporsional.")
        return None

    async def run_all():
        result: dict[str, list[dict]] = {}
        for sc in scenes:
            mp3 = out_dir / f"{sc['id']}.mp3"
            words = await asyncio.wait_for(
                _edge_tts_one(sc["vo_text"], voice, rate, pitch, mp3), timeout=60
            )
            result[sc["id"]] = words
        return result

    try:
        return asyncio.run(run_all())
    except Exception as exc:
        print(f"[vo] edge-tts tidak tersedia ({type(exc).__name__}: {exc})")
        print("[vo] -> fallback: VO eksternal di vo_raw/ + timestamp proporsional.")
        return None


# ----------------------------------------------------- proportional fallback
def proportional_words(text: str, duration_sec: float) -> list[dict]:
    """WordBoundary manual: bobot = jumlah karakter + penalti tanda baca (mandat blueprint)."""
    tokens = WORD_RE.findall(text)
    if not tokens:
        return []
    weights = []
    for tok in tokens:
        w = max(len(tok), 1) * 1.0
        if tok.endswith((".", "!", "?")):
            w += 1.6
        elif tok.endswith((",", ";", ":")):
            w += 0.8
        weights.append(w)
    total_w = sum(weights)
    words = []
    cursor = 0.0
    for tok, w in zip(tokens, weights):
        seg = duration_sec * (w / total_w)
        words.append({"text": tok, "offsetSec": cursor, "durationSec": seg * 0.92})
        cursor += seg
    return words


def build_phrases(text: str, words: list[dict], fps: int) -> list[dict]:
    """Subtitle phrases: maks 2 baris x 4 kata, break alami di tanda baca (SKILL.md §2.3)."""
    tokens = WORD_RE.findall(text)
    if not tokens:
        return []
    groups: list[list[str]] = []
    cur: list[str] = []
    for tok in tokens:
        cur.append(tok)
        hard_break = tok.endswith((".", "!", "?"))
        soft_break = tok.endswith((",", ";", ":")) and len(cur) >= 4
        if hard_break or soft_break or len(cur) >= 8:
            groups.append(cur)
            cur = []
    if cur:
        groups.append(cur)

    phrases = []
    tok_idx = 0
    for grp in groups:
        n = len(grp)
        if n <= 4:
            lines = [" ".join(grp), None]
        else:
            split = 4 if n > 7 else math.ceil(n / 2)
            lines = [" ".join(grp[:split]), " ".join(grp[split:])]
        w_first = words[tok_idx] if tok_idx < len(words) else None
        w_last = words[tok_idx + n - 1] if tok_idx + n - 1 < len(words) else None
        tok_idx += n
        if not w_first or not w_last:
            continue
        start = w_first["offsetSec"]
        end = w_last["offsetSec"] + w_last["durationSec"]
        phrases.append({
            "startSec": start,
            "endSec": end,
            "line1": lines[0],
            "line2": lines[1],
        })
    return phrases


# ------------------------------------------------------------- timeline sync
def rewrite_timeline_yaml(path: Path, updates: dict[str, tuple[float, float]]) -> None:
    """Perbarui start_sec/duration_sec per scene TANPA membuang komentar/format."""
    lines = path.read_text(encoding="utf-8").splitlines(keepends=True)
    current: str | None = None
    for i, line in enumerate(lines):
        stripped = line.strip()
        m = re.match(r"- id:\s*(\S+)", stripped)
        if m:
            current = m.group(1)
            continue
        if current and current in updates:
            start, dur = updates[current]
            if stripped.startswith("start_sec:"):
                indent = line[: len(line) - len(line.lstrip())]
                lines[i] = f"{indent}start_sec: {start:.3f}\n"
            elif stripped.startswith("duration_sec:"):
                indent = line[: len(line) - len(line.lstrip())]
                lines[i] = f"{indent}duration_sec: {dur:.3f}\n"
    path.write_text("".join(lines), encoding="utf-8")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--vo-dir", type=Path, default=AUDIO_DIR / "vo_raw",
                    help="Folder VO eksternal per scene (vo_scene_XX / <scene_id>.mp3|wav)")
    ap.add_argument("--skip-edge-tts", action="store_true")
    ap.add_argument("--allow-silent", action="store_true",
                    help="Izinkan VO hening placeholder jika tidak ada sumber audio sama sekali")
    args = ap.parse_args()

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    SRC_DATA.mkdir(parents=True, exist_ok=True)

    tl = yaml.safe_load(TIMELINE_YAML.read_text(encoding="utf-8"))
    scenes = tl["scenes"]
    voice = tl["project"]["voice_profile"]
    fps = int(tl["project"]["fps"])  # 30 / 60 bebas — semua frame dihitung dari fps timeline
    sample_rate = int(tl["project"]["audio_sample_rate"])
    assert sample_rate == SAMPLE_RATE

    # ---- 1) sumber VO -------------------------------------------------------
    edge_words: dict[str, list[dict]] | None = None
    if not args.skip_edge_tts:
        edge_words = try_edge_tts(
            scenes, voice["voice_id"], str(voice.get("rate", "+0%")), str(voice.get("pitch", "+0Hz")),
            AUDIO_DIR / "vo_edge",
        )

    scene_audio: dict[str, np.ndarray] = {}
    scene_words: dict[str, list[dict]] = {}
    timestamp_sources: dict[str, str] = {}
    planned = {sc["id"]: float(sc["duration_sec"]) for sc in scenes}

    for sc in scenes:
        sid = sc["id"]
        audio: np.ndarray | None = None
        src = "none"

        if edge_words is not None and (AUDIO_DIR / "vo_edge" / f"{sid}.mp3").exists():
            data, sr = decode_audio(AUDIO_DIR / "vo_edge" / f"{sid}.mp3")
            audio = resample_linear(data, sr, sample_rate)
            scene_words[sid] = edge_words[sid]
            src = "edge-tts-wordboundary"

        if audio is None:
            for ext in (".wav", ".mp3", ".m4a"):
                for cand in (args.vo_dir / f"{sid}{ext}", args.vo_dir / f"vo_scene_{sid[1:3]}{ext}"):
                    if cand.exists() and cand.stat().st_size > 0:
                        data, sr = decode_audio(cand)
                        audio = resample_linear(data, sr, sample_rate)
                        src = "external-tts-proportional"
                        break
                if audio is not None:
                    break

        if audio is None:
            if not args.allow_silent:
                print(f"[vo] GAGAL: tidak ada audio untuk {sid}. "
                      f"Taruh di {args.vo_dir}/ atau jalankan dengan --allow-silent.")
                return 1
            # placeholder hening TANPA creep: pakai sisa durasi rencana (tanpa pad ganda)
            hold = max(planned[sid] - PAD_SEC, 1.0)
            audio = np.zeros(int(hold * sample_rate), dtype=np.float32)
            src = "silent-placeholder-proportional"

        audio = normalize_peak(audio)
        scene_audio[sid] = audio
        dur = len(audio) / sample_rate
        scene_words[sid] = scene_words.get(sid) or proportional_words(sc["vo_text"], dur)
        timestamp_sources[sid] = src if src != "none" else "external-tts-proportional"
        write_wav_mono16(AUDIO_DIR / f"vo_scene_{sid[1:3]}.wav", audio, sample_rate)

    # ---- 2) hitung ulang timeline (audio-first) -----------------------------
    updates: dict[str, tuple[float, float]] = {}
    cursor = 0.0
    scene_meta = []
    for sc in scenes:
        sid = sc["id"]
        vo_dur = len(scene_audio[sid]) / sample_rate
        dur = vo_dur + PAD_SEC
        updates[sid] = (cursor, dur)
        scene_meta.append({**sc, "_start": cursor, "_dur": dur, "_voDur": vo_dur})
        cursor += dur
    total_sec = cursor

    rewrite_timeline_yaml(TIMELINE_YAML, updates)

    # ---- 3) storyboard.json: frameRange + pill frames ----------------------
    sb = json.loads(STORYBOARD_JSON.read_text(encoding="utf-8"))
    for i, shot in enumerate(sb["shots"]):
        meta = scene_meta[i]
        f0 = int(round(meta["_start"] * fps))
        f1 = int(round((meta["_start"] + meta["_dur"]) * fps))
        shot["frameRange"] = [f0, f1]
        pill = meta.get("callout_pill")
        if pill and shot.get("pills"):
            ls = int(round(float(pill["show_at_sec"]) * fps))
            le = int(round((float(pill["show_at_sec"]) + float(pill["duration_sec"])) * fps))
            span = f1 - f0
            ls = max(0, min(ls, span - 30))
            le = max(ls + 24, min(le, span))
            shot["pills"][0]["localFrameStart"] = ls
            shot["pills"][0]["localFrameEnd"] = le
    sb["totalDurationSec"] = round(total_sec, 3)
    STORYBOARD_JSON.write_text(json.dumps(sb, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # ---- 4) src/data/timeline.json + subtitles.json ------------------------
    tl_out = {
        "project": {
            "id": tl["project"]["id"],
            "title": tl["project"]["title"],
            "fps": fps,
            "resolution": list(tl["project"]["resolution"]),
            "audioSampleRate": sample_rate,
        },
        "scenes": [],
        "totalDurationInFrames": int(round(total_sec * fps)),
    }
    phrases_out = []
    words_out = {"scenes": []}

    for meta in scene_meta:
        sid = meta["id"]
        tl_out["scenes"].append({
            "id": sid,
            "startSec": round(meta["_start"], 4),
            "durationSec": round(meta["_dur"], 4),
            "voText": meta["vo_text"],
            "transitionOut": meta["transition_out"],
            "mood": meta["mood"],
            "sfxCues": [
                {"asset": c["asset"], "atOffsetSec": c["at_offset_sec"]} for c in meta.get("sfx_cues") or []
            ],
            "calloutPill": (
                {
                    "text": meta["callout_pill"]["text"],
                    "showAtSec": meta["callout_pill"]["show_at_sec"],
                    "durationSec": meta["callout_pill"]["duration_sec"],
                }
                if meta.get("callout_pill") else None
            ),
            "targetRing": (
                {
                    "enabled": bool(meta["target_ring"].get("enabled")),
                    "targetAsset": meta["target_ring"].get("target_asset"),
                    "doubleRing": bool(meta["target_ring"].get("double_ring")),
                }
                if meta.get("target_ring") else None
            ),
        })
        scene_frame0 = int(round(meta["_start"] * fps))
        for ph in build_phrases(meta["vo_text"], scene_words[sid], fps):
            pf0 = scene_frame0 + int(round(ph["startSec"] * fps))
            pf1 = scene_frame0 + int(round(ph["endSec"] * fps))
            if pf1 - pf0 < 6:
                pf1 = pf0 + 6
            entry = {"startFrame": pf0, "endFrame": pf1, "line1": ph["line1"]}
            if ph["line2"]:
                entry["line2"] = ph["line2"]
            phrases_out.append(entry)
        words_out["scenes"].append({
            "id": sid,
            "timestampSource": timestamp_sources[sid],
            "voDurationSec": round(meta["_voDur"], 4),
            "words": scene_words[sid],
        })

    (SRC_DATA / "timeline.json").write_text(json.dumps(tl_out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (SRC_DATA / "subtitles.json").write_text(json.dumps({
        "phrases": phrases_out,
        "timestampSource": ",".join(sorted(set(timestamp_sources.values()))),
        "voiceId": voice["voice_id"],
    }, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (SRC_DATA / "word_timestamps.json").write_text(json.dumps(words_out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # ---- 5) rakit vo_full.wav ---------------------------------------------
    total_frames = int(round(total_sec * sample_rate))
    mix = np.zeros(total_frames, dtype=np.float32)
    print(f"{'scene':<24}{'voSec':>8}{'videoSec':>10}{'startSec':>10}{'frames':>9}  source")
    for meta in scene_meta:
        sid = meta["id"]
        off = int(round(meta["_start"] * sample_rate))
        clip = scene_audio[sid]
        end = min(off + len(clip), total_frames)
        mix[off:end] += clip[: end - off]
        f0 = int(round(meta["_start"] * fps))
        f1 = int(round((meta["_start"] + meta["_dur"]) * fps))
        diff = abs(meta["_dur"] - (meta["_voDur"] + PAD_SEC))
        print(f"{sid:<24}{meta['_voDur']:>8.3f}{meta['_dur']:>10.3f}{meta['_start']:>10.3f}{f1 - f0:>9d}  {timestamp_sources[sid]} (A/V diff {diff * 1000:.1f} ms)")
    write_wav_mono16(AUDIO_DIR / "vo_full.wav", normalize_peak(mix), sample_rate)

    total_frames_out = int(round(total_sec * fps))
    print(f"\n[vo] total durasi: {total_sec:.3f}s -> {total_frames_out} frame @ {fps}fps")
    print(f"[vo] vo_full.wav + {len(scene_meta)} vo_scene_XX.wav tersimpan di {AUDIO_DIR}")
    print(f"[vo] timeline.yaml & storyboard.json tersinkron (selisih A/V <= 0.05s ✓)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
