"""Backgrounds and set pieces for cartoon story Shorts (flat 2D, drawn with skia).

Everything takes a canvas first; coordinates are frame pixels (1080x1920). Typical layout: horizon/floor
line around y 1150-1250, characters stand with their feet at y 1250-1340, captions live at y 1380-1540.
"""
import math
import numpy as np, skia
from motion import *

def sky(c, top=(110, 170, 235), bottom=(210, 232, 250), y1=1300):
    c.drawRect(skia.Rect.MakeLTRB(0, 0, W, y1), P(shader=lin(0, 0, 0, y1, [top, bottom])))

def sunrise_sky(c, u, y1=1300):
    """u 0 (dawn) .. 1 (morning)."""
    top = tuple(int(a + (b - a) * u) for a, b in zip((60, 70, 140), (100, 165, 235)))
    mid = tuple(int(a + (b - a) * u) for a, b in zip((250, 150, 110), (190, 222, 248)))
    bot = tuple(int(a + (b - a) * u) for a, b in zip((255, 205, 140), (230, 240, 250)))
    c.drawRect(skia.Rect.MakeLTRB(0, 0, W, y1), P(shader=lin(0, 0, 0, y1, [top, mid, bot], [0, .65, 1])))

def sun(c, x, y, r=90, col=(255, 226, 120), glow=1.0):
    c.drawCircle(x, y, r * 3.2, P(shader=rad(x, y, r * 3.2, [col + (int(120 * glow),), col + (0,)])))
    c.drawCircle(x, y, r, P(col))

def cloud(c, x, y, s=1.0, a=0.95):
    for dx, dy, r in [(-60, 10, 46), (-10, -18, 60), (50, 0, 50), (90, 18, 36), (-100, 24, 30)]:
        c.drawCircle(x + dx * s, y + dy * s, r * s, P(WHITE, a))
    c.drawRect(skia.Rect.MakeLTRB(x - 110 * s, y + 10 * s, x + 110 * s, y + 52 * s), P(WHITE, a))

def drifting_clouds(c, t, dur, rows=((260, 0.9, 0), (430, 0.7, 500), (180, 0.6, 820)), speed=1):
    """Clouds that wrap around exactly over `dur` seconds, so the video can loop."""
    for y, s, x0 in rows:
        L = W + 400
        x = -200 + ((x0 + t * speed * L / dur) % L)
        cloud(c, x, y, s)

def sea(c, y0, t, y1=None, col=(40, 120, 190), col2=(20, 80, 150)):
    y1 = y1 or y0 + 220
    c.drawRect(skia.Rect.MakeLTRB(0, y0, W, y1), P(shader=lin(0, y0, 0, y1, [col, col2])))
    for k in range(5):
        yy = y0 + 20 + k * 40
        pts = [(x, yy + 5 * math.sin(x / 40 + t * 2 + k)) for x in range(0, W + 20, 20)]
        c.drawPath(path(pts, close=False), P(WHITE, 0.25, stroke=3))

def ground(c, y0, col=(120, 186, 96), col2=(92, 160, 74), y1=H):
    c.drawRect(skia.Rect.MakeLTRB(0, y0, W, y1), P(shader=lin(0, y0, 0, y1, [col, col2])))

