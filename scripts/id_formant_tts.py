#!/usr/bin/env python3
"""
id_formant_tts.py — offline Indonesian formant speech synthesiser.

This is the *fallback* voice engine for scripts/build_horror_audio.mjs.
Primary path is Microsoft Edge TTS (id-ID-ArdiNeural). If the sandbox blocks
speech.platform.bing.com (it does — egress allowlist: npm/pypi/github only),
this script synthesises a valid, intelligible-sounding Indonesian voiceover
from a formant model (5 vowels + nasal/stop/fricative consonant noise), so the
pipeline never dies and word timing is exact (we own the clock).

Every word is rendered separately, so WordBoundary timings are exact by
construction and written to a JSON sidecar.

Usage:
  python3 scripts/id_formant_tts.py --out public/audio/vo_id.wav \
      --timings src/data/wordTimestamps.json --script work/audio/vo_script.json
"""
import argparse, json, math, os, struct, wave

SR = 48000

# ---- Indonesian vowel formants (F1, F2, F3) in Hz ------------------------------
VOWELS = {
    'a': (730, 1090, 2440), 'i': (270, 2290, 3010), 'u': (300, 870, 2240),
    'e': (530, 1840, 2480), 'o': (570, 840, 2410), 'é': (400, 2000, 2600),
}
# consonant classes: (voiced, noise-amp, fricative-centre, closure-ms)
CONS = {
    'k': (0, .55, 2000, 45), 't': (0, .5, 3200, 40), 'p': (0, .45, 900, 38),
    's': (0, .5, 6000, 70),  'c': (0, .5, 4200, 60), 'f': (0, .35, 2500, 55),
    'h': (0, .28, 1400, 45), 'b': (1, .06, 400, 30), 'd': (1, .07, 500, 28),
    'g': (1, .07, 600, 30),  'j': (1, .08, 800, 32), 'm': (1, .02, 300, 55),
    'n': (1, .02, 400, 50),  'ng': (1, .02, 350, 55), 'l': (1, .03, 900, 45),
    'r': (1, .05, 1200, 38), 'w': (1, .03, 600, 40), 'y': (1, .03, 1800, 40),
}

def env(n, attack, release, sr=SR):
    a = max(1, int(attack * sr / 1000)); r = max(1, int(release * sr / 1000))
    out = [0.0] * n
    for i in range(n):
        if i < a: out[i] = i / a
        elif i > n - r: out[i] = max(0.0, (n - i) / r)
        else: out[i] = 1.0
    return out

class Resonator:
    """2-pole band-pass formant resonator (Klatt cascade style).

    retune() updates coefficients WITHOUT touching y1/y2 — resetting the state
    (which an earlier version did) stops the filter ringing and destroys the
    formant peaks, leaving a flat harmonic stack.
    """

    def __init__(self, f, bw, sr=SR):
        self.sr = sr
        self.y1 = 0.0
        self.y2 = 0.0
        self.retune(f, bw)

    def retune(self, f, bw):
        f = max(60.0, min(f, self.sr * 0.45))
        r = math.exp(-math.pi * bw / self.sr)
        theta = 2 * math.pi * f / self.sr
        self.a1 = -2 * r * math.cos(theta)
        self.a2 = r * r
        # unity gain at DC so different formants stay balanced
        self.gain = (1 - r) * math.sqrt(1 - 2 * r * math.cos(2 * theta) + r * r)

    def step(self, x):
        y = self.gain * x - self.a1 * self.y1 - self.a2 * self.y2
        self.y2 = self.y1
        self.y1 = y
        return y


