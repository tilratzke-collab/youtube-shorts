"""Assemble a 3D story episode for HyperFrames (run before check / snapshot / render).

    python tools3d/build.py EP

Reads   EP/episode.json  {"title": "...", "duration": 56.0, "labels": [[id, text, start, end, top, style], ...]}
        EP/words.json    (tools3d/voice.py)
        EP/world.js      (the episode's scene + choreography, imports ./lib/blockworld.js)
Writes  EP/index.html, EP/hyperframes.json, EP/meta.json, EP/compositions/{world,captions,labels}.html,
        EP/assets/lib/* (copy of lib3d + vendor), EP/assets/lib/words.js, EP/assets/world.js,
        EP/assets/sfx.wav (via EP/sfx.py if present).
Label styles: pill, slam, chip, red, pillsm, left, right (combinable: "pillsm left"); top = y in px (>= 300).
"""
import html, json, os, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP = os.path.abspath(sys.argv[1])
E = json.load(open(f"{EP}/episode.json"))
DUR = float(E["duration"])
W = json.load(open(f"{EP}/words.json"))
VOICE_DUR = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{EP}/assets/voice.wav"],
                                 capture_output=True, text=True).stdout)

# ---------------------------------------------------------------- libs
lib = f"{EP}/assets/lib"; os.makedirs(lib, exist_ok=True); os.makedirs(f"{EP}/compositions", exist_ok=True)
for f in os.listdir(f"{ROOT}/lib3d/vendor"): shutil.copy(f"{ROOT}/lib3d/vendor/{f}", lib)
for f in os.listdir(f"{ROOT}/lib3d"):
    if f.endswith(".js"): shutil.copy(f"{ROOT}/lib3d/{f}", lib)
open(f"{lib}/words.js", "w").write("export const WORDS = " + json.dumps([[w["text"], w["start"], w["end"]] for w in W], ensure_ascii=False) + ";\n"
    "const norm = (s) => s.toLowerCase().replace(/[^a-z0-9äöüß]/g, '');\n"
    "/** start time of the nth word that starts with `word` (case/punctuation ignored) */\n"
    "export function wt(word, nth = 1) { let k = 0; for (const w of WORDS) if (norm(w[0]).startsWith(norm(word)) && ++k === nth) return w[1]; throw new Error('word not found: ' + word + ' #' + nth); }\n"
    "export function wend(word, nth = 1) { let k = 0; for (const w of WORDS) if (norm(w[0]).startsWith(norm(word)) && ++k === nth) return w[2]; throw new Error('word not found: ' + word); }\n")
shutil.copy(f"{EP}/world.js", f"{EP}/assets/world.js")

# ---------------------------------------------------------------- project files
slug = os.path.basename(EP)
json.dump({"$schema": "https://hyperframes.heygen.com/schema/hyperframes.json",
           "registry": "https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry",
           "paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"}, "media": {"autoProxy": True}},
          open(f"{EP}/hyperframes.json", "w"), indent=2)
json.dump({"id": slug, "name": E.get("title", slug), "createdAt": "2026-12-15T00:00:00.000Z"}, open(f"{EP}/meta.json", "w"))
sfx = os.path.exists(f"{EP}/sfx.py")
if sfx:
    subprocess.run([sys.executable, f"{EP}/sfx.py", f"{EP}/words.json", str(DUR), f"{EP}/assets/sfx.wav"], check=True)
