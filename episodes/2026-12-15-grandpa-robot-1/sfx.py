"""SFX for Grandpa vs. the Robot – Part 1 (synthesised)."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools3d"))
from sfxkit import *
T = Track3(sys.argv)
for c in [1.25, 3.53, 9.21, 17.07, 18.64, 27.62, 31.32, 35.1, 38.29, 42.95, 47.84, 50.0]:
    T.put(whoosh(0.45), c - 0.32, 0.14)
T.put(knock(0.2), 0.3, 0.25); T.put(knock(0.2), 0.75, 0.2)        # hammer taps
T.put(bell(0.8), 1.6, 0.06)                                        # shop doorbell (still ringing in the old days)
for h in [3.62, 3.8]: T.put(knock(0.2), h, 0.3)
T.put(pop(), 3.95, 0.35); T.put(boing(0.3), 3.97, 0.1)             # toast pops
T.put(clatter(0.5, 26), 4.2, 0.12)                                 # spinning wheel
T.put(cuckoo(), 5.03, 0.12)
T.put(knock(0.2), 6.0, 0.2); T.put(tick(0.05), 7.0, 0.3)
T.put(buzz(0.5, 120), 10.06, 0.08); T.put(thud(), 10.06, 0.3)      # neon on
T.put(beeps(3, 1800), 12.13, 0.06)
T.put(servo(0.5), 12.8, 0.12); T.put(servo(0.4, 600, 300), 13.3, 0.08)
T.put(clatter(1.25, 22), 15.1, 0.14); T.put(ding(), 16.35, 0.08); T.put(pop(), 16.35, 0.25)
T.put(murmur(1.6), 17.07, 0.05)
T.put(crickets(1.4), 19.0, 0.05)
T.put(laugh(2.3, 4, 1), 21.9, 0.06)
T.put(thud(130, 60, 0.3), 28.27, 0.4)                              # poster slam
T.put(murmur(3.5), 31.3, 0.045)
T.put(tone([1046, 1318, 1568]), 33.9, 0.06)                        # golden wrench sparkle
T.put(servo(0.5, 250, 450), 35.1, 0.08); T.put(beeps(8, 1600, 0.1), 35.85, 0.05)
T.put(crickets(1.3), 36.96, 0.06)
T.put(scribble(1.1), 39.9, 0.07)
T.put(beeps(2, 2200, 0.12), 42.02, 0.06)
T.put(laugh(2.2, 7, 3), 42.95, 0.075)
T.put(sting(), 47.84, 0.35)
T.put(riser(1.6, 150, 900), 50.0, 0.05); T.put(thud(80, 40, 0.8), 51.7, 0.35)
for p in [0.2, 2.43, 12.77, 16.11, 31.32, 33.85, 49.4, 49.55]: T.put(pop(), p, 0.18)
for s in [2.43, 16.11, 31.32, 49.55]: T.put(thud(), s, 0.22)
T.write()
