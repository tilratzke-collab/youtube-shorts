# YouTube-Shorts-Pipeline

Dieses Repo baut deutsche YouTube Shorts. **Format: ein wahrer, absurder Fall als Cartoon-Geschichte**
(Beispiel: `episodes/2026-12-14-hahn-maurice`): Erzähler plus 2-4 Figuren mit eigenen Stimmen,
im Code gezeichnete Figuren und Kulissen, synthetische Soundeffekte, Quelle am Ende.
Das ältere Format „Alltagsding + überraschender Grund“ (`episodes/2026-12-14-flugzeugfenster`, nur Erzähler,
Motion-Graphics) bleibt als Vorlage für reine Erklärvideos. Das fertige Video geht **als Entwurf**
nach Metricool. Freigeben oder einplanen tut der Besitzer dort selbst.

Skripte, Bildtexte, Beschreibungen und der Abschlussbericht sind auf Deutsch.

`sonder/` enthält Einzelvideos, die der Besitzer direkt bestellt hat (z. B. HyperFrames/Three.js mit ElevenLabs-Stimme). Sie sind **keine Vorlage** für den Wochenlauf: Dort gelten weiter die Regeln unten (nur Piper-Stimmen).

## Harte Regeln (immer, auch in geplanten Läufen)

1. **Nie veröffentlichen.** Metricool-Posts nur mit `"draft": true`. Nicht direkt bei YouTube hochladen, keine Windsor-/YouTube-Upload-Tools, bestehende Posts in Metricool nicht ändern.
2. **Keine erfundenen Fakten.** Jede Sachaussage im Skript braucht mindestens 2 unabhängige Quellen, die in diesem Lauf per Websuche gefunden wurden (bevorzugt Primärquellen: Untersuchungsberichte, Behörden, Universitäten, Originalpaper). Mit Links in `script.md` der Episode eintragen, die besten 1-2 in die Beschreibung. Was sich nicht belegen lässt, abschwächen oder streichen. Lässt sich der Kern des Themas nicht belegen: anderes Thema nehmen. Vereinfachungen sind erlaubt, werden aber markiert (im Bild „VEREINFACHT“, in `script.md` ⚠).
3. **Nur kostenlose CC0-Stimmen von Piper**, die `tools/setup.sh` lädt: Thorsten (Erzähler), Thorsten-Emotional (8 Stimmungen, für Figuren), Kerstin (Frauenstimme). Nie ElevenLabs oder andere kostenpflichtige Stimmen: das kostet den Besitzer Geld. Keine Stimmen mit anderer Lizenz (z. B. pavoque: nicht kommerziell; mls/M-AILABS: Namensnennung oder unklar).
4. **Alles im Code zeichnen.** Keine fremden Bilder, Fotos, Logos, Musik oder Videoclips (Lizenzen). Soundeffekte nur aus `lib/sfx.py`.
   - **Keine echten Personen im Bild.** Beteiligte erscheinen als allgemeine Cartoon-Figuren aus `lib/cartoon.py` (eigene Figuren, keine Ähnlichkeit mit echten Menschen). Privatpersonen nicht mit Namen nennen, nur Rollen („die Nachbarn“, „die Besitzerin“). Tiere, Orte, Behörden und Gerichte dürfen genannt werden.
   - **Nichts von anderen Creatorn nachbauen:** keine fremden Figuren, Szenen oder Running Gags. Fälle, die gerade ein anderer Kanal erzählt hat (z. B. der 3-cm-Tisch aus der Referenz), nicht nehmen.
   - **Dialoge sind nachgespielt** und dürfen nur sagen, was belegt ist (Beschwerde, Urteil, Reaktion). In `script.md` mit ⚠ markieren, in der Beschreibung „Nach einem wahren Fall, Dialoge nachgespielt.“
