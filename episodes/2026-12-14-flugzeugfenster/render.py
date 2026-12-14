"""Episode 2026-12-14 "Warum Flugzeugfenster rund sind" - scenes of the approved v2 video.

    python render.py AUDIO OUT.mp4
    python render.py AUDIO - --frames 1.0,4.5 STILLDIR
"""
import math, os, sys
import numpy as np, skia
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
from motion import *

V = Video(sys.argv, __file__)
DUR, wt = V.dur, V.wt

T_1954, T_ZERBROCHEN, T_NIEMAND = wt("1954"), wt("zerbrochen"), wt("niemand")
T_COMET, T_ERSTE, T_FEUER = wt("Comet"), wt("erste"), wt("Feuer")
T_REISST, T_ECKE1 = wt("reißt", 1), wt("Ecke", 1, sent=9)
T_BEIJEDEM, T_RUNDEN = wt("Bei", 1, sent=11), wt("runden", 1, sent=12)
T_PAPIER, T_REISST2, T_HAELT = wt("Papier"), wt("reißt", 2), wt("hält")
T_FENSTER2, T_BERICHT = wt("Fenster", 1, sent=15), wt("Untersuchungsbericht")
CUT = [0.0, 8.28, 15.5, 25.8, 33.8, 39.7, DUR + 1]
T_FALSCH = min(T_FEUER + 0.45, CUT[2] - 0.55)

SHAKES = [(T_1954, 10, 0.35), (T_ZERBROCHEN, 26, 0.6), (T_FALSCH, 14, 0.4), (T_REISST, 18, 0.5), (T_REISST2 + 0.25, 8, 0.35), (T_BERICHT, 14, 0.4)]
FLASHES = [(T_ZERBROCHEN, 0.55), (T_REISST, 0.35)]
shake = make_shake(SHAKES)

# ================================================================ shared assets
def cloud_sprite(w, h, seed, blur=0, tint=(1, 1, 1)):
    r = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    a = np.zeros((h, w), np.float32)
    for _ in range(18):
        cx, cy, rr_ = r.uniform(.18, .82) * w, r.uniform(.42, .72) * h, r.uniform(.09, .22) * w
        a = np.maximum(a, np.clip(1 - ((xx - cx) ** 2 + ((yy - cy) * 1.25) ** 2) / (rr_ * rr_), 0, 1))
    a = np.clip(a * 2.4, 0, 1) ** 0.7 * np.clip((h * .8 - yy) / (h * .1), 0, 1)
    if blur: a = boxblur(a, blur)
    sh = 1 - 0.28 * np.clip((yy - h * .3) / (h * .5), 0, 1)
    rgb = np.stack([248 * sh * tint[0], 250 * sh * tint[1], 255 * sh * tint[2]], -1)
    return img_from(np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 1) * 255]).astype(np.uint8))
CLOUDS = [cloud_sprite(520, 260, s) for s in range(4)] + [cloud_sprite(420, 210, 10 + s, blur=6) for s in range(3)]


def draw_clouds(c, t, layers, region):
    """layers: (sprite index, y, scale, laps over the whole video, alpha, x0). Periodic over DUR so the video loops."""
    l, tp, r_, b = region
    for (si, y, sc, laps, al, x0) in layers:
        im = CLOUDS[si]; w = im.width() * sc
        L = (r_ - l) + w + 60
        x = l - w - 30 + ((x0 - t * laps * L / DUR) % L)
        c.drawImageRect(im, skia.Rect.MakeXYWH(x, y, w, im.height() * sc), SAMP, P(WHITE, al))

# ================================================================ scene: window (hook + loop end)
WX, WY, WW_, WH_ = 540, 880, 580, 800
def cabin_wall(c):
    c.drawRect(skia.Rect.MakeWH(W, H), P(shader=lin(0, 0, 0, H, [(232, 227, 219), (214, 208, 199), (188, 181, 171)])))
    for x in (60, 1020):
        c.drawLine(x, 0, x, H, P((176, 168, 158), 0.6, stroke=4))
    c.drawRRect(rr(WX - WW_ / 2 - 70, WY - WH_ / 2 - 70, WX + WW_ / 2 + 70, WY + WH_ / 2 + 70, 300), P(BLACK, 0.25, blur=26))

def window_scene(c, t, radius, gray=0.0, crack=0.0, qmark=0.0):
    cabin_wall(c)
    r = radius
    o = rr(WX - WW_ / 2 - 58, WY - WH_ / 2 - 58, WX + WW_ / 2 + 58, WY + WH_ / 2 + 58, r + 58)
    c.drawRRect(o, P(shader=lin(WX - 300, WY - 460, WX + 300, WY + 460, [(250, 247, 242), (226, 220, 211), (198, 190, 180)])))
    c.drawRRect(o, P((150, 142, 132), 1, stroke=3))
    ring = rr(WX - WW_ / 2 - 20, WY - WH_ / 2 - 20, WX + WW_ / 2 + 20, WY + WH_ / 2 + 20, r + 20)
    c.drawRRect(ring, P(shader=lin(0, WY - 420, 0, WY + 420, [(120, 116, 110), (168, 162, 154), (110, 106, 100)])))
    glass = rr(WX - WW_ / 2, WY - WH_ / 2, WX + WW_ / 2, WY + WH_ / 2, r)
    c.save(); c.clipRRect(glass, skia.ClipOp.kIntersect, True)
    top = WY - WH_ / 2
    c.drawRect(skia.Rect.MakeLTRB(WX - WW_ / 2, top, WX + WW_ / 2, WY + WH_ / 2),
               P(shader=lin(0, top, 0, top + WH_, [(46, 112, 210), (110, 170, 238), (196, 224, 250)])))
    c.drawCircle(WX + 200, top + 120, 260, P(shader=rad(WX + 200, top + 120, 260, [(255, 250, 220, 200), (255, 240, 200, 0)]), blend=skia.BlendMode.kPlus))
    reg = (WX - WW_ / 2, top, WX + WW_ / 2, WY + WH_ / 2)
    draw_clouds(c, t, [(4, top + 120, 0.6, 1, 0.75, 100), (5, top + 260, 0.55, 1, 0.7, 520), (6, top + 30, 0.5, 1, 0.6, 330)], reg)
    draw_clouds(c, t, [(0, top + 430, 1.0, 2, 1, 0), (1, top + 520, 1.15, 2, 1, 460), (2, top + 600, 1.3, 2, 1, 900), (3, top + 380, 0.8, 2, 0.95, 1300)], reg)
    sweep = (t / DUR * 4) % 1.0
    bx = WX - 700 + sweep * 1400
    c.save(); c.rotate(-24, WX, WY)
    c.drawRect(skia.Rect.MakeLTRB(bx - 60, top - 400, bx + 60, top + WH_ + 400), P(shader=lin(bx - 60, 0, bx + 60, 0, [(255, 255, 255, 0), (255, 255, 255, 46), (255, 255, 255, 0)])))
    c.restore()
    c.restore()
    c.drawRRect(glass, P(BLACK, 0.35, stroke=10, blur=8))

