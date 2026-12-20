#!/usr/bin/env python3
"""Deterministic lightweight 48 kHz mono foley placeholders (not field recordings)."""
import math
import os
import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RATE = 48000
OUT = ROOT / "public/assets/audio"
OUT.mkdir(parents=True, exist_ok=True)

def synth(kind, duration):
    count = int(RATE * duration)
    values = []
    for i in range(count):
        t = i / RATE
        p = i / max(1, count - 1)
        if kind == "buzz":
            env = min(1.0, p * 16) * min(1.0, (1-p) * 18)
            mod = 0.55 + 0.45 * math.sin(2*math.pi*23*t)
            v = env * mod * (0.58*math.sin(2*math.pi*190*t) + .24*math.sin(2*math.pi*385*t) + .12*math.sin(2*math.pi*760*t))
        elif kind == "whoosh":
            env = math.sin(math.pi*p) ** 1.4
            noise = sum(math.sin(2*math.pi*(83 + k*17 + p*950)*t + k*1.71) / (k+1) for k in range(1, 13))
            v = env * noise * .26
        elif kind == "slap":
            attack = math.exp(-t*15)
            body = math.exp(-t*5)
            v = .58*attack*math.sin(2*math.pi*(105 + 70*math.exp(-t*20))*t) + .24*body*math.sin(2*math.pi*740*t)
        elif kind == "blip":
            env = min(1, p*40) * math.exp(-p*6)
            v = env * (.62*math.sin(2*math.pi*880*t) + .28*math.sin(2*math.pi*1320*t))
        elif kind == "ambience":
            bed = sum(math.sin(2*math.pi*(37 + k*11)*t + k*2.3)/(k+1) for k in range(1, 9))
            v = bed * .035 + .018*math.sin(2*math.pi*60*t)
        else:
            v = 0.0
        values.append(v)
    peak = max((abs(v) for v in values), default=1) or 1
    gain = min(1.0, 0.7079 / peak)
    path = OUT / f"{'amb_bedroom_night' if kind == 'ambience' else {'buzz':'sfx_mosquito_buzz','whoosh':'sfx_whip_whoosh','slap':'sfx_hand_slap_miss','blip':'sfx_pill_blip'}[kind]}.wav"
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(RATE)
        wf.writeframes(b"".join(struct.pack("<h", int(max(-1,min(1,v*gain))*32767)) for v in values))
    print(f"[GENERATED_PROCEDURAL_SFX] {path.relative_to(ROOT)} · {duration:.2f}s · {RATE} Hz mono · peak <= -3 dBFS")

if __name__ == "__main__":
    for kind, seconds in [("buzz",1.2),("whoosh",.75),("slap",.6),("blip",.22),("ambience",5.0)]: synth(kind, seconds)
