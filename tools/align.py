"""Word timings for captions and animation cues.

    python tools/align.py AUDIO text/display.txt words.json
(dialogue episodes: tools/dialog_tts.py calls this with the known line times)

display.txt has one sentence per line, spelled as it should appear on screen (the TTS text may use
phonetic respellings, captions never do). Sentence boundaries come from the pauses Piper puts between
sentences (the N-1 longest silences), word times inside a sentence from whisper, matched to the display
words; words whisper misheard are interpolated by length. Output: [{"w", "s", "e", "sent"}, ...].
"""
import json, os, re, subprocess, sys, difflib, statistics
from asr import transcribe, norm, sentences

def silences(path, noise="-40dB", d=0.25):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", f"silencedetect=noise={noise}:d={d}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                               capture_output=True, text=True).stdout)
    if len(en) < len(st): en.append(dur)
    return list(zip(st, en)), dur

def sentence_spans(path, n):
    sil, dur = silences(path)
    lead = next((e for s, e in sil if s <= 0.05), 0.0)
    tail = next((s for s, e in sil if e >= dur - 0.05), dur)
    inner = [(s, e) for s, e in sil if s > 0.05 and e < dur - 0.05]
    if len(inner) < n - 1:
        sys.exit(f"Nur {len(inner)} Pausen gefunden, {n - 1} nötig: stimmt die Satzzahl in display.txt mit dem Audio überein?")
    gaps = sorted(sorted(inner, key=lambda g: g[1] - g[0], reverse=True)[:n - 1])
    starts = [0.0 if lead < 0.3 else lead] + [e for s, e in gaps]
    ends = [s for s, e in gaps] + [tail]
    return list(zip(starts, ends))

SPK = re.compile(r"^([A-ZÄÖÜ][A-ZÄÖÜ0-9 \-]*):\s*(.+)$")

def main(audio, display, out_path, spans=None):
    """spans: known (start, end) per line (dialogue episodes, from dialog_tts.py); otherwise from the pauses.
    Lines of the form "SPRECHER: text" give every word a "spk" field."""
    txt, spk = [], []
    for line in sentences(display):
        m = SPK.match(line)
        spk.append(m.group(1).strip() if m else None); txt.append(m.group(2).strip() if m else line)
    spans = spans or sentence_spans(audio, len(txt))
    rates = [len(t) / max(b - a, 0.1) for (a, b), t in zip(spans, txt)]
    med = statistics.median(rates)
    for k, ((a, b), t, r) in enumerate(zip(spans, txt, rates)):
        flag = "  <-- prüfen: Satzgrenze?" if abs(r - med) / med > 0.45 else ""
        print(f"{k:2d} {a:6.2f}-{b:6.2f} {r:5.1f} Z/s  {t[:60]}{flag}")
    ww = [(w.start, w.end, norm(w.word)) for s in transcribe(audio, words=True) for w in s.words]
    out, matched = [], 0
    for k, ((a, b), sent) in enumerate(zip(spans, txt)):
        toks = sent.split()
        cand = [x for x in ww if a - 0.25 <= x[0] <= b + 0.1]
        st = [None] * len(toks)
        sm = difflib.SequenceMatcher(None, [norm(t) for t in toks], [c[2] for c in cand], autojunk=False)
        for blk in sm.get_matching_blocks():
            for j in range(blk.size):
                st[blk.a + j] = max(a, min(b, cand[blk.b + j][0])); matched += 1
        anchors = [(-1, a)] + [(i, s) for i, s in enumerate(st) if s is not None] + [(len(toks), b)]
        for (i0, t0), (i1, t1) in zip(anchors, anchors[1:]):
            if i1 - i0 <= 1: continue
            lens = [len(toks[i]) + 1 for i in range(i0 + 1, i1)]
            tot = sum(lens) + (len(toks[i0]) + 1 if i0 >= 0 else 0)
            cur = t0 + ((len(toks[i0]) + 1) / tot * (t1 - t0) if i0 >= 0 else 0)
            for i, L in zip(range(i0 + 1, i1), lens):
                st[i] = cur; cur += L / tot * (t1 - t0)
        st[0] = min(st[0], a + 0.05) if k else 0.0
        for i, t in enumerate(toks):
            e = st[i + 1] if i + 1 < len(toks) else b
            out.append({"w": t, "s": round(st[i], 3), "e": round(e, 3), "sent": k})
            if spk[k]: out[-1]["spk"] = spk[k]
    json.dump(out, open(out_path, "w"), ensure_ascii=False, indent=0)
    print(f"{len(out)} Wörter, {matched} direkt erkannt -> {out_path}")

if __name__ == "__main__":
    audio, display, out_path = sys.argv[1:4]
    # dialogue episode: use the exact line times dialog_tts.py stored next to words.json
    lj = os.path.join(os.path.dirname(os.path.abspath(out_path)), "lines.json")
    spans = [(l["s"], l["e"]) for l in json.load(open(lj))] if os.path.exists(lj) else None
    main(audio, display, out_path, spans)