def corner_points(r):
    k = r * (1 - 1 / math.sqrt(2))
    return [(WX + sx * (WW_ / 2 - k), WY + sy * (WH_ / 2 - k), sx, sy) for sx in (-1, 1) for sy in (-1, 1)]
WIN_CRACKS = []
for i, (x, y, sx, sy) in enumerate(corner_points(50)):
    main = jag(x, y, sx, sy, 11, 26, i)
    br1 = jag(*main[4], sx * 1.4, sy * 0.4, 5, 22, 20 + i)
    br2 = jag(*main[7], sx * 0.3, sy * 1.3, 4, 22, 40 + i)
    WIN_CRACKS.append([main, br1, br2])

def scene_hook(c, t, lt):
    z = 1.0 + 0.08 * eio(lt / 8.28)
    gray = eio((t - 2.25) / 0.25)
    radius = 230 - 180 * eio((t - 2.6) / 0.7)
    c.save(); zs(c, z, WX, WY)
    if gray > 0:
        g = gray
        cf = skia.ColorFilters.Matrix([(1 - g) + g * .36, g * .62, g * .12, 0, 8 * g / 255,
                                       g * .33, (1 - g) + g * .58, g * .11, 0, 2 * g / 255,
                                       g * .27, g * .5, (1 - g) + g * .1, 0, -8 * g / 255, 0, 0, 0, 1, 0])
        c.saveLayer(None, skia.Paint(ColorFilter=cf))
    window_scene(c, t, radius)
    if gray > 0:
        fl = 1 + 0.06 * math.sin(t * 47) * math.sin(t * 13)
        c.drawRect(skia.Rect.MakeWH(W, H), P((40, 30, 20), 0.18 * g * fl))
        c.restore()
    if t > T_ZERBROCHEN:
        p = eout((t - T_ZERBROCHEN) / 0.35)
        for main, b1, b2 in WIN_CRACKS:
            draw_crack(c, main, p); draw_crack(c, b1, cl(p * 1.6 - 0.6), 4); draw_crack(c, b2, cl(p * 1.8 - 0.8), 4)
    c.restore()
    if t < 2.3:
        a = 1 - eio((t - 2.05) / 0.2)
        text(c, "KEIN", 540, 200, 112, YEL, a, stroke=14, scale=max(0.01, 2.2 - 1.2 * eback((t - 0.05) / 0.3)))
        text(c, "DESIGN-ZUFALL", 540, 320, 104, YEL, a, stroke=14, scale=max(0.01, 2.2 - 1.2 * eback((t - 0.35) / 0.3)))
    if t > T_1954 - 0.05:
        s = 2.6 - 1.6 * eback((t - T_1954 + 0.05) / 0.32)
        text(c, "1954", 540, 255, 190, WHITE, eio((t - T_1954 + 0.05) / 0.12), stroke=14, scale=s, spacing=6)
    if t > T_NIEMAND - 0.4:
        a = eio((t - T_NIEMAND + 0.4) / 0.25)
        pulse = 1 + 0.06 * math.sin((t - T_NIEMAND) * 9)
        c.save(); c.translate(WX, WY); c.scale(pulse * (0.6 + 0.4 * eback((t - T_NIEMAND + 0.4) / 0.35)), pulse * (0.6 + 0.4 * eback((t - T_NIEMAND + 0.4) / 0.35)))
        text(c, "?", 0, 0, 420, (255, 70, 60), a, stroke=16, shadow=True)
        c.restore()

