"""Emotion probes: same lines at rising Chatterbox exaggeration. python chatterbox_probe2.py OUTDIR"""
import os, sys, subprocess
import torch
from chatterbox.tts import ChatterboxTTS
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
torch.set_num_threads(os.cpu_count() or 4)
m = ChatterboxTTS.from_pretrained(device="cpu")
LINES = [("hook", "In this town!!! Everyone is looksmaxxing. Except... ME!"),
         ("mailman", "My mom? Mewing! My teacher? MEWING! Even... the MAILMAN!"),
         ("sandwich", "Because I'm eating a sandwich?!")]
for tag, ex, cfg, temp in [("a", 1.3, 0.3, 0.8), ("b", 1.8, 0.25, 0.9)]:
    for name, text in LINES:
        torch.manual_seed(7)
        w = m.generate(text, exaggeration=ex, cfg_weight=cfg, temperature=temp)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(m.sr), "-ac", "1", "-i", "-",
                        "-af", "loudnorm=I=-15", "-b:a", "160k", f"{out}/{name}-{tag}.mp3"],
                       input=w.squeeze(0).numpy().astype("float32").tobytes(), check=True)
        print(f"{name}-{tag}", flush=True)
