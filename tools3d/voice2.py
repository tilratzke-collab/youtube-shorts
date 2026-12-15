"""Multi-voice, emotional ElevenLabs voice-over (eleven_v3 with [delivery] tags), synthesised line by line ONCE.

    python tools3d/voice2.py EP            # synthesise missing lines, then assemble
    python tools3d/voice2.py EP --nur 3,7  # re-buy only these lines (1-based), costs credits again

EP/text/lines.txt:  SPEAKER | pause after (s) | text with [tags]     (# = comment)
Voices: VOICES below (speaker -> voice id). Per line: work/line_NN.mp3 + work/line_NN.json (raw, committed, never re-bought).
Writes EP/assets/voice.wav (lead 0.25 s, internal pauses capped, peak -1 dBFS), EP/words.json [{id, text, start, end, spk}]
and EP/lines.json [{spk, start, end, text}].
"""
import base64, json, os, re, subprocess, sys, wave
import numpy as np

VOICES = {"HERO": "TX3LPaxmHKxFdv7VOQHJ",   # Liam: young, energetic
          "DOC": "N2lVS1w4EtoT3dr4eOWO",    # Callum: husky, villain
          "NARR": "nPczCjzI2devNBz1zQrb"}   # Brian
MODEL = "eleven_v3"
# optional per-episode override: EP/text/voices.json {"HERO": "<voice id>", ..., "_stability": 0.5}
SR = 44100

def synth(text, voice, raw, align, stability=0.5):
    body = json.dumps({"text": text, "model_id": MODEL, "voice_settings": {"stability": stability, "similarity_boost": 0.8}})
    out = subprocess.run(["curl", "-sS", "--fail-with-body", "-X", "POST",
                          f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128",
                          "-H", "xi-api-key: dummy", "-H", "Content-Type: application/json", "--data-binary", "@-"],
                         input=body.encode(), capture_output=True)
    if out.returncode: sys.exit("ElevenLabs-Fehler: " + out.stdout.decode()[:400] + out.stderr.decode()[:400])
    j = json.loads(out.stdout)
    open(raw, "wb").write(base64.b64decode(j["audio_base64"]))
    json.dump(j.get("alignment") or j.get("normalized_alignment"), open(align, "w"), ensure_ascii=False)
    print(f"  {len(text)} Zeichen vertont")

def decode(path):
    return np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                                        capture_output=True, check=True).stdout, np.float32).copy()

def words_of(a):
    """Spoken words with times; text inside [brackets] is dropped."""
    out, cur, tag = [], None, 0
    for c, cs, ce in zip(a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]):
        if c == "[": tag += 1; continue
        if c == "]": tag = max(0, tag - 1); continue
        if tag: continue
        if c.isspace():
            if cur: out.append(cur); cur = None
            continue
        if cur is None: cur = {"text": c, "start": cs, "end": ce}
        else: cur["text"] += c; cur["end"] = ce
    if cur: out.append(cur)
    return [w for w in out if re.search(r"[A-Za-z0-9]", w["text"])]

def tighten_line(x, words, maxgap=0.32, thr=0.012):
    """Trim head/tail silence and cap silent gaps inside the line; returns (audio, remap fn)."""
    hop = SR // 100
    env = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
    loud = env > thr
    nz = np.where(loud)[0]
    head, tail = max(0, nz[0] / 100 - 0.03), min(len(x) / SR, nz[-1] / 100 + 0.12)
    cuts, k = [], int(head * 100)
    while k < min(len(loud), int(tail * 100)):
        if not loud[k]:
            j = k
            while j < len(loud) and not loud[j]: j += 1
            if (j - k) / 100 > maxgap + 0.03: cuts.append((k / 100 + maxgap / 2, j / 100 - maxgap / 2))
            k = j
        else: k += 1
    keep, t = [], head
    for cs, ce in cuts: keep.append((t, cs)); t = ce
    keep.append((t, tail))
    fade, segs = int(0.004 * SR), []
    for ks, ke in keep:
        s = x[int(ks * SR):int(ke * SR)].copy()
        if len(s) > 2 * fade: s[:fade] *= np.linspace(0, 1, fade); s[-fade:] *= np.linspace(1, 0, fade)
        segs.append(s)
    def remap(tt):
        acc = 0.0
        for ks, ke in keep:
            if tt < ks: return acc
            if tt <= ke: return acc + tt - ks
            acc += ke - ks
        return acc
    return np.concatenate(segs), remap

if __name__ == "__main__":
    ep = sys.argv[1]
    nur = {int(v) for v in sys.argv[sys.argv.index("--nur") + 1].split(",")} if "--nur" in sys.argv else set()
    os.makedirs(f"{ep}/work", exist_ok=True); os.makedirs(f"{ep}/assets", exist_ok=True)
    if os.path.exists(f"{ep}/text/voices.json"): VOICES.update(json.load(open(f"{ep}/text/voices.json")))
    L = []
    for line in open(f"{ep}/text/lines.txt", encoding="utf-8"):
        if not line.strip() or line.startswith("#"): continue
        spk, gap, text = [p.strip() for p in line.split("|", 2)]
        L.append((spk, float(gap), text))
    lead, out, W, LJ, t = 0.25, [np.zeros(int(0.25 * SR), np.float32)], [], [], 0.25
    for n, (spk, gap, text) in enumerate(L, 1):
        raw, align = f"{ep}/work/line_{n:02d}.mp3", f"{ep}/work/line_{n:02d}.json"
        if not os.path.exists(raw) or n in nur:
            print(f"Zeile {n} ({spk}): {text}")
            synth(text, VOICES[spk], raw, align, VOICES.get("_stability", 0.5))
        x = decode(raw); ws = words_of(json.load(open(align)))
        y, remap = tighten_line(x, ws)
        y = y / max(1e-6, np.abs(y).max()) * 0.89
        for w in ws:
            W.append({"id": f"w{len(W)}", "text": w["text"], "start": round(t + remap(w["start"]), 3), "end": round(t + remap(w["end"]), 3), "spk": spk})
        LJ.append({"spk": spk, "start": round(t, 3), "end": round(t + len(y) / SR, 3), "text": text})
        out.append(y); t += len(y) / SR
        out.append(np.zeros(int(gap * SR), np.float32)); t += gap
    y = np.concatenate(out)
    with wave.open(f"{ep}/assets/voice.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype(np.int16).tobytes())
    json.dump(W, open(f"{ep}/words.json", "w"), ensure_ascii=False, indent=0)
    json.dump(LJ, open(f"{ep}/lines.json", "w"), ensure_ascii=False, indent=1)
    print(f"Stimme {len(y) / SR:.2f} s, {len(W)} Wörter, {len(L)} Zeilen")