def scene_end(c, t, lt):
    span = DUR - CUT[5]
    z = 1.08 - 0.08 * eio(lt / (span - 0.2))
    tm = T_FENSTER2 + 0.2
    g = 1 - eio((t - tm) / 0.7)
    radius = 50 + 180 * eio((t - tm) / 0.7)
    c.save(); zs(c, z, WX, WY)
    if g > 0:
        cf = skia.ColorFilters.Matrix([(1 - g) + g * .36, g * .62, g * .12, 0, 8 * g / 255, g * .33, (1 - g) + g * .58, g * .11, 0, 2 * g / 255,
                                       g * .27, g * .5, (1 - g) + g * .1, 0, -8 * g / 255, 0, 0, 0, 1, 0])
        c.saveLayer(None, skia.Paint(ColorFilter=cf))
    window_scene(c, t, radius)
    if g > 0: c.restore()
    if 0 < t - tm < 1.0:
        u = (t - tm) / 1.0
        glass = rr(WX - WW_ / 2 - 20, WY - WH_ / 2 - 20, WX + WW_ / 2 + 20, WY + WH_ / 2 + 20, radius + 20)
        c.drawRRect(glass, P((120, 255, 170), 0.9 * (1 - u), stroke=14, blur=10, blend=skia.BlendMode.kPlus))
    c.restore()
    if t > T_BERICHT - 0.05:
        a = eio((t - T_BERICHT + 0.05) / 0.1) * (1 - eio((t - (DUR - 0.8)) / 0.45))
        s = 2.4 - 1.4 * eback((t - T_BERICHT + 0.05) / 0.28, 1.2)
        c.save(); c.translate(540, 300); c.rotate(-7); c.scale(s, s)
        box = rr(-400, -120, 400, 120, 26)
        c.drawRRect(box, P(BLACK, 0.3 * a, blur=14))
        c.drawRRect(box, P((214, 36, 46), a, stroke=14))
        text(c, "UNTERSUCHUNGSBERICHT", 0, -38, 58, (214, 36, 46), a, shadow=False)
        text(c, "1954", 0, 48, 92, (214, 36, 46), a, shadow=False, spacing=8)
        c.restore()

# ================================================================ scene: the Comet
def build_jet():
    s = skia.Surface(1120, 480); c = s.getCanvas(); c.clear(skia.ColorTRANSPARENT)
    edge = P((96, 104, 118), 1, stroke=2.5)
    fin = path([(170, 196), (96, 52), (160, 52), (290, 194)])
    c.drawPath(fin, P(shader=lin(96, 52, 290, 196, [(236, 238, 242), (196, 200, 208)]))); c.drawPath(fin, edge)
    far_wing = path([(560, 236), (700, 236), (800, 196), (760, 196)])
    c.drawPath(far_wing, P((176, 182, 192)))
    body = skia.Path()
    body.moveTo(72, 206); body.lineTo(940, 186)
    body.cubicTo(1010, 186, 1075, 206, 1092, 232)
    body.cubicTo(1075, 256, 1010, 276, 940, 276)
    body.lineTo(300, 276); body.cubicTo(200, 274, 120, 252, 72, 222); body.close()
    c.drawPath(body, P(shader=lin(0, 186, 0, 276, [(252, 252, 254), (240, 242, 246), (200, 205, 212), (150, 156, 166)], [0, .42, .62, 1])))
    c.save(); c.clipPath(body, skia.ClipOp.kIntersect, True)
    c.drawPath(path([(60, 222), (1100, 220), (1100, 234), (60, 236)]), P((26, 58, 132)))
    c.drawRect(skia.Rect.MakeLTRB(60, 186, 1100, 194), P(WHITE, 0.7, blur=3))
    c.restore()
    c.drawPath(body, edge)
    for x in range(270, 910, 34):
        c.drawRRect(rr(x, 199, x + 15, 216, 3), P((24, 34, 52)))
        c.drawRRect(rr(x + 2, 200, x + 8, 205, 2), P(WHITE, 0.35))
    c.drawPath(path([(1010, 200), (1052, 212), (1058, 222), (1012, 220)]), P((24, 34, 52)))
    stab = path([(120, 226), (40, 262), (110, 266), (250, 232)])
    c.drawPath(stab, P(shader=lin(40, 226, 250, 266, [(232, 234, 238), (186, 190, 198)]))); c.drawPath(stab, edge)
    wing = path([(470, 262), (680, 262), (560, 360), (380, 368)])
    c.drawPath(wing, P(shader=lin(380, 262, 680, 368, [(226, 230, 236), (168, 174, 186)]))); c.drawPath(wing, edge)
    c.drawOval(skia.Rect.MakeLTRB(640, 252, 690, 274), P((30, 34, 44)))
    c.drawOval(skia.Rect.MakeLTRB(600, 258, 646, 278), P((44, 48, 58)))
    return s.makeImageSnapshot()
JET = build_jet()
JET_EXHAUST = (470, 268)

def jet_pose(lt):
    x = -1150 + 1150 * eout(lt / 1.2) + lt * 6
    y = 640 + 12 * math.sin(lt * 1.5)
    return x, y, 0.9, 1.2 * math.sin(lt * 1.1)

