# YouTube Shorts: automatisch gebaut, von dir freigegeben

Einmal pro Woche baut Claude hier selbstständig einen neuen deutschen Short: einen **wahren, absurden Fall
als Cartoon-Geschichte** mit Erzähler und Figuren.

1. Fall aus `themen.md` nehmen und recherchieren (jede Aussage mit mindestens 2 Quellen)
2. Skript mit Dialogen schreiben, Hook bewerten
3. Vertonen mit kostenlosen CC0-Stimmen (Thorsten als Erzähler, Thorsten-Emotional und Kerstin für die Figuren)
4. Cartoon-Video (Figuren und Kulissen im Code gezeichnet, Soundeffekte synthetisch, keine fremden Bilder)
5. Titel, Beschreibung mit Quellen, Tags
6. Video auf den Branch `videos` dieses Repos legen (öffentlicher Link) und in **Metricool als Entwurf** anlegen

**Veröffentlicht wird nichts ohne dich.** Du bekommst eine Benachrichtigung, schaust dir den Entwurf in
Metricool an und gibst ihn frei oder planst ihn ein. Vor der Freigabe: Faktencheck in
`episodes/<datum>-<thema>/script.md` lesen; Punkte mit ⚠ sind vereinfacht oder zugespitzt.

## Steuern

- **Themen:** `themen.md` bearbeiten (Reihenfolge = Reihenfolge der Wochen).
- **Regeln und Ablauf:** `CLAUDE.md` (Arbeitsanweisung für Claude).
- **Pause:** den geplanten Task in Claude deaktivieren.

## Selbst bauen

```bash
bash tools/setup.sh
source tools/env.sh
bash tools/build.sh episodes/2026-12-14-hahn-maurice
```

Ergebnis: `episodes/2026-12-14-hahn-maurice/out/2026-12-14-hahn-maurice.mp4`. Standbilder zum Prüfen:
`python episodes/<ordner>/render.py episodes/<ordner>/audio/voice.wav - --frames 1,5,10 /tmp/stills`

## Aufbau

| Pfad | Inhalt |
|---|---|
| `episodes/<datum>-<thema>/` | Skript mit Faktencheck (`script.md`), Titel/Beschreibung/Tags (`meta.json`), Texte, Stimmen (`voices.json`), Voiceover, Szenen (`render.py`), Soundeffekte (`sfx.py`) |
| `lib/motion.py` | Animations-Baukasten: Schrift, Untertitel, Übergänge, Wackler, Körnung, Stempel |
| `lib/cartoon.py` | Eigene Cartoon-Figuren (Menschen, Hahn), Lippenbewegung, Requisiten (Hammer, Dokumente, Geld) |
| `lib/scenery.py` | Kulissen: Himmel, Meer, Häuser, Zimmer, Gerichtssaal, Regierungsgebäude |
| `lib/sfx.py` | Synthetische Soundeffekte |
| `tools/` | Setup, Stimmen (`tts.sh`, `dialog_tts.py`), Wort-Zeiten, Verständlichkeits-Check, Build, Upload |
| Branch `videos` | Nur die fertigen Videodateien (je Commit das neueste) |
| `.claude/skills/` | YouTube-Skills (Skript, Titel, SEO, …) |

## Lizenzen und Danke

- Stimmen (alle CC0): [Thorsten und Thorsten-Emotional](https://huggingface.co/rhasspy/piper-voices) von Thorsten Müller, [Kerstin](https://github.com/rhasspy/dataset-voice-kerstin), über [Piper](https://github.com/OHF-Voice/piper1-gpl)
- YouTube-Skills: [youtube-agent-skill](https://github.com/Jakeschincariol/youtube-agent-skill) von Jake Schincariol, MIT-Lizenz (`.claude/skills/LICENSE-youtube-agent-skill`)
- Schrift: DejaVu Sans, Grafik: [skia-python](https://github.com/kyamagu/skia-python), Spracherkennung zum Prüfen: [faster-whisper](https://github.com/SYSTRAN/faster-whisper)
