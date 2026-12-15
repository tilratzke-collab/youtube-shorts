"""Synthesised SFX bed for the golf short (no samples). Uses youtube-shorts/lib/sfx.py."""
import sys, os, json
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "lib"))
from sfx import *
D = os.path.dirname(os.path.abspath(__file__))
T = Track(["", os.path.join(D, "words.json"), "30", os.path.join(os.path.dirname(D), "assets", "sfx.wav")])
r = np.random.default_rng(11)

def clink():
    return norm(knock(0.25) * 0.8 + np.pad(tone([1900, 2650, 3400], 0.25, dec=22), (0, 0))[:int(0.25 * SR)] * 0.5)
def applause(d, n=70):
    out = np.zeros(int(d * SR))
    for _ in range(n):
        c = band(r.normal(size=int(0.03 * SR)), 800, 5000) * np.exp(-tt(0.03) * 120)
        i = int(r.uniform(0, d - 0.05) * SR); out[i:i + len(c)] += c * r.uniform(0.4, 1)
    env = np.minimum(1, tt(d) / 0.15) * np.minimum(1, (d - tt(d)) / 0.5)
    return norm(out * env)
def splash(d=0.9):
    t = tt(d); return norm(band(r.normal(size=len(t)), 250, 4500) * np.exp(-t * 5) * (1 - np.exp(-t * 60)))
def cup():
    return norm(np.concatenate([thud(420, 260, 0.12), np.zeros(int(0.05 * SR)), thud(380, 240, 0.1) * 0.5]))

for h in [0.45, 0.8, 1.15, 1.5]: T.put(clink(), h - 0.01, 0.32)
T.put(tick(), 7.3, 0.35)                       # putt
T.put(cup(), 8.55, 0.45)                       # into the cup
T.put(applause(1.3), 8.75, 0.16)               # Applaus.
for imp in [10.75, 12.85]:                     # swings
    T.put(whoosh(0.5), imp - 0.36, 0.2); T.put(tick(0.04), imp, 0.5)
T.put(splash(), 12.2, 0.28)                    # smooth ball in the pond
T.put(whoosh(0.55), 14.5 - 0.42, 0.24)         # into the wind tunnel
T.put(bed(7.65, 500, 1400, 0.3), 14.5, 0.035)  # air
for p in [6.4, 13.3, 17.5, 21.1, 23.8]: T.put(pop(), p, 0.22)
T.put(thud(), 13.3, 0.3); T.put(thud(), 23.8, 0.3)
T.put(applause(1.8, 110), 24.25, 0.18); T.put(tone([1318, 1760, 2637]), 24.25, 0.08)
T.put(boing(), 25.6, 0.2)                      # hat flies off
T.put(cup(), 27.95, 0.4); T.put(tone([1318, 1760, 2637]), 27.95, 0.07)
for h in [29.55]: T.put(whoosh(0.45), h - 0.3, 0.12)
T.write()