def scene_comet(c, t, lt):
    c.drawRect(skia.Rect.MakeWH(W, H), P(shader=lin(0, 0, 0, H, [(12, 40, 104), (40, 96, 178), (120, 176, 232), (200, 226, 248)], [0, .35, .75, 1])))
    c.drawCircle(170, 230, 520, P(shader=rad(170, 230, 520, [(255, 244, 210, 170), (255, 230, 190, 0)]), blend=skia.BlendMode.kPlus))
    for k, (f, r_) in enumerate([(0.55, 70), (0.85, 34), (1.25, 22), (1.55, 46)]):
        x, y = 170 + (540 - 170) * f * 2, 230 + (900 - 230) * f * 2
        c.drawCircle(x, y, r_, P((255, 230, 190), 0.10, blend=skia.BlendMode.kPlus))
    reg = (0, 0, W, H)
    draw_clouds(c, t, [(4, 1180, 1.4, 9, 0.8, 0), (5, 1060, 1.2, 9, 0.7, 700), (6, 430, 0.8, 6, 0.55, 300)], reg)
    for i in range(26):
        r = np.random.default_rng(100 + i)
        y = r.uniform(360, 1300); sp = r.uniform(2600, 4200); ln = r.uniform(120, 320)
        x = W + 200 - ((t * sp + r.uniform(0, 3000)) % 3200)
        c.drawLine(x, y, x + ln, y, P(WHITE, 0.22, stroke=3))
    x, y, s, rot = jet_pose(lt)
    ex, ey = x + JET_EXHAUST[0] * s, y + JET_EXHAUST[1] * s
    for k, dy in enumerate((0, 10)):
        pts = [(ex - 6 - i * 36, ey + dy + 4 * math.sin(i * 0.6 + t * 8)) for i in range(26)]
        pth = path(pts, close=False)
        c.drawPath(pth, P(shader=lin(ex, 0, ex - 900, 0, [(255, 255, 255, 190), (255, 255, 255, 0)]), stroke=16 - k * 5, blur=4))
    c.save(); c.translate(x, y); c.rotate(rot, 560 * s, 240 * s); c.scale(s, s)
    c.drawImage(JET, 0, 0, SAMP, None)
    c.restore()
    if T_FEUER - 0.3 < t < T_FALSCH + 0.9:
        fade = 1 - eio((t - T_FALSCH - 0.2) / 0.6)
        fx, fy = x + 640 * s, y + 262 * s
        for i in range(70):
            r = np.random.default_rng(500 + i)
            born = T_FEUER - 0.3 + r.uniform(0, 2.2); life = r.uniform(.35, .8); age = t - born
            if not (0 < age < life): continue
            u = age / life
            px = fx + r.uniform(-30, 30) - age * r.uniform(260, 480)
            py = fy + r.uniform(-8, 8) - age * r.uniform(60, 160)
            rad_ = r.uniform(10, 26) * (0.6 + u)
            col = (255, int(220 - 160 * u), int(60 - 50 * u)) if u < .7 else (90, 80, 80)
            c.drawCircle(px, py, rad_, P(col, (1 - u) * 0.85 * fade, blur=rad_ * 0.5, blend=skia.BlendMode.kPlus if u < .7 else None))
    if t > T_COMET - 0.15:
        u = eout((t - T_COMET + 0.15) / 0.45)
        text(c, "DE HAVILLAND", 540, 230 + 40 * (1 - u), 50, (170, 210, 255), u, stroke=6, spacing=10)
        text(c, "COMET", 540, 345 + 40 * (1 - u), 160, WHITE, u, stroke=14, spacing=12)
        bw = 520 * eout((t - T_COMET - 0.1) / 0.5)
        c.drawRRect(rr(540 - bw / 2, 432, 540 + bw / 2, 444, 6), P(YEL, u))
    if t > T_ERSTE - 0.1:
        u = eback((t - T_ERSTE + 0.1) / 0.35)
        c.save(); c.translate(540, 520); c.scale(max(0.01, u), max(0.01, u))
        c.drawRRect(rr(-350, -42, 350, 42, 42), P(YEL, 1))
        text(c, "ERSTER DÜSEN-LINIENJET · 1952", 0, 0, 35, (20, 20, 24), 1, shadow=False)
        c.restore()
    if t > T_FEUER - 0.25:
        u = eout((t - T_FEUER + 0.25) / 0.35)
        cx = 540 + 700 * (1 - u)
        c.drawRRect(rr(cx - 300, 1010, cx + 300, 1210, 22), P((14, 16, 22), 0.88))
        c.drawRRect(rr(cx - 300, 1010, cx - 288, 1210, 6), P((255, 150, 40)))
        text(c, "VERMUTUNG", cx - 262, 1052, 34, (200, 200, 210), 1, mono=True, align="l", shadow=False)
        text(c, "FEUER?", cx - 262, 1140, 104, (255, 160, 50), 1, align="l", shadow=False)
    if t > T_FALSCH:
        s = 2.6 - 1.6 * eback((t - T_FALSCH) / 0.25, 1.2)
        c.save(); c.translate(560, 1110); c.rotate(-9); c.scale(s, s)
        a = eio((t - T_FALSCH) / 0.08)
        c.drawRRect(rr(-230, -66, 230, 66, 16), P(RED, a, stroke=12))
        text(c, "FALSCH", 0, 2, 100, RED, a, shadow=False, spacing=6)
        c.restore()

# ================================================================ scene: the tank
yy, xx = np.mgrid[0:700, 0:1000].astype(np.float32)
ca = np.abs(np.sin(xx * .021 + np.sin(yy * .017) * 2.2) + np.sin(yy * .026 + np.sin(xx * .013) * 2.0))
ca = np.clip(1 - ca / 0.35, 0, 1) ** 2
CAUST = img_from(np.dstack([np.full_like(ca, 200), np.full_like(ca, 240), np.full_like(ca, 255), ca * 110]).astype(np.uint8))
TK = (70, 470, 1010, 1240)
WATER_TOP = 545
FUS = (150, 930, 905)
WIN_X = list(range(240, 860, 66))
CRACK_WIN = 5
def tank_phase(lt):
    T = 7.9; lt = min(lt, T); f0, f1 = 0.75, 2.8
    return 2 * math.pi * (f0 * lt + (f1 - f0) * lt * lt / (2 * T))
def fus_geom(t, lt):
    br = 0.5 * (1 - math.cos(tank_phase(lt))) if t < T_REISST else 0.85
    hh = 236 * (1 + 0.075 * br)
    return br, hh
def crack_origin(t, lt):
    br, hh = fus_geom(t, lt)
    x = WIN_X[CRACK_WIN] + 36
    return x, FUS[2] - 36, br, hh
