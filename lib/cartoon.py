"""Cartoon kit for story Shorts: original characters drawn with skia (no outside art).

    from motion import *
    from cartoon import *
    talk = Talk(V)                                    # lip sync from audio/voice.wav + lines.json
    GUEST = Person(skin=SKIN[0], hair=(70, 50, 40), hair_style="short", shirt=(40, 170, 200), pattern="hawaii")
    GUEST.draw(c, x, y_feet, s=1.6, t=t, mood="angry", mouth=talk.mouth("NACHBAR", t), arms=pose("point", "hips"))
    Rooster().draw(c, x, y_feet, s=1.4, t=t, crow=talk.mouth("MAURICE", t) > 0 and 1)

Moods: neutral, happy, angry, surprised, sad, smug, sleepy. Arm poses (POSES): down, hips, point, up, fist,
shrug, hold, wave, cross. pose("point", "down", blend=...) mixes poses; talking adds small gestures by itself.
Sizes at s=1: a person is ~420 px from feet to top of head, a rooster ~260 px.
"""
import json, math, os, subprocess
import numpy as np, skia
from motion import *

SKIN = [(255, 218, 186), (238, 190, 150), (196, 140, 98), (140, 94, 64)]
INK = (34, 30, 38)

# ================================================================ lip sync
class Talk:
    """mouth(spk, t) -> 0..1 from the loudness of the voice track while that speaker's line runs."""
    def __init__(self, V, fps=FPS):
        here = V.here
        self.lines = json.load(open(os.path.join(here, "lines.json")))
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", os.path.join(here, "audio", "voice.wav"), "-f", "f32le",
                              "-ac", "1", "-ar", "24000", "-"], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32)
        hop = 24000 // 60                                     # 60 envelope values per second
        n = len(x) // hop
        env = np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1))
        env = np.convolve(env, np.ones(3) / 3, "same")
        ref = np.percentile(env[env > env.max() * 0.05], 90) if n else 1
        self.env = np.clip(env / (ref + 1e-6), 0, 1.3) ** 0.8
    def speaker(self, t):
        for l in self.lines:
            if l["s"] <= t < l["e"]: return l["spk"]
        return None
    def active(self, spk, t): return any(l["spk"] == spk and l["s"] <= t < l["e"] for l in self.lines)
    def mouth(self, spk, t):
        if not self.active(spk, t): return 0.0
        i = int(t * 60)
        return float(min(1.0, self.env[i])) if 0 <= i < len(self.env) else 0.0

def blink(t, seed=0):
    """1 = open, 0 = closed; a blink every 2.6-4.4 s, 0.14 s long."""
    r = np.random.default_rng(seed)
    period = r.uniform(2.6, 4.4); ph = r.uniform(0, period)
    u = (t + ph) % period
    return 1.0 if u > 0.14 else abs(u - 0.07) / 0.07

# ================================================================ arm poses: (upper, lower) angle from straight down,
# positive = away from the body, per arm (left arm of the figure = viewer's left)
POSES = {
    "down": (8, 4), "hips": (38, -95), "point": (96, 92), "up": (165, 175), "fist": (125, 200),
    "shrug": (20, 128), "hold": (18, -62), "wave": (150, 120), "cross": (25, -100),
}
def pose(left="down", right="down", blend=None, other=("down", "down")):
    """Arm angles for both arms; blend=0..1 eases from `other` to this pose."""
    a, b = POSES[left], POSES[right]
    if blend is not None:
        e = eio(blend); oa, ob = POSES[other[0]], POSES[other[1]]
        a = tuple(o + (v - o) * e for o, v in zip(oa, a)); b = tuple(o + (v - o) * e for o, v in zip(ob, b))
    return (a, b)

def _dk(col, f=0.8): return tuple(int(v * f) for v in col[:3])

