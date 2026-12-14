"""Shared motion-graphics toolkit for the 9:16 Shorts (skia, 1080x1920, 30 fps).

An episode's render.py imports this, draws its own scenes and calls run():

    import os, sys
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "lib"))
    from motion import *
    V = Video(sys.argv, __file__)          # reads AUDIO, OUT, words.json next to render.py
    ...scenes: def scene_x(c, t, lt): ...
    V.run(make_frame(V, scenes=[...], cuts=[...]))

Command line of every render.py:
    python render.py AUDIO OUT.mp4                       full video
    python render.py AUDIO - --frames 1.0,4.5 STILLDIR   PNG stills (540x960) for checking

Pitfalls this already handles: skia's Canvas.scale has no pivot (use zs), ColorFilters.Matrix wants the
translation column in 0..1 (sepia() divides by 255), toarray() is BGRA (ffmpeg gets -pix_fmt bgra).
"""
import json, math, os, subprocess, sys
import numpy as np, skia

W, H, FPS = 1080, 1920, 30
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
TF = skia.Typeface.MakeFromFile(FONT_BOLD)
TFM = skia.Typeface.MakeFromFile(FONT_MONO)
SAMP = skia.SamplingOptions(skia.FilterMode.kLinear)
YEL, RED, WHITE, BLACK = (255, 214, 10), (235, 45, 55), (255, 255, 255), (0, 0, 0)

# ================================================================ drawing basics
_F = {}
def font(sz, mono=False):
    k = (round(sz, 1), mono)
    if k not in _F:
        f = skia.Font(TFM if mono else TF, sz); f.setSubpixel(True); _F[k] = f
    return _F[k]
def C(c, a=1.0): return skia.Color(int(c[0]), int(c[1]), int(c[2]), int(max(0, min(255, 255 * a * (c[3] / 255 if len(c) > 3 else 1)))))
def P(c=None, a=1.0, stroke=0, blur=0, shader=None, blend=None, rnd=True):
    p = skia.Paint(AntiAlias=True)
    if c is not None: p.setColor(C(c, a))
    if stroke:
        p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(stroke)
        if rnd: p.setStrokeCap(skia.Paint.kRound_Cap); p.setStrokeJoin(skia.Paint.kRound_Join)
    if blur: p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    if shader is not None: p.setShader(shader)
    if blend is not None: p.setBlendMode(blend)
    return p
def lin(x0, y0, x1, y1, cols, pos=None):
    return skia.GradientShader.MakeLinear([skia.Point(x0, y0), skia.Point(x1, y1)], [C(c) for c in cols], pos)
def rad(x, y, r, cols, pos=None):
    return skia.GradientShader.MakeRadial(skia.Point(x, y), r, [C(c) for c in cols], pos)
def rr(l, t, r, b, rad_): return skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(l, t, r, b), rad_, rad_)
def path(pts, close=True):
    p = skia.Path(); p.moveTo(*pts[0])
    for q in pts[1:]: p.lineTo(*q)
    if close: p.close()
    return p
def zs(c, z, px, py):
    """Zoom the canvas by z around (px, py)."""
    c.translate(px, py); c.scale(z, z); c.translate(-px, -py)

# easing: cl clamps to 0..1, eio smoothstep, eout ease-out cubic, eback overshoot ("pop")
def cl(x): return 0.0 if x < 0 else 1.0 if x > 1 else x
def eio(x): x = cl(x); return x * x * (3 - 2 * x)
def eout(x): x = cl(x); return 1 - (1 - x) ** 3
def eback(x, s=1.9): x = cl(x) - 1; return 1 + x * x * ((s + 1) * x + s)

def img_from(arr): return skia.Image.fromarray(np.ascontiguousarray(arr), colorType=skia.ColorType.kRGBA_8888_ColorType)
def boxblur(a, r):
    for ax in (0, 1):
        cs = np.cumsum(np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in range(a.ndim)], mode="edge"), axis=ax)
        a = (np.take(cs, range(2 * r + 1, cs.shape[ax]), axis=ax) - np.take(cs, range(0, cs.shape[ax] - 2 * r - 1), axis=ax)) / (2 * r + 1)
    return a
