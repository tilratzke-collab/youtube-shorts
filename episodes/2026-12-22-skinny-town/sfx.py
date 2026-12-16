"""Skinny Town: sound effects (all synthesized here, no music under the voice).
The "HUSS! HUSS! HUSS!" chant is the town's own Chatterbox line, layered into a crowd with pitch-shifted copies.
Called by build.py: sfx.py words.json DURATION OUT.wav"""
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
def load(path, semi=0.0):
    af = f"rubberband=pitch={2 ** (semi / 12):.4f}," if semi else ""
    y = np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-af", af + f"aresample={SR}", "-f", "f32le", "-ac", "1", "-"],
                                     capture_output=True, check=True).stdout, np.float32).astype(np.float64)
    return y / (np.abs(y).max() + 1e-9)

def step(d=0.16, f0=90):
    t = tt(d); return norm(np.sin(2 * np.pi * (f0 + 40 * np.exp(-t * 40)) * t) * np.exp(-t * 26) + band(np.random.default_rng(2).normal(size=len(t)), 200, 1200) * 0.3 * np.exp(-t * 40))
def snore(d=1.4):
    t = tt(d); f = 70 + 15 * np.sin(2 * np.pi * 0.7 * t); x = np.sign(np.sin(np.cumsum(2 * np.pi * f / SR))) * 0.6 + band(np.random.default_rng(4).normal(size=len(t)), 150, 900)
    return norm(band(x, 60, 900) * np.sin(np.pi * t / d) ** 2)
def wind(d, seed=1):
    r = np.random.default_rng(seed); t = tt(d); x = band(r.normal(size=len(t)), 150, 1400)
    am = 0.55 + 0.45 * np.sin(2 * np.pi * 0.35 * t + 1) * np.sin(2 * np.pi * 0.13 * t)
    return norm(x * am * np.minimum(1, t / 1.0) * np.minimum(1, (d - t) / 0.8))
def crunch(d=0.25, seed=7):
    r = np.random.default_rng(seed); t = tt(d); return norm(band(r.normal(size=len(t)), 1500, 7000) * (np.abs(np.sin(2 * np.pi * 38 * t)) ** 3) * np.exp(-t * 9))
def squeak(d=0.25, f0=900, f1=1500):
    t = tt(d); f = f0 + (f1 - f0) * t / d; return norm(np.sin(np.cumsum(2 * np.pi * f / SR)) * np.sin(np.pi * t / d))
def sparkle(d=0.9):
    t = tt(d); y = np.zeros_like(t)
    for k, f in enumerate([1568, 2093, 2637, 3136, 4186]):
        s = k * 0.07; y += np.sin(2 * np.pi * f * t) * np.exp(-np.maximum(0, t - s) * 7) * (t > s)
    return norm(y)

# ---------------------------------------------------------------- hook
T.put(MU.boom(1.0), 0.0, 0.45); T.put(whoosh(0.7), 0.0, 0.3)
T.put(boing(0.5), w("me"), 0.55); T.put(thud(), w("me"), 0.5)
for word, nth in [("my", 1), ("my", 2), ("my", 3), ("every", 1), ("so", 1), ("but", 1), ("mom", 1), ("grab", 1), ("now", 1)]:
    T.put(whoosh(0.45), w(word, nth) - 0.25, 0.28)
T.put(whoosh(0.35), w("sideways"), 0.35); T.put(pop(), w("disappeared") + 0.05, 0.7)
T.put(squeak(0.5, 500, 1400), w("wear"), 0.35); T.put(pop(), w("sock") + 0.1, 0.4)
T.put(knock(0.2), w("completely") + 0.25, 0.4); T.put(boing(0.4), w("completely") + 0.35, 0.3)

# ---------------------------------------------------------------- the jog: crowd HUSS + feet
chant = os.path.join(HERE, "work", "line_06.mp3")
h0 = w("huss", 1) - 0.06
for semi, dt, g in [(-3, 0.02, 0.35), (2, -0.015, 0.3), (6, 0.03, 0.22), (-6, 0.0, 0.25)]:
    T.put(load(chant, semi), h0 + dt, g)
t_ev, t_so = w("every"), w("so")
k = 0; t = t_ev + 0.3
while t < t_so:
    T.put(step(), t, 0.35 + 0.1 * (k % 2)); t += 0.18 + 0.03 * ((k * 7) % 3); k += 1
for nth in (1, 2, 3): T.put(MU.kick(0.3), w("huss", nth), 0.45)
# the hero's slow jog: heavy steps + wobble
t = w("huss", 4) - 0.1; k = 0
while t < w("mailbox"):
    T.put(thud(95, 45, 0.3), t, 0.55); T.put(boing(0.3), t + 0.04, 0.08); t += 0.55; k += 1
T.put(ding(1320), w("mailbox") + 0.1, 0.3)
T.put(snore(1.6), w("nap") + 0.1, 0.35); T.put(snore(1.4), w("nap") + 1.6, 0.25)

# ---------------------------------------------------------------- the big wind
tw, tn = w("but"), w("now")
T.put(wind(tn - tw + 0.6, 1), tw - 0.2, 0.32); T.put(wind(tn - tw, 5), tw + 0.4, 0.2)
T.put(MU.riser(1.2), w("wind") - 0.9, 0.2); T.put(whoosh(1.0), w("wind"), 0.5)
for word, nth in [("mom", 1), ("teacher", 2), ("mailman", 1)]:
    T.put(whoosh(0.7), w(word, nth) - 0.05, 0.45); T.put(squeak(0.3, 1200, 2200), w(word, nth) + 0.15, 0.18)
T.put(scribble(0.9), w("letters") - 0.1, 0.25)
T.put(thud(), w("grab"), 0.8); T.put(MU.crash(1.2), w("grab"), 0.22)
T.put(squeak(0.35, 700, 1100), w("balloons"), 0.25); T.put(squeak(0.3, 1100, 800), w("balloons") + 0.3, 0.2)

# ---------------------------------------------------------------- ending
T.put(birds(3.0, 6, 2), w("now") + 0.2, 0.15)
T.put(crunch(0.25, 7), w("snacks") + 0.2, 0.6); T.put(crunch(0.25, 9), w("snacks") + 0.55, 0.55); T.put(sparkle(1.0), w("snacks") - 0.05, 0.35)
T.put(laugh(1.6, 4, 3), w("snacks") + 0.7, 0.25)
T.out *= 0.8
T.write()