TANK_CRACK = jag(0, 0, 0.6, -1, 9, 18, 3, 0.55)
TANK_BR = jag(*TANK_CRACK[3], 1.2, -0.2, 5, 15, 8, 0.5)
def scene_tank(c, t, lt):
    c.drawRect(skia.Rect.MakeWH(W, H), P(shader=lin(0, 0, 0, H, [(16, 22, 32), (28, 36, 50), (14, 18, 26)])))
    for k, bx in enumerate((250, 560, 860)):
        sw = 40 * math.sin(t * 0.7 + k)
        beam = path([(bx - 40, 0), (bx + 40, 0), (bx + 220 + sw, 1300), (bx - 220 + sw, 1300)])
        c.drawPath(beam, P(shader=lin(0, 0, 0, 1300, [(170, 200, 255, 40), (170, 200, 255, 0)]), blend=skia.BlendMode.kPlus))
    zoom = 1 + 1.7 * eio((t - (T_REISST - 0.35)) / 0.55)
    ox, oy, br, hh = crack_origin(t, lt)
    sx, sy = shake(t)
    c.save(); c.translate(sx, sy)
    c.save(); c.translate(ox, oy); c.scale(zoom, zoom); c.translate(-ox + (540 - ox) * (1 - 1 / zoom) * 0.0, -oy)
    l, tp, r_, b = TK
    c.drawRect(skia.Rect.MakeLTRB(l, tp, r_, b), P((10, 14, 20)))
    c.drawRect(skia.Rect.MakeLTRB(l, WATER_TOP, r_, b), P(shader=lin(0, WATER_TOP, 0, b, [(30, 120, 170), (14, 64, 110), (8, 36, 70)])))
    f0, f1, fy = FUS
    fus = rr(f0, fy - hh / 2, f1, fy + hh / 2, hh / 2)
    c.drawRRect(fus, P(shader=lin(0, fy - hh / 2, 0, fy + hh / 2, [(236, 240, 244), (200, 206, 214), (128, 136, 148)])))
    c.drawRRect(fus, P((80, 90, 104), 1, stroke=3))
    for i, x in enumerate(WIN_X):
        c.drawRRect(rr(x, fy - 36 - 22, x + 36, fy - 36 + 22, 4) if False else rr(x, fy - 58, x + 36, fy - 14, 4), P((28, 40, 60)))
    c.save(); c.clipRect(skia.Rect.MakeLTRB(l, WATER_TOP, r_, b))
    c.drawRect(skia.Rect.MakeLTRB(l, WATER_TOP, r_, b), P((40, 140, 200), 0.22))
    off = (t * 40) % 300
    c.drawImageRect(CAUST, skia.Rect.MakeXYWH(l - off, WATER_TOP - 20, 1300, 910), SAMP, P(WHITE, 0.55, blend=skia.BlendMode.kPlus))
    c.drawImageRect(CAUST, skia.Rect.MakeXYWH(l - 300 + off * 0.6, WATER_TOP + 10, 1300, 910), SAMP, P(WHITE, 0.3, blend=skia.BlendMode.kPlus))
    for i in range(46):
        r = np.random.default_rng(900 + i)
        bx = r.uniform(l + 30, r_ - 30); sp = r.uniform(70, 170); rad_ = r.uniform(4, 11)
        by = b - 20 - ((t * sp + r.uniform(0, 700)) % (b - WATER_TOP - 30))
        bx += 8 * math.sin(t * 2 + i)
        c.drawCircle(bx, by, rad_, P((200, 235, 255), 0.55, stroke=2))
        c.drawCircle(bx - rad_ * .3, by - rad_ * .3, rad_ * .25, P(WHITE, 0.7))
    if t > T_REISST:
        for i in range(40):
            r = np.random.default_rng(1500 + i)
            age = (t - T_REISST - r.uniform(0, 1.5))
            if age < 0: continue
            age %= 1.4
            bx = ox + 46 + r.uniform(-8, 8) + 14 * math.sin(age * 9 + i); by = oy - 60 - age * r.uniform(120, 260)
            rad_ = r.uniform(2, 5)
            c.drawCircle(bx, by, rad_, P((220, 245, 255), 0.75, stroke=1.2))
    c.restore()
    surf = [(x, WATER_TOP + 6 * math.sin(x / 55 + t * 3) + 3 * math.sin(x / 23 - t * 5)) for x in range(l, r_ + 1, 10)]
    c.drawPath(path(surf, close=False), P((180, 230, 255), 0.85, stroke=4))
    if t > T_REISST:
        p = eout((t - T_REISST) / 0.45)
        pts = [(ox + x, oy + y) for x, y in TANK_CRACK]; brp = [(ox + x, oy + y) for x, y in TANK_BR]
        draw_crack(c, pts, p, 3.2); draw_crack(c, brp, cl(p * 1.7 - 0.7), 2.4)
        for i in range(24):
            r = np.random.default_rng(1200 + i)
            age = t - T_REISST - r.uniform(0, .25)
            if not 0 < age < .5: continue
            ang = r.uniform(-2.6, -0.4); sp = r.uniform(120, 340)
            px, py = ox + math.cos(ang) * sp * age, oy + math.sin(ang) * sp * age + 300 * age * age
            c.drawCircle(px, py, 2.2, P((255, 220, 140), 1 - age / .5, blend=skia.BlendMode.kPlus))
    if t > T_ECKE1 - 0.1:
        u = t - T_ECKE1 + 0.1
        for k in range(2):
            ph = (u * 1.3 + k * 0.5) % 1
            c.drawCircle(ox, oy, (14 + 46 * ph), P((255, 80, 70), (1 - ph) * eio(u / .2), stroke=4 / zoom * 2.2))
        c.drawCircle(ox, oy, 26, P((255, 90, 80), eio(u / .2), stroke=2.6))
    c.drawRect(skia.Rect.MakeLTRB(l + 14, tp + 14, l + 70, b - 14), P(WHITE, 0.08))
    c.drawRect(skia.Rect.MakeLTRB(l, tp, r_, b), P(shader=lin(0, tp, 0, b, [(150, 160, 176), (90, 98, 112)]), stroke=18, rnd=False))
    c.restore()
    if zoom < 1.4:
        a = 1 - eio((zoom - 1) / 0.4)
        gx, gy = 190, 650
        c.drawCircle(gx, gy, 80, P((10, 12, 16), 0.9 * a)); c.drawCircle(gx, gy, 80, P((160, 170, 186), a, stroke=6))
        for k in range(9):
            ang = math.radians(150 + k * 30)
            c.drawLine(gx + 60 * math.cos(ang), gy + 60 * math.sin(ang), gx + 70 * math.cos(ang), gy + 70 * math.sin(ang), P(WHITE, a, stroke=3))
        c.drawArc(skia.Rect.MakeLTRB(gx - 66, gy - 66, gx + 66, gy + 66), 330, 60, False, P(RED, a, stroke=8, rnd=False))
        na = math.radians(150 + 240 * br)
        c.drawLine(gx, gy, gx + 58 * math.cos(na), gy + 58 * math.sin(na), P((255, 120, 60), a, stroke=5))
        c.drawCircle(gx, gy, 8, P(WHITE, a))
        text(c, "DRUCK", gx, gy + 40, 22, (200, 210, 225), a, mono=True, shadow=False)
        if lt > 2.5:
            blink = 1 if (t * 2) % 1 < 0.6 else 0.25
            c.drawCircle(700, 600, 11, P(RED, a * blink))
            text(c, "ZEITRAFFER", 724, 600, 36, WHITE, a, mono=True, align="l", shadow=False)
        u = eout(lt / 0.5)
        text(c, "DER BECKENTEST", 540, 250, 76, WHITE, u * a, stroke=10, spacing=4)
        text(c, "Farnborough, England", 540, 330, 40, (170, 190, 215), u * a, stroke=5)
        text(c, "Flug für Flug: Druck rein, Druck raus", 540, 1300, 38, (150, 210, 255), u * a, stroke=6)
    c.restore()
    if t > T_ECKE1 - 0.1:
        u = eback((t - T_ECKE1 + 0.1) / 0.3)
        hx, hy = ox + sx + 250, oy + sy - 260
        c.drawLine(hx - 70, hy + 60, ox + 70, oy - 60, P(WHITE, cl(u), stroke=8))
        c.save(); c.translate(hx, hy); c.scale(max(.01, u), max(.01, u))
        c.drawRRect(rr(-120, -56, 120, 56, 18), P(RED))
        text(c, "HIER!", 0, 0, 64, WHITE, 1, shadow=False)
        c.restore()