open(f"{EP}/index.html", "w").write(f'''<!doctype html>
<html lang="{E.get("lang", "en")}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<script src="assets/lib/gsap.min.js"></script>
<style>
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}
  html, body {{ width: 1080px; height: 1920px; overflow: hidden; background: #8fd3ff; }}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{DUR}" data-width="1080" data-height="1920">
  <div id="world" data-composition-id="world" data-composition-src="compositions/world.html"
       data-start="0" data-duration="{DUR}" data-track-index="0" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
  <div id="labels" data-composition-id="labels" data-composition-src="compositions/labels.html"
       data-start="0" data-duration="{DUR}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index:2"></div>
  <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html"
       data-start="0" data-duration="{DUR}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index:3"></div>
  <audio id="voice" class="clip" src="assets/voice.wav" data-start="0" data-duration="{round(min(VOICE_DUR, DUR), 3)}" data-track-index="3" data-volume="1"></audio>
{'  <audio id="sfx" class="clip" src="assets/sfx.wav" data-start="0" data-duration="' + str(DUR) + '" data-track-index="4" data-volume="0.9"></audio>' if sfx else ''}
</div>
<script>
  window.__timelines = window.__timelines || {{}};
  window.__timelines["main"] = gsap.timeline({{ paused: true }});
</script>
</body>
</html>
''')
open(f"{EP}/compositions/world.html", "w").write(f'''<template>
<style>
  #root {{ position: absolute; inset: 0; }}
  #world-canvas {{ position: absolute; inset: 0; width: 1080px; height: 1920px; }}
</style>
<div id="root" data-composition-id="world" data-width="1080" data-height="1920">
  <canvas id="world-canvas" width="1080" height="1920"></canvas>
</div>
<script>
  window.__hf = window.__hf || {{}}; window.__hf.buildReady = window.__hf.buildReady || {{}};
  window.__worldT = 0;
  window.__hf.buildReady["world"] = new Promise((r) => {{ window.__worldResolve = r; }});
  window.addEventListener("hf-seek", (e) => {{ window.__worldT = e.detail.time; if (window.__worldRender) window.__worldRender(e.detail.time); }});
  window.__timelines = window.__timelines || {{}};
  window.__timelines["world"] = gsap.timeline({{ paused: true }}).to({{}}, {{ duration: {DUR} }}, 0);
</script>
<script type="module" src="./assets/world.js"></script>
</template>
''')

# ---------------------------------------------------------------- captions: word by word, groups of 1-3 words
SINGLE = E.get("captions") == "single"   # one big word at a time (TikTok trend look)
groups, cur = [], []
for w in ([] if SINGLE else W):
    txt = " ".join(x["text"] for x in cur + [w]); ends = w["text"][-1] in ".?!:,;"
    if cur and (len(cur) >= 3 or len(txt) > 14) and not (ends and len(cur) < 4 and len(txt) <= 20):
        groups.append(cur); cur = []
    cur.append(w)
    if ends: groups.append(cur); cur = []
if cur: groups.append(cur)
if SINGLE: groups = [[w] for w in W]
rows, js = [], []
for gi, g in enumerate(groups):
    s = round(g[0]["start"] - 0.04, 3)
    nxt = groups[gi + 1][0]["start"] - 0.04 if gi + 1 < len(groups) else g[-1]["end"] + 0.5
    e = round(min(nxt, g[-1]["end"] + 0.6, DUR - 0.01), 3)
    spans = " ".join(f'<span class="w{" doc" if w.get("spk") == "DOC" else ""}" id="{w["id"]}">{html.escape(w["text"].upper() if SINGLE else w["text"])}</span>' for w in g)
    rows.append(f'  <div class="cg clip" id="cg{gi}" data-start="{s}" data-duration="{round(e - s, 3)}" data-track-index="0"><div class="line">{spans}</div></div>')
    for k, w in enumerate(g):
        t = round(w["start"], 3); off = g[k + 1]["start"] if k + 1 < len(g) else e
        js.append(f'tl.fromTo("#{w["id"]}", {{opacity: 0, scale: 0.55, y: 18}}, {{opacity: 1, scale: 1, y: 0, duration: {round(max(0.05, min(0.14, e - t - 0.02)), 3)}, ease: "back.out(2.4)"}}, {t});')
        if not SINGLE:
            js.append(f'tl.set("#{w["id"]}", {{color: "#ffd84a"}}, {t});')
            js.append(f'tl.set("#{w["id"]}", {{color: "#ffffff"}}, {round(off, 3)});')
