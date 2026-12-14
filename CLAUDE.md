# YouTube-Shorts-Pipeline

Dieses Repo baut deutsche YouTube Shorts nach dem Muster „Alltagsding + überraschender Grund“
(Beispiel: `episodes/2026-12-14-flugzeugfenster`): Recherche, Skript, Thorsten-Voiceover,
im Code gezeichnete Motion-Graphics, synthetische Soundeffekte. Das fertige Video geht **als Entwurf**
nach Metricool. Freigeben oder einplanen tut der Besitzer dort selbst.

Skripte, Bildtexte, Beschreibungen und der Abschlussbericht sind auf Deutsch.

## Harte Regeln (immer, auch in geplanten Läufen)

1. **Nie veröffentlichen.** Metricool-Posts nur mit `"draft": true`. Nicht direkt bei YouTube hochladen, keine Windsor-/YouTube-Upload-Tools, bestehende Posts in Metricool nicht ändern.
2. **Keine erfundenen Fakten.** Jede Sachaussage im Skript braucht mindestens 2 unabhängige Quellen, die in diesem Lauf per Websuche gefunden wurden (bevorzugt Primärquellen: Untersuchungsberichte, Behörden, Universitäten, Originalpaper). Mit Links in `script.md` der Episode eintragen, die besten 1-2 in die Beschreibung. Was sich nicht belegen lässt, abschwächen oder streichen. Lässt sich der Kern des Themas nicht belegen: anderes Thema nehmen. Vereinfachungen sind erlaubt, werden aber markiert (im Bild „VEREINFACHT“, in `script.md` ⚠).
3. **Nur die kostenlose Stimme Thorsten** (Piper, `tools/tts.sh`). Nie ElevenLabs oder andere kostenpflichtige Stimmen: das kostet den Besitzer Geld.
4. **Alles im Code zeichnen.** Keine fremden Bilder, Fotos, Logos, Musik oder Videoclips (Lizenzen). Keine echten Personen im Bild. Soundeffekte nur aus `lib/sfx.py`.
5. **Keine Rückfragen.** Geplante Läufe hat niemand im Blick. Wenn ein Schritt nicht geht: dort aufhören, das Fertige committen, im Abschlussbericht erklären, was fehlt.
6. Commits gehen **direkt auf `main`** dieses Repos (für die Automatik so gewollt). Kein Force-Push auf `main`. Videodateien nie auf `main` committen (`episodes/*/out/` ist ignoriert): Videos gehen nur über `tools/publish.sh` auf den eigenen Branch `videos`.

## Wochenlauf Schritt für Schritt

0. **Setup** (1-3 min): `bash tools/setup.sh && source tools/env.sh`. Hugging Face (Stimme, Whisper) braucht die Hosts `huggingface.co` und `us.aws.cdn.hf.co`, beide in der Umgebung freigegeben.
1. **Thema:** der erste offene Eintrag in `themen.md`, sofern es ihn unter `episodes/` noch nicht gibt. Liste leer: ein neues Thema im gleichen Muster suchen und eintragen. Am Ende in `themen.md` abhaken.
2. **Recherche:** Websuche, Fakten mit Quellen notieren (Regel 2). Die 3-5 stärksten Fakten mit Quellen-Link festhalten.
3. **Skript** (Skill `yt-script`): 38-50 s Sprechzeit, etwa 110-130 Wörter, 5-6 Beats: Hook (Frage + Schock, ≤ 8 s), Kontext, Wendung, Erklärung, Zum-Mitnehmen/Ausprobieren (wenn es das gibt), Schlusssatz, der zum Anfang zurückführt (Loop). 5 Hook-Varianten schreiben, treu ins Englische übersetzen und mit `python3 .claude/skills/yt-script/hookscore.py --hook "..."` bewerten (das Tool versteht nur Englisch), die beste nehmen (Ziel ≥ 65).
   - `episodes/<JJJJ-MM-TT>-<slug>/text/display.txt`: ein Satz pro Zeile, genau so, wie die Untertitel aussehen sollen.
   - `text/tts.txt`: dieselben Sätze Zeile für Zeile, für Thorsten umgeschrieben wo nötig: Zahlen als Wörter („Neunzehnhundertvierundfünfzig“), englische Wörter lautschriftlich („Dschets“), Namen lautschriftlich („de Häwilländ Kommitt“), lange Komposita mit Bindestrichen („Flug-zeug-Fenster“). Gleiche Zeilenzahl wie display.txt!
