#!/usr/bin/env python3
"""
Neural Emotional Voice Engine — ArboTTS Paradee-8M (Indonesian, Ardi-style, 24 kHz)

Adds a professional voice-direction layer on top of the neural synthesizer:
- Clause-level tempo control (in-graph `speed`, clean time-scaling)
- Clause-level pitch shift (±semitones, via asetrate+atempo)
- Explicit breath/dramatic pauses between clauses (exact milliseconds)
- Emphasis via slower tempo + gain lift + slight pitch raise on stressed clauses
- Word-level timestamps (proportional within clause) for subtitle highlighting
"""
import importlib.util
import os
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
os.environ["PATH"] = str(ROOT / ".tools" / "bin") + os.pathsep + os.environ.get("PATH", "")

ENGINE_SR = 24000
OUT_SR = 48000

_paradee_mod = None


def _load_paradee():
    global _paradee_mod
    if _paradee_mod is None:
        spec = importlib.util.spec_from_file_location(
            "paradee_engine", ROOT / "tools" / "arboTTS-main" / "arbotts" / "paradee_engine.py"
        )
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        _paradee_mod = mod
    return _paradee_mod


class NeuralVoice:
    def __init__(self):
        mod = _load_paradee()
        self.syn = mod.ParadeeONNXSynthesizer()
        self._cache_dir = ROOT / "out" / "tmp_audio"
        self._cache_dir.mkdir(parents=True, exist_ok=True)
        self._n = 0

    def say_raw(self, text: str, speed: float = 1.0) -> np.ndarray:
        """Neural synthesis at 24 kHz float32."""
        audio, _ = self.syn.synthesize(text, speed=float(speed), lang="id")
        return np.asarray(audio, dtype=np.float32)

    def pitch_shift(self, audio: np.ndarray, semitones: float, tag: str) -> np.ndarray:
        """Pitch shift keeping duration (asetrate + atempo compensation)."""
        if abs(semitones) < 0.05:
            return audio
        ratio = 2.0 ** (semitones / 12.0)
        self._n += 1
        tmp_in = self._cache_dir / f"ps_{tag}_{self._n}.wav"
        tmp_out = self._cache_dir / f"ps_{tag}_{self._n}_out.wav"
        import soundfile as sf
        sf.write(str(tmp_in), audio, ENGINE_SR)
        subprocess.run([
            "ffmpeg", "-y", "-i", str(tmp_in),
            "-af", f"asetrate={ENGINE_SR * ratio:.2f},atempo={1.0 / ratio:.5f},aresample={ENGINE_SR}",
            "-ar", str(ENGINE_SR), "-ac", "1", str(tmp_out)
        ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
        out, _ = sf.read(str(tmp_out), dtype="float32")
        return out


def render_clause(voice: NeuralVoice, text: str, speed: float, pitch_st: float,
                  gain_db: float, tag: str) -> np.ndarray:
    audio = voice.say_raw(text, speed=speed)
    audio = voice.pitch_shift(audio, pitch_st, tag)
    g = 10.0 ** (gain_db / 20.0)
    audio = audio * g
    return audio


def render_phrase(voice: NeuralVoice, clauses: list[dict], tag: str):
    """
    Render one emotional phrase from directed clauses.

    Each clause dict: {text, speed, pitch_st, gain_db, pause_after_ms}.
    Returns (audio48k float32, words list) where words = [{text,startSec,endSec}].
    """
    parts: list[np.ndarray] = []
    words: list[dict] = []
    cursor = 0.0

    for i, c in enumerate(clauses):
        seg = render_clause(
            voice, c["text"], c.get("speed", 1.0), c.get("pitch_st", 0.0),
            c.get("gain_db", 0.0), f"{tag}_{i}"
        )
        dur = len(seg) / ENGINE_SR
        parts.append(seg)

        # Word timestamps (proportional length weighting within the clause)
        raw_words = [w for w in c["text"].strip().split() if w]
        if raw_words:
            weights = [max(len(w), 2) for w in raw_words]
            total_w = sum(weights)
            cur = cursor
            for w, wt in zip(raw_words, weights):
                w_dur = max(dur * (wt / total_w), 0.05)
                words.append({
                    "text": w,
                    "startSec": round(cur, 4),
                    "endSec": round(min(cur + w_dur, cursor + dur), 4),
                })
                cur += w_dur
        cursor += dur

        pause_ms = c.get("pause_after_ms", 0)
        if pause_ms > 0 and i < len(clauses) - 1:
            parts.append(np.zeros(int(ENGINE_SR * pause_ms / 1000.0), dtype=np.float32))
            cursor += pause_ms / 1000.0

    audio = np.concatenate(parts) if parts else np.zeros(0, dtype=np.float32)

    # Resample 24 kHz -> 48 kHz for the project's mastering chain.
    from math import gcd
    g = gcd(ENGINE_SR, OUT_SR)
    from scipy.signal import resample_poly
    audio48 = resample_poly(audio, OUT_SR // g, ENGINE_SR // g).astype(np.float32)

    # Gentle de-click: 5 ms fades at the edges.
    fade = int(0.005 * OUT_SR)
    if len(audio48) > 2 * fade:
        audio48[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
        audio48[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)

    return audio48, words