def formant_vowel(v, dur_ms, pitch, sr=SR, prev=None, nxt=None):
    """Source-filter vowel: glottal pulse -> 4 parallel formant resonators.

    prev/nxt are the neighbouring vowels; formant targets glide toward them so
    syllables coarticulate instead of sounding like separate beeps.
    """
    n = int(dur_ms * sr / 1000)
    f1, f2, f3 = VOWELS.get(v, VOWELS['a'])
    pf = VOWELS.get(prev, (f1, f2, f3)) if prev else (f1, f2, f3)
    nf = VOWELS.get(nxt, (f1, f2, f3)) if nxt else (f1, f2, f3)

    # formant bandwidths (Hz): narrow F1, wider higher formants
    bw = (80.0, 110.0, 170.0)
    r1 = Resonator(pf[0], bw[0], sr)
    r2 = Resonator(pf[1], bw[1], sr)
    r3 = Resonator(pf[2], bw[2], sr)
    e = env(n, 26, 46, sr)

    out = []
    phase = 0.0
    liquid = 0.0
    for i in range(n):
        t = i / sr
        k = i / n
        # formant glide: prev -> target -> next (coarticulation)
        if k < 0.35:
            g = k / 0.35
            tgt = tuple(pf[j] + (f1, f2, f3)[j] * 0 + ((f1, f2, f3)[j] - pf[j]) * g for j in range(3))
        elif k > 0.7:
            g = (k - 0.7) / 0.3
            tgt = tuple((f1, f2, f3)[j] + (((nf[j] if nf else (f1, f2, f3)[j]) - (f1, f2, f3)[j]) * g * 0.5) for j in range(3))
        else:
            tgt = (f1, f2, f3)
        # retune in place every 32 samples: coefficients move, STATE IS KEPT
        if i % 32 == 0:
            r1.retune(tgt[0], bw[0])
            r2.retune(tgt[1], bw[1])
            r3.retune(tgt[2], bw[2])

        # glottal source: jitter + shimmer + vibrato + downward drift
        jitter = 1.0 + 0.006 * math.sin(2 * math.pi * 5.3 * t) + 0.004 * math.sin(2 * math.pi * 11.7 * t)
        f0 = pitch * jitter * (1.0 + 0.010 * math.sin(2 * math.pi * 1.5 * t)) * (1.0 - 0.05 * k)
        phase += 2 * math.pi * f0 / sr
        # Rosenberg-ish glottal pulse: asymmetric, rich in harmonics
        ph = phase % (2 * math.pi)
        gl = 0.0
        if ph < 2.4:
            gl = math.sin(ph * 1.6) ** 2
        else:
            gl = 0.12 * math.sin(ph)
        # breathiness: low-passed deterministic noise
        seedn = (i * 1103515245 + 12345) & 0x7FFFFFFF
        nz = ((seedn >> 8) / 8388608.0) - 1.0
        liquid = 0.86 * liquid + 0.14 * nz
        src = gl + 0.055 * liquid

        val = 0.62 * r1.step(src) + 0.30 * r2.step(src) + 0.16 * r3.step(src)
        out.append(val * e[i] * 1.5)
    return out

def consonant_noise(c, dur_ms, sr=SR):
    voiced, amp, fc, _ = CONS.get(c, (0, .3, 2000, 40))
    n = int(dur_ms * sr / 1000)
    e = env(n, 8, 45, sr)
    samples, prev = [], 0.0
    # deterministic pseudo-noise (xorshift) so renders are reproducible
    seed = (ord(c[0]) * 2654435761) & 0xFFFFFFFF
    for i in range(n):
        seed ^= (seed << 13) & 0xFFFFFFFF; seed ^= seed >> 17; seed ^= (seed << 5) & 0xFFFFFFFF
        white = (seed / 0xFFFFFFFF) * 2 - 1
        # one-pole highpass towards the fricative centre
        a = min(.95, fc / (sr / 2))
        prev = (1 - a) * white + a * prev
        val = (white - prev) * amp
        if voiced:
            val += 0.22 * math.sin(2 * math.pi * 120 * i / sr)
        samples.append(val * e[i] * 0.4)
    return samples

SYL = {
    'a':'a','i':'i','u':'u','e':'e','o':'o',
    'ka':'k a','ki':'k i','ku':'k u','ke':'k e','ko':'k o',
    'ma':'m a','mi':'m i','mu':'m u','me':'m e','mo':'m o',
    'na':'n a','ni':'n i','nu':'n u','ne':'n e','no':'n o',
    'ng':'ng a','nya':'n y a','si':'s i','su':'s u','sa':'s a','se':'s e','so':'s o',
    'ta':'t a','ti':'t i','tu':'t u','te':'t e','to':'t o',
    'pa':'p a','pi':'p i','pu':'p u','pe':'p e','po':'p o',
    'ba':'b a','bi':'b i','bu':'b u','be':'b e','bo':'b o',
    'da':'d a','di':'d i','du':'d u','de':'d e','do':'d o',
    'ga':'g a','gi':'g i','gu':'g u','ge':'g e','go':'g o',
    'ja':'j a','ji':'j i','ju':'j u','je':'j e','jo':'j o',
    'la':'l a','li':'l i','lu':'l u','le':'l e','lo':'l o',
    'ra':'r a','ri':'r i','ru':'r u','re':'r e','ro':'r o',
    'wa':'w a','wi':'w i','wu':'w u','we':'w e','wo':'w o',
    'ya':'y a','yi':'y i','yu':'y u','ye':'y e','yo':'y o',
    'ha':'h a','hi':'h i','hu':'h u','he':'h e','ho':'h o',
    'ca':'c a','ci':'c i','cu':'c u','ce':'c e','co':'c o',
}