def sepia(g):
    """Colour filter that blends to sepia by g (0..1). Use with c.saveLayer(None, skia.Paint(ColorFilter=sepia(g)))."""
    return skia.ColorFilters.Matrix([(1 - g) + g * .36, g * .62, g * .12, 0, 8 * g / 255,
                                     g * .33, (1 - g) + g * .58, g * .11, 0, 2 * g / 255,
                                     g * .27, g * .5, (1 - g) + g * .1, 0, -8 * g / 255, 0, 0, 0, 1, 0])

def text(c, s, x, y, size, col=WHITE, a=1.0, stroke=0, scol=BLACK, shadow=True, mono=False, align="c", scale=1.0, spacing=0):
    """Draw s centred vertically on y. align c/l/r. Returns the drawn width."""
    if a <= 0.01: return 0
    f = font(size, mono)
    w = f.measureText(s) + spacing * (len(s) - 1)
    m = f.getMetrics()
    if spacing:
        xs, cur = [], 0.0
        for ch in s: xs.append(cur); cur += f.measureText(ch) + spacing
        blob = skia.TextBlob.MakeFromPosTextH(s, xs, 0, f) if hasattr(skia.TextBlob, "MakeFromPosTextH") else skia.TextBlob.MakeFromString(s, f)
    else:
        blob = skia.TextBlob.MakeFromString(s, f)
    ox = -w / 2 if align == "c" else (0 if align == "l" else -w)
    oy = -(m.fAscent + m.fDescent) / 2
    c.save(); c.translate(x, y)
    if scale != 1.0: c.scale(scale, scale)
    if shadow: c.drawTextBlob(blob, ox + 4, oy + 8, P(BLACK, 0.55 * a, blur=10))
    if stroke: c.drawTextBlob(blob, ox, oy, P(scol, a, stroke=stroke))
    c.drawTextBlob(blob, ox, oy, P(col, a))
    c.restore()
    return w * scale

# ================================================================ reusable effects
def jag(x, y, dx, dy, n, step, seed, spread=0.45):
    """Random jagged polyline (crack) from (x, y) heading (dx, dy)."""
    r = np.random.default_rng(seed); pts = [(x, y)]; ang = math.atan2(dy, dx)
    for _ in range(n):
        ang += r.uniform(-spread, spread); x += math.cos(ang) * step * r.uniform(.7, 1.3); y += math.sin(ang) * step * r.uniform(.7, 1.3)
        pts.append((x, y))
    return pts
def draw_crack(c, pts, prog, width=5, glow=(255, 90, 40)):
    """Glowing crack growing along pts, prog 0..1."""
    n = max(2, int(1 + prog * (len(pts) - 1)))
    if prog <= 0: return
    pth = path(pts[:n], close=False)
    c.drawPath(pth, P(glow, 0.9, stroke=width * 4.2, blur=width * 2.4, blend=skia.BlendMode.kPlus))
    c.drawPath(pth, P((255, 60, 40), 1, stroke=width * 1.6))
    c.drawPath(pth, P((255, 236, 200), 1, stroke=width * 0.6))
def stamp(c, label, x, y, t0, t, col=(214, 36, 46), size=100, w=230, h=66, rot=-9, s0=2.6, alpha=1.0):
    """Rubber-stamp slam ("FALSCH", "BESTÄTIGT" ...) appearing at t0."""
    if t < t0 or alpha <= 0.01: return
    w = max(w, (font(size).measureText(label) + 6 * (len(label) - 1)) / 2 + 30)   # box always fits the text
    s = s0 - (s0 - 1) * eback((t - t0) / 0.25, 1.2)
    a = eio((t - t0) / 0.08) * alpha
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s)
    c.drawRRect(rr(-w, -h, w, h, 16), P(col, a, stroke=12))
    text(c, label, 0, 2, size, col, a, shadow=False, spacing=6)
    c.restore()
