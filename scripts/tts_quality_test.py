#!/usr/bin/env python3
"""Head-to-head objective quality test: Paradee-8M (Ardi-style) vs MMS-TTS-ind."""
import json
import sys
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools" / "arboTTS-main"))

TEST_SENTENCE = "Coba sekarang, kelitikin pinggangmu sendiri. Garing, kan? Nggak geli sama sekali!"


def f0_stats(audio: np.ndarray, sr: int):
    """Crude autocorrelation pitch track -> voiced F0 statistics."""
    frame = int(0.04 * sr)
    hop = int(0.02 * sr)
    f0s = []
    for i in range(0, len(audio) - frame, hop):
        seg = audio[i:i + frame]
        if np.sqrt(np.mean(seg ** 2)) < 0.01:
            continue
        seg = seg - seg.mean()
        ac = np.correlate(seg, seg, "full")[frame - 1:]
        lo, hi = int(sr / 400), int(sr / 70)  # 70..400 Hz
        if hi <= lo or hi >= len(ac):
            continue
        peak = lo + int(np.argmax(ac[lo:hi]))
        if ac[peak] > 0.3 * ac[0]:
            f0s.append(sr / peak)
    if len(f0s) < 5:
        return 0, 0
    f0s = np.array(f0s)
    return float(np.mean(f0s)), float(np.std(f0s) / (np.mean(f0s) + 1e-9) * 100)


def spectral_rolloff(audio: np.ndarray, sr: int):
    n = 4096
    spec = np.abs(np.fft.rfft(audio[: len(audio) // n * n].reshape(-1, n), axis=1)).mean(axis=0)
    cum = np.cumsum(spec)
    total = cum[-1]
    idx95 = int(np.searchsorted(cum, 0.95 * total))
    idx99 = int(np.searchsorted(cum, 0.99 * total))
    return idx95 * sr / n, idx99 * sr / n


def synth_paradee():
    from arbotts.paradee_engine import ParadeeONNXSynthesizer
    syn = ParadeeONNXSynthesizer()
    t0 = time.perf_counter()
    audio, _ = syn.synthesize(TEST_SENTENCE, speed=1.0, lang="id")
    return audio, syn.sample_rate, time.perf_counter() - t0


def synth_mms():
    vocab = json.load(open(ROOT / "tools" / "mms-tts-ind-vocab.json"))
    sess = ort.InferenceSession(str(ROOT / "tools" / "mms-tts-ind-model.onnx"),
                                providers=["CPUExecutionProvider"])
    inputs = {i.name: i for i in sess.get_inputs()}
    outputs = [o.name for o in sess.get_outputs()]
    print("MMS inputs:", {k: (v.shape, v.type) for k, v in inputs.items()})
    print("MMS outputs:", outputs)

    text = TEST_SENTENCE.lower()
    ids = [vocab.get(c, vocab.get(" ", 0)) for c in text]
    feed = {}
    for name, info in inputs.items():
        if "input_ids" in name or name == "input":
            feed[name] = np.asarray([ids], dtype=np.int64)
        elif "attention_mask" in name:
            feed[name] = np.ones((1, len(ids)), dtype=np.int64)
        elif "speaker" in name:
            feed[name] = np.asarray([0], dtype=np.int64)
        elif "noise_scale" in name:
            feed[name] = np.asarray(0.667, dtype=np.float32)
        elif "length_scale" in name:
            feed[name] = np.asarray(1.0, dtype=np.float32)
        elif "noise_w" in name:
            feed[name] = np.asarray(0.8, dtype=np.float32)
    t0 = time.perf_counter()
    out = sess.run(outputs[:1], feed)[0]
    audio = np.asarray(out, dtype=np.float32).squeeze()
    # MMS TTS is 16 kHz
    return audio, 16000, time.perf_counter() - t0


def report(name, audio, sr, dt):
    audio = audio / (np.abs(audio).max() + 1e-9)
    f0m, f0cv = f0_stats(audio, sr)
    r95, r99 = spectral_rolloff(audio, sr)
    rms = float(np.sqrt(np.mean(audio ** 2)))
    print(f"[{name}] dur={len(audio)/sr:.2f}s synth_time={dt:.1f}s f0_mean={f0m:.0f}Hz "
          f"f0_var={f0cv:.1f}% rolloff95={r95:.0f}Hz rms={rms:.3f}")
    import soundfile as sf
    sf.write(str(ROOT / "out" / f"tts_test_{name}.wav"), audio, sr)


if __name__ == "__main__":
    (ROOT / "out").mkdir(exist_ok=True)
    try:
        a, sr, dt = synth_paradee()
        report("paradee", a, sr, dt)
    except Exception as e:
        print("paradee FAILED:", e)
    try:
        a, sr, dt = synth_mms()
        report("mms", a, sr, dt)
    except Exception as e:
        print("mms FAILED:", e)