def house(c, x, y, w, h, wall=(250, 246, 236), roof=(214, 110, 70), shutter=(70, 120, 190), door=(120, 80, 60), windows=2, roof_h=None, sign=None):
    """Simple house standing on y (ground line), centred on x."""
    roof_h = roof_h or h * 0.45
    l, r_ = x - w / 2, x + w / 2
    c.drawRect(skia.Rect.MakeLTRB(l + 10, y - h + 14, r_ + 14, y + 8), P(BLACK, 0.15, blur=10))
    c.drawRect(skia.Rect.MakeLTRB(l, y - h, r_, y), P(shader=lin(0, y - h, 0, y, [wall, tuple(int(v * .9) for v in wall)])))
    c.drawPath(path([(l - 30, y - h), (x, y - h - roof_h), (r_ + 30, y - h)]), P(shader=lin(0, y - h - roof_h, 0, y - h, [roof, tuple(int(v * .75) for v in roof)])))
    for k in range(windows):
        wx = l + w * (k + 1) / (windows + 1)
        c.drawRect(skia.Rect.MakeLTRB(wx - 32, y - h * .72, wx + 32, y - h * .72 + 74), P((150, 200, 235)))
        c.drawLine(wx, y - h * .72, wx, y - h * .72 + 74, P(WHITE, 1, stroke=4))
        for sx in (-1, 1): c.drawRect(skia.Rect.MakeLTRB(wx + sx * 32 + (0 if sx > 0 else -26), y - h * .72, wx + sx * 32 + (26 if sx > 0 else 0), y - h * .72 + 74), P(shutter))
    c.drawRRect(rr(x - 36, y - 130, x + 36, y, 8), P(door)); c.drawCircle(x + 22, y - 64, 5, P((230, 200, 90)))
    if sign: signboard(c, x, y - h - roof_h * 0.25 - 10, sign, 30)

def signboard(c, x, y, label, size=34, col=(255, 236, 160), tcol=(60, 40, 20)):
    w = font(size).measureText(label) / 2 + 24
    c.drawRRect(rr(x - w, y - size * .9, x + w, y + size * .9, 10), P(col)); c.drawRRect(rr(x - w, y - size * .9, x + w, y + size * .9, 10), P(tcol, 1, stroke=4))
    text(c, label, x, y, size, tcol, 1, shadow=False)

def fence(c, y, x0=0, x1=W, col=(240, 236, 226), step=70, h=150):
    for x in range(int(x0), int(x1) + step, step):
        c.drawPath(path([(x - 16, y), (x - 16, y - h), (x, y - h - 20), (x + 16, y - h), (x + 16, y)]), P(col))
        c.drawPath(path([(x - 16, y), (x - 16, y - h), (x, y - h - 20), (x + 16, y - h), (x + 16, y)]), P(tuple(int(v * .7) for v in col), 1, stroke=2))
    for yy in (y - h * .75, y - h * .3):
        c.drawRect(skia.Rect.MakeLTRB(x0, yy - 9, x1, yy + 9), P(col)); c.drawRect(skia.Rect.MakeLTRB(x0, yy - 9, x1, yy + 9), P(tuple(int(v * .7) for v in col), 1, stroke=2))

def room(c, wall=(236, 222, 200), wall2=(214, 196, 170), floor=(170, 120, 80), floor_y=1250):
    c.drawRect(skia.Rect.MakeLTRB(0, 0, W, floor_y), P(shader=lin(0, 0, 0, floor_y, [wall, wall2])))
    c.drawRect(skia.Rect.MakeLTRB(0, floor_y, W, H), P(shader=lin(0, floor_y, 0, H, [floor, tuple(int(v * .7) for v in floor)])))
    for k in range(9): c.drawLine(k * 140 - 60, floor_y, k * 180 - 260, H, P(BLACK, 0.12, stroke=3))
    c.drawRect(skia.Rect.MakeLTRB(0, floor_y - 30, W, floor_y), P(tuple(int(v * .82) for v in wall2)))

def window(c, x, y, w, h, scene_fn=None, frame=(250, 248, 242)):
    """Window centred on (x, y); scene_fn(c, rect) paints the view."""
    r = skia.Rect.MakeLTRB(x - w / 2, y - h / 2, x + w / 2, y + h / 2)
    c.drawRect(skia.Rect.MakeLTRB(r.left() - 22, r.top() - 22, r.right() + 22, r.bottom() + 22), P(frame))
    c.save(); c.clipRect(r)
    if scene_fn: scene_fn(c, r)
    c.restore()
    c.drawLine(x, r.top(), x, r.bottom(), P(frame, 1, stroke=14)); c.drawLine(r.left(), y, r.right(), y, P(frame, 1, stroke=14))
    c.drawRect(skia.Rect.MakeLTRB(r.left() - 34, r.bottom() + 14, r.right() + 34, r.bottom() + 36), P(tuple(int(v * .9) for v in frame)))