def pill(c, label, x, y, u, col=YEL, tcol=(20, 20, 24), size=35, half_w=None):
    """Rounded label that pops in with u (use eback(...) for overshoot)."""
    if u <= 0: return
    hw = half_w or font(size).measureText(label) / 2 + 30
    c.save(); c.translate(x, y); c.scale(max(0.01, u), max(0.01, u))
    c.drawRRect(rr(-hw, -42, hw, 42, 42), P(col, 1))
    text(c, label, 0, 0, size, tcol, 1, shadow=False)
    c.restore()

# ================================================================ timing from words.json
class Video:
    def __init__(self, argv, render_file):
        self.argv = argv
        self.here = os.path.dirname(os.path.abspath(render_file))
        self.audio, self.out = argv[1], argv[2]
        self.dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", self.audio],
                                        capture_output=True, text=True).stdout)
        self.words = json.load(open(os.path.join(self.here, "words.json")))
    def wt(self, word, nth=1, sent=None):
        """Start time of the nth word starting with `word` (case-insensitive), optionally only in sentence `sent` (0-based)."""
        k = 0
        for w in self.words:
            if w["w"].lower().strip(".,?!:;\"'„“").startswith(word.lower()) and (sent is None or w["sent"] == sent):
                k += 1
                if k == nth: return w["s"]
        raise KeyError(word)
    def sent_start(self, k): return min(w["s"] for w in self.words if w["sent"] == k)
    def sent_end(self, k): return max(w["e"] for w in self.words if w["sent"] == k)

    def run(self, frame):
        """Encode the full video, or write stills with --frames t1,t2,... DIR."""
        if "--frames" in self.argv:
            i = self.argv.index("--frames")
            ts = [float(x) for x in self.argv[i + 1].split(",")]
            od = self.argv[i + 2]; os.makedirs(od, exist_ok=True)
            from PIL import Image
            for tt in ts:
                a = frame(tt)[..., [2, 1, 0]]
                Image.fromarray(a).resize((540, 960)).save(os.path.join(od, f"g_{tt:05.2f}.png"))
            return
        n = int(math.ceil(self.dur * FPS))
        ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS),
                               "-i", "-", "-i", self.audio, "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
                               "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", self.out], stdin=subprocess.PIPE)
        for k in range(n):
            ff.stdin.write(frame(k / FPS).tobytes())
            if k % 300 == 0: print(f"frame {k}/{n}", flush=True)
        ff.stdin.close(); ff.wait()
        if ff.returncode: sys.exit("ffmpeg failed")
        print("done", self.out)

# ================================================================ captions (word by word, active word yellow)
class Captions:
    def __init__(self, words, y=1460, size=76, max_w=940, max_words=3, max_chars=22):
        self.y, self.size, self.max_w = y, size, max_w
        chunks, cur = [], []
        for w in words:
            if cur and (len(cur) >= max_words or len(" ".join(x["w"] for x in cur + [w])) > max_chars or w["sent"] != cur[-1]["sent"]):
                chunks.append(cur); cur = []
            cur.append(w)
            if w["w"][-1] in ".?!:,": chunks.append(cur); cur = []
        if cur: chunks.append(cur)
        self.chunks, self.times = chunks, []
        for i, ch in enumerate(chunks):
            s = ch[0]["s"]; e = ch[-1]["e"] + 0.3
            if i + 1 < len(chunks): e = min(e, chunks[i + 1][0]["s"])
            self.times.append((s, e))
    def draw(self, c, t):
        for (s, e), ch in zip(self.times, self.chunks):
            if not (s <= t < e): continue
            sz = self.size
            words = [w["w"] for w in ch]
            ws = [font(sz).measureText(x) for x in words]
            sp = font(sz).measureText(" ")
            tot = sum(ws) + sp * (len(ws) - 1)
            sc = min(1.0, self.max_w / tot)
            u = eout((t - s) / 0.1)
            c.save(); c.translate(540, self.y); c.scale(sc * (0.85 + 0.15 * u), sc * (0.85 + 0.15 * u))
            x = -tot / 2
            for w_, wd, wobj in zip(words, ws, ch):
                act = wobj["s"] <= t
                last = act and (wobj is ch[-1] or not ch[ch.index(wobj) + 1]["s"] <= t)
                pop = 1 + 0.16 * (1 - eout((t - wobj["s"]) / 0.16)) if last else 1.0
                text(c, w_, x + wd / 2, 0, sz, YEL if last else WHITE, u, stroke=13, scale=pop)
                x += wd + sp
            c.restore()
            break