# ================================================================ people
class Person:
    def __init__(self, skin=SKIN[0], hair=(60, 44, 36), hair_style="short", shirt=(70, 130, 220), pants=(50, 56, 80),
                 shoes=(40, 36, 40), pattern=None, extras=(), seed=0, build=1.0):
        self.skin, self.hair, self.hair_style, self.shirt, self.pants, self.shoes = skin, hair, hair_style, shirt, pants, shoes
        self.pattern, self.extras, self.seed, self.build = pattern, set(extras), seed, build

    def draw(self, c, x, y, s=1.0, t=0.0, mood="neutral", mouth=0.0, look=(0.0, 0.0), arms=None, face_dir=0.0,
             bob=True, legs=True, lean=0.0):
        """(x, y) = point between the feet. face_dir -1..1 turns the face a little left/right."""
        arms = arms or pose()
        talking = mouth > 0.02
        if talking:   # small talking gestures
            w = math.sin(t * 5.3 + self.seed) * 9
            arms = ((arms[0][0] + w * .6, arms[0][1] + w), (arms[1][0] - w * .4, arms[1][1] - w * .8))
        by = (math.sin(t * 2.1 + self.seed) * 3 if bob else 0) + (math.sin(t * 9) * 1.5 if talking else 0)
        c.save(); c.translate(x, y); c.scale(s, s); c.rotate(lean)
        bw = 56 * self.build                                 # half torso width
        hip, sh = -120, -265 + by                            # hip and shoulder heights
        # shadow
        c.drawOval(skia.Rect.MakeLTRB(-80, -12, 80, 12), P(BLACK, 0.18, blur=6))
        # legs
        if legs:
            for sx in (-1, 1):
                c.drawLine(sx * 24, hip, sx * 28, -14, P(self.pants, 1, stroke=30))
                c.drawRRect(rr(sx * 28 - 22 + sx * 8, -24, sx * 28 + 22 + sx * 8, 0, 11), P(self.shoes))
        # back arm parts drawn after torso so hands overlap the shirt
        # torso
        robe = "robe" in self.extras
        tl, tr = -bw, bw
        torso = skia.Path(); torso.moveTo(tl + 6, sh + 10)
        torso.cubicTo(tl - 4, sh + 60, tl - 2, hip, tl + 4, hip + 18 + (100 if robe else 0))
        torso.lineTo(tr - 4, hip + 18 + (100 if robe else 0)); torso.cubicTo(tr + 2, hip, tr + 4, sh + 60, tr - 6, sh + 10)
        torso.cubicTo(tr - 20, sh - 4, tl + 20, sh - 4, tl + 6, sh + 10); torso.close()
        c.drawPath(torso, P(shader=lin(0, sh, 0, hip + 20, [self.shirt, _dk(self.shirt, .78)])))
        if self.pattern == "hawaii":
            c.save(); c.clipPath(torso, skia.ClipOp.kIntersect, True)
            r = np.random.default_rng(3)
            for k in range(14):
                fx, fy = r.uniform(tl, tr), r.uniform(sh, hip + 20)
                for a in range(5):
                    ang = a * 72 + k * 20
                    c.drawCircle(fx + 7 * math.cos(math.radians(ang)), fy + 7 * math.sin(math.radians(ang)), 5.5, P((255, 236, 120)))
                c.drawCircle(fx, fy, 3.5, P((240, 110, 70)))
            c.restore()
        if "apron" in self.extras:
            c.drawRRect(rr(-bw * .62, sh + 70, bw * .62, hip + 30, 14), P((250, 246, 236)))
            c.drawLine(-bw * .62, sh + 76, -bw * .4, sh + 20, P((250, 246, 236), 1, stroke=6))
            c.drawLine(bw * .62, sh + 76, bw * .4, sh + 20, P((250, 246, 236), 1, stroke=6))
            c.drawRRect(rr(-22, sh + 110, 22, sh + 140, 6), P((230, 222, 206)))
        if robe:
            c.drawPath(path([(-16, sh + 2), (16, sh + 2), (0, sh + 60)]), P(WHITE))       # jabot
            c.drawLine(0, sh + 8, 0, sh + 56, P((220, 220, 224), 1, stroke=2))
        c.drawPath(torso, P(_dk(self.shirt, .55), 1, stroke=3))
        # arms
        for side, (a1, a2) in ((-1, arms[0]), (1, arms[1])):
            ax, ay = side * (bw - 6), sh + 22
            r1, r2 = math.radians(a1), math.radians(a2)
            ex, ey = ax + side * math.sin(r1) * 70, ay + math.cos(r1) * 70
            hx, hy = ex + side * math.sin(r2) * 64, ey + math.cos(r2) * 64
            sleeve = self.shirt if not robe else (30, 30, 36)
            c.drawLine(ax, ay, ex, ey, P(sleeve, 1, stroke=26))
            c.drawLine(ex, ey, hx, hy, P(sleeve if robe else self.skin, 1, stroke=21))
            c.drawCircle(hx, hy, 15, P(self.skin)); c.drawCircle(hx, hy, 15, P(_dk(self.skin, .7), 1, stroke=2))
        # neck + head
        c.drawRect(skia.Rect.MakeLTRB(-14, sh - 22, 14, sh + 6), P(_dk(self.skin, .9)))
        self._head(c, face_dir * 8, sh - 78, t, mood, mouth, look, face_dir)
        c.restore()

    def _head(self, c, hx, hy, t, mood, mouth, look, fd):
        R = 66
        sk = self.skin
        # hair behind head
        hs, hc = self.hair_style, self.hair
        if hs == "bun": c.drawCircle(hx, hy - R - 8, 30, P(hc))
        if hs == "long": c.drawRRect(rr(hx - R - 6, hy - 30, hx + R + 6, hy + 70, 30), P(hc))
        # ears
        for sx in (-1, 1): c.drawCircle(hx + sx * (R - 4), hy + 6, 14, P(_dk(sk, .93)))
        c.drawOval(skia.Rect.MakeLTRB(hx - R, hy - R, hx + R, hy + R * 1.04), P(shader=rad(hx - 20, hy - 25, R * 1.6, [sk, _dk(sk, .86)])))
        c.drawOval(skia.Rect.MakeLTRB(hx - R, hy - R, hx + R, hy + R * 1.04), P(_dk(sk, .7), 1, stroke=2.5))
        # hair on top
        if hs in ("short", "bun", "long"):
            hp = skia.Path(); hp.moveTo(hx - R - 2, hy - 2)
            hp.cubicTo(hx - R - 6, hy - R * 1.25, hx + R + 6, hy - R * 1.25, hx + R + 2, hy - 2)
            hp.cubicTo(hx + R * .6, hy - R * .55, hx - R * .2, hy - R * .75, hx - R - 2, hy - 2); hp.close()
            c.drawPath(hp, P(hc))
        elif hs == "grey":
            for sx in (-1, 1): c.drawOval(skia.Rect.MakeLTRB(hx + sx * R - 20, hy - 34, hx + sx * R + 14 * sx + (6 if sx < 0 else 0), hy + 12), P(hc))
            c.drawArc(skia.Rect.MakeLTRB(hx - R * .7, hy - R * 1.02, hx + R * .7, hy - R * .55), 200, 140, False, P(hc, 1, stroke=10))
        elif hs == "curly":
            for k in range(11):
                ang = math.radians(190 + k * 16)
                c.drawCircle(hx + math.cos(ang) * R * .95, hy + math.sin(ang) * R * .95, 22, P(hc))
        ex0 = hx + fd * 10
        open_ = blink(t, self.seed + 11)
        # brows
        bt = {"neutral": (0, 0), "happy": (-4, 0), "angry": (8, 18), "surprised": (-14, -4), "sad": (-6, -16),
              "smug": (-6, 6), "sleepy": (4, 0)}[mood]
        for sx in (-1, 1):
            x0, x1 = ex0 + sx * 12, ex0 + sx * 38
            yb = hy - 30 + bt[0]
            c.drawLine(x0, yb + bt[1] * 0.5, x1, yb - bt[1] * 0.25, P(_dk(self.hair if self.hair_style != "grey" else (120, 120, 124), .8), 1, stroke=7))
        # eyes
        lx, ly = look
        ry = 15 * (0.25 if mood == "sleepy" else 1) * (1.25 if mood == "surprised" else 1)
        for sx in (-1, 1):
            cx, cy = ex0 + sx * 24, hy - 6
            c.drawOval(skia.Rect.MakeLTRB(cx - 13, cy - ry, cx + 13, cy + ry), P(WHITE))
            if open_ > 0.15:
                c.save(); c.clipRect(skia.Rect.MakeLTRB(cx - 14, cy - ry * open_, cx + 14, cy + ry * open_))
                pr = 7.5 if mood != "surprised" else 5.5
                c.drawCircle(cx + lx * 5 + fd * 3, cy + ly * 5 + 1, pr, P(INK))
                c.drawCircle(cx + lx * 5 + fd * 3 - 2.5, cy + ly * 5 - 2, 2.2, P(WHITE))
                c.restore()
            lid = 1 - open_
            if lid > 0.02 or mood == "sleepy":
                c.drawRect(skia.Rect.MakeLTRB(cx - 14, cy - ry - 2, cx + 14, cy - ry + 2 * ry * max(lid, .5 if mood == "sleepy" else 0)), P(sk))
            c.drawOval(skia.Rect.MakeLTRB(cx - 13, cy - ry, cx + 13, cy + ry), P(_dk(sk, .6), 1, stroke=2))
        if "glasses" in self.extras:
            for sx in (-1, 1): c.drawCircle(ex0 + sx * 24, hy - 6, 19, P(INK, 1, stroke=4))
            c.drawLine(ex0 - 6, hy - 8, ex0 + 6, hy - 8, P(INK, 1, stroke=4))
        if "sunglasses" in self.extras:      # pushed up on the forehead
            for sx in (-1, 1): c.drawRRect(rr(ex0 + sx * 24 - 18, hy - 62, ex0 + sx * 24 + 18, hy - 40, 9), P((30, 30, 40)))
            c.drawLine(ex0 - 8, hy - 52, ex0 + 8, hy - 52, P((30, 30, 40), 1, stroke=4))
        # nose
        c.drawArc(skia.Rect.MakeLTRB(ex0 - 9 + fd * 6, hy + 4, ex0 + 9 + fd * 6, hy + 20), 20, 140, False, P(_dk(sk, .65), 1, stroke=3.5))
        if "mustache" in self.extras:
            for sx in (-1, 1):
                c.drawOval(skia.Rect.MakeLTRB(ex0 + (0 if sx > 0 else -30), hy + 20, ex0 + (30 if sx > 0 else 0), hy + 32), P(self.hair))
        # mouth
        my = hy + 36
        if mouth > 0.05 or mood == "surprised":
            m = max(mouth, 0.55 if mood == "surprised" else 0)
            w, h = (12 + 8 * m, 4 + 20 * m) if mood != "surprised" else (12, 6 + 14 * m)
            if mood == "angry": w += 4
            c.drawOval(skia.Rect.MakeLTRB(ex0 - w, my - h * .4, ex0 + w, my + h * .9), P((120, 30, 40)))
            c.save(); c.clipPath(skia.Path().addOval(skia.Rect.MakeLTRB(ex0 - w, my - h * .4, ex0 + w, my + h * .9)), skia.ClipOp.kIntersect, True)
            c.drawOval(skia.Rect.MakeLTRB(ex0 - w * .7, my + h * .35, ex0 + w * .7, my + h * 1.2), P((230, 110, 120)))
            c.drawRect(skia.Rect.MakeLTRB(ex0 - w, my - h * .4, ex0 + w, my - h * .4 + 5), P(WHITE))
            c.restore()
        else:
            curve = {"neutral": 4, "happy": 14, "angry": -8, "sad": -12, "smug": 8, "sleepy": 0, "surprised": 0}[mood]
            mp = skia.Path(); mp.moveTo(ex0 - 16, my); mp.quadTo(ex0 + (6 if mood == "smug" else 0), my + curve, ex0 + 16, my - (5 if mood == "smug" else 0))
            c.drawPath(mp, P((120, 40, 48), 1, stroke=5))
        if mood == "angry":   # vein
            vx, vy = hx + R * .55, hy - R * .55
            for a in (0, 90, 180, 270):
                ra = math.radians(a + 45)
                c.drawLine(vx + math.cos(ra) * 4, vy + math.sin(ra) * 4, vx + math.cos(ra) * 12, vy + math.sin(ra) * 12, P((220, 40, 50), 1, stroke=4))