def bed(c, x, y, w=620, cover=(110, 140, 210), pillow=(250, 250, 250)):
    """Bed whose mattress top is at y; draw the sleeper (legs=False) between bed_back() and bed()."""
    c.drawRRect(rr(x - w / 2, y - 10, x + w / 2, y + 150, 20), P((150, 100, 66)))
    c.drawRRect(rr(x - w / 2 - 10, y - 40, x + w / 2 + 10, y + 70, 30), P(shader=lin(0, y - 40, 0, y + 70, [cover, tuple(int(v * .75) for v in cover)])))
    for k in range(4): c.drawLine(x - w / 2 + 80 + k * 130, y - 30, x - w / 2 + 40 + k * 130, y + 60, P(BLACK, 0.12, stroke=4))
def bed_back(c, x, y, w=620):
    c.drawRRect(rr(x - w / 2 - 30, y - 330, x - w / 2 + 10, y + 150, 16), P((130, 86, 56)))
    c.drawRRect(rr(x - w / 2 + 10, y - 120, x - w / 2 + 200, y - 20, 40), P((250, 250, 250)))

def courtroom(c, t=0.0, floor_y=1230):
    """Wood-panelled court room with the judges' bench at the back (bench top at y 700)."""
    c.drawRect(skia.Rect.MakeLTRB(0, 0, W, floor_y), P(shader=lin(0, 0, 0, floor_y, [(120, 70, 44), (150, 96, 60)])))
    for k in range(7):
        x = 40 + k * 170
        c.drawRect(skia.Rect.MakeLTRB(x, 120, x + 130, floor_y - 60), P((170, 112, 70), 0.35))
        c.drawRect(skia.Rect.MakeLTRB(x, 120, x + 130, floor_y - 60), P((90, 50, 30), 0.5, stroke=4))
    # emblem: scales of justice
    ex, ey = 540, 230
    c.drawCircle(ex, ey, 95, P((230, 190, 90))); c.drawCircle(ex, ey, 95, P((150, 110, 40), 1, stroke=6))
    c.drawLine(ex, ey - 60, ex, ey + 50, P((120, 80, 30), 1, stroke=7)); c.drawLine(ex - 60, ey - 40, ex + 60, ey - 40, P((120, 80, 30), 1, stroke=7))
    tilt = 6 * math.sin(t * 1.3)
    for sx in (-1, 1):
        px, py = ex + sx * 55, ey - 40 + sx * tilt * .4
        c.drawLine(px, py, px - 22, py + 45, P((120, 80, 30), 1, stroke=3)); c.drawLine(px, py, px + 22, py + 45, P((120, 80, 30), 1, stroke=3))
        c.drawArc(skia.Rect.MakeLTRB(px - 28, py + 30, px + 28, py + 62), 0, 180, True, P((120, 80, 30)))
    # floor
    c.drawRect(skia.Rect.MakeLTRB(0, floor_y, W, H), P(shader=lin(0, floor_y, 0, H, [(110, 70, 46), (70, 42, 28)])))

def bench(c, y_top=700, x0=140, x1=940):
    """Judges' bench front panel (draw after the judge so it hides the legs)."""
    c.drawRect(skia.Rect.MakeLTRB(x0, y_top, x1, y_top + 330), P(shader=lin(0, y_top, 0, y_top + 330, [(150, 92, 52), (96, 56, 32)])))
    c.drawRect(skia.Rect.MakeLTRB(x0 - 20, y_top - 18, x1 + 20, y_top + 10), P((176, 112, 66)))
    for k in range(3):
        xx = x0 + 40 + k * (x1 - x0 - 80) / 3
        c.drawRect(skia.Rect.MakeLTRB(xx, y_top + 50, xx + (x1 - x0 - 80) / 3 - 30, y_top + 290), P((80, 46, 26), 0.5, stroke=5))

