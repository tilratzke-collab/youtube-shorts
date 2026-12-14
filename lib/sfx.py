"""Synthesised sound effects (no samples, no licences). An episode's sfx.py does:

    import os, sys
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
    from sfx import *
    T = Track(sys.argv)            # python sfx.py words.json DURATION OUT.wav
    T.put(whoosh(0.55), 8.28 - 0.42, 0.26)
    T.put(boom(), T.wt("zerbrochen"), 0.62)
    T.write()

Gains: whoosh ~0.15-0.26, thuds 0.3-0.5, boom 0.6, tones/dings 0.08-0.12, beds 0.03-0.10.
The voice must stay clearly on top: check.py on the mix must read the same words as on the voice.
"""
import json, sys, wave
import numpy as np

SR = 44100
rng = np.random.default_rng(5)

def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.clip((f - lo * 0.7) / (lo * 0.3 + 1e-9), 0, 1) * np.clip((hi * 1.3 - f) / (hi * 0.3), 0, 1)
    return np.fft.irfft(X * m, len(x))
def norm(x): return x / (np.abs(x).max() + 1e-9)
def tt(d): return np.arange(int(d * SR)) / SR

def whoosh(d=0.6):
    """Air swish for cuts: place it so it peaks on the cut (at cut - 0.42 for d=0.55)."""
    t = tt(d); e = np.sin(np.pi * t / d) ** 2
    return norm(band(rng.normal(size=len(t)), 300, 3500) * e) * 0.9
def thud(f0=110, f1=50, d=0.35):
    """Punchy low hit for text slams and stamps."""
    t = tt(d); f = f1 + (f0 - f1) * np.exp(-t * 18)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11)
    c = band(rng.normal(size=len(t)), 100, 2500) * np.exp(-t * 60) * 0.5
    return norm(s + c)
def boom(d=1.8):
    """Deep impact / explosion."""
    t = tt(d); f = 28 + 50 * np.exp(-t * 4)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    n = band(rng.normal(size=len(t)), 30, 260) * np.exp(-t * 3.5) * 1.6
    g = band(rng.normal(size=len(t)), 2500, 9000) * np.exp(-t * 14) * 0.35
    return norm(s + n + g)
def crack(d=0.45):
    """Metal/glass crack."""
    t = tt(d); x = np.zeros_like(t)
    for k in range(28):
        p = int(rng.uniform(0, 0.35) * SR); L = int(rng.uniform(.002, .009) * SR)
        x[p:p + L] += rng.normal(size=len(x[p:p + L])) * (1 - p / len(t))
    x = band(x, 1500, 12000)
    return norm(x + 0.6 * np.pad(thud(90, 45, 0.3), (0, max(0, len(t) - int(.3 * SR))))[:len(t)])
def tear(d=0.75):
    """Paper/fabric tearing."""
    t = tt(d); g = np.repeat(np.abs(rng.normal(size=int(d * 70) + 1)), SR // 70 + 1)[:len(t)]
    g = np.convolve(g, np.ones(300) / 300, "same")
    return norm(band(rng.normal(size=len(t)), 700, 7000) * g * np.sin(np.pi * t / d) ** 0.5)
def tone(fs, d=0.7, dec=6):
    """Bell/ding from a list of frequencies, e.g. tone([1318, 1760, 2637]) = positive ding, tone([220, 233]) = negative buzz."""
    t = tt(d); return norm(sum(np.sin(2 * np.pi * f * t) * np.exp(-t * dec * (1 + i * .5)) for i, f in enumerate(fs)) * np.clip(t / .005, 0, 1))
def bed(d, lo, hi, am=0.4):
    """Background noise bed (engine rumble 40-300 Hz, cabin hiss 500-1400 Hz, water 30-300 Hz ...)."""
    t = tt(d); x = band(rng.normal(size=len(t)), lo, hi) * (1 + am * np.sin(2 * np.pi * 0.35 * t))
    fade = np.clip(t / 0.4, 0, 1) * np.clip((d - t) / 0.4, 0, 1)
    return norm(x) * fade
def tick(d=0.05):
    """Short click (clock, counter, typing)."""
    t = tt(d); return norm(band(rng.normal(size=len(t)), 2000, 9000) * np.exp(-t * 160))
def riser(d=1.2, f0=200, f1=1600):
    """Rising sweep that builds tension into a reveal (place it to end on the reveal)."""
    t = tt(d); f = f0 * (f1 / f0) ** (t / d)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35 + band(rng.normal(size=len(t)), 800, 6000) * 0.3
    return norm(s * (t / d) ** 2)

def chirp(d=0.12, f0=2600, f1=4200):
    """One bird chirp (use several in a row)."""
    t = tt(d); f = f0 + (f1 - f0) * (t / d) ** 0.6
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2)
def birds(d, n=6, seed=0):
    """A few chirps spread over d seconds."""
    r = np.random.default_rng(seed); x = np.zeros(int(d * SR))
    for _ in range(n):
        at = int(r.uniform(0, d - 0.5) * SR)
        for k in range(r.integers(2, 5)):
            c = chirp(r.uniform(.06, .12), r.uniform(2200, 3200), r.uniform(3600, 5200)) * r.uniform(.5, 1)
            i = at + int(k * 0.13 * SR); x[i:i + len(c)] += c[:len(x) - i]
    return norm(x)
def pop(d=0.09):
    """Bubble pop for labels and icons appearing."""
    t = tt(d); f = 900 * np.exp(-t * 30) + 300
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 40))
def cash(d=0.9):
    """Cash register 'ka-ching'."""
    k = np.zeros(int(d * SR)); h = tick(0.04); k[:len(h)] += h
    b = tone([2093, 2637, 3136], d - 0.08, 4); k[int(0.08 * SR):int(0.08 * SR) + len(b)] += b * 0.8
    return norm(k)
def bell(d=1.2):
    """Cow bell / hand bell."""
    return tone([540, 812, 1190, 1680], d, 3.5)
def buzz(d=1.0, f=190):
    """Fly buzzing."""
    t = tt(d); ph = 2 * np.pi * np.cumsum(f + 25 * np.sin(2 * np.pi * 6 * t)) / SR
    x = (ph / np.pi % 2 - 1) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t))
    return norm(band(x, 150, 3000) * np.clip(t / .05, 0, 1) * np.clip((d - t) / .1, 0, 1))
def boing(d=0.45):
    """Cartoon spring for jumps and surprise."""
    t = tt(d); f = 160 + 140 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 5)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6))
def knock(d=0.25):
    """Wooden knock (gavel, door)."""
    t = tt(d); s = np.sin(2 * np.pi * 220 * t) * np.exp(-t * 40) + band(rng.normal(size=len(t)), 300, 3000) * np.exp(-t * 70) * 0.6
    return norm(s)

class Track:
    def __init__(self, argv):
        self.words = json.load(open(argv[1])); self.dur = float(argv[2]); self.path = argv[3]
        self.out = np.zeros(int((self.dur + 2) * SR))
    def wt(self, word, nth=1, sent=None):
        k = 0
        for w in self.words:
            if w["w"].lower().strip(".,?!:;\"'„“").startswith(word.lower()) and (sent is None or w["sent"] == sent):
                k += 1
                if k == nth: return w["s"]
        raise KeyError(word)
    def sent_start(self, k): return min(w["s"] for w in self.words if w["sent"] == k)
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