5. **Keine Rückfragen.** Geplante Läufe hat niemand im Blick. Wenn ein Schritt nicht geht: dort aufhören, das Fertige committen, im Abschlussbericht erklären, was fehlt.
6. Commits gehen **direkt auf `main`** dieses Repos (für die Automatik so gewollt). Kein Force-Push auf `main`. Videodateien nie auf `main` committen (`episodes/*/out/` ist ignoriert): Videos gehen nur über `tools/publish.sh` auf den eigenen Branch `videos`.

## Wochenlauf Schritt für Schritt (läuft inzwischen täglich)

0. **Setup** (1-3 min): `bash tools/setup.sh && source tools/env.sh`. Hugging Face (Stimme, Whisper) braucht die Hosts `huggingface.co` und `us.aws.cdn.hf.co`, beide in der Umgebung freigegeben.
1. **Thema:** der erste offene Eintrag in `themen.md`, sofern es ihn unter `episodes/` noch nicht gibt. Liste leer: einen neuen wahren, absurden Fall suchen (Gerichtsurteile, Behördenpossen, kuriose Gesetze, Pannen mit gutem Ausgang; keine echten Opfer, Kinder oder Unglücke als Pointe) und eintragen. Am Ende in `themen.md` abhaken.
2. **Recherche:** Websuche, Fakten mit Quellen notieren (Regel 2). Die 3-5 stärksten Fakten mit Quellen-Link festhalten: wer gegen wen (als Rollen), wo, wann, was entschieden wurde, was danach passierte.
3. **Skript** (Skill `yt-script`): 45-56 s, etwa 120-140 Wörter, Erzähler plus 2-4 Figuren, kurze Figurenzeilen (2-8 Wörter). Beats: Hook (Frage + Schock, ≤ 9 s, gern mit einer kurzen Figurenzeile danach), Vorstellung (wer, wo), Konflikt (Figur beschwert sich), Eskalation (Klage/Antrag/Behörde), Wendung (Urteil, Antwort), Folge, Schlusssatz, der zum Anfang zurückführt (Loop). 5 Hook-Varianten schreiben, treu ins Englische übersetzen und mit `python3 .claude/skills/yt-script/hookscore.py --hook "..."` bewerten (das Tool versteht nur Englisch), die beste nehmen (Ziel ≥ 65).
   - `episodes/<JJJJ-MM-TT>-<slug>/text/display.txt`: eine Äußerung pro Zeile, `SPRECHER: Text`, genau so, wie die Untertitel aussehen sollen (Sprecher in Großbuchstaben, z. B. `ERZÄHLER:`, `NACHBAR:`, `RICHTER:`).
   - `text/tts.txt`: dieselben Zeilen mit denselben Sprechern, für die Stimmen umgeschrieben wo nötig: Zahlen als Wörter („Zweitausendneunzehn“), fremde Namen lautschriftlich („Roschfor“, „Iel Doleronn“), lange Komposita mit Bindestrichen. Gleiche Zeilenzahl wie display.txt!
   - `voices.json`: Stimme je Sprecher (Felder und Sprecher-IDs: siehe `_doc` in der Beispielepisode). Bewährt: ERZÄHLER = `de_DE-thorsten-high` (length 1.05); Männer = `de_DE-thorsten_emotional-medium` mit Stimmung (1 angry, 4 neutral, 6 surprised) und pitch 0.9-1.15; Frauen = `de_DE-kerstin-low` (length 1.1); Tiere = amused (0) mit pitch ≤ 1.5. Jede Figur muss anders klingen als der Erzähler.
