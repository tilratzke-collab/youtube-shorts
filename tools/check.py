"""Intelligibility check: what does whisper hear?

    python tools/check.py AUDIO [text/display.txt]

With display.txt it lists, sentence by sentence, the words whisper heard differently. A word that is
misheard on the voice track usually means Thorsten mispronounces it: respell it in text/tts.txt
(e.g. "Flug-zeug-Fenster", "Dschets", "de Häwilländ Kommitt") and synthesise again. Run it on the final
mix too: it must hear the same words as on the voice track, otherwise the effects are too loud.
"""
import re, sys, difflib
from asr import transcribe, norm, sentences

audio = sys.argv[1]
segs = transcribe(audio)
heard = " ".join(s.text.strip() for s in segs)
print("Gehört:", heard)
if len(sys.argv) > 2:
    # dialogue episodes: drop the "SPRECHER:" labels, they are not spoken
    lines = [re.sub(r"^[A-ZÄÖÜ][A-ZÄÖÜ0-9 \-]*:\s*", "", l) for l in sentences(sys.argv[2])]
    want = [w for line in lines for w in line.split()]
    hw = heard.split()
    sm = difflib.SequenceMatcher(None, [norm(w) for w in want], [norm(w) for w in hw], autojunk=False)
    ok = sum(b.size for b in sm.get_matching_blocks())
    print(f"\nTreffer: {ok}/{len(want)} Wörter ({100 * ok / max(1, len(want)):.0f} %)")
    for op, a0, a1, b0, b1 in sm.get_opcodes():
        if op != "equal":
            print(f"  Skript: {' '.join(want[a0:a1]) or '-':40s} gehört: {' '.join(hw[b0:b1]) or '-'}")
