"""Episode "Der Hahn vor Gericht" (Maurice, Île d'Oléron) - cartoon story Short.

    python render.py AUDIO OUT.mp4
    python render.py AUDIO - --frames 1.0,4.5 STILLDIR
"""
import math, os, sys
import numpy as np, skia
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
from motion import *
from cartoon import *
from scenery import *

V = Video(sys.argv, __file__)
DUR, wt = V.dur, V.wt
talk = Talk(V)
S0 = V.sent_start

# ---------------------------------------------------------------- cast
GUEST = Person(skin=SKIN[1], hair=(80, 56, 40), hair_style="short", shirt=(40, 170, 200), pants=(232, 222, 190),
               pattern="hawaii", extras=("sunglasses",), seed=1, build=1.12)
OWNER = Person(skin=SKIN[0], hair=(150, 90, 50), hair_style="bun", shirt=(90, 150, 90), pants=(70, 70, 90), extras=("apron",), seed=2)
JUDGE = Person(skin=SKIN[2], hair=(205, 205, 210), hair_style="grey", shirt=(30, 30, 36), pants=(30, 30, 36), extras=("robe", "glasses"), seed=3)
MAURICE = Rooster(seed=4)
COCKS = [Rooster((120, 60, 40), (200, 120, 60), (40, 40, 60), 11), Rooster((230, 225, 215), (250, 248, 240), (40, 90, 70), 12),
         Rooster((60, 50, 50), (120, 90, 70), (30, 60, 90), 13), Rooster((200, 90, 40), (250, 170, 70), (20, 70, 50), 14)]

def mouth(spk, t): return talk.mouth(spk, t)
def crowing(spk_line, t):
    """1 while Maurice's 'Kikeriki' line runs (with a short ramp)."""
    for l in talk.lines:
        if l["spk"] == "MAURICE" and l["s"] - 0.15 <= t < l["e"] + 0.25:
            return eio((t - l["s"] + 0.15) / 0.15) * (1 - eio((t - l["e"]) / 0.25))
    return 0.0

# ---------------------------------------------------------------- times
T_HAHN, T_KRAEHT, T_NACHB, T_TAUS = wt("Hahn"), wt("kräht", sent=0), wt("Nachbarn", sent=0), wt("tausend", sent=0)
T_KIKI1, T_MAURICE, T_ILE, T_KRAEHT2 = S0(1), wt("Maurice", sent=2), wt("Île"), wt("kräht", sent=2)
T_FERIEN, T_VERKL, T_LAERM = wt("Ferienhaus"), wt("verklagen", sent=4), wt("Lärmbelästigung")
T_2019, T_ROCH, T_ABGEW = wt("2019"), wt("Rochefort"), wt("abgewiesen")
T_TAUS2, T_BITTE = wt("tausend", sent=8), S0(9)
T_2021, T_GESETZ, T_GERAEUSCH, T_GERUECHE = wt("2021"), wt("Gesetz", sent=10), wt("Geräusche"), wt("Gerüche")
T_HSCHREI, T_KUH, T_MIST = wt("Hahnenschrei"), wt("Kuhglocken"), wt("Mist")
T_ABER, T_GESETZ2, T_KIKI2 = wt("Aber", sent=11), wt("Gesetz", sent=11), S0(12)
CUT = [0.0, S0(2) - 0.12, S0(3) - 0.14, S0(4) - 0.14, S0(6) - 0.12, S0(10) - 0.12, S0(11) - 0.12]

SHAKES = [(T_KIKI1, 14, 0.5), (T_2019, 10, 0.3), (T_ABGEW, 18, 0.45), (T_BITTE, 8, 0.3), (T_2021, 10, 0.3), (T_KIKI2, 16, 0.6)]
shake = make_shake(SHAKES)

def slam(c, label, x, y, t0, t, size=190, col=WHITE, until=None):
    if t < t0 - 0.05: return
    a = eio((t - t0 + 0.05) / 0.12) * (1 - eio((t - until) / 0.2) if until else 1)
    s = 2.6 - 1.6 * eback((t - t0 + 0.05) / 0.32)
    text(c, label, x, y, size, col, a, stroke=14, scale=s, spacing=6)

