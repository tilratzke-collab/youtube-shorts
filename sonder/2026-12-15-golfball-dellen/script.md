# Warum hat jeder Golfball Dellen? (Sonderfolge, 30 s)

Auf direkten Wunsch gebaut, **nicht** Teil des Wochenlaufs und keine Vorlage dafür:
HyperFrames + Three.js, Strichmännchen in bunter 3D-Welt, Stimme ElevenLabs „Brian“
(einmal vertont, vom Besitzer ausdrücklich freigegeben). Der Wochenlauf bleibt bei Piper (CLAUDE.md, Regel 3).

## Skript (gesprochen)
Warum haut dieser Mann Dellen in seinen neuen Golfball? Alle lachen ihn aus. Sein Rivale poliert seinen Ball spiegelglatt.
Erstes Loch: Der glatte Ball rollt rein. Applaus. Dann der lange Abschlag. Der glatte Ball sackt früh ab.
Der verbeulte fliegt fast doppelt so weit. Hinter dem glatten Ball reißt die Luft ab, ein riesiger Wirbel bremst ihn.
Dellen machen die Luft am Ball unruhig. Sie klebt länger dran, der Wirbel bleibt klein.
Darum hat jeder Golfball heute Hunderte Dellen. Der Mann mit dem Hammer hatte recht.

## Faktencheck
- ✓ Glatter Ball fliegt etwa halb so weit / mit Dellen fast doppelt so weit:
  [Scientific American](https://www.scientificamerican.com/article/how-do-dimples-in-golf-ba/),
  [Penn State](https://www.psu.edu/news/research/story/probing-question-how-do-dimples-make-golf-balls-travel-farther),
  [Princeton (250 yd vs. ca. 100 yd)](https://www.princeton.edu/~asmits/Bicycle%5Fweb/sportsballs.html)
- ✓ Luftwiderstandsbeiwert ca. 0,25 (Dellen) vs. 0,51 (glatt): [Univ. Iowa](https://user.engineering.uiowa.edu/~fluids/posting/Schedule/Example/Class42_Ex6.pdf)
- ✓ Dellen machen die Grenzschicht turbulent, sie löst später ab, der Nachlauf wird kleiner: Scientific American, Penn State
- ✓ Geschichte: glatte Guttapercha-Bälle; Spieler merkten, dass beschädigte Bälle weiter flogen, und hämmerten Muster hinein:
  [Wikipedia](https://en.wikipedia.org/wiki/Golf_ball), [IET](https://engx.theiet.org/b/articles/posts/eccentric-engineer-how-the-golf-ball-got-its-dimples)
- ✓ Heutige Bälle: etwa 300–500 Dellen (Wikipedia, Penn State)
- ⚠ Rivale, Putt und Teich sind nachgespielt/erfunden (nur die Physik ist belegt).
- ⚠ Strömungsbild vereinfacht (im Bild „VEREINFACHT“).

## Bauen
`npm install`, dann `npx hyperframes@0.10.44 render -o out/2026-12-15-golfball-dellen.mp4`.
Stimme: `work/voice_raw.mp3` + `work/alignment.json` → `work/tighten.py` → `assets/voice.wav`, `work/words.json`
(nicht neu vertonen: kostet ElevenLabs-Guthaben). Untertitel/Etiketten: `python3 work/build_overlay.py`.
Ton: `.venv/bin/python work/sfx.py`. Prüfnotizen: `REVIEW.md`.