4. **Voiceover:** `python tools/dialog_tts.py EP` (vertont jede Zeile einzeln, fügt sie zu `audio/voice.wav` zusammen und schreibt `lines.json` und `words.json`). Dann `python tools/check.py EP/audio/voice.wav EP/text/display.txt`. Wirklich falsch gehörte Zeilen umschreiben oder umformulieren und nur diese neu vertonen: `python tools/dialog_tts.py EP --nur 3,7` (höchstens 3 Runden). Länge 45-58 s. (Reine Erzähler-Episoden ohne voices.json: `bash tools/tts.sh EP/text/tts.txt EP/audio/voice.wav`.)
5. **Wort-Zeiten:** macht `dialog_tts.py` mit (`words.json`, jedes Wort mit `spk`). Neu nur mit `python tools/align.py EP/audio/voice.wav EP/text/display.txt EP/words.json` (nimmt `lines.json` automatisch).
6. **Bilder:** `EP/render.py` mit `lib/motion.py`, `lib/cartoon.py` und `lib/scenery.py` schreiben (vorher `render.py` der Beispielepisode lesen). Pro Beat eine Szene, Schnittzeiten aus den Zeilenanfängen (`V.sent_start(k)`), Animations-Einsätze auf die Wörter (`V.wt("Wort", sent=k)`).
   - Figuren: `Person(...)` (Haut, Frisur, Kleidung, Extras wie Brille, Robe, Schürze) und `Rooster(...)`. Für neue Tiere oder Requisiten eine neue Klasse/Funktion in `lib/cartoon.py` im gleichen Stil (flache Farben, dunkle Kontur, große Augen). Die Figur, die gerade spricht, bewegt den Mund: `Talk(V).mouth("SPRECHER", t)` als `mouth=` übergeben. Stimmung (`mood`) und Arme (`pose(...)`) passend zur Zeile.
   - Kulissen aus `lib/scenery.py` (Himmel, Meer, Häuser, Zimmer, Gericht, Regierungsgebäude, Bilderrahmen …); fehlt eine, dort ergänzen.
   - Bildsprache: Figuren groß im Bild, pro Beat ein Stempel (`stamp`) oder Etikett (`pill`) mit dem Kern (Ort, Jahr, Urteil, Betrag), Jahreszahlen als Slam, Geld/Dokumente fliegen, Wackler/Blitz bei Pointen, gelbes aktives Untertitelwort und Punch-Zoom beim Schnitt (automatisch), Schlussbild, das zum Anfang zurückführt.
   - Untertitel liegen bei y≈1460: wichtige Bildelemente aus y 1380-1540 heraushalten; Füße der Figuren bei y ≈ 1330.
   Standbilder prüfen: `python EP/render.py EP/audio/voice.wav - --frames 0.5,3,... /tmp/stills`, die PNGs mit dem Read-Tool ansehen, Überlappungen, verdeckte Gesichter und abgeschnittenen Text beheben.
7. **Ton:** `EP/sfx.py` mit `lib/sfx.py` (Beispiel in der Beispielepisode): Whoosh vor jedem Schnitt, Thud bei Text-Slams und Stempeln, Pop bei Etiketten, Knock beim Richterhammer, Cash bei Geld, Boing bei Überraschung, Vögel/Meer/Gemurmel als leise Klangteppiche.
8. **Bauen:** `bash tools/build.sh EP` → `EP/out/<ordner>.mp4`. Anforderungen: 1080×1920, ≤ 59 s. Danach `python tools/check.py EP/out/mix.wav EP/text/display.txt`: muss mindestens so viele Wörter erkennen wie auf der reinen Stimme (sonst sind die Effekte zu laut). Zum Schluss eine Kontaktbogen-Prüfung: ca. 16 Bilder aus dem fertigen Video ziehen (`ffmpeg -ss T -i … -frames:v 1`) und ansehen.
9. **Verpackung** (Skills `yt-package`, `yt-seo`): Titel ≤ 60 Zeichen (besser ≤ 45), nicht gleich dem Cover-Text; mit `python3 .claude/skills/yt-package/title.py --title "..." --thumb "..."` prüfen (englisch geprägt: nur Länge/Dopplung zählen). Beschreibung: 2 Sätze Inhalt, „Nach einem wahren Fall, Dialoge nachgespielt.“, `Quellen:` mit 1-2 Links, 3 Hashtags. 8-12 Tags. Kategorie `ENTERTAINMENT` (reine Erklärvideos: `SCIENCE_TECHNOLOGY` oder `EDUCATION`). `EP/meta.json` schreiben (Felder wie in der Beispielepisode) und `EP/script.md` (Stimmen, Beats-Tabelle, Faktencheck mit ✓/⚠ und Links).
10. **Öffentliche Video-URL:** `bash tools/publish.sh EP` (legt das Video auf den Branch `videos`, letzte Zeile = dauerhafte raw-URL über den Commit-SHA; Releases sind aus Claude-Sitzungen nicht erlaubt). Als `video_url` in meta.json eintragen. Metricool kopiert das Video beim Anlegen auf seinen eigenen Server.
11. **Metricool-Entwurf:** Brand per `getBrandSettings` (die Brand mit verbundenem YouTube-Kanal; Zeitzone von dort). Termin: morgen 17:30 Ortszeit (Lauf ist täglich); ist dort schon ein Entwurf oder Post (`getScheduledPosts`), der nächste freie Tag 17:30. Nie in der Vergangenheit. `createScheduledPost` mit
    ```json
    {"draft": true, "autoPublish": true, "providers": [{"network": "youtube"}],
     "publicationDate": {"dateTime": "JJJJ-MM-TTTHH:MM:SS", "timezone": "<aus getBrandSettings>"},
     "text": "<Beschreibung>", "media": ["<video_url>"],
     "youtubeData": {"title": "<Titel>", "type": "short", "privacy": "public", "tags": [...],
                     "category": "<aus meta.json>", "madeForKids": false, "isAiGeneratedContent": false}}
    ```
    `isAiGeneratedContent` bleibt false: Die Bilder sind erkennbar gezeichnete Cartoons, die Stimmen sind allgemeine TTS-Stimmen und ahmen keine echte Person nach. `plannerUrl` in meta.json unter `metricool` eintragen.
