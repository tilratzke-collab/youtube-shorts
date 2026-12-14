# YouTube Shorts: automatisch gebaut, von dir freigegeben

Einmal pro Woche baut Claude hier selbstständig einen neuen deutschen Short:

1. Thema aus `themen.md` nehmen und recherchieren (jede Aussage mit mindestens 2 Quellen)
2. Skript schreiben, Hook bewerten
3. Voiceover mit der kostenlosen Stimme „Thorsten“
4. Animiertes Video (alles im Code gezeichnet, Soundeffekte synthetisch, keine fremden Bilder)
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
bash tools/build.sh episodes/2026-12-14-flugzeugfenster
```

Ergebnis: `episodes/2026-12-14-flugzeugfenster/out/2026-12-14-flugzeugfenster.mp4`. Standbilder zum Prüfen:
`python episodes/<ordner>/render.py episodes/<ordner>/audio/voice.wav - --frames 1,5,10 /tmp/stills`

## Aufbau

| Pfad | Inhalt |
|---|---|
| `episodes/<datum>-<thema>/` | Skript mit Faktencheck (`script.md`), Titel/Beschreibung/Tags (`meta.json`), Texte, Voiceover, Szenen (`render.py`), Soundeffekte (`sfx.py`) |
| `lib/motion.py` | Animations-Baukasten: Schrift, Untertitel, Übergänge, Wackler, Körnung, Stempel |
| `lib/sfx.py` | Synthetische Soundeffekte |
| `tools/` | Setup, Stimme, Wort-Zeiten, Verständlichkeits-Check, Build, Upload |
| Branch `videos` | Nur die fertigen Videodateien (je Commit das neueste) |
| `.claude/skills/` | YouTube-Skills (Skript, Titel, SEO, …) |

## Lizenzen und Danke

- Stimme: [Thorsten](https://huggingface.co/rhasspy/piper-voices) von Thorsten Müller, über [Piper](https://github.com/OHF-Voice/piper1-gpl)
- YouTube-Skills: [youtube-agent-skill](https://github.com/Jakeschincariol/youtube-agent-skill) von Jake Schincariol, MIT-Lizenz (`.claude/skills/LICENSE-youtube-agent-skill`)
- Schrift: DejaVu Sans, Grafik: [skia-python](https://github.com/kyamagu/skia-python), Spracherkennung zum Prüfen: [faster-whisper](https://github.com/SYSTRAN/faster-whisper)
