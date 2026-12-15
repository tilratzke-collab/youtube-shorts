"""SFX for Grandpa vs. the Robot – Part 2 (synthesised)."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools3d"))
from sfxkit import *
T = Track3(sys.argv)
T.put(applause(2.6), 0.0, 0.07); T.put(tone([784, 988, 1175]), 0.3, 0.07)
for c in [3.05, 5.24, 9.54, 13.32, 20.14, 24.72, 30.5, 32.34, 34.42, 37.61, 41.5, 46.39, 48.85, 52.9]:
    T.put(whoosh(0.45), c - 0.32, 0.13)
T.put(murmur(2.0), 3.05, 0.045)
T.put(servo(0.8, 300, 900), 6.1, 0.1); T.put(servo(0.5), 7.42, 0.1); T.put(beeps(3, 1900), 8.3, 0.05)
for k in range(4): T.put(knock(0.12), 9.6 + k * 0.33, 0.12)   # footsteps
T.put(pf := thud(160, 90, 0.25), 11.5, 0.25)                    # toolbox clunk
T.put(bell(1.0), 13.35, 0.08); T.put(bell(1.0), 20.16, 0.08)    # round bell
T.put(clatter(1.2, 24), 15.24, 0.13); T.put(ding(), 16.43, 0.08); T.put(applause(0.9, 60), 16.5, 0.05)
for k in range(6): T.put(tick(0.04), 17.3 + k * 0.17, 0.25)     # slow pliers
T.put(ding(990), 18.21, 0.05)
T.put(laugh(1.3, 6, 2), 18.96, 0.075)
T.put(clatter(2.3, 30), 24.72, 0.12)
for k in range(10): T.put(pop(), 24.8 + k * 0.17, 0.12)
T.put(ding(), 27.13, 0.08)
for k, f in enumerate([523, 659, 784, 659, 523, 587]): T.put(tone([f], 0.25, dec=8)[:int(0.25 * SR)], 27.3 + k * 0.27, 0.035)  # radio jingle
T.put(bed(1.6, 2000, 5000, 0.2), 28.0, 0.02)                    # static
T.put(thud(), 30.5, 0.3); T.put(applause(1.7), 30.55, 0.07); T.put(laugh(1.5, 5, 4), 30.8, 0.04)
T.put(boing(0.6), 32.6, 0.12); T.put(thud(70, 30, 0.5), 33.2, 0.3)
for k in range(16): T.put(knock(0.08)[:int(0.08 * SR)], 34.45 + k * 0.1, 0.08)   # drum roll
T.put(thud(), 35.08, 0.25)
T.put(riser(1.0, 200, 700), 36.6, 0.04)
T.put(servo(0.4, 500, 250), 41.3, 0.08); T.put(bed(3.0, 900, 2500, 0.6), 41.5, 0.03); T.put(beeps(6, 1400, 0.15), 41.7, 0.04); T.put(beeps(6, 1600, 0.15), 43.0, 0.04)
T.put(buzz(1.0, 160), 45.4, 0.07)
T.put(buzz(0.6, 110), 46.39, 0.1); T.put(boom(1.0), 46.39, 0.18); T.put(clatter(1.2, 16), 46.5, 0.08)
T.put(beeps(3, 600, 0.2), 47.3, 0.06)
T.put(murmur(1.0), 48.1, 0.05)
T.put(thud(120, 60, 0.3), 49.2, 0.25); T.put(tick(0.05), 50.6, 0.4)
T.put(sting(), 50.78, 0.35); T.put(riser(1.6, 150, 900), 52.9, 0.05); T.put(thud(80, 40, 0.8), 54.6, 0.32)
for p in [0.2, 13.32, 15.3, 17.3, 20.14, 30.5, 34.42, 39.45, 46.39, 53.1, 53.25]: T.put(pop(), p, 0.16)
T.write()
