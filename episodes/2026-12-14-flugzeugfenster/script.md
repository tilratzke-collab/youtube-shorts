# Warum Flugzeugfenster rund sind

Short, 9:16, 45,2 s · Stimme: Thorsten (Piper, CC0) · Status: **freigegeben (v2)**, Metricool-Entwurf offen

## Beats und Szenen

| Zeit | Beat | Sprechtext | Bild (render.py) |
|---|---|---|---|
| 0:00–0:08 | Hook | Warum ist dein Flugzeugfenster rund? 1954 sind zwei Jets in der Luft zerbrochen. Und erst hat niemand den Grund erraten. | `scene_hook`: „KEIN DESIGN-ZUFALL“, Fenster wird sepia, Radius schrumpft zur engen Ecke, glühende Risse bei „zerbrochen“, rotes „?“ |
| 0:08–0:15 | Kontext | Die de Havilland Comet. Das erste Düsen-Passagierflugzeug der Welt. Zuerst tippen die Ermittler auf ein Feuer. | `scene_comet`: Jet im Himmel, „ERSTER DÜSEN-LINIENJET · 1952“, Karte „FEUER?“, Stempel „FALSCH“ |
| 0:15–0:26 | Wendung | Dann setzen Ingenieure einen kompletten Rumpf in ein Wasserbecken … Bis er reißt. An einer Ecke. | `scene_tank`: Becken, Druckanzeige, Zeitraffer, Zoom auf den Riss, „HIER!“ |
| 0:26–0:34 | Erklärung | Denn an einer engen Ecke ballt sich die ganze Kraft auf einen Punkt. … An einer runden Kante verteilt sie sich. | `scene_corners`: Spannungsfeld enge Ecke vs. runde Kante, „SIMULATION · VEREINFACHT“ |
| 0:34–0:40 | Zum Mitnehmen | Probier's aus: Papier mit einem Schlitz reißt sofort weiter. Mit einem runden Loch am Ende hält es. | `scene_paper`: zwei Blätter, ✗ reißt / ✓ hält |
| 0:40–0:45 | Loop-Schluss | Das Fenster neben deinem Sitz ist also ein Untersuchungsbericht von 1954. | `scene_end`: zurück zum Fenster, Stempel „UNTERSUCHUNGSBERICHT 1954“, Übergang in den Anfang |

Hook-Score (hookscore.py, englische Übersetzung): 70.

## Faktencheck (Websuche am 14.12.2026)

| Aussage | Ergebnis | Belege |
|---|---|---|
| Zwei Comet-Jets 1954 in der Luft zerbrochen | ✓ 10.1.1954 G-ALYP bei Elba (35 Tote), 8.4.1954 G-ALYY bei Neapel (21 Tote) | [FAA][faa], [ASN][asn] |
| Erstes Düsen-Passagierflugzeug, Linienbetrieb ab 1952 | ✓ | [FAA][faa] |
| „Zuerst tippen die Ermittler auf ein Feuer“ | ⚠ vereinfacht: nach Elba wurde die Flotte gegen mehrere Verdachtsursachen nachgerüstet, Triebwerksbrand und abfliegende Turbinenschaufeln gehörten dazu; Wiederaufnahme der Flüge am 23.3.1954. Dass Feuer *die* erste Vermutung war, ist nicht doppelt belegt. | [FAA][faa], [Time 1954][time] |
| Kompletter Rumpf im Wasserbecken auf- und abgepumpt, bis er reißt | ✓ RAE Farnborough, Rumpf G-ALYU | [FAA][faa], [Engineers Ireland][ei] |
| Riss an einer Ecke | ✓ im Beckentest an der Ecke eines Fensterausschnitts (Notausstieg); bei Elba an der Ecke des Ausschnitts für die ADF-Antenne auf dem Rumpfdach | [Cohen-Bericht / Hansard 1955][hansard], [FAA][faa] |
| Enge Ecken bündeln die Spannung, runde verteilen sie | ✓ Spannungskonzentration (Grundlagenwissen); Animation als „vereinfacht“ markiert | [Birmingham][bham] |
| Papier-Experiment | ⚠ Prinzip stimmt (Rissstopp-Bohrung), selbst nicht ausprobiert; „hält es“ ist zugespitzt (reißt deutlich schwerer) | – |
| Fenster neben deinem Sitz = Untersuchungsbericht von 1954 | ⚠ Pointe, zugespitzt: Comet-Fenster waren schon leicht gerundet, der Elba-Bruch begann nicht an einem Passagierfenster | [Aerossurance][aero] |

[faa]: https://www.faa.gov/lessons_learned/transport_airplane/accidents/G-ALYV
[asn]: https://aviation-safety.net/wikibase/335195
[time]: https://content.time.com/time/subscriber/article/0,33009,823674,00.html
[ei]: https://www.engineersireland.ie/Engineers-Journal/Mechanical/beyond-the-limits-of-imagination-what-do-the-comet-aircraft-failures-teach-us
[hansard]: https://api.parliament.uk/historic-hansard/commons/1955/feb/16/comet-aircraft-accidents-report-of
[bham]: https://research.birmingham.ac.uk/en/publications/fatigue-failure-of-the-de-havilland-comet-i/
[aero]: https://aerossurance.com/safety-management/comet-misconceptions/

## Aussprache (text/tts.txt)

„Flug-zeug-Fenster“, „Neunzehnhundertvierundfünfzig“, „Dschets“, „de Häwilländ Kommitt“. Whisper hört „pumpen“ als „punkten“ und „Papier“ als „ab hier“: Schwäche der Stimme, beim Zuhören verständlich.