def spot(c, x, y, r, a=0.5):
    c.drawRect(skia.Rect.MakeWH(W, H), P(BLACK, a * 0.28))
    c.drawCircle(x, y, r, P(shader=rad(x, y, r, [(255, 250, 220, int(150 * a)), (255, 250, 220, 0)]), blend=skia.BlendMode.kPlus))

# ================================================================ scene 0: hook in court
def scene_hook(c, t, lt):
    z = 1.0 + 0.05 * eio(lt / 8)
    c.save(); zs(c, z, 540, 900)
    courtroom(c, t)
    JUDGE.draw(c, 540, 930, 1.05, t, "neutral" if t < T_KIKI1 else "surprised", 0, look=(0.6 if t > T_NACHB else 0, 0.4), arms=pose("down", "down"))
    bench(c, 700)
    gavel(c, 760, 672, 0.9, -10)
    flag_fr(c, 60, 300, 150, 95, t)
    # Maurice in the dock
    pop = 1.0 + 0.12 * math.sin(math.pi * cl((t - T_HAHN + 0.1) / 0.3))   # small hop on "Hahn"
    if True:
        look_around = 1 if math.sin(t * 2.2) > 0 else -1
        MAURICE.draw(c, 560, 1150, 1.35 * pop, t, crow=crowing("MAURICE", t), flap=crowing("MAURICE", t) * (0.5 + 0.5 * math.sin(t * 20)),
                     facing=look_around if t < T_NACHB else -1)
    dock(c, 560, 1170, 400, 210)
    # neighbour slides in from the left
    if t > T_NACHB - 0.3:
        u = eout((t - T_NACHB + 0.3) / 0.5)
        mood = "angry" if t < T_TAUS else "surprised"
        arms = pose("point", "hips") if t < T_TAUS else pose("up", "up", blend=(t - T_TAUS) / 0.3, other=("point", "hips"))
        if t > T_KIKI1 - 0.1: arms = pose("up", "up"); mood = "surprised"
        GUEST.draw(c, -260 + 440 * u, 1330, 1.4, t, mood, 0, look=(1, 0), arms=arms, face_dir=0.5)
    c.restore()
    if t < T_HAHN + 0.2: spot(c, 560, 900, 520, 1 - eio((t - T_HAHN) / 0.2))
    if t < T_KRAEHT:
        q = 1 + 0.08 * math.sin(t * 8)
        text(c, "?", 790, 800 - 10 * math.sin(t * 3), 220, YEL, 1 - eio((t - T_KRAEHT + 0.2) / 0.2), stroke=14, scale=q)
    if t > T_KRAEHT - 0.1:
        u = eback((t - T_KRAEHT + 0.1) / 0.3)
        pill(c, "ANKLAGE: KRÄHEN", 540, 380, u, RED, WHITE, 56, 330)
    if t > T_TAUS - 0.1:
        a = 1 - eio((t - (T_KIKI1 - 0.2)) / 0.2)
        if a > 0:
            s = 2.2 - 1.2 * eback((t - T_TAUS + 0.1) / 0.3)
            text(c, "-1.000 €", 300, 820, 120, (255, 80, 70), a, stroke=12, scale=s)
        fly_money(c, t, T_TAUS, 200, 1000, 1300, 700, n=7, seed=3)

# ================================================================ scene 1: the island at sunrise
def island(c, t, u):
    sunrise_sky(c, u)
    sun(c, 250, 760 - 260 * u, 80, glow=1.0)
    drifting_clouds(c, t, DUR, rows=((300, 0.9, 100), (480, 0.7, 700)))
    sea(c, 880, t, 1060)
    c.drawRect(skia.Rect.MakeLTRB(0, 1040, W, 1110), P((236, 214, 160)))     # beach
    ground(c, 1100)
    house(c, 820, 1110, 420, 300, roof=(208, 112, 66), shutter=(80, 130, 200))
    for k in range(6):                                                         # grass tufts
        gx = 60 + k * 190
        for d in (-12, 0, 12): c.drawLine(gx, 1240, gx + d * 1.4, 1200, P((70, 140, 60), 1, stroke=6))

