"""Free, realistic English voice with Chatterbox (Resemble AI, MIT licence), line by line ONCE, on CPU.

    /home/user/cbx/bin/python tools3d/chatterbox_tts.py EP [--nur 3,7]   # Chatterbox lives in its own venv (torch)
    python tools3d/kokoro_tts.py EP --align-only                         # word times via faster-whisper (main venv)
    python tools3d/voice2.py EP                                          # assemble voice.wav / words.json / lines.json

EP/text/lines.txt: SPEAKER | pause | [ex=0.25..1.2] text   (ex = Chatterbox emotion exaggeration, default 0.6)
EP/text/voices.json: {"HERO": "cbx:<semitones>", ...}  built-in voice, optional pitch shift per speaker
(optionally "cbx:<semitones>:<ref.wav>" with a reference clip of a voice we are allowed to use).
Output carries Chatterbox's inaudible Perth watermark (AI-generated marker).
"""
import json, os, re, subprocess, sys
import torch
from chatterbox.tts import ChatterboxTTS

ep = sys.argv[1]
nur = {int(v) for v in sys.argv[sys.argv.index("--nur") + 1].split(",")} if "--nur" in sys.argv else set()
V = json.load(open(f"{ep}/text/voices.json"))
torch.set_num_threads(os.cpu_count() or 4)
m = None
n = 0
for line in open(f"{ep}/text/lines.txt", encoding="utf-8"):
    if not line.strip() or line.startswith("#"): continue
    n += 1
    spk, _, text = [p.strip() for p in line.split("|", 2)]
    raw = f"{ep}/work/line_{n:02d}.mp3"
    if os.path.exists(raw) and n not in nur: continue
    ex = float((re.search(r"\[ex=([0-9.]+)\]", text) or [0, 0.6])[1])
    say = re.sub(r"\[[^\]]*\]", "", text).strip()
    parts = V[spk].split(":"); semi = float(parts[1]); ref = parts[2] if len(parts) > 2 else None
    if m is None: m = ChatterboxTTS.from_pretrained(device="cpu")
    print(f"Zeile {n} ({spk}, ex {ex}): {say}", flush=True)
    w = m.generate(say, audio_prompt_path=ref, exaggeration=ex, cfg_weight=0.3 if ex >= 0.8 else 0.45)
    af = f"rubberband=pitch={2 ** (semi / 12):.4f}:formant=shifted," if semi else ""
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(m.sr), "-ac", "1", "-i", "-",
                    "-af", af + "aresample=44100", "-b:a", "160k", raw], input=w.squeeze(0).numpy().astype("float32").tobytes(), check=True)
    for k in (f"{ep}/work/line_{n:02d}.json",):
        if os.path.exists(k): os.remove(k)
print("fertig")
