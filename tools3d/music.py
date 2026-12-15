"""Self-synthesised music beds for the 3D story Shorts (no samples, no foreign music).

    from music import Music
    M = Music(dur=63, bpm=120, offset=0.17)        # beat grid: offset + k * 60/bpm
    M.section(0, 7.5, "groove")                    # styles: groove, break, villain, sad, fight, build, battle, pre, happy, outro
    x = M.render(voice=voice_array)                # ducked under the voice, mono float32 at 44.1 kHz

All instruments are additive/noise synthesis; deterministic (seeded).
"""
import numpy as np

SR = 44100
R = np.random.default_rng(7)

def tt(d): return np.arange(int(d * SR)) / SR
def midi(n): return 440.0 * 2 ** ((n - 69) / 12)

def lp_noise(n, lo=None, hi=None, seed=0):
    x = np.random.default_rng(seed).normal(size=n)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
    if lo: X[f < lo] = 0
    if hi: X[f > hi] = 0
    y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)

# ---------------------------------------------------------------- drums
def kick(d=0.42, f0=150, f1=44):
    t = tt(d); f = f1 + (f0 - f1) * np.exp(-t * 32); ph = np.cumsum(2 * np.pi * f / SR)
    y = np.sin(ph) * np.exp(-t * 7.5); y[:int(0.004 * SR)] += lp_noise(int(0.004 * SR), 1500, 8000, 1) * 0.5
    return np.tanh(y * 1.6) * 0.95
_SN = lp_noise(int(0.25 * SR), 900, 9000, 2)
def snare(d=0.25):
    t = tt(d); return (_SN[:len(t)] * np.exp(-t * 17) * 0.75 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 28) * 0.5)
_CL = lp_noise(int(0.2 * SR), 1000, 6000, 3)
def clap(d=0.2):
    t = tt(d); e = np.exp(-t * 22); for_k = np.zeros_like(t)
    for k in (0, 0.011, 0.022): for_k += (t >= k) * np.exp(-(t - k).clip(0) * 140)
    return _CL[:len(t)] * (e * 0.6 + for_k * 0.5)
_HH = lp_noise(int(0.3 * SR), 7000, 16000, 4)
def hat(d=0.06, open_=False):
    d = 0.22 if open_ else d; t = tt(d); return _HH[:len(t)] * np.exp(-t * (12 if open_ else 60)) * 0.5
def crash(d=2.0):
    t = tt(d); return lp_noise(len(t), 3000, 15000, 5) * np.exp(-t * 2.2) * 0.6
def boom(d=2.5):
    t = tt(d); f = 30 + 70 * np.exp(-t * 4); y = np.sin(np.cumsum(2 * np.pi * f / SR)) * np.exp(-t * 1.6)
    return np.tanh(1.5 * (y + lp_noise(len(t), 30, 400, 6) * np.exp(-t * 3) * 0.5))
def riser(d=2.0, f0=200, f1=2400):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d); ph = np.cumsum(2 * np.pi * f / SR)
    y = (np.sin(ph) + 0.4 * np.sin(2 * ph + 0.3)) * (t / d) ** 2 * 0.35 + lp_noise(len(t), 2000, 12000, 7) * (t / d) ** 3 * 0.35
    return y

# ---------------------------------------------------------------- tonal
def adsr(n, a=0.005, dcy=0.1, s=0.6, r=0.05):
    t = np.arange(n) / SR; d = n / SR
    e = np.where(t < a, t / a, s + (1 - s) * np.exp(-(t - a) / max(dcy, 1e-4)))
    return e * np.clip((d - t) / r, 0, 1)
def saw(f, d, harm=12, bright=1.0):
    t = tt(d); y = np.zeros_like(t)
    for k in range(1, harm + 1):
        if f * k > 16000: break
        y += np.sin(2 * np.pi * f * k * t) / k * (bright ** (k - 1))
    return y * 0.55
def sq(f, d, harm=9):
    t = tt(d); y = np.zeros_like(t)
    for k in range(1, harm + 1, 2):
        if f * k > 16000: break
        y += np.sin(2 * np.pi * f * k * t) / k
    return y * 0.7
