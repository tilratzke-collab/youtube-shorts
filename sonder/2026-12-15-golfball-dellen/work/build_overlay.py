"""Builds compositions/captions.html (word-by-word captions) and compositions/labels.html from work/words.json."""
import json, os, html
D = os.path.dirname(os.path.abspath(__file__)); P = os.path.dirname(D)
W = json.load(open(os.path.join(D, "words.json")))

# --- caption groups: break at sentence/clause end, max 3 words, max 15 chars
groups, cur = [], []
for w in W:
    txt = " ".join(x["text"] for x in cur + [w])
    ends = w["text"][-1] in ".?:,!"
    if cur and (len(cur) >= 3 or len(txt) > 15) and not (ends and len(cur) < 4 and len(txt) <= 20):
        groups.append(cur); cur = []
    cur.append(w)
    if w["text"][-1] in ".?:,!":
        groups.append(cur); cur = []
if cur: groups.append(cur)

rows, js = [], []
for gi, g in enumerate(groups):
    s = round(g[0]["start"] - 0.04, 3)
    nxt = groups[gi + 1][0]["start"] - 0.04 if gi + 1 < len(groups) else g[-1]["end"] + 0.5
    e = round(min(nxt, g[-1]["end"] + 0.6), 3)
    spans = " ".join(f'<span class="w" id="{w["id"]}">{html.escape(w["text"])}</span>' for w in g)
    rows.append(f'  <div class="cg clip" id="cg{gi}" data-start="{s}" data-duration="{round(e - s, 3)}" data-track-index="0"><div class="line">{spans}</div></div>')
    for k, w in enumerate(g):
        t = round(w["start"], 3)
        off = g[k + 1]["start"] if k + 1 < len(g) else e
        js.append(f'tl.fromTo("#{w["id"]}", {{opacity: 0, scale: 0.55, y: 18}}, {{opacity: 1, scale: 1, y: 0, duration: {round(min(0.14, e - t - 0.02), 3)}, ease: "back.out(2.4)"}}, {t});')
        js.append(f'tl.set("#{w["id"]}", {{color: "#ffd84a"}}, {t});')
        off = g[k + 1]["start"] if k + 1 < len(g) else e
        js.append(f'tl.set("#{w["id"]}", {{color: "#ffffff"}}, {round(off, 3)});')

cap = f'''<template>
<style>
  #root {{ position: absolute; inset: 0; pointer-events: none; }}
  .cg {{ position: absolute; left: 0; width: 1080px; top: 990px; height: 220px; display: flex; align-items: flex-end; justify-content: flex-start; padding-left: 110px; overflow: visible; }}
  .line {{ width: 820px; text-align: center; font-family: Inter, sans-serif; font-weight: 900; font-size: 84px; line-height: 1.05; letter-spacing: -1px; }}
  .w {{ display: inline-block; color: #ffffff; -webkit-text-stroke: 14px #111; paint-order: stroke fill; text-shadow: 0 8px 0 rgba(0,0,0,0.35); margin: 0 6px; transform-origin: 50% 80%; }}
</style>
<div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
{chr(10).join(rows)}
</div>
<script>
  window.__timelines = window.__timelines || {{}};
  const tl = gsap.timeline({{ paused: true }});
  {chr(10).join("  " + l for l in js).strip()}
  tl.to({{}}, {{duration: 0.01}}, 29.99);
  window.__timelines["captions"] = tl;
</script>
</template>
'''
open(os.path.join(P, "compositions", "captions.html"), "w").write(cap)

# --- labels: [id, text, start, end, top, style]
L = [
    ("lb-loch", "LOCH 1", 6.4, 7.25, 330, "pill"),
    ("lb-weit", "≈ 2× SO WEIT", 13.3, 14.5, 330, "slam"),
    ("lb-vereinf", "VEREINFACHT", 14.5, 21.1, 300, "chip"),
    ("lb-vereinf2", "VEREINFACHT", 21.1, 22.15, 310, "chip right"),
    ("lb-bremst", "BREMST!", 17.5, 18.15, 420, "red"),
    ("lb-glatt", "GLATT", 21.1, 22.15, 300, "pillsm left"),
    ("lb-dellen", "MIT DELLEN", 21.1, 22.15, 790, "pillsm left"),
    ("lb-zahl", "300–500 DELLEN", 23.8, 25.6, 340, "slam"),
]
rows, js = [], []
for i, (lid, text, s, e, top, st) in enumerate(L):
    rows.append(f'  <div class="lbl clip {st}" id="{lid}" data-start="{s}" data-duration="{round(e - s, 3)}" data-track-index="{i % 2}" style="top:{top}px"><span class="in" id="{lid}-in">{html.escape(text)}</span></div>')
    js.append(f'tl.fromTo("#{lid}-in", {{scale: 0.3, opacity: 0}}, {{scale: 1, opacity: 1, duration: 0.22, ease: "back.out(2.6)"}}, {s});')
    js.append(f'tl.to("#{lid}-in", {{scale: 0.85, opacity: 0, duration: 0.12, ease: "power2.in"}}, {round(e - 0.13, 3)});')
lab = f'''<template>
<style>
  #root {{ position: absolute; inset: 0; pointer-events: none; }}
  .lbl {{ position: absolute; left: 0; width: 1080px; text-align: center; overflow: visible; }}
  .in {{ display: inline-block; font-family: Inter, sans-serif; font-weight: 900; color: #111; background: #fff; border: 8px solid #111; border-radius: 999px; padding: 14px 44px; font-size: 64px; box-shadow: 0 10px 0 #111; }}
  .slam .in {{ background: #ffd84a; font-size: 70px; transform: rotate(-3deg); }}
  .chip .in {{ font-size: 34px; padding: 8px 26px; border-width: 5px; box-shadow: 0 6px 0 #111; background: #fff; color: #444; letter-spacing: 2px; }}
  .red .in {{ background: #ff4a3d; color: #fff; font-size: 72px; }}
  .left {{ text-align: left; padding-left: 130px; }}
  .right {{ text-align: right; padding-right: 192px; }}
  .pillsm .in {{ font-size: 54px; padding: 10px 34px; }}
</style>
<div id="root" data-composition-id="labels" data-width="1080" data-height="1920">
{chr(10).join(rows)}
</div>
<script>
  window.__timelines = window.__timelines || {{}};
  const tl = gsap.timeline({{ paused: true }});
  {chr(10).join("  " + l for l in js).strip()}
  tl.to({{}}, {{duration: 0.01}}, 29.99);
  window.__timelines["labels"] = tl;
</script>
</template>
'''
open(os.path.join(P, "compositions", "labels.html"), "w").write(lab)
print(len(groups), "groups"); print([" ".join(w["text"] for w in g) for g in groups])