# ================================================================ the rooster
class Rooster:
    def __init__(self, body=(196, 84, 40), body2=(240, 150, 60), tail=(30, 70, 60), seed=0):
        self.body, self.body2, self.tail, self.seed = body, body2, tail, seed
    def draw(self, c, x, y, s=1.0, t=0.0, crow=0.0, flap=0.0, facing=1, mood="neutral", badge=None, alpha=1.0):
        """(x, y) = feet. crow 0..1 stretches the neck and opens the beak. badge="§" straps a law book on its back."""
        if alpha < 1: c.saveLayer(None, P(WHITE, alpha))
        c.save(); c.translate(x, y); c.scale(s * facing, s)
        cr = eio(crow)
        bob = math.sin(t * 2.6 + self.seed) * 3 * (1 - cr)
        c.drawOval(skia.Rect.MakeLTRB(-70, -10, 70, 10), P(BLACK, 0.18, blur=6))
        # legs
        for lx in (-14, 16):
            c.drawLine(lx, -70, lx + 2, -6, P((236, 170, 40), 1, stroke=8))
            for d in (-16, 0, 16): c.drawLine(lx + 2, -6, lx + 2 + d, 2, P((236, 170, 40), 1, stroke=6))
        by = -120 + bob
        # tail feathers (behind)
        for k, (ang, ln) in enumerate([(-150, 120), (-128, 140), (-106, 130), (-84, 100), (-170, 90)]):
            ra = math.radians(ang + math.sin(t * 3 + k) * 3 + cr * 8)
            tx, ty = -50 + math.cos(ra) * ln, by - 10 + math.sin(ra) * ln
            fp = skia.Path(); fp.moveTo(-50, by + 4)
            fp.quadTo(-50 + math.cos(ra) * ln * .6 - 30, by - 10 + math.sin(ra) * ln * .6, tx, ty)
            fp.quadTo(-50 + math.cos(ra) * ln * .5 + 10, by - 10 + math.sin(ra) * ln * .5 + 20, -40, by + 18)
            c.drawPath(fp, P(shader=lin(-50, by, tx, ty, [_dk(self.tail, .8), self.tail, (60, 130, 110)])))
        # body
        c.drawOval(skia.Rect.MakeLTRB(-72, by - 50, 64, by + 52), P(shader=rad(10, by - 20, 110, [self.body2, self.body])))
        # badge: law book on the back
        if badge:
            c.save(); c.translate(-30, by - 58); c.rotate(-12)
            c.drawRRect(rr(-30, -26, 30, 26, 6), P((150, 30, 40))); c.drawRRect(rr(-30, -26, 30, 26, 6), P((90, 20, 26), 1, stroke=3))
            c.save(); c.scale(facing, 1); text(c, badge, 0, 2, 40, (255, 220, 120), 1, shadow=False); c.restore()
            c.drawLine(-36, 20, 40, 34, P((90, 60, 40), 1, stroke=5))
            c.restore()
        # wing
        c.save(); c.translate(-6, by - 4); c.rotate(-flap * 38 - cr * 10)
        wp = skia.Path(); wp.moveTo(-40, -16); wp.cubicTo(-10, -40, 50, -26, 40, 10); wp.cubicTo(20, 36, -30, 30, -40, -16); wp.close()
        c.drawPath(wp, P(shader=lin(-40, -20, 40, 30, [_dk(self.body, .9), _dk(self.body, .65)])))
        for k in range(3): c.drawArc(skia.Rect.MakeLTRB(-28 + k * 18, -6, 6 + k * 18, 30), 20, 120, False, P(_dk(self.body, .5), 1, stroke=3))
        c.restore()
        # neck + head (stretches up when crowing)
        nx, ny = 40 + 10 * cr, by - 50 - 46 * cr
        neck = skia.Path(); neck.moveTo(10, by - 30); neck.quadTo(nx - 10, ny + 30, nx - 22, ny + 6)
        neck.lineTo(nx + 22, ny + 4); neck.quadTo(nx + 30, by - 20, 52, by - 4); neck.close()
        c.drawPath(neck, P(shader=lin(0, ny, 0, by, [(250, 190, 80), self.body2])))
        hx, hy = nx, ny - 8
        tilt = -24 * cr
        c.save(); c.rotate(tilt, hx, hy)
        for k, (cx_, r_) in enumerate([(-14, 12), (-2, 15), (11, 13), (22, 9)]):   # comb
            c.drawCircle(hx + cx_, hy - 26 + abs(cx_) * .2, r_, P((226, 36, 44)))
        c.drawCircle(hx, hy, 28, P(shader=rad(hx - 6, hy - 8, 36, [(255, 210, 110), (240, 160, 60)])))
        # beak
        op = 0.15 + 0.85 * cr
        c.drawPath(path([(hx + 22, hy - 8), (hx + 54, hy - 2 - 8 * op), (hx + 24, hy + 4)]), P((246, 196, 40)))
        c.drawPath(path([(hx + 22, hy + 4), (hx + 48, hy + 6 + 18 * op), (hx + 22, hy + 12)]), P((220, 160, 30)))
        if op > 0.3: c.drawPath(path([(hx + 24, hy + 2), (hx + 46, hy + 2 + 4 * op), (hx + 24, hy + 8)]), P((140, 40, 50)))
        c.drawOval(skia.Rect.MakeLTRB(hx + 10, hy + 10, hx + 26, hy + 34 + 6 * cr), P((220, 40, 48)))    # wattle
        # eye
        ey = hy - 6
        if crow > 0.5:
            c.drawArc(skia.Rect.MakeLTRB(hx + 2, ey - 6, hx + 18, ey + 6), 200, 140, False, P(INK, 1, stroke=4))
        else:
            o = blink(t, self.seed + 5)
            c.drawOval(skia.Rect.MakeLTRB(hx + 3, ey - 9 * o, hx + 19, ey + 9 * o), P(WHITE))
            c.drawCircle(hx + 13, ey + 1, 5 * o, P(INK))
            if mood == "smug": c.drawLine(hx + 2, ey - 6, hx + 20, ey - 2, P(_dk(self.body2, .6), 1, stroke=4))
        c.restore()
        c.restore()
        if alpha < 1: c.restore()
        # sound rings from the beak (screen space)
        if crow > 0.3:
            ra = math.radians(tilt)                       # beak tip after the head tilt
            tx_, ty_ = 50 * math.cos(ra) + 2 * math.sin(ra), 50 * math.sin(ra) - 2 * math.cos(ra)
            bx = x + facing * s * (hx + tx_); byy = y + s * (hy + ty_)
            for k in range(3):
                ph = (t * 2.2 + k / 3) % 1
                r_ = (30 + 140 * ph) * s
                c.drawArc(skia.Rect.MakeLTRB(bx - r_, byy - r_, bx + r_, byy + r_), -40 if facing > 0 else 140, 80, False,
                          P(WHITE, (1 - ph) * cl((crow - .3) / .3) * alpha, stroke=9 * s))