def scene_island(c, t, lt):
    u = eio(lt / (CUT[2] - CUT[1]))
    z = 1.04 - 0.04 * eio(lt / 6)
    c.save(); zs(c, z, 540, 1000)
    island(c, t, 0.2 + 0.8 * u)
    fence(c, 1300, 0, W, step=90, h=170)
    cr = eio((t - T_KRAEHT2 + 0.1) / 0.2) * (1 - eio((t - T_KRAEHT2 - 0.9) / 0.25))
    MAURICE.draw(c, 470, 1132, 1.5, t, crow=cr, flap=cr * (0.5 + 0.5 * math.sin(t * 18)), mood="smug")
    c.restore()
    if t > T_MAURICE - 0.1:
        pill(c, "MAURICE", 470, 700, eback((t - T_MAURICE + 0.1) / 0.3), YEL, (20, 20, 24), 52)
    if t > T_ILE - 0.15:
        u2 = eback((t - T_ILE + 0.15) / 0.35)
        pill(c, "ÎLE D'OLÉRON · FRANKREICH", 540, 300, u2, WHITE, (20, 40, 80), 44)
        flag_fr(c, 900, 360, 90, 60, t) if u2 > 0.9 else None

# ================================================================ scene 2: holiday guest in bed
def view_dawn(c, r):
    sunrise_sky(c, 0.35, 2000)
    sun(c, r.left() + 120, r.bottom() - 60, 50)
    ground(c, r.bottom() - 70)
    fence(c, r.bottom() - 40, r.left(), r.right(), step=50, h=60)
def scene_bed(c, t, lt):
    z = 1.0 + 0.06 * eio(lt / 3)
    c.save(); zs(c, z, 540, 900)
    room(c, (214, 226, 236), (190, 204, 218), (160, 120, 90), 1200)
    window(c, 640, 560, 520, 420, view_dawn)
    # rooster silhouette crowing in the window, small
    c.save(); c.clipRect(skia.Rect.MakeLTRB(380, 350, 900, 770))
    MAURICE.draw(c, 760, 740, 0.55, t, crow=0.6 + 0.4 * math.sin(t * 6) ** 2, flap=0.3)
    c.restore()
    signboard(c, 210, 420, "URLAUB!", 40, (255, 240, 190), (180, 60, 60))
    bed_back(c, 470, 1040)
    sit = eout(lt / 0.35)
    GUEST.draw(c, 470, 1185 + 120 * (1 - sit), 1.25, t, "angry", mouth("NACHBAR", t), look=(0.6, -0.4),
               arms=pose("fist", "point"), legs=False, face_dir=0.4)
    bed(c, 470, 1060)
    c.restore()
    if lt < 0.6:
        for k in range(3):
            text(c, "z", 640 + k * 40, 820 - k * 50 - lt * 120, 60 + k * 12, WHITE, 1 - lt / 0.6, stroke=6)