# ================================================================ film look + frame composer
_RNG = np.random.default_rng(7)
GRAIN = []
for _k in range(6):
    _n = _RNG.normal(128, 50, (H // 2, W // 2)).clip(0, 255).astype(np.uint8)
    GRAIN.append(img_from(np.dstack([_n, _n, _n, np.full_like(_n, 255)])))
_yy, _xx = np.mgrid[0:H // 4, 0:W // 4].astype(np.float32)
_v = np.clip((np.hypot((_xx - W / 8) / (W / 8), (_yy - H / 8) / (H / 8)) - 0.55) / 0.75, 0, 1) ** 1.6
VIGN = img_from(np.dstack([np.zeros_like(_v), np.zeros_like(_v), np.zeros_like(_v), _v * 170]).astype(np.uint8))

def make_shake(events):
    """events: (t0, amplitude px, duration s). Returns shake(t) -> (dx, dy)."""
    def shake(t):
        dx = dy = 0.0
        for t0, amp, d in events:
            u = t - t0
            if 0 <= u < d:
                k = amp * (1 - u / d) ** 2
                dx += k * math.sin(u * 91 + t0); dy += k * math.cos(u * 77 + 2 * t0)
        return dx, dy
    return shake

def make_frame(V, scenes, cuts, shake=None, no_shake=(), flashes=(), grain_alpha=None, captions=None):
    """Compose one frame: scene for the current cut, punch-zoom + white flash at cuts, camera shake,
    light flashes (t0, alpha), vignette, film grain and captions. cuts[0] must be 0.0; a final entry
    past the end is added automatically. Scenes are scene(c, t, lt) with lt = time since the cut."""
    cuts = list(cuts) + [V.dur + 1]
    n = len(scenes)
    assert len(cuts) == n + 1, "one cut time per scene"
    shake = shake or (lambda t: (0.0, 0.0))
    grain_alpha = grain_alpha or (lambda t: 0.10)
    captions = captions or Captions(V.words)
    surf = skia.Surface(W, H)
    def frame(t):
        c = surf.getCanvas(); c.clear(skia.ColorBLACK)
        i = max(k for k in range(n) if cuts[k] <= t)
        lt = t - cuts[i]
        c.save()
        sx, sy = shake(t)
        if i not in no_shake: c.translate(sx, sy)
        if i > 0 and lt < 0.32:
            z = 1 + 0.16 * (1 - eout(lt / 0.32)); zs(c, z, 540, 900)
        nxt = cuts[i + 1]
        if i < n - 1 and nxt - t < 0.14:
            z = 1 + 0.10 * eio(1 - (nxt - t) / 0.14); zs(c, z, 540, 900)
        scenes[i](c, t, lt)
        c.restore()
        if i > 0 and lt < 0.12: c.drawRect(skia.Rect.MakeWH(W, H), P(WHITE, 0.6 * (1 - lt / 0.12)))
        for t0, a in flashes:
            if 0 <= t - t0 < 0.18: c.drawRect(skia.Rect.MakeWH(W, H), P((255, 240, 220), a * (1 - (t - t0) / 0.18), blend=skia.BlendMode.kPlus))
        c.drawImageRect(VIGN, skia.Rect.MakeWH(W, H), SAMP, None)
        c.drawImageRect(GRAIN[int(t * FPS) % 6], skia.Rect.MakeWH(W, H), SAMP, P(WHITE, grain_alpha(t), blend=skia.BlendMode.kOverlay))
        captions.draw(c, t)
        return surf.makeImageSnapshot().toarray()
    return frame
