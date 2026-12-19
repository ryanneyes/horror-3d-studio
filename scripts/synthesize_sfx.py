#!/usr/bin/env python3
"""
synthesize_sfx.py — Foley & ambience prosedural 48 kHz (SKILL.md §5.3, Gate 3)
Deterministik (seeded RNG), ternormalisasi peak -3 dBFS.

Output di public/assets/audio/:
  sfx_whip_whoosh.wav      (transition whip-pan)
  sfx_mosquito_buzz.wav    (foley nyamuk)
  sfx_hand_slap_miss.wav   (foley nepak meleset)
  sfx_pill_blip.wav        (ui CalloutPill)
  amb_bedroom_night.wav    (ambience kamar malam)
"""
from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

try:
    from scipy.signal import butter, lfilter
    HAS_SCIPY = True
except Exception:  # pragma: no cover
    HAS_SCIPY = False

SR = 48000
PEAK = 10 ** (-3 / 20)  # -3 dBFS
OUT = Path(__file__).resolve().parents[1] / "public" / "assets" / "audio"
RNG = np.random.default_rng(20261219)


def bandpass(sig: np.ndarray, lo: float, hi: float, order: int = 4) -> np.ndarray:
    if not HAS_SCIPY:
        return sig
    nyq = SR / 2
    b, a = butter(order, [max(lo, 20) / nyq, min(hi, nyq * 0.98) / nyq], btype="band")
    return lfilter(b, a, sig).astype(np.float32)


def lowpass(sig: np.ndarray, cutoff: float, order: int = 3) -> np.ndarray:
    if not HAS_SCIPY:
        return sig
    b, a = butter(order, min(cutoff, SR / 2 * 0.98) / (SR / 2), btype="low")
    return lfilter(b, a, sig).astype(np.float32)


def write_wav(name: str, sig: np.ndarray) -> None:
    sig = np.asarray(sig, dtype=np.float32)
    m = float(np.max(np.abs(sig))) or 1.0
    sig = sig * (PEAK / m)
    pcm = (np.clip(sig, -1, 1) * 32767).astype(np.int16)
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / name
    with wave.open(str(path), "wb") as wv:
        wv.setnchannels(1)
        wv.setsampwidth(2)
        wv.setframerate(SR)
        wv.writeframes(pcm.tobytes())
    print(f"[sfx] {name:<28}{len(sig) / SR:6.2f}s  peak -3.0 dBFS  ({path.stat().st_size // 1024} KB)")


def t_axis(dur: float) -> np.ndarray:
    return np.arange(int(dur * SR), dtype=np.float32) / SR


def make_whoosh(dur: float = 0.9) -> np.ndarray:
    """Whip-pan whoosh: noise band-pass sweep cepat + envelope asimetris."""
    t = t_axis(dur)
    noise = RNG.standard_normal(len(t)).astype(np.float32)
    # sweep band: 300Hz -> 2.6kHz (crossfade 3 band statis)
    lo = bandpass(noise, 200, 900)
    mid = bandpass(noise, 700, 1800)
    hi = bandpass(noise, 1500, 3200)
    x = t / t[-1]
    w_lo = np.clip(1 - x * 1.6, 0, 1)
    w_hi = np.clip((x - 0.35) * 1.8, 0, 1)
    w_mid = 1 - w_lo - w_hi
    sweep = lo * w_lo + mid * w_mid + hi * w_hi
    env = np.sin(np.pi * np.clip(x, 0, 1) ** 0.7).astype(np.float32)  # cepat naik, landai turun
    sub = 0.25 * np.sin(2 * np.pi * 90 * t) * env
    return sweep * env + sub.astype(np.float32)


def make_buzz(dur: float = 2.2) -> np.ndarray:
    """Dengung nyamuk: sayap ~215 Hz + harmonik, AM 22 Hz, gema rongga kecil."""
    t = t_axis(dur)
    f0 = 215.0 * (1 + 0.012 * np.sin(2 * np.pi * 0.7 * t))
    phase = 2 * np.pi * np.cumsum(f0) / SR
    tone = np.zeros_like(t)
    for n, amp in enumerate([1.0, 0.55, 0.32, 0.18, 0.1, 0.06], start=1):
        tone += amp * np.sin(n * phase)
    tone /= 2.2
    am = 0.62 + 0.38 * np.sin(2 * np.pi * 22 * t + 0.6)
    noise = lowpass(RNG.standard_normal(len(t)).astype(np.float32), 2400) * 0.08
    env = np.minimum(1, t * 8) * np.minimum(1, (t[-1] - t) * 4 + 0.15)
    return ((tone * am) + noise) * env.astype(np.float32)


def make_slap(dur: float = 0.55) -> np.ndarray:
    """Tepukan meleset: desis telapak + thud rendah."""
    t = t_axis(dur)
    n = RNG.standard_normal(len(t)).astype(np.float32)
    whoosh = bandpass(n, 300, 2000) * np.exp(-((t - 0.12) ** 2) / 0.004) * 1.4
    crack = bandpass(n, 900, 4500) * np.exp(-((t - 0.30) ** 2) / 0.0006) * 1.9
    thud = 0.9 * np.sin(2 * np.pi * 72 * t) * np.exp(-np.clip(t - 0.30, 0, None) * 18)
    return (whoosh + crack + thud.astype(np.float32)).astype(np.float32)


def make_blip(dur: float = 0.26) -> np.ndarray:
    """Blip elektronik lembut dua nada (880 -> 1320 Hz)."""
    t = t_axis(dur)
    a = np.sin(2 * np.pi * 880 * t) * np.exp(-t * 22)
    b = np.sin(2 * np.pi * 1320 * t) * np.exp(-np.clip(t - 0.07, 0, None) * 26)
    gate = (t >= 0.07).astype(np.float32)
    return (a * 0.7 + b * 0.55 * gate).astype(np.float32)


def make_ambient(dur: float = 76.0) -> np.ndarray:
    """Ambience kamar malam: brown noise sangat pelan + dengung kipas 100 Hz."""
    t = t_axis(dur)
    white = RNG.standard_normal(len(t)).astype(np.float32)
    brown = np.cumsum(white)
    brown /= np.max(np.abs(brown)) + 1e-9
    brown = lowpass(brown, 320) * 0.55
    hum = 0.16 * np.sin(2 * np.pi * 100 * t) + 0.07 * np.sin(2 * np.pi * 200 * t + 0.8)
    wander = 0.85 + 0.15 * np.sin(2 * np.pi * 0.045 * t)
    return ((brown + hum.astype(np.float32)) * wander).astype(np.float32)


def main() -> None:
    print(f"[sfx] scipy={'on' if HAS_SCIPY else 'off (fallback tanpa filter)'} — seed RNG = 20261219")
    write_wav("sfx_whip_whoosh.wav", make_whoosh())
    write_wav("sfx_mosquito_buzz.wav", make_buzz())
    write_wav("sfx_hand_slap_miss.wav", make_slap())
    write_wav("sfx_pill_blip.wav", make_blip())
    write_wav("amb_bedroom_night.wav", make_ambient())
    print("[sfx] selesai — semua 48 kHz mono 16-bit, gain playback diatur assets_manifest.json (gainDb).")


if __name__ == "__main__":
    main()