# ================================================================ scene 3: the lawsuit, the two houses
def scene_houses(c, t, lt):
    sky(c, (120, 180, 240), (220, 236, 250), 1200)
    drifting_clouds(c, t, DUR, rows=((260, 0.8, 300), (420, 0.6, 900)))
    ground(c, 1100)
    house(c, 250, 1120, 400, 400, wall=(246, 246, 250), roof=(90, 96, 110), shutter=(60, 160, 190), sign="FERIENHAUS", windows=2)
    house(c, 830, 1120, 420, 360, roof=(208, 112, 66), shutter=(80, 130, 200))
    c.drawRect(skia.Rect.MakeLTRB(470, 1060, 610, 1170), P((70, 140, 70)))       # hedge
    for k in range(6): c.drawCircle(480 + k * 26, 1062, 26, P((80, 152, 78)))
    if lt < 0.9 or t < T_FERIEN + 0.8:
        if t > T_FERIEN - 0.1:
            u = (t - T_FERIEN + 0.1) / 0.6
            c.drawCircle(250, 640, 150 + 60 * u, P(YEL, 0.8 * (1 - cl(u)), stroke=10))
    owner_talk = mouth("BESITZERIN", t)
    GUEST.draw(c, 240, 1330, 1.3, t, "angry", 0, look=(1, 0), arms=pose("point", "hips") if t > T_VERKL - 0.2 else pose("cross", "cross"), face_dir=0.5)
    MAURICE.draw(c, 1000, 1335, 1.0, t, mood="smug", facing=-1, crow=0)
    shrug = pose("shrug", "shrug", blend=(t - S0(5)) / 0.4) if t > S0(5) else pose("hips", "down")
    OWNER.draw(c, 790, 1330, 1.3, t, "smug" if t > S0(5) else "neutral", owner_talk, look=(-1, 0), arms=shrug, face_dir=-0.4)
    # the lawsuit flies in and gets stamped
    if t > T_VERKL - 0.1:
        u = eout((t - T_VERKL + 0.1) / 0.5)
        out = eio((t - (S0(5) - 0.4)) / 0.4)
        x = 240 + (650 - 240) * u; y = 1000 + (500 - 1000) * u - 900 * out
        document(c, x, y, 460, 520, "KLAGE", "gegen die Besitzerin", t, ang=-6 + 6 * u, s=0.4 + 0.45 * u,
                 stamp_="LÄRMBELÄSTIGUNG", stamp_t=T_LAERM)

# ================================================================ scene 4: the verdict
def scene_verdict(c, t, lt):
    z = 1.0 + 0.04 * eio(lt / 10)
    c.save(); zs(c, z, 540, 900)
    courtroom(c, t)
    jt = mouth("RICHTER", t)
    hit = T_ABGEW
    gang = -10 - 70 * (1 - eout((t - hit) / 0.12)) if hit - 0.25 < t < hit + 0.3 else -10
    JUDGE.draw(c, 540, 930, 1.05, t, "neutral", jt, look=(0, 0.3), arms=pose("down", "fist" if hit - 0.4 < t < hit + 0.4 else "down"))
    bench(c, 700)
    gavel(c, 700, 640 if hit - 0.25 < t < hit + 0.3 else 672, 0.9, gang)
    if hit < t < hit + 0.35:
        for k in range(8):
            a = math.radians(k * 45); r0 = 40 + 160 * (t - hit) / 0.35
            c.drawLine(700 + math.cos(a) * r0, 690 + math.sin(a) * r0 * .5, 700 + math.cos(a) * (r0 + 40), 690 + math.sin(a) * (r0 + 40) * .5, P(YEL, 1 - (t - hit) / 0.35, stroke=6))
    flag_fr(c, 60, 300, 150, 95, t)
    happy = t > T_ABGEW
    cr = crowing("MAURICE", t)
    MAURICE.draw(c, 560, 1150, 1.15, t, crow=cr, flap=(0.5 + 0.5 * math.sin(t * 16)) if happy and t < T_ABGEW + 1.5 else 0, facing=1, mood="smug" if happy else "neutral")
    dock(c, 560, 1170, 340, 190)
    bitte = t > T_BITTE - 0.05
    g_mood = "surprised" if bitte else ("angry" if happy else "smug")
    g_arms = pose("up", "up") if bitte else (pose("cross", "cross") if happy else pose("hips", "hips"))
    GUEST.draw(c, 170, 1340, 1.25, t, g_mood, mouth("NACHBAR", t), look=(1, -0.2), arms=g_arms, face_dir=0.5)
    OWNER.draw(c, 920, 1340, 1.25, t, "happy" if happy else "neutral", 0, look=(-1, -0.2), arms=pose("wave", "down") if T_TAUS2 < t else pose("down", "down"), face_dir=-0.5)
    c.restore()
    # labels
    slam(c, "2019", 540, 250, T_2019, t, until=T_ABGEW - 0.25)
    if t > T_ROCH - 0.2 and t < T_ABGEW - 0.1:
        pill(c, "GERICHT IN ROCHEFORT", 540, 380, eback((t - T_ROCH + 0.2) / 0.3), WHITE, (60, 40, 20), 40)
    if t > T_ABGEW:
        stamp(c, "KLAGE ABGEWIESEN", 540, 300, T_ABGEW, t, col=(40, 170, 90), size=58, w=330, h=60, rot=-6,
              alpha=1 - eio((t - T_TAUS2 + 0.3) / 0.2))
    if t > T_TAUS2 - 0.1:
        pill(c, "1.000 € SCHADENERSATZ", 540, 300, eback((t - T_TAUS2 + 0.1) / 0.3), YEL, (20, 20, 24), 48)
        fly_money(c, t, T_TAUS2, 200, 1000, 900, 1000, n=9, seed=5)

