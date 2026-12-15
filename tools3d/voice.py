"""ElevenLabs voice-over (once) + pause tightening for the 3D story Shorts.

    python tools3d/voice.py EP [--lang en]  # synthesise EP/text/script.txt once, then tighten
    python tools3d/voice.py EP --nur-kuerzen   # only re-run the tightening on the saved raw file

Writes EP/work/voice_raw.mp3 + EP/work/alignment.json (raw ElevenLabs output, committed, never re-bought),
EP/assets/voice.wav (pauses shortened: 60 ms in a sentence, 420 ms between sentences; 0.25 s lead, peak -1 dBFS) and EP/words.json
([{id, text, start, end}] in the tightened time).

The key is injected by the session proxy (dummy header here). Costs ElevenLabs credits: the owner
approved daily use (one synthesis per Short). Never synthesise again when work/voice_raw.mp3 exists.
"""
import base64, json, os, subprocess, sys, wave
import numpy as np

VOICE = "nPczCjzI2devNBz1zQrb"      # "Brian"
MODEL = "eleven_multilingual_v2"
SETTINGS = {"stability": 0.5, "similarity_boost": 0.75, "speed": 1.08}
SR = 44100

def synth(text, raw, align, lang="en"):
    body = json.dumps({"text": text, "model_id": MODEL, "language_code": lang, "voice_settings": SETTINGS})
    out = subprocess.run(["curl", "-sS", "--fail-with-body", "-X", "POST",
                          f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128",
                          "-H", "xi-api-key: dummy", "-H", "Content-Type: application/json", "--data-binary", "@-"],
                         input=body.encode(), capture_output=True)
    if out.returncode: sys.exit("ElevenLabs-Fehler: " + out.stdout.decode()[:400] + out.stderr.decode()[:400])
    j = json.loads(out.stdout)
    open(raw, "wb").write(base64.b64decode(j["audio_base64"]))
    json.dump(j["alignment"], open(align, "w"), ensure_ascii=False)
    print(f"ElevenLabs: {len(text)} Zeichen vertont")

def tighten(raw, align, wav_out, words_out, keep=0.06, keep_comma=0.16, keep_sentence=0.42, lead=0.25, thr=0.012):
    """Pauses: inside a sentence 60 ms, after a comma 160 ms, after . ? ! : 420 ms (story rhythm)."""
    x = np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", raw, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                                     capture_output=True, check=True).stdout, np.float32).copy()
    a = json.load(open(align))
    words, cur = [], None
    for c, cs, ce in zip(a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]):
        if c.isspace():
            if cur: words.append(cur); cur = None
            continue
        if cur is None: cur = {"text": c, "start": cs, "end": ce}
        else: cur["text"] += c; cur["end"] = ce
    if cur: words.append(cur)
    hop = SR // 100
    env = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
    cuts = []
    for w0, w1 in zip(words, words[1:]):
        i0, i1 = int((w0["end"] - 0.12) * 100), int((w1["start"] + 0.12) * 100)
        quiet = env[max(0, i0):i1] < thr
        best, run, bs = (0, 0), 0, 0
        for k, q in enumerate(quiet):
            if q:
                if run == 0: bs = k
                run += 1
                if run > best[1] - best[0]: best = (bs, bs + run)
            else: run = 0
        qs, qe = (max(0, i0) + best[0]) / 100, (max(0, i0) + best[1]) / 100
        k = keep_sentence if w0["text"][-1] in ".?!:" else keep_comma if w0["text"][-1] in ",;" else keep
        if qe - qs > k + 0.03: cuts.append((qs + k / 2, qe - k / 2))
    nz = np.where(env > thr)[0]
    head, tail = max(0, nz[0] / 100 - 0.03), min(len(x) / SR, nz[-1] / 100 + 0.15)
    keepr, t = [], head
    for cs, ce in cuts: keepr.append((t, cs)); t = ce
    keepr.append((t, tail))
    fade, out = int(0.004 * SR), []
    for ks, ke in keepr:
        s = x[int(ks * SR):int(ke * SR)].copy()
        if len(s) > 2 * fade: s[:fade] *= np.linspace(0, 1, fade); s[-fade:] *= np.linspace(1, 0, fade)
        out.append(s)
    y = np.concatenate([np.zeros(int(lead * SR), np.float32)] + out)
    y = y / max(1e-6, np.abs(y).max()) * 0.89
    with wave.open(wav_out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype(np.int16).tobytes())
    def remap(tt):
        acc = 0.0
        for ks, ke in keepr:
            if tt < ks: return acc
            if tt <= ke: return acc + tt - ks
            acc += ke - ks
        return acc
    res = [{"id": f"w{i}", "text": wd["text"], "start": round(remap(wd["start"]) + lead, 3), "end": round(remap(wd["end"]) + lead, 3)} for i, wd in enumerate(words)]
    json.dump(res, open(words_out, "w"), ensure_ascii=False, indent=0)
    print(f"{len(cuts)} Pausen gekürzt, Länge {len(y) / SR:.2f} s, {len(res)} Wörter")

if __name__ == "__main__":
    ep = sys.argv[1]
    os.makedirs(f"{ep}/work", exist_ok=True); os.makedirs(f"{ep}/assets", exist_ok=True)
    raw, align = f"{ep}/work/voice_raw.mp3", f"{ep}/work/alignment.json"
    if "--nur-kuerzen" not in sys.argv:
        if os.path.exists(raw): sys.exit("work/voice_raw.mp3 gibt es schon: nicht neu kaufen (--nur-kuerzen nutzen)")
        text = " ".join(l.strip() for l in open(f"{ep}/text/script.txt", encoding="utf-8") if l.strip())
        lang = sys.argv[sys.argv.index("--lang") + 1] if "--lang" in sys.argv else "en"
        synth(text, raw, align, lang)
    tighten(raw, align, f"{ep}/assets/voice.wav", f"{ep}/words.json")