# ================================================================ scene: why corners (stress field)
PW, PH, HR = 880, 420, 95
def field(p):
    yy, xx = np.mgrid[0:PH, 0:PW].astype(np.float64)
    x, y = xx - PW / 2, yy - PH / 2
    rho = (np.abs(x) ** p + np.abs(y) ** p) ** (1 / p)
    psi = y * (1 - HR * HR / np.maximum(rho, 1e-6) ** 2)
    inside = rho < HR
    psi[inside] = 0
    gy, gx = np.gradient(psi)
    s = np.hypot(gx, gy)
    s[inside] = 0
    return s, inside
STOPS = [(0, (18, 26, 92)), (.22, (24, 96, 210)), (.42, (30, 190, 190)), (.58, (120, 220, 80)), (.72, (250, 210, 40)), (.86, (250, 110, 30)), (1, (220, 24, 40))]
def colorize(v, inside):
    xs = [s for s, _ in STOPS]
    rgb = np.stack([np.interp(v, xs, [c[k] for _, c in STOPS]) for k in range(3)], -1)
    iso = ((v * 11) % 1) < 0.07
    rgb[iso] *= 0.72
    a = np.where(inside, 0, 255)
    return np.dstack([rgb, a]).astype(np.uint8)
FIELD_IMG = {}
for p in (10, 2):
    s, inside = field(p)
    base = np.clip((s - 0.5) / (3.0 - 0.5), 0, 1)
    FIELD_IMG[p] = [img_from(colorize(base * k, inside)) for k in np.linspace(0.45, 1.0, 12)]
def streamlines(p, hw=PW / 2 - 6, hh=PH / 2 - 6):
    xs = np.linspace(-hw, hw, 360)
    def psi(x, y):
        rho = (np.abs(x) ** p + np.abs(y) ** p) ** (1 / p)
        return y * (1 - HR * HR / np.maximum(rho, 1e-6) ** 2)
    yb = np.where(np.abs(xs) < HR, (HR ** p - np.minimum(np.abs(xs), HR - 1e-6) ** p) ** (1 / p), 0.0)
    out = []
    for yinf in np.arange(12, hh, 30):
        lo, hi = yb + 1e-3, np.full_like(xs, hh * 3.0)
        for _ in range(50):
            mid = (lo + hi) / 2; m = psi(xs, mid) < yinf
            lo = np.where(m, mid, lo); hi = np.where(m, hi, mid)
        ys = (lo + hi) / 2
        e = 0.5
        sp = np.hypot((psi(xs + e, ys) - psi(xs - e, ys)) / (2 * e), (psi(xs, ys + e) - psi(xs, ys - e)) / (2 * e))
        ok = ys < hh
        for sg in (1, -1):
            pts = np.stack([xs, sg * ys], -1)[ok]; spd = sp[ok]
            ds = np.hypot(*np.diff(pts, axis=0).T)
            tt = np.concatenate([[0], np.cumsum(ds / np.maximum(spd[:-1], 0.2))])
            out.append((pts, tt))
    return out
SL = {10: streamlines(10), 2: streamlines(2)}
BEATS = [26.0 + 0.62 * k for k in range(13)]
def beat(t):
    return max([math.exp(-(t - b) * 5) for b in BEATS if t >= b] + [0])
