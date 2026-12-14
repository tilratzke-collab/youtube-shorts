# Der Hahn vor Gericht (Maurice, Île d'Oléron)

Short, 9:16, ca. 56 s · Format: **Geschichte mit Figuren** (Pilot) · Status: **Pilot, wartet auf Freigabe**

Stimmen (alle Piper, CC0, kostenlos, siehe `voices.json`):
ERZÄHLER = Thorsten (high) · NACHBAR = Thorsten-Emotional „angry“, etwas höher ·
BESITZERIN = Kerstin · RICHTER = Thorsten-Emotional „neutral“, tiefer, langsamer ·
MAURICE = Thorsten-Emotional „amused“, stark hochgepitcht.

Figuren, Kulissen und Requisiten sind eigene Zeichnungen aus `lib/cartoon.py` und `lib/scenery.py`.
Keine echten Personen: Nachbar, Besitzerin und Richter sind erfundene Cartoon-Figuren und tragen im Video keine Namen.

## Beats und Szenen

| Zeit | Beat | Text | Bild (render.py) |
|---|---|---|---|
| 0:00–0:09 | Hook | Würdest du einen Hahn verklagen, weil er kräht? Diese Nachbarn haben es getan. Und es hat sie tausend Euro gekostet. – MAURICE: Kikeriki! | `scene_hook`: Gerichtssaal, Maurice auf der Anklagebank im Spot, „?“, Etikett „ANKLAGE: KRÄHEN“, Nachbar rutscht ins Bild, „-1.000 €“ und wegfliegende Scheine |
| 0:09–0:15 | Kontext | Das ist Maurice. Er lebt auf der Île d'Oléron, einer Insel in Frankreich. Und jeden Morgen kräht er. | `scene_island`: Sonnenaufgang, Meer, Haus, Zaun, „MAURICE“, „ÎLE D'OLÉRON · FRANKREICH“ |
| 0:15–0:18 | Konflikt | NACHBAR: Jeden Morgen! Wir wollen hier Urlaub machen! | `scene_bed`: Nachbar schreckt im Bett hoch, Hahn im Fenster, Schild „URLAUB!“ |
| 0:18–0:28 | Klage | Die Nachbarn haben dort ein Ferienhaus. Sie verklagen die Besitzerin. Wegen Lärmbelästigung. – BESITZERIN: Er ist ein Hahn. Was soll er denn sonst machen? | `scene_houses`: „FERIENHAUS“, Klageschrift fliegt ein, Stempel „LÄRMBELÄSTIGUNG“, Besitzerin zuckt mit den Schultern |
| 0:28–0:40 | Wendung | 2019 entscheidet das Gericht in Rochefort. – RICHTER: Klage abgewiesen. Der Hahn darf weiter krähen. – Die Nachbarn müssen der Besitzerin tausend Euro Schadenersatz zahlen. – NACHBAR: Bitte was? | `scene_verdict`: „2019“, „GERICHT IN ROCHEFORT“, Hammerschlag, Stempel „KLAGE ABGEWIESEN“, „1.000 € SCHADENERSATZ“, Geld fliegt zur Besitzerin |
| 0:40–0:49 | Folge | 2021 beschließt Frankreich sogar ein Gesetz. Es schützt die Geräusche und Gerüche vom Land. Also Dinge wie Hahnenschrei, Kuhglocken, Mist. | `scene_law`: Regierungsgebäude, „2021“, Gesetz „Sinneserbe auf dem Land“ mit Stempel „BESCHLOSSEN“, Ohr/Nase, Hahn, Kuhglocke, Mist |
| 0:49–0:56 | Loop-Schluss | Maurice hat das nicht mehr erlebt. Aber jeder Hahn in Frankreich kräht jetzt mit dem Gesetz im Rücken. – MAURICE: Kikeriki! | `scene_end`: Bilderrahmen „MAURICE · † 2020“, vier Hähne mit §-Buch, „§ GESCHÜTZT“, letztes Krähen (führt zurück zum Kikeriki im Hook) |

Hook-Score (hookscore.py, englische Übersetzung „Would you sue a rooster for crowing? These neighbours did. It cost them 1,000 euros.“): 67.

## Faktencheck (Websuche am 14.12.2026)