def bass_note(n, d, bright=0.75):
    f = midi(n); y = saw(f, d, 10, bright) + 0.6 * np.sin(2 * np.pi * f / 2 * tt(d))
    return np.tanh(y * 1.3) * adsr(len(y), 0.004, 0.12, 0.55, 0.03) * 0.55
def lead_note(n, d):
    f = midi(n); t = tt(d); vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * t) * (t > 0.12)
    ph = np.cumsum(2 * np.pi * f * vib / SR); y = np.zeros_like(t)
    for k in range(1, 10, 2): y += np.sin(k * ph) / k
    y = y * 0.6 + 0.3 * np.sin(2 * ph)
    return y * adsr(len(t), 0.004, 0.09, 0.45, 0.04) * 0.32
def pluck(n, d=0.5):
    f = midi(n); t = tt(d); y = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) + 0.1 * np.sin(6 * np.pi * f * t)) * np.exp(-t * 6)
    return y * 0.35
def pad(notes, d, bright=0.5):
    t = tt(d); y = np.zeros_like(t)
    for n in notes:
        for det in (-0.12, 0, 0.12): y += saw(midi(n + det), d, 6, bright)
    e = np.minimum(1, t / 0.35) * np.minimum(1, (d - t) / 0.4)
    return y / (3 * len(notes)) * e * 0.9

# ---------------------------------------------------------------- patterns (16 steps per bar, E minor / E major)
E2 = 40
BASS_MIN = [0, None, 0, 12, None, 0, 3, None, 5, None, 5, 3, None, 0, 10, 12]   # funky minor zombie bass
BASS_MAJ = [0, None, 0, 12, None, 4, 7, None, 9, None, 9, 7, None, 4, 11, 12]
RIFF_MIN = [(0, 64, 2), (2, 67, 1), (3, 69, 2), (5, 70, 1), (6, 69, 2), (8, 67, 1), (10, 64, 2), (13, 62, 1), (14, 64, 2)]
RIFF_MAJ = [(0, 64, 2), (2, 68, 1), (3, 71, 2), (6, 73, 2), (8, 71, 1), (10, 68, 2), (12, 71, 2), (14, 76, 2)]
RIFF_VIL = [(0, 64, 3), (4, 63, 3), (8, 67, 2), (10, 66, 2), (12, 63, 4)]

