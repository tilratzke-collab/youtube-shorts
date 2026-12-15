"""Chatterbox (Resemble AI, MIT) probes on CPU: python chatterbox_probe.py OUTDIR [voice_ref.wav]
Uses the model's built-in default voice unless a reference clip of a voice we may use is given
(never a clip of another creator's or a real person's voice without their consent)."""
import os, sys, subprocess
import torch
from chatterbox.tts import ChatterboxTTS

out = sys.argv[1]; ref = sys.argv[2] if len(sys.argv) > 2 else None
os.makedirs(out, exist_ok=True)
torch.set_num_threads(4)
m = ChatterboxTTS.from_pretrained(device="cpu")
LINES = [("hook", "In this town!!! Everyone is looksmaxxing. Except... me!", 0.9, 0.3),
         ("story", "Nobody talks here. They just do this. My mom? Mewing. My teacher? Mewing. Even the mailman!", 0.6, 0.4)]
for name, text, ex, cfg in LINES:
    w = m.generate(text, audio_prompt_path=ref, exaggeration=ex, cfg_weight=cfg)
    raw = w.squeeze(0).numpy().astype("float32").tobytes()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(m.sr), "-ac", "1", "-i", "-",
                    "-af", "loudnorm=I=-15", "-b:a", "160k", f"{out}/{name}.mp3"], input=raw, check=True)
    print(f"{out}/{name}.mp3")
