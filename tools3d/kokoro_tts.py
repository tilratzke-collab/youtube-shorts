"""Free, local English voices with Kokoro-82M (Apache-2.0), synthesised line by line ONCE.

    python tools3d/kokoro_tts.py EP            # synthesise missing lines into EP/work/, then run voice2.py to assemble
    python tools3d/kokoro_tts.py EP --nur 3,7  # redo only these lines (1-based)

EP/text/voices.json: {"HERO": "kokoro:<voice>:<speed>", ...}, e.g. "kokoro:am_puck:1.08".
Model + voices: onnx-community/Kokoro-82M-v1.0-ONNX on Hugging Face (downloaded to ~/.cache/kokoro).
Per line it writes work/line_NN.mp3 and work/line_NN.json in the same character-alignment format as the ElevenLabs
lines (word times from faster-whisper, mapped onto the script words), so tools3d/voice2.py assembles both alike.
"""
import difflib, json, os, re, subprocess, sys
import numpy as np

CACHE = os.path.expanduser("~/.cache/kokoro")
REPO = "onnx-community/Kokoro-82M-v1.0-ONNX"
SR = 24000


def fetch(f):
    from huggingface_hub import hf_hub_download
    return hf_hub_download(REPO, f, local_dir=CACHE)


def kokoro_voice(name):
    """Kokoro style vectors: voices/<name>.bin is float32 [510, 1, 256]."""
    return np.fromfile(fetch(f"voices/{name}.bin"), dtype=np.float32).reshape(-1, 1, 256)


_K = None
def synth(text, name, speed):
    global _K
    from kokoro_onnx import Kokoro
    if _K is None:
        # kokoro-onnx wants a voices file; we pass style vectors directly instead
        dummy = os.path.join(CACHE, "voices-empty.npz")
        if not os.path.exists(dummy): os.makedirs(CACHE, exist_ok=True); np.savez(dummy)
        _K = Kokoro(fetch("onnx/model.onnx"), dummy)
    audio, sr = _K.create(text, voice=kokoro_voice(name), speed=speed, lang="en-us")
    return audio.astype(np.float32), sr


def align(wav16k, text):
    """faster-whisper word times mapped onto the script's words -> ElevenLabs-style character alignment."""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "tools"))
    import asr
    segs, _ = asr.model().transcribe(wav16k, language="en", beam_size=5, word_timestamps=True)
    heard = [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
    script = text.split()
    n = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
    sm = difflib.SequenceMatcher(a=[n(w) for w in script], b=[n(h[0]) for h in heard], autojunk=False)
    times = [None] * len(script)
    for tag, a0, a1, b0, b1 in sm.get_opcodes():
        if tag == "equal":
            for k in range(a1 - a0): times[a0 + k] = heard[b0 + k][1:]
        elif tag == "replace" and b1 > b0:
            s, e = heard[b0][1], heard[b1 - 1][2]
            for k in range(a1 - a0): times[a0 + k] = (s + (e - s) * k / (a1 - a0), s + (e - s) * (k + 1) / (a1 - a0))
    # fill gaps by interpolation between known neighbours
    total = len(wav16k) / 16000
    for i in range(len(times)):
        if times[i] is None:
            prev = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
            nxt = next((times[j][0] for j in range(i + 1, len(times)) if times[j]), total)
            times[i] = (prev, max(prev + 0.05, min(nxt, prev + 0.4)))
    chars, cs, ce = [], [], []
    for k, (w, (s, e)) in enumerate(zip(script, times)):
        for i, c in enumerate(w):
            chars.append(c); cs.append(s + (e - s) * i / len(w)); ce.append(s + (e - s) * (i + 1) / len(w))
        if k < len(script) - 1: chars.append(" "); cs.append(e); ce.append(e)
    return {"characters": chars, "character_start_times_seconds": cs, "character_end_times_seconds": ce}


if __name__ == "__main__":
    ep = sys.argv[1]
    nur = {int(v) for v in sys.argv[sys.argv.index("--nur") + 1].split(",")} if "--nur" in sys.argv else set()
    V = json.load(open(f"{ep}/text/voices.json"))
    only_align = "--align-only" in sys.argv     # lines made elsewhere (e.g. chatterbox_tts.py): just add the word times
    os.makedirs(f"{ep}/work", exist_ok=True)
    n = 0
    for line in open(f"{ep}/text/lines.txt", encoding="utf-8"):
        if not line.strip() or line.startswith("#"): continue
        n += 1
        spk, _, text = [p.strip() for p in line.split("|", 2)]
        raw, al = f"{ep}/work/line_{n:02d}.mp3", f"{ep}/work/line_{n:02d}.json"
        if only_align:
            if os.path.exists(raw) and not os.path.exists(al):
                x16 = np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", raw, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                                                   capture_output=True, check=True).stdout, np.float32)
                json.dump(align(x16, re.sub(r"\[[^\]]*\]", "", text).strip()), open(al, "w")); print("Zeitstempel", n)
            continue
        if os.path.exists(raw) and n not in nur: continue
        _, name, speed = V[spk].split(":")
        print(f"Zeile {n} ({spk}, {name}): {text}")
        a, sr = synth(re.sub(r"\[[^\]]*\]", "", text).strip(), name, float(speed))
        wav = f"{ep}/work/line_{n:02d}.wav"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-",
                        "-ar", "44100", "-b:a", "160k", raw], input=a.tobytes(), check=True)
        x16 = np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", raw, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                                           capture_output=True, check=True).stdout, np.float32)
        json.dump(align(x16, re.sub(r"\[[^\]]*\]", "", text).strip()), open(al, "w"))
    print("fertig; jetzt: python tools3d/voice2.py", ep)