class Music:
    def __init__(self, dur, bpm=120, offset=0.0):
        self.dur, self.bpm, self.off = dur, bpm, offset
        self.beat = 60 / bpm; self.step = self.beat / 4
        self.n = int((dur + 3) * SR)
        self.tracks = {k: np.zeros(self.n) for k in ("drums", "bass", "lead", "pad", "fx")}
        self.secs = []
    def section(self, t0, t1, style): self.secs.append((t0, t1, style)); return self
    def put(self, track, x, at, g=1.0):
        i = int(at * SR)
        if i < 0: x = x[-i:]; i = 0
        j = min(self.n, i + len(x))
        if j > i: self.tracks[track][i:j] += x[:j - i] * g
    def steps(self, t0, t1):
        k = int(np.ceil((t0 - self.off) / self.step - 1e-6))
        while self.off + k * self.step < t1 - 1e-6:
            yield k, self.off + k * self.step; k += 1
    def render(self, voice=None, duck=0.62, master=0.8):
        for t0, t1, st in self.secs: self._sec(t0, t1, st)
        mix = self.tracks["drums"] * 0.9 + self.tracks["bass"] * 0.85 + self.tracks["lead"] * 0.7 + self.tracks["pad"] * 0.6 + self.tracks["fx"] * 0.8
        mix = np.tanh(mix * 1.2) / np.tanh(1.2)
        if voice is not None:
            v = np.zeros(self.n); v[:min(len(voice), self.n)] = np.abs(voice[:self.n])
            hop = 441; env = np.array([v[i:i + hop].max() for i in range(0, self.n, hop)])
            sm = np.zeros_like(env); a = 0
            for i, e in enumerate(env):                     # fast attack, slow release
                a = max(e, a * 0.93); sm[i] = a
            g = 1 - duck * np.clip(sm / 0.25, 0, 1)
            g = np.convolve(g, np.ones(4) / 4, mode="same")
            mix = mix * np.repeat(g, hop)[:self.n]
        return (mix * master)[:int(self.dur * SR)].astype(np.float32)
    def _sec(self, t0, t1, st):
        B = self.beat
        for k, t in self.steps(t0, t1):
            s = k % 16
            if st in ("groove", "fight", "battle", "happy"):
                if s % 4 == 0: self.put("drums", kick(), t)
                if s in (4, 12): self.put("drums", snare() if st != "happy" else clap(), t, 0.8)
                if st in ("battle", "happy") and s in (4, 12): self.put("drums", clap(), t, 0.5)
                self.put("drums", hat(open_=(s % 4 == 2)), t, 0.35 if s % 2 else 0.55)
                pat = BASS_MAJ if st == "happy" else BASS_MIN
                if pat[s] is not None: self.put("bass", bass_note(E2 + pat[s], self.step * 1.8, 0.8 if st == "battle" else 0.65), t)
                riff = RIFF_MAJ if st == "happy" else RIFF_MIN
                if st != "fight" or (k // 16) % 2:
                    for (ss, n, ln) in riff:
                        if s == ss: self.put("lead", lead_note(n + (12 if st == "battle" and (k // 16) % 2 else 0), ln * self.step * 0.95), t)
                if st == "battle" and s == 0 and (k // 16) % 2 == 0: self.put("fx", crash(1.6), t, 0.35)
            elif st == "villain":
                if s in (0, 10): self.put("drums", kick(), t)
                if s == 8: self.put("drums", snare(), t, 0.9)
                if s % 4 == 2: self.put("drums", hat(), t, 0.3)
                if s == 0: self.put("bass", bass_note(E2, self.step * 7, 0.5), t); self.put("bass", bass_note(E2 - 1, self.step * 7, 0.5), t + self.step * 8)
                for (ss, n, ln) in RIFF_VIL:
                    if s == ss: self.put("lead", pluck(n, ln * self.step * 1.5), t, 1.1)
            elif st == "sad":
                if s == 0: self.put("pad", pad([52, 55, 59], self.step * 16, 0.4), t)
                if s in (0, 6, 8, 12): self.put("lead", pluck([64, 67, 71, 69][[0, 6, 8, 12].index(s)], 1.2), t, 0.9)
            elif st == "break":
                if s == 0: self.put("pad", pad([40, 47], self.step * 16, 0.35), t)
                if s % 8 == 0: self.put("drums", hat(open_=True), t, 0.3)
            elif st == "build":
                u = (t - t0) / max(0.1, t1 - t0)
                if s % 4 == 0: self.put("drums", kick(), t, 0.8)
                every = 4 if u < 0.4 else 2 if u < 0.75 else 1
                if s % every == 0: self.put("drums", snare(), t, 0.3 + 0.6 * u)
                if s % 2 == 0: self.put("bass", bass_note(E2 + (0 if u < 0.5 else 5 if u < 0.75 else 7), self.step * 1.6, 0.4 + 0.5 * u), t)
            elif st == "pre":
                u = (t - t0) / max(0.1, t1 - t0)
                if u < 0.92: self.put("drums", snare(), t, 0.35 + 0.6 * u)
            elif st == "outro":
                if s == 0 and t < t1 - 0.5: self.put("pad", pad([40, 47, 52], min(self.step * 16, t1 - t), 0.3), t)
                if s in (0, 3, 6): self.put("lead", pluck([64, 70, 63][[0, 3, 6].index(s)], 0.9), t, 0.9)
        if st == "build": self.put("fx", riser(t1 - t0, 150, 3000), t0, 0.9)
        if st == "pre": self.put("fx", riser(t1 - t0, 300, 4000), t0, 1.0)
        if st == "break": self.put("fx", riser(t1 - t0, 80, 600), t0, 0.6)