# ================================================================ scene 5: the law
def cowbell(c, x, y, s, t):
    c.save(); c.translate(x, y); c.scale(s, s); c.rotate(14 * math.sin(t * 7))
    c.drawRRect(rr(-10, -110, 10, -70, 6), P((120, 80, 40)))
    c.drawPath(path([(-50, -70), (50, -70), (70, 40), (-70, 40)]), P(shader=lin(-70, 0, 70, 0, [(240, 200, 90), (180, 130, 40)])))
    c.drawCircle(10 * math.sin(t * 7), 48, 14, P((110, 80, 40)))
    c.restore()
def dung(c, x, y, s, t):
    c.save(); c.translate(x, y); c.scale(s, s)
    for k, (dx, dy, r) in enumerate([(0, 0, 70), (-40, -40, 50), (30, -60, 42), (0, -100, 30)]):
        c.drawCircle(dx, dy, r, P((120, 84, 50) if k % 2 else (100, 70, 40)))
    for k in range(3):
        xx = -40 + k * 40
        pts = [(xx + 10 * math.sin((yy + t * 120) / 14), yy) for yy in range(-140, -260, -10)]
        c.drawPath(path(pts, close=False), P((110, 150, 70), 0.8, stroke=6))
    fx, fy = 60 * math.cos(t * 5), -170 + 30 * math.sin(t * 9)
    c.drawCircle(fx, fy, 8, P(INK)); c.drawOval(skia.Rect.MakeLTRB(fx - 14, fy - 16, fx, fy - 4), P(WHITE, 0.8))
    c.restore()
def icon_ear(c, x, y, s):
    c.save(); c.translate(x, y); c.scale(s, s)
    c.drawArc(skia.Rect.MakeLTRB(-40, -60, 40, 40), 150, 260, False, P(SKIN[1], 1, stroke=26))
    c.drawArc(skia.Rect.MakeLTRB(-16, -30, 20, 14), 160, 230, False, P((200, 140, 110), 1, stroke=10))
    c.restore()
def icon_nose(c, x, y, s, t):
    c.save(); c.translate(x, y); c.scale(s, s)
    c.drawPath(path([(0, -60), (30, 30), (-26, 34)]), P(SKIN[1])); c.drawCircle(18, 26, 16, P(SKIN[1]))
    for k in range(3):
        yy = -40 + k * 30
        c.drawPath(path([(-70 - 10 * math.sin(t * 6 + k), yy), (-50, yy - 10), (-30, yy)], close=False), P(WHITE, 0.9, stroke=5))
    c.restore()

