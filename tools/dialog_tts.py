"""Voice-over for dialogue episodes: every line in its speaker's free Piper voice.

    python tools/dialog_tts.py EP            # all lines
    python tools/dialog_tts.py EP --nur 3,7  # only re-synthesise these lines (0-based), keep the others

Input (episode folder EP):
  text/tts.txt     one line per utterance, "SPRECHER: text" (respelled for the voices)
  text/display.txt the same lines as they appear in the captions
  voices.json      speaker -> {"model", "speaker", "pitch", "length", "gain"} (see _doc in the example episode)
Output:
  audio/lines/NN.wav  each line on its own (kept so single lines can be redone)
  audio/voice.wav     all lines joined, 44.1 kHz mono
  lines.json          [{"i", "spk", "s", "e"}] exact line times in voice.wav
  words.json          word timings for captions/animation (with "spk"), via align.py
Only CC0 voices are allowed in voices/ (Thorsten, Thorsten-Emotional, Kerstin): see CLAUDE.md.
"""
import json, os, re, subprocess, sys, tempfile, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 44100
GAP, GAP_SAME = 0.32, 0.22          # pause between lines (speaker change / same speaker)
TARGET_RMS = 0.075                  # loudness all voices are matched to

def parse(path):
    out = []
    for line in open(path, encoding="utf-8"):
        line = line.strip()
        if not line: continue
        m = re.match(r"^([A-ZÄÖÜ][A-ZÄÖÜ0-9 \-]*):\s*(.+)$", line)
        if not m: sys.exit(f"Zeile ohne 'SPRECHER:' in {path}: {line}")
        out.append((m.group(1).strip(), m.group(2).strip()))
    return out

def read_wav(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def write_wav(path, x):
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32000).astype(np.int16).tobytes())

def synth(text, v, out):
    model = os.path.join(ROOT, "voices", v["model"] + ".onnx")
    if not os.path.exists(model): sys.exit(f"Stimme fehlt: {model} (tools/setup.sh)")
    with tempfile.TemporaryDirectory() as td:
        raw = os.path.join(td, "raw.wav")
        cmd = [sys.executable, "-m", "piper", "-m", model, "--length-scale", str(v.get("length", 1.0)),
               "--sentence-silence", "0.3", "-f", raw]
        if "speaker" in v: cmd += ["-s", str(v["speaker"])]
        subprocess.run(cmd, input=text + "\n", text=True, check=True, capture_output=True)
        af = [f"aresample={SR}"]
        if abs(v.get("pitch", 1.0) - 1.0) > 1e-3: af.append(f"rubberband=pitch={v['pitch']}:formant=shifted")
        # cut leading/trailing silence
        af += ["silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02",
               "areverse", "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05", "areverse"]
        tmp = os.path.join(td, "fx.wav")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", raw, "-af", ",".join(af), "-ac", "1", tmp], check=True)
        x = read_wav(tmp)
    # match loudness on the voiced part, then gain and a soft peak limit
    frames = x[: len(x) // 441 * 441].reshape(-1, 441)
    rms = np.sqrt((frames ** 2).mean(1))
    voiced = rms[rms > rms.max() * 0.1] if len(rms) else np.array([1e-3])
    x = x * (TARGET_RMS / max(np.sqrt((voiced ** 2).mean()), 1e-4)) * v.get("gain", 1.0)
    x = np.tanh(x * 1.1) / np.tanh(1.1) if np.abs(x).max() > 0.95 else x
    write_wav(out, x)

def main():
    ep = os.path.abspath(sys.argv[1])
    only = None
    if "--nur" in sys.argv: only = {int(k) for k in sys.argv[sys.argv.index("--nur") + 1].split(",")}
    voices = json.load(open(os.path.join(ep, "voices.json")))
    tts, disp = parse(os.path.join(ep, "text", "tts.txt")), parse(os.path.join(ep, "text", "display.txt"))
    if [s for s, _ in tts] != [s for s, _ in disp]:
        sys.exit("tts.txt und display.txt haben nicht dieselben Sprecher in derselben Reihenfolge")
    ld = os.path.join(ep, "audio", "lines"); os.makedirs(ld, exist_ok=True)
    for i, (spk, text) in enumerate(tts):
        if spk not in voices: sys.exit(f"Sprecher {spk} fehlt in voices.json")
        p = os.path.join(ld, f"{i:02d}.wav")
        if only is None or i in only or not os.path.exists(p):
            synth(text, voices[spk], p); print(f"{i:2d} {spk:11s} {text[:60]}")
    parts, lines, t = [], [], 0.25
    parts.append(np.zeros(int(0.25 * SR), np.float32))
    for i, (spk, _) in enumerate(tts):
        x = read_wav(os.path.join(ld, f"{i:02d}.wav"))
        if i:
            g = GAP_SAME if spk == tts[i - 1][0] else GAP
            parts.append(np.zeros(int(g * SR), np.float32)); t += g
        lines.append({"i": i, "spk": spk, "s": round(t, 3), "e": round(t + len(x) / SR, 3)})
        parts.append(x); t += len(x) / SR
    parts.append(np.zeros(int(0.6 * SR), np.float32))
    write_wav(os.path.join(ep, "audio", "voice.wav"), np.concatenate(parts))
    json.dump(lines, open(os.path.join(ep, "lines.json"), "w"), ensure_ascii=False, indent=0)
    print(f"Voiceover: {t + 0.6:.1f} s, {len(lines)} Zeilen")
    sys.path.insert(0, os.path.join(ROOT, "tools"))
    import align
    align.main(os.path.join(ep, "audio", "voice.wav"), os.path.join(ep, "text", "display.txt"),
               os.path.join(ep, "words.json"), spans=[(l["s"], l["e"]) for l in lines])

if __name__ == "__main__":
    main()