4. **Voiceover:** `bash tools/tts.sh EP/text/tts.txt EP/audio/voice.wav`, dann `python tools/check.py EP/audio/voice.wav EP/text/display.txt`. Wirklich falsch gehörte Wörter umschreiben und neu vertonen (höchstens 3 Runden). Getrennte/zusammengezogene Komposita („Rundenkante“) sind harmlos. Länge 35-55 s.
5. **Wort-Zeiten:** `python tools/align.py EP/audio/voice.wav EP/text/display.txt EP/words.json`. Markiert es eine Zeile mit „prüfen“, stimmt eine Satzgrenze nicht: display.txt mit dem Gesprochenen abgleichen.
6. **Bilder:** `EP/render.py` mit `lib/motion.py` schreiben (vorher die Beispielepisode lesen, dort `render.py`). Pro Beat eine Szene, Schnittzeiten aus den Satzanfängen in `words.json` (`V.sent_start(k)`), Animations-Einsätze auf die Wörter (`V.wt("Wort")`). Bildsprache: große fette Schrift mit Kontur, gelbes aktives Untertitelwort (kommt automatisch), Punch-Zoom + Blitz beim Schnitt (automatisch), Wackler/Blitz bei Einschlägen, pro Beat ein Stempel (`stamp`) oder Etikett (`pill`), Schlussbild, das ins erste Bild übergeht. Untertitel liegen bei y≈1460: wichtige Bildelemente aus diesem Bereich (y 1380-1540) heraushalten.
   Standbilder prüfen: `python EP/render.py EP/audio/voice.wav - --frames 0.5,3,... /tmp/stills`, die PNGs mit dem Read-Tool ansehen, Überlappungen und abgeschnittenen Text beheben.
7. **Ton:** `EP/sfx.py` mit `lib/sfx.py` (Beispiel in der Beispielepisode): Whoosh vor jedem Schnitt, Thud bei Text-Slams, Boom/Crack bei Einschlägen, Ding bei Lösungen, leise Klangteppiche.
8. **Bauen:** `bash tools/build.sh EP` → `EP/out/<ordner>.mp4`. Anforderungen: 1080×1920, ≤ 59 s. Danach `python tools/check.py EP/out/mix.wav EP/text/display.txt`: muss so viele Wörter erkennen wie auf der reinen Stimme (sonst sind die Effekte zu laut).
9. **Verpackung** (Skills `yt-package`, `yt-seo`): Titel ≤ 60 Zeichen (besser ≤ 45), nicht gleich dem Cover-Text; mit `python3 .claude/skills/yt-package/title.py --title "..." --thumb "..."` prüfen (englisch geprägt: nur Länge/Dopplung zählen). Beschreibung: 2 Sätze Inhalt, „Zum Nachmachen“ falls vorhanden, `Quellen:` mit 1-2 Links, 3 Hashtags. 8-12 Tags. `EP/meta.json` schreiben (Felder wie in der Beispielepisode) und `EP/script.md` (Beats-Tabelle, Faktencheck mit ✓/⚠ und Links).
10. **Öffentliche Video-URL:** `bash tools/publish.sh EP` (legt das Video auf den Branch `videos`, letzte Zeile = dauerhafte raw-URL über den Commit-SHA; Releases sind aus Claude-Sitzungen nicht erlaubt). Als `video_url` in meta.json eintragen. Metricool kopiert das Video beim Anlegen auf seinen eigenen Server.
11. **Metricool-Entwurf:** Brand per `getBrandSettings` (die Brand mit verbundenem YouTube-Kanal; Zeitzone von dort). Termin: nächster Donnerstag 17:30 Ortszeit (oder der beste Slot aus `getBestTimeToPostByNetwork` für youtube an Donnerstag/Freitag), nie in der Vergangenheit. `createScheduledPost` mit
    ```json
    {"draft": true, "autoPublish": true, "providers": [{"network": "youtube"}],
     "publicationDate": {"dateTime": "JJJJ-MM-TTTHH:MM:SS", "timezone": "<aus getBrandSettings>"},
     "text": "<Beschreibung>", "media": ["<video_url>"],
     "youtubeData": {"title": "<Titel>", "type": "short", "privacy": "public", "tags": [...],
                     "category": "<SCIENCE_TECHNOLOGY|EDUCATION>", "madeForKids": false, "isAiGeneratedContent": false}}
    ```
    `isAiGeneratedContent` bleibt false: Die Bilder sind erkennbar animierte Grafiken, die Stimme ist eine allgemeine TTS-Stimme und ahmt keine echte Person nach. `plannerUrl` in meta.json unter `metricool` eintragen.
12. **Commit & Push** (Episodenordner ohne `out/`, themen.md) nach `main`.
13. **Abschlussbericht** (deutsch, kurz): Thema, Titel, Länge, Hook-Score, Metricool-Link, die Quellen, jeder ⚠-Punkt aus dem Faktencheck, was nicht geklappt hat. Erinnerung: Fakten vor der Freigabe prüfen.

## Bekannte Stolpersteine

- skia: braucht `libegl1 libgl1` (setup.sh). `ColorFilters.Matrix` will die Verschiebungsspalte in 0..1 (`/255`), sonst wird das Bild komplett gelb. `Canvas.scale` hat keinen Drehpunkt → `zs()`. `toarray()` liefert BGRA.
- Piper klingt bei jedem Lauf etwas anders: Ein freigegebenes Voiceover bleibt `audio/voice.wav`, `words.json` bleibt dazu (beides wird committet), nicht neu erzeugen.
- Whisper: `HF_HUB_DISABLE_XET=1` (in env.sh), Audio-Dekodierung über ffmpeg (in asr.py).
- `hookscore.py` und `title.py` werten englische Muster aus: Hooks als treue englische Übersetzung bewerten.
- Metricool braucht öffentliche Medien-URLs; private Repos oder lokale Pfade gehen nicht.
- Rendern dauert für 45 s etwa 5-10 min; zum Testen Standbilder (`--frames`), nicht das ganze Video.