def scene_law(c, t, lt):
    sky(c, (90, 150, 230), (200, 226, 250), 1250)
    drifting_clouds(c, t, DUR, rows=((330, 0.8, 200), (520, 0.6, 800)))
    ground(c, 1240, (190, 200, 180), (150, 160, 140))
    government_building(c, 540, 1260, 880, 560, label="REPUBLIQUE")
    flag_fr(c, 120, 560, 130, 86, t); flag_fr(c, 830, 560, 130, 86, t)
    slam(c, "2021", 540, 250, T_2021, t, until=T_HSCHREI - 0.6)
    if t > wt("beschließt") - 0.2:
        u = eout((t - wt("beschließt") + 0.2) / 0.5)
        up = eio((t - (T_HSCHREI - 0.6)) / 0.5)
        y = 1900 - (1900 - 860) * u - 260 * up
        s = 1 - 0.32 * up
        document(c, 540, y, 600, 700, "GESETZ", "Sinneserbe auf dem Land", t, ang=-3, s=s, stamp_="BESCHLOSSEN", stamp_t=T_GESETZ)
        if t > T_GERAEUSCH - 0.1 and up < 1:
            icon_ear(c, 390, y - 10 * s, eback((t - T_GERAEUSCH + 0.1) / 0.3) * s)
        if t > T_GERUECHE - 0.1 and up < 1:
            icon_nose(c, 690, y - 10 * s, eback((t - T_GERUECHE + 0.1) / 0.3) * s, t)
    for t0, kind, x in ((T_HSCHREI, "hahn", 210), (T_KUH, "glocke", 540), (T_MIST, "mist", 870)):
        if t > t0 - 0.12:
            u = eback((t - t0 + 0.12) / 0.3)
            c.drawCircle(x, 1210, 150 * u, P(WHITE, 0.92)); c.drawCircle(x, 1210, 150 * u, P((40, 60, 120), 1, stroke=8 * u))
            if kind == "hahn": COCKS[0].draw(c, x - 10, 1300, 0.75 * u, t, crow=0.6 + 0.4 * math.sin(t * 5) ** 2)
            if kind == "glocke": cowbell(c, x, 1230, 1.1 * u, t)
            if kind == "mist": dung(c, x, 1290, 0.85 * u, t)

# ================================================================ scene 6: ending
def scene_end(c, t, lt):
    span = CUT[-1]
    if t < T_ABER - 0.1:
        u = eio(lt / 2)
        sunrise_sky(c, 0.05, 1300)
        sun(c, 540, 1150, 120, (255, 170, 90))
        ground(c, 1240, (90, 110, 80), (60, 80, 60))
        picture_frame(c, 540, 760, 460, 520, lambda cc: (cc.drawRect(skia.Rect.MakeLTRB(300, 480, 800, 1040), P((236, 214, 170))),
                                                       MAURICE.draw(cc, 520, 1000, 1.55, t, mood="smug")), ribbon=True)
        text(c, "MAURICE · † 2020", 540, 1110, 54, WHITE, eio(lt / 0.5), stroke=8)
        return
    lt2 = t - T_ABER
    island(c, t, 0.5 + 0.5 * eio(lt2 / 2))
    fence(c, 1300, 0, W, step=90, h=170)
    final = crowing("MAURICE", t)
    for k, (x, y, s, f) in enumerate([(170, 1135, 1.0, 1), (420, 1132, 1.2, 1), (700, 1134, 1.1, -1), (940, 1133, 0.95, -1)]):
        u = eback((lt2 - 0.15 * k) / 0.35)
        if u <= 0.01: continue
        badge = "§" if t > T_GESETZ2 - 0.1 + 0.08 * k else None
        COCKS[k].draw(c, x, y, s * u, t, crow=final, flap=final * (0.5 + 0.5 * math.sin(t * 18 + k)), facing=f, badge=badge, mood="smug")
    if t > T_GESETZ2:
        pill(c, "§ GESCHÜTZT", 540, 380, eback((t - T_GESETZ2) / 0.3), YEL, (20, 20, 24), 52)

# ================================================================ compose
SCENES = [scene_hook, scene_island, scene_bed, scene_houses, scene_verdict, scene_law, scene_end]
FLASHES = [(T_ABGEW, 0.3), (T_KIKI2, 0.25)]
V.run(make_frame(V, SCENES, CUT, shake=shake, flashes=FLASHES, grain_alpha=lambda t: 0.06))