| Aussage | Ergebnis | Belege |
|---|---|---|
| Hahn Maurice lebte auf der Île d'Oléron (Saint-Pierre-d'Oléron), Frankreich | ✓ | [Irish Times][it], [Euronews][eu], [VOA][voa] |
| Nachbarn mit Ferienhaus dort klagten wegen des morgendlichen Krähens | ✓ Rentnerpaar mit Zweitwohnsitz, Klage wegen Lärmbelästigung | [Irish Times][it], [Courthouse News][chn], [Euronews][eu] |
| Verklagt wurde die Besitzerin | ✓ | [Irish Times][it], [VOA][voa] |
| „Würdest du einen Hahn verklagen …?“ / Etikett „ANKLAGE: KRÄHEN“ / Maurice auf der Anklagebank | ⚠ zugespitzt: Es war eine Zivilklage gegen die Besitzerin, keine Anklage gegen den Hahn. Im Video wird das in Beat 4 aufgelöst („Sie verklagen die Besitzerin“). | [Irish Times][it] |
| 2019 entscheidet das Gericht in Rochefort: Klage abgewiesen | ✓ Urteil vom 5.9.2019 | [Irish Times][it], [Euronews][eu], [Courthouse News][chn] |
| Kläger zahlen der Besitzerin 1.000 € Schadenersatz | ✓ | [Irish Times][it], [VOA][voa], [Courthouse News][chn] |
| Maurice ist gestorben (Rahmen „† 2020“) | ✓ Mai 2020 | [nau.ch][nau], [Atlas Obscura][atlas] |
| 2021 beschließt Frankreich ein Gesetz zum Schutz der Geräusche und Gerüche des Landlebens, angestoßen auch durch Maurice | ✓ Gesetz zum „patrimoine sensoriel des campagnes“, Januar 2021 | [SBS][sbs], [Dawn/AFP][dawn], [Gizmodo][giz] |
| „Also Dinge wie Hahnenschrei, Kuhglocken, Mist“ | ⚠ Beispiele aus der Berichterstattung, nicht aus dem Gesetzestext: Das Gesetz nennt keine einzelnen Geräusche, es nimmt das Sinneserbe ins Umweltrecht auf und verlangt eine Bestandsaufnahme. | [Vice][vice], [Dawn/AFP][dawn] |
| „Jeder Hahn in Frankreich kräht jetzt mit dem Gesetz im Rücken“ | ⚠ Pointe, zugespitzt (nach der Schlagzeile von SBS): Nachbarschaftsklagen bleiben möglich, Gerichte müssen das ländliche Umfeld aber stärker berücksichtigen. | [SBS][sbs], [Gizmodo][giz] |
| Dialogzeilen (Nachbar, Besitzerin, Richter) | ⚠ nachgespielt, keine Zitate. Inhaltlich gedeckt: Beschwerde übers Krähen, Klage abgewiesen. | – |

[it]: https://www.irishtimes.com/news/offbeat/maurice-the-rooster-can-keep-crowing-french-court-rules-1.4009094
[eu]: https://www.euronews.com/2019/09/05/i-ve-gotta-crow-maurice-french-rooster-wins-courtroom-cock-n1050026
[voa]: https://www.voanews.com/europe/french-rooster-wins-battle-crow
[chn]: https://www.courthousenews.com/french-rooster-triumphs-in-battle-over-right-to-crow/
[nau]: https://www.nau.ch/news/europa/frankreichs-bekanntester-hahn-ist-tot-65726895
[atlas]: https://atlasobscura.com/articles/french-sensory-heritage
[sbs]: https://www.sbs.com.au/news/dateline/article/french-roosters-now-crow-with-the-law-behind-them/gzzr1hkk1
[dawn]: https://www.dawn.com/news/1602910/a-law-to-crow-about-france-upholds-rural-sensory-heritage
[giz]: https://gizmodo.com/france-passes-law-protecting-the-sensory-identity-of-th-1846109357
[vice]: https://www.vice.com/en/article/pkdxjm/france-passes-law-protecting-cow-poop-and-duck-quacks-as-sensory-heritage

## Aussprache (text/tts.txt)

„Haahn“ (Whisper hörte sonst „Hand“), „Moriess“, „Iel Doleronn“, „Roschfor“, „Zweitausendneunzehn“, „Zweitausendeinundzwanzig“, „Kikerikiii!“.
Umformuliert, weil die Stimmen es nicht verständlich sprachen: „Hähne krähen nun mal“ → „Was soll er denn sonst machen?“,
„wegen Lärm“ → „Wegen Lärmbelästigung“.
