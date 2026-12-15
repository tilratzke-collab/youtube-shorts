"""Cut the pauses out of the ElevenLabs voice-over and remap the word times.
   python tighten.py  -> assets/voice.wav, work/words.json"""
import json, subprocess, numpy as np, wave
SR = 44100
raw = subprocess.run(["ffmpeg","-loglevel","error","-i","work/voice_raw.mp3","-f","f32le","-ac","1","-ar",str(SR),"-"],capture_output=True,check=True).stdout
x = np.frombuffer(raw, np.float32).copy()
a = json.load(open("work/alignment.json"))
words, cur = [], None
for c, cs, ce in zip(a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]):
    if c.isspace():
        if cur: words.append(cur); cur = None
        continue
    if cur is None: cur = {"text": c, "start": cs, "end": ce}
    else: cur["text"] += c; cur["end"] = ce
if cur: words.append(cur)
# frame energy (10 ms)
hop = SR // 100
env = np.array([np.sqrt(np.mean(x[i:i+hop]**2)) for i in range(0, len(x)-hop, hop)])
thr = 0.012
KEEP = 0.05          # silence kept at a pause
cuts = []            # (start_s, end_s) removed
for w0, w1 in zip(words, words[1:]):
    lo, hi = w0["end"] - 0.12, w1["start"] + 0.12
    i0, i1 = int(lo*100), int(hi*100)
    quiet = env[i0:i1] < thr
    # longest quiet run inside the window
    best, run, bs = (0, 0), 0, 0
    for k, q in enumerate(quiet):
        if q:
            if run == 0: bs = k
            run += 1
            if run > best[1]-best[0]: best = (bs, bs+run)
        else: run = 0
    qs, qe = (i0+best[0])/100, (i0+best[1])/100
    if qe - qs > KEEP + 0.03:
        cuts.append((qs + KEEP/2, qe - KEEP/2))
# leading / trailing silence
nz = np.where(env > thr)[0]
head, tail = max(0, nz[0]/100 - 0.03), min(len(x)/SR, nz[-1]/100 + 0.15)
keep, t = [], head
for cs, ce in cuts:
    keep.append((t, cs)); t = ce
keep.append((t, tail))
out = []
fade = int(0.004*SR)
for ks, ke in keep:
    seg = x[int(ks*SR):int(ke*SR)].copy()
    if len(seg) > 2*fade:
        seg[:fade] *= np.linspace(0,1,fade); seg[-fade:] *= np.linspace(1,0,fade)
    out.append(seg)
y = np.concatenate(out)
def remap(tt):
    acc = 0.0
    for ks, ke in keep:
        if tt < ks: return acc
        if tt <= ke: return acc + tt - ks
        acc += ke - ks
    return acc
lead = 0.25   # a quarter second before the first word, so the first caption is not at 0
y = np.concatenate([np.zeros(int(lead*SR), np.float32), y])
y = y / max(1e-6, np.abs(y).max()) * 0.89   # peak about -1 dBFS
with wave.open("assets/voice.wav","wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype(np.int16).tobytes())
res = [{"id": f"w{i}", "text": wd["text"], "start": round(remap(wd["start"])+lead,3), "end": round(remap(wd["end"])+lead,3)} for i, wd in enumerate(words)]
json.dump(res, open("work/words.json","w"), ensure_ascii=False, indent=0)
print(f"{len(cuts)} Pausen gekürzt, Länge {len(y)/SR:.2f} s, letztes Wort endet {res[-1]['end']}")
