"""Compare what Whisper hears on the voice vs. the mix (English). python tools3d/check_en.py voice.wav mix.wav"""
import re, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools"))
import asr
m = asr.model()
res = []
for f in sys.argv[1:]:
    segs, _ = m.transcribe(asr.load16k(f), language="en"); txt = " ".join(s.text for s in segs)
    words = [re.sub(r"[^a-z0-9']", "", w.lower()) for w in txt.split()]; res.append(set(words)); print(f"{os.path.basename(f)}: {len(words)} words | {txt.strip()[:400]}")
if len(res) == 2: print("missing in mix:", sorted(res[0] - res[1])[:30])