def syllabify(word):
    """Indonesian syllabifier: on|sets (V, VC, CV, CVC), C-glide-V, digraphs.

    kontrakan -> kon-tra-kan ; menghitung -> meng-hi-tung ; pintu -> pin-tu
    """
    DIGRAPH = ('ng', 'ny', 'sy', 'kh')
    w = ''.join(ch for ch in word.lower() if ch in 'abcdefghijklmnopqrstuvwxyz')
    cl = []
    i = 0
    while i < len(w):
        if w[i:i+2] in DIGRAPH:
            cl.append(w[i:i+2]); i += 2
        else:
            cl.append(w[i]); i += 1
    def is_v(u):
        return len(u) == 1 and u in VOWELS
    nuclei = [k for k, u in enumerate(cl) if is_v(u)]
    if not nuclei:
        return [''.join(cl)] if cl else ['a']
    # diphthong merge: ai, au, oi, ei stay in one nucleus
    merged, k = [], 0
    while k < len(nuclei):
        if k + 1 < len(nuclei) and nuclei[k + 1] == nuclei[k] + 1 and cl[nuclei[k + 1]] in 'iu':
            merged.append((nuclei[k], nuclei[k + 1])); k += 2
        else:
            merged.append((nuclei[k], nuclei[k])); k += 1
    bounds = []
    for idx in range(len(merged) - 1):
        c_end = merged[idx][1]          # last char of this nucleus
        c_start = merged[idx + 1][0]    # first char of next nucleus
        span = c_start - c_end - 1      # consonants in between
        if span <= 0:
            bounds.append(c_start)
        elif span == 1:
            bounds.append(c_end + 1)    # single consonant opens next syllable
        elif span == 3 and cl[c_end + 1:c_end + 3] in (['n', 'g'], ['n', 'y'], ['s', 'y'], ['k', 'h']):
            bounds.append(c_start)            # whole cluster opens next syllable (me|nghi|tung)
        else:
            bounds.append(c_end + 1 + (span - 1) // 2)  # nasals/glides stay with the onset
    out, start = [], 0
    for b in bounds:
        out.append(''.join(cl[start:b])); start = b
    out.append(''.join(cl[start:]))
    return [x for x in out if x]

def normalize_onsets(units):
    """A syllable may not START with a consonant cluster: kon|trakan -> kon|t|ra|kan.
    Indonesian is strict CV-CVC at the surface, so split any onset cluster."""
    out = []
    for u in units:
        if len(u) > 2 and u[0] not in VOWELS:
            k = 0
            while k < len(u) and u[k] not in VOWELS:
                k += 1
            if k >= 2:
                out.extend([u[:k - 1], u[k - 1:]])
                continue
        out.append(u)
    return out

def synth_word(word, pitch, syl_ms):
    units = normalize_onsets(syllabify(word))
    samples = []
    for u in units:
        if u in SYL and ' ' in SYL[u]:
            c, v = SYL[u].split()
            samples += consonant_noise(c, 46)
        elif u in CONS:
            samples += consonant_noise(u, 40)
            continue
        elif u in VOWELS:
            samples += formant_vowel(u, syl_ms, pitch)
            continue
        # fallback: treat char classes
        for ch in u:
            if ch in CONS:
                samples += consonant_noise(ch, 40)
            elif ch in VOWELS:
                samples += formant_vowel(ch, syl_ms, pitch)
            elif ch in ' q z x':
                samples += consonant_noise('k', 45)
    return samples

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--timings', required=True)
    ap.add_argument('--script', required=True)
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--pitch', type=float, default=104.0)
    args = ap.parse_args()

    plan = json.load(open(args.script))
    total_ms = plan['totalMs']
    n_total = int(total_ms * SR / 1000)
    buf = [0.0] * n_total
    words_meta = []

    for line in plan['lines']:
        cursor = line['startMs']
        for word in line['words']:
            syl = syllabify(word['text'])
            syl_ms = max(120, min(260, word.get('ms', 220) // max(1, len(syl))))
            audio = synth_word(word['text'], args.pitch, syl_ms)
            start = int(cursor * SR / 1000)
            dur_ms = len(audio) * 1000 / SR
            for i, s in enumerate(audio):
                if 0 <= start + i < n_total:
                    buf[start + i] += s * 0.9
            words_meta.append({
                'lineId': line['id'], 'word': word['text'],
                'startMs': round(cursor, 1), 'endMs': round(cursor + dur_ms, 1),
                'startFrame': round((cursor / 1000) * args.fps, 1),
                'endFrame': round(((cursor + dur_ms) / 1000) * args.fps, 1),
                'syllables': syl,
            })
            cursor += dur_ms + 26  # inter-word gap

    # soft clip + normalise to -3 dBFS
    peak = max(1e-9, max(abs(x) for x in buf))
    norm = 0.70 / peak
    fade = int(0.35 * SR)
    pcm = bytearray()
    for i, s in enumerate(buf):
        v = s * norm
        v = math.tanh(v * 1.15) / math.tanh(1.15)
        if i > n_total - fade: v *= (n_total - i) / fade
        pcm += struct.pack('<h', int(max(-1, min(1, v)) * 32767))

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with wave.open(args.out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(bytes(pcm))
    os.makedirs(os.path.dirname(args.timings), exist_ok=True)
    with open(args.timings, 'w') as f:
        json.dump({'source': 'id_formant_tts_fallback', 'voice': 'id-ID-ArdiNeural (offline formant fallback)',
                   'sr': SR, 'totalMs': total_ms, 'words': words_meta}, f, ensure_ascii=False, indent=2)
    print(f'[tts] wrote {args.out} ({n_total/SR:.2f}s) + {len(words_meta)} word timings')

if __name__ == '__main__':
    main()