def panel(c, t, lt, p, top, label, lcol, appear):
    u = eout(appear)
    if u <= 0: return
    l, r_ = 100, 980
    b = top + PH
    k = 0.45 + 0.55 * beat(t) if p == 10 else 0.55 + 0.2 * beat(t)
    idx = int(round((k - 0.45) / 0.55 * 11)); idx = max(0, min(11, idx))
    tilt = 1 - u
    src = [skia.Point(0, 0), skia.Point(PW, 0), skia.Point(PW, PH), skia.Point(0, PH)]
    dst = [skia.Point(l + 120 * tilt, top + 140 * tilt), skia.Point(r_ - 120 * tilt, top + 140 * tilt), skia.Point(r_ + 40 * tilt, b + 60 * tilt), skia.Point(l - 40 * tilt, b + 60 * tilt)]
    m = skia.Matrix(); m.setPolyToPoly(src, dst)
    c.save(); c.concat(m)
    c.drawRRect(rr(-8, -8, PW + 8, PH + 8, 22), P(BLACK, 0.5 * u, blur=18))
    c.save(); c.clipRRect(rr(0, 0, PW, PH, 18), skia.ClipOp.kIntersect, True)
    c.drawRect(skia.Rect.MakeWH(PW, PH), P((6, 8, 12)))
    c.drawImage(FIELD_IMG[p][idx], 0, 0, SAMP, P(WHITE, u))
    for pts, tt in SL[p]:
        T = tt[-1]
        for j in range(5):
            tau = (j / 5 * T + lt * 140) % T
            i = np.searchsorted(tt, tau)
            if i <= 0 or i >= len(pts): continue
            f = (tau - tt[i - 1]) / max(tt[i] - tt[i - 1], 1e-6)
            px, py = pts[i - 1] * (1 - f) + pts[i] * f
            c.drawCircle(PW / 2 + px, PH / 2 + py, 3.2, P(WHITE, 0.85 * u))
    if p == 10:
        hot = beat(t)
        for sxx in (-1, 1):
            for syy in (-1, 1):
                cx, cy = PW / 2 + sxx * (HR - 10), PH / 2 + syy * (HR - 10)
                c.drawCircle(cx, cy, 50 + 20 * hot, P(shader=rad(cx, cy, 50 + 20 * hot, [(255, 60, 40, int(200 * (0.4 + 0.6 * hot))), (255, 60, 40, 0)]), blend=skia.BlendMode.kPlus))
                if T_BEIJEDEM - 0.1 < t < T_RUNDEN:
                    for bb in BEATS:
                        if 0 < t - bb < 0.6:
                            ph = (t - bb) / 0.6
                            c.drawCircle(cx, cy, 20 + 70 * ph, P((255, 120, 90), (1 - ph) * 0.9, stroke=4))
    c.restore()
    c.drawRRect(rr(0, 0, PW, PH, 18), P((90, 220, 255), 0.55 * u, stroke=3))
    c.restore()
    pw_ = font(34).measureText(label) + 44
    c.drawRRect(rr(l + 20, top - 26, l + 20 + pw_, top + 26, 26), P(lcol, u))
    text(c, label, l + 20 + pw_ / 2, top, 34, (12, 12, 16), u, shadow=False)

def scene_corners(c, t, lt):
    c.drawRect(skia.Rect.MakeWH(W, H), P(shader=lin(0, 0, 0, H, [(10, 14, 22), (16, 22, 34), (8, 10, 16)])))
    gp = P((80, 200, 255), 0.07, stroke=1.5)
    for x in range(0, W, 60): c.drawLine(x, 0, x, H, gp)
    for y in range(0, H, 60): c.drawLine(0, y, W, y, gp)
    u = eout(lt / 0.4)
    text(c, "Wo die Kraft hinfließt", 540, 205, 64, WHITE, u, stroke=8)
    text(c, "SIMULATION · VEREINFACHT", 540, 262, 26, (120, 200, 240), u, mono=True, shadow=False, spacing=3)
    lx0, lx1, ly = 300, 780, 312
    c.drawRRect(rr(lx0, ly - 9, lx1, ly + 9, 9), P(shader=lin(lx0, 0, lx1, 0, [col for _, col in STOPS], [s for s, _ in STOPS]), a=u))
    text(c, "wenig", lx0 - 16, ly, 28, (200, 210, 225), u, align="r", shadow=False)
    text(c, "viel Spannung", lx1 + 16, ly, 28, (200, 210, 225), u, align="l", shadow=False)
    panel(c, t, lt, 10, 380, "ENGE ECKE", (255, 110, 100), (lt - 0.05) / 0.5)
    panel(c, t, lt, 2, 860, "RUNDE KANTE", (110, 230, 150), (t - (T_RUNDEN - 0.45)) / 0.5)

