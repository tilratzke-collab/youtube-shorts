"""Sound effects for the airplane-window Short.  python sfx.py words.json DURATION OUT.wav"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
from sfx import *

T = Track(sys.argv); wt = T.wt
CUT = [8.28, 15.5, 25.8, 33.8, 39.7]
for c in CUT: T.put(whoosh(0.55), c - 0.42, 0.26)
T.put(thud(140, 60, .3), 0.05, 0.30); T.put(thud(140, 60, .3), 0.35, 0.30)
T.put(thud(120, 45, .5), wt("1954"), 0.42)
T.put(boom(), wt("zerbrochen"), 0.62)
T.put(tone([660, 990], .5, 8), wt("niemand") - 0.4, 0.10)
T.put(bed(CUT[1] - CUT[0], 40, 300, .2), CUT[0], 0.10); T.put(bed(CUT[1] - CUT[0], 500, 1400, .3), CUT[0], 0.035)
T.put(whoosh(0.5), wt("Comet") - 0.2, 0.16)
feuer = wt("Feuer"); falsch = min(feuer + 0.45, CUT[1] - 0.55)
T.put(thud(100, 40, .45), falsch, 0.5)
T.put(bed(CUT[2] - CUT[1], 30, 300, .5), CUT[1], 0.07)
T.put(crack(), wt("reißt", 1), 0.5); T.put(boom(1.0), wt("reißt", 1), 0.25)
T.put(tone([1320, 1980], .4, 9), wt("Ecke", 1, sent=9) - 0.1, 0.10)
for k in range(13):
    b = 26.0 + 0.62 * k            # heartbeat pulses, same as BEATS in render.py
    if b < CUT[3]: T.put(thud(70, 40, .18), b, 0.16)
T.put(tear(), wt("reißt", 2) - 0.05, 0.30)
T.put(tone([220, 233], .3, 10), wt("reißt", 2) + 0.55, 0.10)
T.put(tone([1318, 1760, 2637], .7, 5), wt("hält") - 0.05, 0.12)
T.put(tone([880, 1320, 1760], 1.0, 3), wt("Fenster", 1, sent=15) + 0.2, 0.08)
T.put(thud(110, 40, .45), wt("Untersuchungsbericht"), 0.5)
T.write()