12. **Commit & Push** (Episodenordner ohne `out/`, aber mit `audio/`, `lines.json`, `words.json`; themen.md; Änderungen an `lib/`) nach `main`.
13. **Abschlussbericht** (deutsch, kurz): Thema, Titel, Länge, Hook-Score, Metricool-Link, die Quellen, jeder ⚠-Punkt aus dem Faktencheck, was nicht geklappt hat. Erinnerung: Fakten vor der Freigabe prüfen.

## Bekannte Stolpersteine

- skia: braucht `libegl1 libgl1` (setup.sh). `ColorFilters.Matrix` will die Verschiebungsspalte in 0..1 (`/255`), sonst wird das Bild komplett gelb. `Canvas.scale` hat keinen Drehpunkt → `zs()`. `toarray()` liefert BGRA.
- Piper klingt bei jedem Lauf etwas anders: Ein freigegebenes Voiceover bleibt `audio/voice.wav`, `words.json` (und bei Dialogen `audio/lines/`, `lines.json`) bleiben dazu, werden committet, nicht neu erzeugen.
- Stimmen und Whisper: Kurze, einfache Sätze funktionieren am besten, vor allem bei Kerstin (low). Hilft Umschreiben nicht („Läärm“ wurde schlechter), die Zeile umformulieren. Gedehnte Vokale helfen bei kurzen Wörtern („Haahn“ statt „Hahn“, sonst „Hand“). Tonhöhe über 1.5 oder unter 0.85 macht Figuren unverständlich. Tierlaute („Kikeriki“) erkennt Whisper oft nicht: Anhören zählt, nicht die Trefferquote. `check.py` ignoriert die `SPRECHER:`-Etiketten.
- Whisper: `HF_HUB_DISABLE_XET=1` (in env.sh), Audio-Dekodierung über ffmpeg (in asr.py).
- `hookscore.py` und `title.py` werten englische Muster aus: Hooks als treue englische Übersetzung bewerten.
- Metricool braucht öffentliche Medien-URLs; private Repos oder lokale Pfade gehen nicht.
- Rendern dauert für 45-56 s etwa 5-10 min; zum Testen Standbilder (`--frames`), nicht das ganze Video.
- `stamp()` macht den Rahmen automatisch so breit wie den Text; lange Stempeltexte trotzdem mit kleinerer `size` (≤ 60) setzen. `document(..., stamp_=...)` passt den Stempel selbst an die Blattbreite an.
