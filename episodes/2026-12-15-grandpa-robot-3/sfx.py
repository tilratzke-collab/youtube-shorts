"""SFX for Grandpa vs. the Robot – Part 3 (synthesised)."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools3d"))
from sfxkit import *
T = Track3(sys.argv)
for c in [1.31, 3.6, 4.71, 6.7, 8.91, 12.04, 19.38, 22.33, 27.5, 32.47, 33.77, 37.06, 41.08, 45.27, 47.61, 50.59, 53.6]:
    T.put(whoosh(0.45), c - 0.32, 0.12)
T.put(buzz(0.8, 110), 1.31, 0.07); T.put(beeps(3, 600, 0.2), 1.4, 0.05)
T.put(servo(1.6, 300, 1200), 6.75, 0.09); T.put(boing(0.5), 8.2, 0.1)
for k in range(10): T.put(knock(0.1)[:int(0.1 * SR)], 8.95 + k * 0.38, 0.12)   # wooden stairs
T.put(bed(9.0, 120, 500, 0.3), 12.04, 0.03)                                      # dusty room tone
for k in range(12): T.put(tick(0.03), 14.3 + k * 0.33, 0.05)                    # faint stuck ticking
T.put(tone([1046, 1318]), 18.1, 0.05)                                            # smile
T.put(thud(140, 70, 0.25), 19.4, 0.25); T.put(pop(), 20.72, 0.2)
T.put(pop(), 23.3, 0.2)
T.put(scribble(0.9), 24.75, 0.1)                                                 # filing
T.put(servo(0.5, 200, 150), 25.7, 0.06)                                         # bending creak
for k in range(4): T.put(knock(0.15), 26.55 + k * 0.17, 0.2)                    # tap tap
T.put(clatter(1.4, 14), 27.55, 0.08); T.put(riser(1.4, 300, 1200), 27.6, 0.03)
T.put(thud(200, 120, 0.2), 29.95, 0.3)                                           # gear clicks in
T.put(tick_tock(2200), 31.25, 0.35); T.put(tick_tock(1500), 32.05, 0.35)
for k in range(2, 4): T.put(tick_tock(2200 if k % 2 == 0 else 1500), 31.25 + k * 0.76, 0.2)
T.put(clockbell(4.0), 33.77, 0.35); T.put(clockbell(3.5, 147), 35.2, 0.22)
T.put(applause(4.0, 260), 39.92, 0.11); T.put(laugh(1.5, 6, 7), 40.1, 0.03)
T.put(servo(1.2, 250, 400), 41.1, 0.07)
T.put(beeps(4, 1500, 0.12), 43.1, 0.05); T.put(tone([784, 1046, 1318]), 44.3, 0.06)
T.put(thud(90, 50, 0.6), 45.4, 0.3); T.put(bed(0.8, 300, 2500, 0.2), 45.27, 0.04)   # shutter down
T.put(pop(), 49.65, 0.25); T.put(ding(), 49.7, 0.05)
T.put(bell(0.9), 51.2, 0.06); T.put(bell(0.9), 52.1, 0.05)                       # Grandpa's doorbell rings again
T.put(tone([523, 659, 784, 1046], 1.6, dec=3), 53.6, 0.07)
for p in [0.2, 1.31, 3.6, 20.72, 27.5, 32.78, 34.81, 45.27, 49.29, 53.6]: T.put(pop(), p, 0.15)
T.write()
