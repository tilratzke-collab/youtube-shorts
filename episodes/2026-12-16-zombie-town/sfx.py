"""Zombie Town: own synthesised music bed (tools3d/music.py) + sound effects, ducked under the voice.
Called by build.py: sfx.py words.json DURATION OUT.wav"""
import os, sys, re, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "tools3d"))
from sfxkit import *          # noqa: F401,F403
from sfxkit import Track3, band, norm, tt, SR
import music as MU

T = Track3(sys.argv)
def w(word, nth=1):
    k = 0
    for x in T.words:
        if re.sub(r"[^a-z0-9']", "", x["text"].lower()) == word.lower():
            k += 1
            if k == nth: return x["start"]
    raise KeyError(word)

# music-only dance break of BRK_LEN s inserted at story time BRK_AT (words.json already has the shifted times)
BRK_AT, BRK_LEN = 3.95, 1.0
S = lambda x: x + BRK_LEN if x >= BRK_AT else x
R = np.random.default_rng(5)
def groan(d=1.0, f0=85, seed=0):
    r = np.random.default_rng(seed); t = tt(d); f = f0 * (1 + 0.08 * np.sin(2 * np.pi * 3 * t + r.uniform(0, 6))) * (1 - 0.15 * t / d)
    ph = np.cumsum(2 * np.pi * f / SR); src = (np.mod(ph, 2 * np.pi) / np.pi - 1) + r.normal(size=len(t)) * 0.5
    v = band(src, 250, 700) + 0.7 * band(src, 700, 1300) * (0.5 + 0.5 * np.sin(2 * np.pi * 1.5 * t))
    return norm(v * np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.3))
def roar(d=2.0, n=10, seed=3):
    r = np.random.default_rng(seed); out = np.zeros(int(d * SR))
    for k in range(n):
        g = groan(d * r.uniform(0.6, 1.0), r.uniform(60, 140), seed + k); i = int(r.uniform(0, 0.3) * SR); out[i:i + len(g)] += g[:len(out) - i] * r.uniform(0.5, 1)
    return norm(out)
def glass(d=1.0):
    t = tt(d); y = band(R.normal(size=len(t)), 3000, 12000) * np.exp(-t * 9)
    for k in range(10):
        f = R.uniform(2500, 7000); s = R.uniform(0, 0.3); y += np.sin(2 * np.pi * f * t) * np.exp(-np.maximum(0, t - s) * 18) * (t > s) * 0.3
    return norm(y)
def sparkle(d=0.9):
    t = tt(d); y = np.zeros_like(t)
    for k, f in enumerate([1568, 2093, 2637, 3136, 4186]):
        s = k * 0.07; y += np.sin(2 * np.pi * f * t) * np.exp(-np.maximum(0, t - s) * 7) * (t > s)
    return norm(y)
def zap(d=0.35):
    t = tt(d); f = 2400 * np.exp(-t * 9) + 300; return norm(np.sign(np.sin(np.cumsum(2 * np.pi * f / SR))) * np.exp(-t * 7) * 0.6 + band(R.normal(size=len(t)), 2000, 8000) * np.exp(-t * 20) * 0.4)
def cheer(d=2.5, n=14, seed=9):
    r = np.random.default_rng(seed); out = np.zeros(int(d * SR))
    for k in range(n):
        tt_ = tt(r.uniform(0.6, 1.4)); f = r.uniform(220, 480) * (1 + 0.3 * tt_)
        v = band(np.sign(np.sin(np.cumsum(2 * np.pi * f / SR))) + r.normal(size=len(tt_)) * 0.2, 400, 2600) * np.minimum(1, tt_ / 0.05) * np.exp(-tt_ * 1.5)
        i = int(r.uniform(0, d - 1.4) * SR); out[i:i + len(v)] += v * r.uniform(0.4, 1)
    out += band(r.normal(size=len(out)), 300, 3000) * 0.15 * np.exp(-tt(d) * 0.8)
    return norm(out)
def scratch(d=0.5):
    t = tt(d); f = 600 + 500 * np.sin(2 * np.pi * 6 * t); return norm(band(R.normal(size=len(t)), 300, 3000) * np.abs(np.sin(np.cumsum(2 * np.pi * f / SR))) * np.exp(-t * 3))

# ---------------------------------------------------------------- music
voice = None
with wave.open(os.path.join(HERE, "assets", "voice.wav")) as v:
    voice = np.frombuffer(v.readframes(v.getnframes()), np.int16) / 32768.0
TS = dict(started=w("it"), hold=w("hold"), neighbors=w("he"), but=w("but"), then=w("then"), against=w("against"), lets=w("let's"), so=w("so"),
          well=w("well"), human=w("they", 7))
