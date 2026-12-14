"""Sound effects for "Der Hahn vor Gericht".  python sfx.py words.json DURATION OUT.wav"""
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
from sfx import *

T = Track(sys.argv); wt, S0 = T.wt, T.sent_start
CUT = [S0(2) - 0.12, S0(3) - 0.14, S0(4) - 0.14, S0(6) - 0.12, S0(10) - 0.12, S0(11) - 0.12]
for c in CUT: T.put(whoosh(0.55), c - 0.42, 0.22)

# hook: court room
T.put(bed(CUT[0], 60, 400, .3), 0, 0.05)
T.put(tone([660, 880], .5, 7), 0.05, 0.08)                         # "?" appears
T.put(thud(130, 55, .35), wt("kräht", sent=0), 0.32)                # ANKLAGE pill
T.put(whoosh(0.45), wt("Nachbarn", sent=0) - 0.35, 0.16)            # neighbour slides in
T.put(tone([233, 220], .45, 6), wt("tausend", sent=0), 0.12)       # -1.000 €
T.put(tear(0.6), wt("tausend", sent=0) + 0.05, 0.12)                # bills flutter away
T.put(thud(90, 40, .4), S0(1), 0.22)                                # Kikeriki shake

# island
T.put(bed(CUT[1] - CUT[0], 40, 900, .5), CUT[0], 0.06)              # sea
T.put(birds(CUT[1] - CUT[0], 5, 1), CUT[0], 0.05)
T.put(pop(), wt("Maurice", sent=2) - 0.05, 0.16)
T.put(pop(), wt("Île") - 0.1, 0.16)
T.put(birds(1.0, 2, 3), wt("kräht", sent=2) - 0.2, 0.04)

# bedroom
T.put(boing(), CUT[1] + 0.05, 0.16)

# houses
T.put(pop(), wt("Ferienhaus") - 0.05, 0.15)
T.put(whoosh(0.5), wt("verklagen", sent=4) - 0.2, 0.18)
T.put(thud(110, 45, .45), wt("Lärmbelästigung"), 0.45)
T.put(whoosh(0.45), S0(5) - 0.45, 0.12)                             # lawsuit flies off
T.put(birds(3.0, 3, 5), S0(5), 0.03)

# verdict
T.put(bed(CUT[4] - CUT[3], 60, 400, .3), CUT[3], 0.05)
T.put(thud(120, 45, .5), wt("2019"), 0.42)
T.put(pop(), wt("Rochefort") - 0.2, 0.15)
g = wt("abgewiesen"); T.put(knock(), g - 0.02, 0.6); T.put(thud(80, 40, .3), g, 0.3)
T.put(tone([1318, 1760, 2637], .7, 5), g + 0.15, 0.10)
T.put(cash(), wt("tausend", sent=8) - 0.05, 0.16); T.put(tear(0.6), wt("tausend", sent=8) + 0.1, 0.10)
T.put(boing(0.35), S0(9) - 0.05, 0.14)

# law
T.put(thud(120, 45, .5), wt("2021"), 0.42)
T.put(whoosh(0.5), wt("beschließt") - 0.25, 0.14)
T.put(thud(110, 45, .45), wt("Gesetz", sent=10), 0.42)
T.put(pop(), wt("Geräusche") - 0.1, 0.14); T.put(pop(), wt("Gerüche") - 0.1, 0.14)
T.put(pop(), wt("Hahnenschrei") - 0.12, 0.16)
k = wt("Kuhglocken"); T.put(bell(1.0), k - 0.1, 0.10); T.put(bell(0.8), k + 0.25, 0.07)
T.put(buzz(1.2), wt("Mist") - 0.1, 0.07)

# ending
T.put(tone([392, 494, 587], 1.6, 1.4), CUT[5] + 0.1, 0.06)          # quiet chord for Maurice
a = wt("Aber", sent=11)
T.put(whoosh(0.5), a - 0.35, 0.16); T.put(birds(T.dur - a, 5, 7), a, 0.05)
for i in range(4): T.put(pop(), a + 0.15 * i, 0.1)
T.put(pop(), wt("Gesetz", sent=11), 0.14)
T.put(thud(90, 40, .5), S0(12), 0.26)
T.write()
