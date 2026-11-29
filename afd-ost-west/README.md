# Gleiche Einstellungen. Andere Wahl?

Scrollytelling-Entwurf zu **Pesthy, Mader & Schoen (2021)**:
*Why Is the AfD so Successful in Eastern Germany? An Analysis of the Ideational
Foundations of the AfD Vote in the 2017 Federal Election*.
[Artikel](https://doi.org/10.1007/s11615-020-00285-9).

## Öffnen

[Scrollytelling im MethodLab öffnen](https://cstecker.github.io/politicsRLab/afd-ost-west/).

Zum Bearbeiten dient `site/`. Änderungen an Text, Grafik oder Interaktion
lassen sich direkt in [site/index.html](site/index.html) im Browser ansehen.
Für die Offline-Einzeldatei `afd-ost-west-entwurf.html` nach Änderungen
`python afd-ost-west/tools/build_standalone.py` aus dem Projektstamm ausführen.

## Lernpfad (20–30 Minuten)

1. Stimmenabstand 2017: Verbreitung von Einstellungen versus Zusammenhang mit Wahl.
2. Populismus und Nativismus; neun beziehungsweise sieben Originalitems selbst
   beantworten. Gerichtete Itemwerte, additive Teilskalenmittel, Minimumregel
   und Umrechnung auf 0–1 werden aus den Antworten nachvollziehbar berechnet.
3. Paneldesign, Gewichtung, Fallauswahl und Grenzen kausaler Interpretation.
4. Zwölf Befundschritte führen von der gemeinsamen Verteilung über den Vergleich
   der Regionen und Altersgruppen zur Modellierung der AfD-Wahl. Die Beispiele
   aus Christian Steckers BRD-Vorlesung „Wahlverhalten“ (2026, Folien 34–39)
   bereiten auf die Logitkoeffizienten, die AME in M1 bis M3 und den direkten
   Ost-West-Kontrast vor. Den Abschluss bilden vier Einstellungstypen.
5. Explorer aller Unterdimensionen mit Altersauswahl, Verteilungen, Tabellen
   und CSV; drei Wissensfragen und Erwartungsvergleich.

Desktop: fixierte Grafik zum scrollenden Text. Mobil: Grafik direkt beim
zugehörigen Text. Eigene Eingaben bleiben im Arbeitsspeicher und werden bei
Neuladen zurückgesetzt. Keine Analytics, externen Fonts, Datenbank oder Erhebung.

## Originalitems und Übungsindizes

Wortlaute, Populismusreihenfolge A–I und Skalenendpunkte folgen dem
Originalanhang, S. 2–3. Positives Politikeritem, Anpassungsitem und positives
Islamitem werden umgepolt; die zwei Siebenerskalen zuvor auf fünf Stufen
verdichtet. Additiv gebildet werden die gleich gewichteten Itemmittel der
Teilskalen. Der Gesamtindex ist anschließend deren Minimum, nicht ihr Mittel.
Die persönliche Übung benötigt vollständige Antworten pro Konstrukt; fehlende
Antworten bleiben leer. Die großzügigere Missing-Regel der Originalreplikation
wird daneben ausdrücklich erläutert. Beide Frageblöcke lassen sich separat
zurücksetzen; beim Wechsel bleiben Eingaben bis zum Neuladen im Speicher.

Ergänzung geprüft am 11.11.2026: Umpolungen, vollständiges 7→5-Mapping,
Teilskalensummen/-mittel, Minimum, 0–1-Umrechnung und unvollständige Antworten
automatisch getestet. Beide Frageblöcke, Wechsel, getrenntes/globales
Zurücksetzen und Verwerfen nach Neuladen im Browser geprüft. Sichtkontrolle
auf 1280-, 390- und 320-Pixel-Breite ohne Seitenüberlauf; keine JavaScript-Fehler.
Belege: outputs/afd-ost-west/index-qa.json und index-*.jpg. Screenshotantworten
sind fiktive Prüfeingaben. Die portable Einzeldatei wurde neu erzeugt.

## Daten und Replikation

Kanonische Originaldateien und Verarbeitung liegen im Datenprojekt:

    Surveys/gles_panel/replications/pesthy_mader_schoen_2021

Dort: src/ unverändert; codebooks/; metadata/ mit Abrufadressen/Checksummen;
scripts/import_pesthy.R, analyse_pesthy.R, study_overview.qmd/html;
abgeleitete RDS/CSV/JSON in output/. Datenfamilie: GLES-Wahlkampfpanel,
nicht der Nachwahlquerschnitt 2017.

[Autorenpaket](https://doi.org/10.7910/DVN/TIUMNC), Version 1.0, CC0:
aufbereitete Original-Einzelfälle, kein vollständiger GLES-Rohdatenexport.
Die ursprüngliche Bereinigungssyntax ist laut Paket-README nur auf Anfrage
erhältlich. Die Replikation beginnt beim Autorenpaket.

**Dokumentierte Reparatur:** nat_g1_r fehlt im DTA trotz Nutzung im Stata-Code.
Aus DAT-Items rekonstruiert und durch erhaltene Werte, Kategorien,
Missing-Muster, regionale Zeilenfolge sowie M3-Koeffizienten und Fallzahlen
validiert. Keine Quellen verändert. 433 fehlende Gewichte bleiben fehlend.
Keine Einzelfälle verlassen das Datenprojekt.

Im Datenprojekt, nach gemeinsamem Werkzeugstart:

    python scripts/download_sources.py
    Rscript scripts/analyse_pesthy.R .
    quarto render scripts/study_overview.qmd

Im politicsRLab-Projekt, nach gemeinsamem Werkzeugstart:

    Rscript afd-ost-west/tools/export_study.R "<Surveys-Studienordner>" --recompute
    python tools/sync_brand.py
    python tools/sync_brand.py --check
    node --check afd-ost-west/site/app.js
    node afd-ost-west/tools/check.mjs
    python afd-ost-west/tools/build_standalone.py

Ohne --recompute werden nur vorhandene Aggregate übernommen.
Vorhandene R-Pakete: haven, dplyr, jsonlite, sandwich; knitr für Quarto.
Entscheidungen und Datenvertrag: analysis_brief.qmd.

## Abdeckung und Grenzen

Vier Hauptabbildungen und Tabellen 1–3 inhaltlich erschlossen.
M1, M2 und M3 im Lernpfad und im Aggregatdownload. Alle Unterdimensionen
und Altersgruppen frei erkundbar. Modellkoeffizienten und Publikationsabgleich
im Datenprojekt. Mplus-Messinvarianz und weitere Appendix-Regressionen
nicht erneut geschätzt.

Deskriptive Intervalle wie Stata-aw; Modelle mit Original-pweight-Scoregleichungen,
HC1-Kovarianz und Delta-Methode. AME sind lokale Ableitungen, keine
Min–Max-Sprünge. Region misst Wohnort, Berlin ist West.
Vorhersagen verwenden regional beobachtete Kontrollen.

## Prüfung am 11.11.2026

R-Replikation und Quarto-Render erfolgreich. Publizierte gerundete Anteile,
zentrale Modellkoeffizienten und M3-Fallzahlen stimmen überein.
Geprüft: 42 Gruppenanteile, 70 Verteilungskategorien, acht AME,
acht Typenvorhersagen, Nenner, Minimumregel und Aggregatgrenze.
Ungewichtete M3-Sensitivität erhält den qualitativen Kern.

Graph QA: im Browser gerendert; Desktop und 390-Pixel-Mobilformat auf
vollständige Skalen, Beschnitt, Titel, Achsen, Intervalle und Beschriftungen
geprüft. Kapitelwechsel, Rechner, Explorer, Quizfeedback, Zurücksetzen und
CSV/JSON-Downloads praktisch geprüft. Keine JavaScript-Fehler.
Prüfbelege unter outputs/afd-ost-west/ bleiben lokal.

## Aufnahme in das MethodLab am 29.11.2026

Der erneute R-Export ergab dieselben Studienwerte wie im lokalen Entwurf.
Die bearbeitbare Seite und die portable Einzeldatei wurden direkt von der
Festplatte in Chrome geöffnet. Im gebauten Katalog wurden Suche, Fachgebiets-
und Formatfilter sowie die Tastaturnavigation zur Studie geprüft. Die
Browserprüfung bei 1440 und 390 Pixeln umfasste die Erwartungsfrage, den
Indexrechner, den Grafikwechsel und die CSV- und JSON-Downloads.