DROP, IMPACT = S(37.17), S(49.67)
M = MU.Music(T.dur, 120, 0.17)
MUSIC_ONLY_IN_BREAK = True     # owner: no background music under the voice, only the monster's wild dance break
for sec in ([(BRK_AT, S(5.05), "battle")] if MUSIC_ONLY_IN_BREAK else [(0, BRK_AT, "groove"), (BRK_AT, S(5.05), "battle"), (S(5.05), TS["started"] - 0.05, "groove"), (TS["started"] - 0.05, S(9.57), "break"), (S(9.57), TS["neighbors"], "villain"), (TS["neighbors"], TS["but"], "sad"),
            (TS["but"], TS["then"], "fight"), (TS["then"], DROP, "build"), (DROP, TS["so"], "battle"), (TS["so"], IMPACT - 0.12, "pre"),
            (IMPACT, TS["well"] - 0.1, "happy"), (TS["well"], T.dur, "outro")]):
    M.section(*sec)
mus = M.render(voice=voice, duck=0.8, master=0.48)
g = np.ones(len(mus)); n0, n1 = int(0.2 * SR), int(3.6 * SR); g[n0:n1] = 0.4; g[n1:n1 + int(0.3 * SR)] = np.linspace(0.4, 1, int(0.3 * SR))   # whispered hook stays clear
T.put(mus * g, 0, 1.0)

# ---------------------------------------------------------------- effects
cuts = []  # whooshes on the whip cuts are added generously
for word, nth, g in [("zombie", 1, 0.35), ("except", 1, 0.3), ("still", 1, 0.3), ("shot", 1, 0.25), ("but", 1, 0.4), ("i", 1, 0.35), ("impossible", 1, 0.3),
                     ("because", 1, 0.3), ("and", 3, 0.3), ("let's", 1, 0.35), ("they", 3, 0.3), ("i", 2, 0.4), ("i", 3, 0.35), ("so", 1, 0.3), ("even", 3, 0.3)]:
    T.put(whoosh(0.45), w(word, nth) - 0.25, g)
T.put(groan(1.4, 80, 1), 0.0, 0.18)
T.put(MU.boom(1.2), 0.0, 0.7); T.put(MU.crash(1.4), 0.0, 0.35)                        # hook hit on frame 1
T.put(MU.crash(1.6), BRK_AT, 0.55); T.put(roar(1.0, 5, 8), BRK_AT + 0.05, 0.3); T.put(whoosh(0.45), BRK_AT + 0.25, 0.35)   # wild solo
T.put(boing(0.45), S(4.0), 0.5); T.put(thud(), S(4.92), 0.7)                                    # giant's head pops off and lands
T.put(groan(1.0, 70, 4), w("and") - 0.1, 0.5)                                            # "they don't bite" lurch
T.put(roar(1.4, 6, 5), w("dance") - 0.05, 0.35)
T.put(crack(0.5), S(7.62), 0.6); T.put(crack(0.4), S(8.3), 0.4)                                # lightning
T.put(zap(0.35), w("shot") + 0.02, 0.5); T.put(pop(), w("shot") + 0.05, 0.4)
T.put(groan(1.2, 90, 6), w("and", 2) - 0.1, 0.45)
T.put(boing(0.45), w("i") + 0.25, 0.7); T.put(thud(), S(22.73), 0.8)                         # needle bends, freeze
T.put(boing(0.6), w("why") + 0.3, 0.7)
T.put(thud(140, 40, 0.5), w("strongest") + 0.42, 0.9); T.put(sparkle(), w("antidote") - 0.1, 0.45)
T.put(roar(2.2, 14, 7), w("army") + 0.3, 0.5); T.put(boom(1.5), w("army") - 0.1, 0.5)
T.put(MU.crash(2.0), DROP, 0.6); T.put(thud(), DROP, 0.8)
T.put(whoosh(0.6), w("i", 2) + 0.05, 0.5); T.put(thud(), w("i", 2) + 0.75, 0.6)
T.put(scratch(0.45), w("backwards") - 0.05, 0.4)
T.put(cheer(1.6, 8, 3), w("backwards") + 0.2, 0.25)
T.put(thud(120, 40, 0.4), w("nobody") + 0.25, 0.6)
T.put(sparkle(1.2), w("so") + 0.3, 0.4); T.put(riser(2.4, 300, 2400), IMPACT - 2.4, 0.25)
T.put(glass(1.0), IMPACT - 0.02, 0.7); T.put(MU.boom(2.5), IMPACT, 1.0)
T.put(sparkle(1.0), w("they", 6), 0.35)
T.put(cheer(3.0, 18, 11), w("they", 7) + 0.2, 0.5); T.put(sparkle(1.0), w("they", 7), 0.4)
T.put(cheer(3.0, 18, 13), w("now"), 0.35)
T.put(scratch(0.5), TS["well"] - 0.35, 0.55)
T.put(groan(1.6, 75, 21), w("almost") + 0.6, 0.5)
T.out *= 0.75
T.write()
