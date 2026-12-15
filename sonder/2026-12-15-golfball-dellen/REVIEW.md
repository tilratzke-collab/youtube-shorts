# REVIEW – Golfball-Dellen (30 s, 1080×1920)

## Creative Entscheidungen
- Geschichte: Mann hämmert Dellen in seinen Ball → alle lachen → Rivale poliert seinen Ball spiegelglatt und gewinnt Loch 1 (Putt) → langer Abschlag: glatter Ball sackt in den Teich, verbeulter fliegt fast doppelt so weit → Windkanal (glatt: große Ablösung, großer Wirbel; mit Dellen: unruhige Grenzschicht, kleiner Wirbel) → Kiste mit modernen Bällen → Jubel, Rivale verliert den Hut → Ball rollt ins Loch → Loop zurück zum Baumstumpf.
- Strichmännchen: runde weiße Köpfe mit Kontur, gezeichnete Gesichter (10 Mienen als Canvas-Texturen), dünne schwarze Glieder; bunte Lollipop-Bäume, Berge, Wolken, Toon-Licht.
- 31 Kameraeinstellungen in 30 s (Ø 0,97 s), Windkanal als eigene Three.js-Szene.
- Stimme: ElevenLabs „Brian“ (einmal vertont), Pausen per Skript auf 50 ms gekürzt (17 Pausen), 26,2 s. Danach 3,8 s Outro ohne Sprache.
- Untertitel Wort für Wort: Gruppen à 1–4 Wörter, jedes Wort ploppt auf seinem Startzeitpunkt ein, aktives Wort gelb.
- Ton: nur synthetisch (Hammer-Klirren, Putt, Ball im Loch, Applaus, Schwung-Whoosh, Platschen, Wind im Kanal, Pops auf Etiketten). Keine Musik: es gibt keine lizenzfreie Quelle im Projekt.

## Gemessen / angesehen
- `check`: keine Layout-Fehler. Kontrast, Überlappungen, Safe-Zone bis auf die Punkte unten sauber.
- Standbilder in vier Runden geprüft, langweilige/kaputte Einstellungen neu gebaut (Polier-Kamera im Körper, leeres Loch, Applaus ohne Publikum, Ball-Spur-Klumpen, leere Schlusseinstellung, Vergleichsbild mit verdeckten Etiketten).
- Handy-Ansicht (360 px): alle Untertitel und Etiketten lesbar.
- Ton nur gemessen, nicht gehört.

## Bewusst behaltene Warnungen
- `requestanimationframe_in_composition` / `timer_in_composition`: stammen aus `assets/lib/three.module.js` (Bibliothek). Die Animation selbst läuft nur über `hf-seek` und die Timeline-Zeit; `world.js` nutzt weder rAF noch Timer.
- `canvas_content_at_edge`: die 3D-Welt ist absichtlich randlos.
- `line_unread` für „300–500 DELLEN“ (1,8 s): danach folgt noch der Schluss, es ist nicht wirklich die letzte Zeile.
- `composition_file_too_large` / `timeline_track_too_dense` (Untertitel-Datei): 38 Wortgruppen in einer Datei, damit Studio sie auf einer Untertitel-Spur zeigt.

## Schwächste Stelle
- 26,4–30 s ohne Stimme: nur Bild + Ton. Mit mehr Zeit: kurze Musik oder ein Schlusssatz.
- Der Rivale/Putt ist dramatisiert (historisch: Spieler merkten, dass beschädigte Guttapercha-Bälle weiter flogen, und hämmerten Muster hinein).
- Strömungsbild ist vereinfacht (im Bild „VEREINFACHT“).