SINGLE_CSS = (".cg { top: 1090px; } .line { font-size: 112px; letter-spacing: 0; } .w { -webkit-text-stroke: 18px #111; } .w.doc { color: #b6ff3b; }" if SINGLE else "")
open(f"{EP}/compositions/captions.html", "w").write(f'''<template>
<style>
  #root {{ position: absolute; inset: 0; pointer-events: none; }}
  .cg {{ position: absolute; left: 0; width: 1080px; top: 990px; height: 220px; display: flex; align-items: flex-end; justify-content: flex-start; padding-left: 110px; overflow: visible; }}
  .line {{ width: 800px; text-align: center; font-family: Inter, sans-serif; font-weight: 900; font-size: 80px; line-height: 1.05; letter-spacing: -1px; }}
  .w {{ display: inline-block; color: #ffffff; -webkit-text-stroke: 14px #111; paint-order: stroke fill; text-shadow: 0 8px 0 rgba(0,0,0,0.35); margin: 0 6px; transform-origin: 50% 80%; }}
  {SINGLE_CSS}
</style>
<div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
{chr(10).join(rows)}
</div>
<script>
  window.__timelines = window.__timelines || {{}};
  const tl = gsap.timeline({{ paused: true }});
  {chr(10).join("  " + l for l in js).strip()}
  tl.to({{}}, {{duration: 0.01}}, {DUR - 0.01});
  window.__timelines["captions"] = tl;
</script>
</template>
''')

# ---------------------------------------------------------------- labels
rows, js = [], []
for i, (lid, text, s, e, top, st) in enumerate(E.get("labels", [])):
    rows.append(f'  <div class="lbl clip {st}" id="{lid}" data-start="{s}" data-duration="{round(e - s, 3)}" data-track-index="{i % 3}" style="top:{top}px"><span class="in" id="{lid}-in">{html.escape(text)}</span></div>')
    js.append(f'tl.fromTo("#{lid}-in", {{scale: 0.3, opacity: 0}}, {{scale: 1, opacity: 1, duration: 0.22, ease: "back.out(2.6)"}}, {s});')
    js.append(f'tl.to("#{lid}-in", {{scale: 0.85, opacity: 0, duration: 0.12, ease: "power2.in"}}, {round(e - 0.13, 3)});')
open(f"{EP}/compositions/labels.html", "w").write(f'''<template>
<style>
  #root {{ position: absolute; inset: 0; pointer-events: none; }}
  .lbl {{ position: absolute; left: 0; width: 1080px; text-align: center; overflow: visible; }}
  .in {{ display: inline-block; font-family: Inter, sans-serif; font-weight: 900; color: #111; background: #fff; border: 8px solid #111; border-radius: 999px; padding: 14px 44px; font-size: 62px; box-shadow: 0 10px 0 #111; }}
  .slam .in {{ background: #ffd84a; font-size: 70px; transform: rotate(-3deg); }}
  .chip .in {{ font-size: 34px; padding: 8px 26px; border-width: 5px; box-shadow: 0 6px 0 #111; color: #444; letter-spacing: 2px; }}
  .red .in {{ background: #ff4a3d; color: #fff; font-size: 70px; }}
  .blue .in {{ background: #3fa7ff; color: #fff; }}
  .left {{ text-align: left; padding-left: 130px; }}
  .right {{ text-align: right; padding-right: 192px; }}
  .pillsm .in {{ font-size: 50px; padding: 10px 34px; }}
</style>
<div id="root" data-composition-id="labels" data-width="1080" data-height="1920">
{chr(10).join(rows)}
</div>
<script>
  window.__timelines = window.__timelines || {{}};
  const tl = gsap.timeline({{ paused: true }});
  {chr(10).join("  " + l for l in js).strip()}
  tl.to({{}}, {{duration: 0.01}}, {DUR - 0.01});
  window.__timelines["labels"] = tl;
</script>
</template>
''')
print(f"{slug}: {DUR} s, Stimme {VOICE_DUR:.2f} s, {len(groups)} Untertitel-Gruppen, {len(E.get('labels', []))} Etiketten")
