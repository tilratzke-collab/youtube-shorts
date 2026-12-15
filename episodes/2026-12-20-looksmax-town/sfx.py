"""Looksmaxx Town: sound effects + the mewing music in the mewing beats (no music under the voice).
Called by build.py: sfx.py words.json DURATION OUT.wav
The mewing clip (stimmen/mewing-music.mp3, gitignored) was chosen by the owner from myinstants.com."""
import os, sys, re, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "tools3d"))
from sfxkit import *          # noqa: F401,F403
from sfxkit import Track3, band, norm, tt, SR
import music as MU

T = Track3(sys.argv)
def w(word, nth=1, end=False):
    k = 0
    for x in T.words:
        if re.sub(r"[^a-z0-9'-]", "", x["text"].lower()) == word.lower():
            k += 1
            if k == nth: return x["end"] if end else x["start"]
    raise KeyError(word)

MEWCLIP = os.path.join(HERE, "..", "..", "stimmen", "mewing-music.mp3")
mewm = np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", MEWCLIP, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                                    capture_output=True, check=True).stdout, np.float32).astype(np.float64)
mewm = mewm / (np.abs(mewm).max() + 1e-9)
DROP = 1.15                                     # the beat comes in here in the clip
def mewing(start, end, gain=0.9, at=DROP, fade=0.25):
    """the owner's mewing music from the drop, start..end (s), faded out"""
    n = int((end - start) * SR); seg_ = mewm[int(at * SR):int(at * SR) + n].copy()
    f = int(fade * SR); seg_[-f:] *= np.linspace(1, 0, min(f, len(seg_)))[-len(seg_[-f:]):]
    seg_[:int(0.01 * SR)] *= np.linspace(0, 1, int(0.01 * SR))
    T.put(seg_, start, gain)

def sparkle(d=0.9):
    t = tt(d); y = np.zeros_like(t)
    for k, f in enumerate([1568, 2093, 2637, 3136, 4186]):
        s = k * 0.07; y += np.sin(2 * np.pi * f * t) * np.exp(-np.maximum(0, t - s) * 7) * (t > s)
    return norm(y)
def ting(f=3520, d=0.6):
    t = tt(d); return norm((np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.01 * t)) * np.exp(-t * 7))
def cheer(d=2.5, n=14, seed=9):
    r = np.random.default_rng(seed); out = np.zeros(int(d * SR))
    for k in range(n):
        tt_ = tt(r.uniform(0.6, 1.4)); f = r.uniform(220, 480) * (1 + 0.3 * tt_)
        v = band(np.sign(np.sin(np.cumsum(2 * np.pi * f / SR))) + r.normal(size=len(tt_)) * 0.2, 400, 2600) * np.minimum(1, tt_ / 0.05) * np.exp(-tt_ * 1.5)
        i = int(r.uniform(0, d - 1.4) * SR); out[i:i + len(v)] += v * r.uniform(0.4, 1)
    out += band(r.normal(size=len(out)), 300, 3000) * 0.15 * np.exp(-tt(d) * 0.8)
    return norm(out)
def gasp(d=0.6, seed=3):
    r = np.random.default_rng(seed); t = tt(d); return norm(band(r.normal(size=len(t)), 600, 3000) * np.minimum(1, t / 0.08) * np.exp(-t * 4))
def crunch(d=0.25):
    r = np.random.default_rng(7); t = tt(d); return norm(band(r.normal(size=len(t)), 1500, 7000) * (np.abs(np.sin(2 * np.pi * 38 * t)) ** 3) * np.exp(-t * 9))
def stretch(d=0.7):
    t = tt(d); f = 140 + 600 * t / d; return norm(np.sin(np.cumsum(2 * np.pi * f / SR)) * (1 + 0.5 * np.sin(2 * np.pi * 18 * t)) * np.minimum(1, t / 0.05) * np.exp(-t * 2))

# ---------------------------------------------------------------- mewing music in the mewing beats
END_LOOKS, END_THIS, END_LISTEN, END_FRONT = w("looksmaxxing", end=True), w("this", 2, end=True), w("listened", end=True), w("everyone", 2, end=True)
for a, b in [(END_LOOKS, w("except")), (END_THIS - 0.05, w("my")), (END_LISTEN - 0.1, w("you")), (END_FRONT - 0.05, w("he"))]:
    mewing(a, b + 0.1, 0.95)
mewing(w("mewing") - 0.15, w("my", 2) + 0.05, 0.6)                  # mom
mewing(w("mewing", 2) - 0.15, w("even") + 0.05, 0.6)                # teacher
mewing(w("mailman"), w("they", 2) + 0.4, 0.75)                      # mailman, under "they mew at breakfast"
mewing(w("mewed") - 0.1, w("and", 2), 0.35, at=2.0)                  # the coach mews (quiet, under the voice)
mewing(w("almost") + 0.3, T.dur, 1.0)                                  # the last one

# ---------------------------------------------------------------- effects
T.put(MU.boom(1.0), 0.0, 0.5); T.put(MU.crash(1.2), 0.0, 0.25)
for word, nth in [("except", 1), ("nobody", 1), ("my", 1), ("my", 2), ("even", 1), ("they", 2), ("they", 3), ("it", 1), ("you", 1), ("because", 1),
                  ("so", 1), ("he", 2), ("and", 2), ("then", 1), ("no", 1), ("well", 1)]:
    T.put(whoosh(0.45), w(word, nth) - 0.25, 0.3)
for t0 in [END_LOOKS + 1.3, END_THIS + 1.2, END_LISTEN + 1.25, END_FRONT + 1.2, w("mewing") + 1.0, w("mewing", 2) + 1.0, w("mailman") + 1.2]:
    T.put(ting(), t0, 0.35)                                                     # jaw glint
T.put(thud(), w("jawline"), 0.7); T.put(sparkle(1.0), w("jawline") + 0.6, 0.35)
T.put(gasp(0.6, 3), w("why") + 0.1, 0.35)
T.put(crunch(), w("eating") + 0.15, 0.6); T.put(crunch(), w("sandwich") + 0.1, 0.6)
T.put(gasp(0.8, 5), w("sandwich") + 0.45, 0.45)
T.put(boing(0.5), w("a", 2) + 0.05, 0.4)
T.put(thud(), w("mog-off"), 0.8); T.put(MU.crash(1.4), w("mog-off"), 0.3)
T.put(stretch(0.8), w("chin", 2), 0.5); T.put(boing(0.5), w("bigger"), 0.45)
T.put(sparkle(1.2), w("smiled") - 0.05, 0.5)
T.put(cheer(2.5, 14, 3), w("they", 4) + 0.1, 0.3); T.put(sparkle(1.0), w("they", 4), 0.3)
T.put(boing(0.6), w("tongue", 3) + 0.4, 0.4)
T.put(cheer(3.0, 18, 13), w("now"), 0.35)
T.out *= 0.8
T.write()