# ================================================================ scene: paper experiment
yy, xx = np.mgrid[0:H // 2, 0:W // 2].astype(np.float32)
nz = sum(np.sin(yy * f + np.sin(xx * f * .13 + ph) * 3) for f, ph in [(.11, 1), (.047, 2), (.23, .5)])
wood = 0.5 + 0.5 * np.sin(xx * 0.09 + nz * 1.6)
base = np.stack([150 + 30 * wood, 104 + 22 * wood, 66 + 14 * wood], -1) * (1 - 0.25 * (yy / (H / 2)))[..., None]
TABLE = img_from(np.dstack([np.clip(base, 0, 255), np.full(wood.shape, 255)]).astype(np.uint8))
SH = (110, 480, 390, 640)
def sheet(c, x0, slit, ang, sep, crack_L, hole, glow_col, t):
    y0, w, h = SH[1], SH[2], SH[3]
    cx = x0 + w / 2
    L = min(slit + crack_L, h)
    tipx, tipy = cx, y0 + L
    full = L >= h - 1
    def half(sgn):
        pts = [(cx, y0), (cx + sgn * w / 2, y0), (cx + sgn * w / 2, y0 + L), (cx, y0 + L)] if not full else \
              [(cx, y0), (cx + sgn * w / 2, y0), (cx + sgn * w / 2, y0 + h), (cx, y0 + h)]
        return pts
    def draw_poly(pts, sgn):
        c.save(); c.translate(sgn * sep, 0); c.rotate(sgn * ang, tipx, tipy if not full else y0 + h)
        pth = path(pts)
        c.drawPath(pth, P(BLACK, 0.35, blur=14)); c.drawPath(pth, P((250, 250, 246)))
        c.drawPath(pth, P((210, 205, 196), 1, stroke=1.5))
        c.restore()
    if not full:
        rest = path([(x0, y0 + L), (x0 + w, y0 + L), (x0 + w, y0 + h), (x0, y0 + h)])
        c.drawPath(rest, P(BLACK, 0.35, blur=14)); c.drawPath(rest, P((250, 250, 246)))
    draw_poly(half(-1), -1); draw_poly(half(1), 1)
    if hole:
        c.drawCircle(tipx, tipy, 24, P((150, 106, 68))); c.drawCircle(tipx, tipy, 24, P((200, 195, 186), 1, stroke=3))
    if glow_col is not None:
        c.drawCircle(tipx, tipy, 70, P(shader=rad(tipx, tipy, 70, [glow_col + (200,), glow_col + (0,)]), blend=skia.BlendMode.kPlus))
    return tipx, tipy
def icon(c, kind, x, y, u):
    if u <= 0: return
    c.save(); c.translate(x, y); c.scale(max(.01, u), max(.01, u))
    col = RED if kind == "x" else (40, 200, 100)
    c.drawCircle(0, 0, 70, P(col)); c.drawCircle(0, 0, 70, P(WHITE, 1, stroke=6))
    if kind == "x":
        c.drawLine(-28, -28, 28, 28, P(WHITE, 1, stroke=14)); c.drawLine(28, -28, -28, 28, P(WHITE, 1, stroke=14))
    else:
        c.drawPath(path([(-32, 2), (-8, 26), (34, -24)], close=False), P(WHITE, 1, stroke=14))
    c.restore()
def scene_paper(c, t, lt):
    z = 1 + 0.05 * eio(lt / 6)
    c.save(); zs(c, z, 540, 800)
    c.drawImageRect(TABLE, skia.Rect.MakeWH(W, H), SAMP, None)
    c.drawRect(skia.Rect.MakeWH(W, H), P(shader=rad(540, 800, 1100, [(255, 230, 190, 40), (0, 0, 0, 120)]), blend=skia.BlendMode.kSrcOver))
    pull = eio((t - T_PAPIER) / 0.6)
    tc = T_REISST2 - 0.05
    cl_ = eout((t - tc) / 0.7) * 520
    sepA = 34 * eout((t - tc - 0.7) / 0.5)
    angA = 2.5 * pull + 4 * eout((t - tc - 0.7) / 0.5)
    tip = sheet(c, SH[0], 150, angA, sepA, cl_, False, (255, 60, 40) if tc - 0.2 < t < tc + 0.8 else None, t)
    if tc < t < tc + 0.8:
        for i in range(20):
            r = np.random.default_rng(3000 + i); age = t - tc - r.uniform(0, 0.6)
            if not 0 < age < 0.35: continue
            px = tip[0] + r.uniform(-30, 30) * age * 4; py = tip[1] + r.uniform(-20, 30) * age * 4
            c.drawCircle(px, py, 2.5, P((255, 250, 240), 1 - age / .35))
    ringc = (60, 230, 120) if t > T_REISST2 else None
    tipB = sheet(c, 580, 150, 1.6 * pull, 0, 0, True, ringc, t)
    if t > T_REISST2:
        for k in range(3):
            ph = ((t - T_REISST2) * 0.9 + k / 3) % 1
            c.drawCircle(tipB[0], tipB[1], 30 + 80 * ph, P((80, 240, 140), (1 - ph) * 0.8, stroke=4))
    c.restore()
    u = eout(lt / 0.4)
    text(c, "ZUM NACHMACHEN", 540, 245, 70, WHITE, u, stroke=10, spacing=3)
    text(c, "OHNE LOCH", 305, 430, 40, WHITE, u, stroke=7)
    text(c, "MIT LOCH", 775, 430, 40, WHITE, u, stroke=7)
    if T_PAPIER - 0.1 < t < T_HAELT + 0.6:
        blink = 1 if (t * 2) % 1 < 0.6 else 0.25
        c.drawCircle(120, 330, 11, P(RED, blink)); text(c, "ZEITLUPE", 142, 330, 32, WHITE, 1, mono=True, align="l", shadow=False)
    if t > T_PAPIER:
        a = 1 - eio((t - (T_HAELT + 0.3)) / 0.3)
        for (x, d) in ((92, -1), (518, 1), (562, -1), (988, 1)):
            off = 8 * math.sin(t * 14)
            c.save(); c.translate(x + d * off, 800)
            c.drawLine(0, 0, d * 40, 0, P(WHITE, a, stroke=10)); c.drawPath(path([(d * 66, 0), (d * 36, -20), (d * 36, 20)]), P(WHITE, a))
            c.restore()
    icon(c, "x", 305, 1210, eback((t - (tc + 0.6)) / 0.3))
    if t > tc + 0.6: text(c, "REISST", 305, 1310, 44, (255, 120, 110), eio((t - tc - 0.6) / 0.2), stroke=7)
    icon(c, "v", 775, 1210, eback((t - T_HAELT + 0.05) / 0.3))
    if t > T_HAELT: text(c, "HÄLT", 775, 1310, 44, (120, 240, 150), eio((t - T_HAELT) / 0.2), stroke=7)


# ================================================================ compose
SCENES = [scene_hook, scene_comet, scene_tank, scene_corners, scene_paper, scene_end]
def grain_alpha(t): return 0.10 if not (2.3 < t < 8.28 or (CUT[5] < t < T_FENSTER2 + 0.6)) else 0.22
V.run(make_frame(V, SCENES, CUT[:6], shake=shake, no_shake={2}, flashes=FLASHES, grain_alpha=grain_alpha))
