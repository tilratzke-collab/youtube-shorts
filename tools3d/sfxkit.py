"""SFX helpers for the 3D story Shorts (all synthesised, no samples). An episode's sfx.py:

    import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools3d"))
    from sfxkit import *
    T = Track3(sys.argv)          # called by build.py: sfx.py words.json DURATION OUT.wav
    T.put(whoosh(0.5), 3.2, 0.2)
    T.write()
"""
import json, os, sys, wave
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
from sfx import *  # noqa: F401,F403  (band, norm, tt, whoosh, thud, boom, tone, bed, tick, riser, pop, bell, buzz, boing, knock, cash, ...)
from sfx import SR, band, norm, tt

R = np.random.default_rng(31)

class Track3:
    def __init__(self, argv):
        self.words = json.load(open(argv[1])); self.dur = float(argv[2]); self.path = argv[3]
        self.out = np.zeros(int((self.dur + 3) * SR))
    def wt(self, word, nth=1):
        k = 0
        for w in self.words:
            if w["text"].lower().strip(".,?!:;\"'").startswith(word.lower()):
                k += 1
                if k == nth: return w["start"]
        raise KeyError(word)
    def put(self, x, at, g):
        i = int(at * SR)
        if i < 0: x = x[-i:]; i = 0
        j = min(len(self.out), i + len(x)); self.out[i:j] += x[:j - i] * g
    def write(self):
        out = self.out[:int(self.dur * SR)]
        print(f"sfx peak {np.abs(out).max():.2f}")
        with wave.open(self.path, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(out, -1, 1) * 32000).astype(np.int16).tobytes())

def env(d, a=0.01, r=0.05):
    t = tt(d); return np.minimum(1, t / max(a, 1e-4)) * np.minimum(1, (d - t) / max(r, 1e-4))

def ha(f0=210, d=0.12, vowel=(750, 1250)):
    """One 'ha' syllable: buzzy source through two vowel formants."""
    t = tt(d); ph = np.cumsum(2 * np.pi * f0 * (1 - 0.15 * t / d) / SR); src = (np.mod(ph, 2 * np.pi) / np.pi - 1) + R.normal(size=len(t)) * 0.3
    v = band(src, vowel[0] * 0.7, vowel[0] * 1.3) + 0.6 * band(src, vowel[1] * 0.8, vowel[1] * 1.25)
    return norm(v * env(d, 0.012, 0.05))

def laugh(d=1.6, n=4, seed=0):
    """Small crowd laughing ('ha-ha-ha' from n voices)."""
    r = np.random.default_rng(seed); out = np.zeros(int(d * SR))
    for k in range(n):
        f = r.uniform(150, 330); t = r.uniform(0, 0.2)
        while t < d - 0.15:
            s = ha(f * r.uniform(0.95, 1.08), r.uniform(0.09, 0.14), (r.uniform(650, 850), r.uniform(1100, 1400)))
            i = int(t * SR); out[i:i + len(s)] += s[:len(out) - i] * r.uniform(0.5, 1)
            t += r.uniform(0.17, 0.24)
            if r.random() < 0.12: t += 0.3
    return norm(out * env(d, 0.05, 0.3))

def crickets(d=1.5):
    t = tt(d); s = np.zeros(len(t))
    for k, f in enumerate([4300, 4700]):
        chirp = np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * 28 * t) > 0.2) * (np.mod(t + k * 0.21, 0.55) < 0.22)
        s += chirp
    return norm(s * env(d, 0.05, 0.2))

def scribble(d=1.0):
    t = tt(d); n = band(R.normal(size=len(t)), 1500, 6000)
    am = 0.5 + 0.5 * np.sin(2 * np.pi * 9 * t + 3 * np.sin(2 * np.pi * 2.3 * t))
    return norm(n * am * env(d, 0.03, 0.08))

def beeps(n=5, f=1500, step=0.09):
    out = np.zeros(int((n * step + 0.1) * SR))
    for k in range(n):
        b = tone([f * (1 + 0.25 * (k % 3))], 0.06, dec=30)[:int(0.06 * SR)]
        i = int(k * step * SR); out[i:i + len(b)] += b
    return norm(out)

def servo(d=0.4, f0=300, f1=700):
    t = tt(d); f = np.linspace(f0, f1, len(t)); s = np.sign(np.sin(np.cumsum(2 * np.pi * f / SR))) * 0.5 + np.sin(np.cumsum(2 * np.pi * f * 2 / SR))
    return norm(band(s, 200, 3000) * env(d, 0.03, 0.08))

def clatter(d=1.2, rate=18):
    """Fast mechanical work: many small ticks and clanks."""
    out = np.zeros(int(d * SR)); r = np.random.default_rng(4)
    t = 0.0
    while t < d - 0.05:
        c = (tick(0.03) if r.random() < 0.7 else knock(0.08)[:int(0.08 * SR)]) * r.uniform(0.4, 1)
        i = int(t * SR); out[i:i + len(c)] += c[:len(out) - i]; t += 1 / rate * r.uniform(0.6, 1.3)
    return norm(out)

def ding(f=1320):
    return norm(tone([f, f * 2.01, f * 3.0], 0.9, dec=5))

def cuckoo():
    a = tone([660], 0.22, dec=9)[:int(0.22 * SR)]; b = tone([528], 0.3, dec=8)[:int(0.3 * SR)]
    return norm(np.concatenate([a, np.zeros(int(0.06 * SR)), b]))

def clockbell(d=3.0, f=196):
    """Big tower bell (inharmonic partials, long decay)."""
    t = tt(d); s = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * dk) for m, a, dk in [(0.5, 0.6, 0.8), (1, 1, 1.0), (1.19, 0.5, 1.4), (1.5, 0.4, 1.8), (2, 0.35, 2.2), (2.67, 0.2, 3.0)])
    return norm(s * np.minimum(1, t / 0.005))

def tick_tock(f=1800):
    return norm(band(R.normal(size=int(0.04 * SR)), f * 0.7, f * 1.4) * np.exp(-tt(0.04) * 120))

def murmur(d=2.0):
    return norm(bed(d, 250, 900, 0.5))

def sting(d=1.6):
    """Short dramatic 'dun-dun' with a low riser."""
    out = np.zeros(int(d * SR)); a = thud(90, 45, 0.5); out[:len(a)] += a
    i = int(0.45 * SR); b = thud(70, 35, 0.8); out[i:i + len(b)] += b[:len(out) - i]
    return norm(out)

def applause(d=2.0, n=140, seed=2):
    r = np.random.default_rng(seed); out = np.zeros(int(d * SR))
    for _ in range(n):
        c = band(r.normal(size=int(0.03 * SR)), 800, 5000) * np.exp(-tt(0.03) * 120)
        i = int(r.uniform(0, d - 0.05) * SR); out[i:i + len(c)] += c * r.uniform(0.4, 1)
    return norm(out * env(d, 0.15, 0.6))