# ================================================================ props
def gavel(c, x, y, s=1.0, ang=0.0):
    c.save(); c.translate(x, y); c.scale(s, s); c.rotate(ang)
    c.drawRRect(rr(-8, -10, 8, 130, 6), P((130, 80, 44)))
    c.drawRRect(rr(-46, -34, 46, 6, 12), P(shader=lin(0, -34, 0, 6, [(170, 104, 56), (110, 64, 34)])))
    for sx in (-1, 1): c.drawRect(skia.Rect.MakeLTRB(sx * 36 - 4, -34, sx * 36 + 4, 6), P((80, 44, 24)))
    c.restore()

def document(c, x, y, w, h, title, sub="", t=0.0, ang=0.0, s=1.0, col=(252, 250, 244), title_col=(30, 30, 40), stamp_=None, stamp_t=None):
    """Sheet of paper with a title, fake text lines and optionally a stamp that slams in at stamp_t."""
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s)
    c.drawRRect(rr(-w / 2 + 8, -h / 2 + 12, w / 2 + 8, h / 2 + 12, 10), P(BLACK, 0.3, blur=12))
    c.drawRRect(rr(-w / 2, -h / 2, w / 2, h / 2, 10), P(col))
    text(c, title, 0, -h / 2 + 56, min(60, w / max(4, len(title)) * 1.6), title_col, 1, shadow=False)
    if sub: text(c, sub, 0, -h / 2 + 108, 30, (90, 90, 100), 1, shadow=False)
    for k in range(6):
        yy = -h / 2 + 150 + k * 34
        if yy > h / 2 - 40: break
        c.drawRRect(rr(-w / 2 + 40, yy, w / 2 - 40 - (k % 3) * 40, yy + 10, 5), P((205, 205, 212)))
    c.restore()
    if stamp_ and stamp_t is not None:
        fw = font(100).measureText(stamp_) / 100 + 0.06 * len(stamp_)      # width per px of size (incl. spacing 6)
        sz = min(70, w * s * 0.72 / fw)
        stamp(c, stamp_, x, y + h * s * 0.3, stamp_t, t, size=sz, w=sz * fw / 2 + 26, h=sz * 0.75, rot=-10)