def dock(c, x, y, w=360, h=190):
    """Railing box for the accused, front part (draw after the accused)."""
    c.drawRect(skia.Rect.MakeLTRB(x - w / 2, y - h, x + w / 2, y), P((150, 92, 52), 0.0))
    c.drawRect(skia.Rect.MakeLTRB(x - w / 2 - 10, y - h - 14, x + w / 2 + 10, y - h + 6), P((176, 112, 66)))
    for k in range(9):
        xx = x - w / 2 + k * w / 8
        c.drawRect(skia.Rect.MakeLTRB(xx - 7, y - h, xx + 7, y), P((130, 80, 46)))
    c.drawRect(skia.Rect.MakeLTRB(x - w / 2 - 10, y - 20, x + w / 2 + 10, y), P((110, 66, 38)))

def flag_fr(c, x, y, w=150, h=100, t=0.0):
    """Waving tricolour, top-left corner at (x, y)."""
    for k, col in enumerate([(30, 60, 160), (250, 250, 250), (220, 40, 50)]):
        pts = []
        for j in range(11):
            u = j / 10; xx = x + k * w / 3 + u * w / 3
            pts.append((xx, y + 6 * math.sin((xx - x) / 30 - t * 4)))
        bot = [(px, py + h) for px, py in reversed(pts)]
        c.drawPath(path(pts + bot), P(col))
    c.drawLine(x, y - 10, x, y + h * 2.6, P((90, 90, 96), 1, stroke=6))

def government_building(c, x, y, w=820, h=520, col=(236, 230, 214), label=None, t=0.0):
    """Columned building (parliament, town hall, court) standing on y."""
    l, r_ = x - w / 2, x + w / 2
    c.drawRect(skia.Rect.MakeLTRB(l - 30, y - 40, r_ + 30, y), P(tuple(int(v * .85) for v in col)))
    c.drawRect(skia.Rect.MakeLTRB(l, y - h, r_, y - 40), P(col))
    n = 8
    for k in range(n):
        cx = l + 50 + k * (w - 100) / (n - 1)
        c.drawRect(skia.Rect.MakeLTRB(cx - 22, y - h + 120, cx + 22, y - 40), P(shader=lin(cx - 22, 0, cx + 22, 0, [(250, 248, 240), (200, 194, 180)])))
    c.drawPath(path([(l - 40, y - h + 120), (x, y - h - 60), (r_ + 40, y - h + 120)]), P(tuple(int(v * .92) for v in col)))
    c.drawRect(skia.Rect.MakeLTRB(l - 40, y - h + 100, r_ + 40, y - h + 130), P(tuple(int(v * .8) for v in col)))
    if label: text(c, label, x, y - h + 40, 44, (110, 100, 80), 1, shadow=False, spacing=6)

def picture_frame(c, x, y, w, h, draw_inside, ribbon=False):
    c.drawRect(skia.Rect.MakeLTRB(x - w / 2 - 34, y - h / 2 - 34, x + w / 2 + 34, y + h / 2 + 34), P(BLACK, 0.35, blur=16))
    c.drawRect(skia.Rect.MakeLTRB(x - w / 2 - 30, y - h / 2 - 30, x + w / 2 + 30, y + h / 2 + 30), P(shader=lin(0, y - h / 2, 0, y + h / 2, [(220, 180, 90), (150, 110, 40)])))
    c.save(); c.clipRect(skia.Rect.MakeLTRB(x - w / 2, y - h / 2, x + w / 2, y + h / 2))
    draw_inside(c)
    c.restore()
    if ribbon:
        c.drawPath(path([(x + w / 2 - 60, y - h / 2 - 30), (x + w / 2 - 20, y - h / 2 - 30), (x + w / 2 + 30, y - h / 2 + 20), (x + w / 2 + 30, y - h / 2 + 60)]), P((20, 20, 24)))