def money(c, x, y, s=1.0, ang=0.0, alpha=1.0):
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s)
    c.drawRRect(rr(-70, -36, 70, 36, 8), P((96, 170, 110), alpha)); c.drawRRect(rr(-70, -36, 70, 36, 8), P((40, 110, 60), alpha, stroke=4))
    c.drawCircle(0, 0, 22, P((60, 140, 80), alpha)); text(c, "€", 0, 1, 34, (230, 255, 230), alpha, shadow=False)
    c.restore()

def fly_money(c, t, t0, x0, y0, x1, y1, n=8, dur=1.1, seed=1):
    """Bills flying in an arc from (x0, y0) to (x1, y1), starting at t0."""
    r = np.random.default_rng(seed)
    for k in range(n):
        d = r.uniform(0, 0.5); u = (t - t0 - d) / dur
        if not 0 < u < 1.15: continue
        u = min(u, 1)
        e = eout(u)
        px = x0 + (x1 - x0) * e + r.uniform(-40, 40); py = y0 + (y1 - y0) * e - math.sin(math.pi * e) * r.uniform(200, 380)
        money(c, px, py, r.uniform(.7, 1.0), r.uniform(-30, 30) + u * r.uniform(-200, 200), 1 if u < 1 else 0)

def speech_lines(c, x, y, t, s=1.0, col=WHITE):
    """Little 'shouting' strokes next to a mouth."""
    for k in range(3):
        ang = math.radians(-30 + k * 30); ln = (18 + 8 * math.sin(t * 20 + k)) * s
        c.drawLine(x + math.cos(ang) * 20 * s, y + math.sin(ang) * 20 * s, x + math.cos(ang) * (20 * s + ln), y + math.sin(ang) * (20 * s + ln), P(col, 1, stroke=6 * s))
