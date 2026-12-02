# ZHAW-Bewertungsnachweise – Schlusskontrolle

Stand 01.12.2026. Grundlage: «PT Projekt – Anforderungen und Bewertung_3.pdf», Bewertungsraster und Mindestanforderungen, sowie Vorlesung 12, Folien 19–20. Keine Selbstbenotung. Die folgenden Verweise sind Nachweisangebote, keine Bestätigung der Bewertung durch Dozierende.

| Kriterium | Max. | Konkrete Nachweise | Restprüfung |
|---|---:|---|---|
| A Kernfunktionalität & technische Qualität | 15 | [Artikel-API](../../src/routes/api/artikel/+server.ts), [Ausleih-API](../../src/routes/api/ausleihen/+server.ts), [Systemabnahme](../testing/System-Abnahmetestprotokoll.md), [README 3.4](../../README.md#34-prototype) | Mindestumfang aus Übungen und finalen Deploymentstand prüfen |
| A Nutzerzentrierung & Bedienbarkeit | 15 | [README 3.1–3.5](../../README.md#3-vorgehen--artefakte), [#2](https://github.com/JenSusann/ClubMatiq/issues/2), [#4](https://github.com/JenSusann/ClubMatiq/issues/4), [Pilotfeedback](Requirements-Traceability-Matrix.md) | Mockup-Nutzung und unabhängige Usability-Evaluation abschliessend belegen |
| A Vorgehen | 15 | [README 3](../../README.md#3-vorgehen--artefakte), [#3](https://github.com/JenSusann/ClubMatiq/issues/3), [#5](https://github.com/JenSusann/ClubMatiq/issues/5) | Zwischenartefakte und Entscheide vollständig prüfen |
| A Evaluation | 10 | [README 3.5](../../README.md#35-validate), [Pilotprotokoll](../testing/Pilotbetrieb.md), [#115](https://github.com/JenSusann/ClubMatiq/issues/115) | Formale Durchführung und Auswertung offen; Pilot ersetzt diese nicht |
| A Dokumentation & Video | 5 | [README](../../README.md), [KI-Deklaration](../../README.md#6-ki-deklaration), [#31](https://github.com/JenSusann/ClubMatiq/issues/31) | Video, Screenshot-Inhalte und Moodle-Vorlage abschliessend prüfen |
| B Hohe Qualität im Mindestumfang | 10 | [Systemabnahme](../testing/System-Abnahmetestprotokoll.md), [README 9](../../README.md#9-lokale-installation-und-tests) | Finaler CI- und Usability-Nachweis |
| B Produkt-/Funktions-Erweiterungen | 15 | [README 4.1](../../README.md#41-software-erweiterungen), [Bestellbedarfslogik](../../src/lib/server/bestellbedarf.ts), [#170](https://github.com/JenSusann/ClubMatiq/issues/170) | Mehrwert und Abgrenzung je Erweiterung; produktive Freigabe separat |
| B Zusätzliche Methoden/Artefakte | 10 | [README 4.2](../../README.md#42-weitere-erweiterungen), [Story Map](User-Story-Map.md), [Matrix](Requirements-Traceability-Matrix.md), [Methodenbegründung](User-Story-Map.md) | Anerkennung als über Unterrichtsumfang hinausgehend durch Dozierende |
| B Projektorganisation | 5 | [README 5](../../README.md#5-projektorganisation-optional), [Issues](https://github.com/JenSusann/ClubMatiq/issues), [PR #174](https://github.com/JenSusann/ClubMatiq/pull/174) | Finalen Repository-Stand prüfen |

## Konkrete datierte Nachweise

- 01.12.2026: ST-170-01–20, 20/20 bestanden gemäss Anwenderbestätigung im [Systemabnahmeprotokoll](../testing/System-Abnahmetestprotokoll.md); CI #1189 laut #170 erfolgreich. Kein produktives Deployment und kein separat nachgewiesener automatisierter MongoDB-Parallelitätstest.
- 30.11.2026: produktiver Inventurabschluss mit 172 Positionen und Nachprüfungen erfolgreich gemäss [Pilotprotokoll](../testing/Pilotbetrieb.md), #146.
- 27.11.2026: ST-115-01–09 bestanden (09 nachträglich bestätigt), [Pilotprotokoll](../testing/Pilotbetrieb.md). Keine vollständige Nutzerevaluation.

## Voraussetzungen für das Bestehen (separat von Punkten)

| Voraussetzung | Stand |
|---|---|
| Mindestumfang gemäss Übungen erfüllt und dokumentiert | Schlussabgleich offen |
| Online zugängliche App | README-Zugänge vorhanden; finaler Zugriff nicht geprüft |
| Vollständiges GitHub-Repository für Dozierende zugänglich | Repository vorhanden; Dozierendenzugriff nicht geprüft |
| Evaluation mit Auswertung gemäss Übungen | Offen |
| Rechtliche Rahmenbedingungen | README-Deklaration vorhanden; keine abschliessende Rechtsprüfung |
| Verantwortungsvolle und transparente KI-Nutzung | README Kapitel 6 vorhanden; Schlussprüfung offen |

Die Aufgabenstellung warnt, dass eine fehlende Voraussetzung unabhängig von Punkten zu einer ungenügenden Bewertung führen kann. Notenformel: 1 + 5 × Punkte/100, gerundet auf 0.01; 90 Punkte entsprechen 5.50. Keine Prognose der tatsächlich erreichten Punkte.

Screenshot-Verweise sind in der README vorhanden; die Bilddateien konnten über den aktuellen Dateizugriff nicht unabhängig verifiziert werden. Keine fehlenden Bilder behauptet. Moodle-Originalvorlage und vollständige Linkprüfung bleiben offen.

## Aktualisierung V1.0.0 – 02.12.2026

Bewertungsraster erneut mit «PT Projekt - Anforderungen und Bewertung_3.pdf» und Vorlesung 12 Folie 19 abgeglichen. Die Maximalpunkte bleiben unverändert. Die folgenden Nachweise ergänzen die historische Tabelle; keine Punktevergabe.

| Kriterium | Max. | Neue Nachweise | Prioritäre Restarbeit |
|---|---:|---|---|
| A Kernfunktionalität & technische Qualität | 15 | [Release-CI: 6071 Tests, vier Coverage-Werte über 95 %](../testing/Qualitaetsnachweise-V1.md), [Funktionsübersicht](../entwicklung/Installation-V1.md) | Online-Abnahme und Übungsumfang |
| A Nutzerzentrierung & Bedienbarkeit | 15 | [Drei Journeys](../konzeption/Nutzerzentrierung-Journeys.md), [Mockup-Vergleich](../konzeption/Mockup-V1-Vergleich.md) | Visueller Vergleich, tatsächliche Bedienprüfung |
| A Vorgehen | 15 | [Story Map](User-Story-Map.md), [Aktivitätsdiagramme](../konzeption/Mockup-V1-Vergleich.md), [ADR](../entwicklung/Architekturentscheidungen.md) | Ursprüngliche und retrospektive Artefakte unterscheiden |
| A Evaluation | 10 | [Testplan](../testing/Usability-Testplan-V1.md), [Auswertungsvorlage](../testing/Usability-Testplan-V1.md) | Durchführung, Beobachtungen, Auswertung und Verbesserungen fehlen |
| A Dokumentation & Video | 5 | [Index](../../README.md#dokumentenverzeichnis), [Installation](../entwicklung/Installation-V1.md), [KI-Arbeitsprozess](../entwicklung/KI-Arbeitsprozess.md) | Moodle-Originalvorlage, Screenshots mit Beschreibungen, Video sämtlicher Workflows |
| B Hohe Qualität im Mindestumfang | 10 | [Sicherheitsreview](../testing/Qualitaetsnachweise-V1.md), Release-CI | Offene Sicherheits-, Mobil- und Usability-Prüfungen |
| B Produkt-/Funktions-Erweiterungen | 15 | [V1-Funktionsübersicht](../entwicklung/Installation-V1.md), [#165](https://github.com/JenSusann/ClubMatiq/issues/165), [#166](https://github.com/JenSusann/ClubMatiq/issues/166), [#170](https://github.com/JenSusann/ClubMatiq/issues/170) | Mehrwert und Abgrenzung zum Übungsminimum bestätigen |
| B Zusätzliche Methoden/Artefakte | 10 | [MoSCoW](User-Story-Map.md), [Traceability](Requirements-Traceability-Matrix.md), [Risikomatrix](../entwicklung/Architekturentscheidungen.md), [ADR](../entwicklung/Architekturentscheidungen.md), [Heuristik-Prüfplan](../testing/Usability-Testplan-V1.md) | Unterrichtsabgrenzung, tatsächliche Anwendung und Nutzen belegen; Vorlagen allein keine Evaluation |
| B Projektorganisation | 5 | [DoD](../entwicklung/Definition-of-Done.md), [Index](../../README.md#dokumentenverzeichnis), PR #174 | Linkprüfung, Review und Merge |

Priorität nach Dokumentationsabschluss: formale Evaluation, Online-Zugänge, Moodle-Konformität und Video; danach offene Qualitätsnachweise. V1.0.0 laut Projektleitung produktiv, nicht unabhängig online geprüft. Historische Nachweise oben bleiben datiert. Keine neuen Tests, keine Notenprognose. User Stories sind Unterrichtsstoff und nicht automatisch Zusatzpunkte.

## Ergänzende technische Nachweise aus der bisherigen README

Die folgenden Abschnitte übernehmen den bisherigen Dokumentationsstand; historische Angaben bleiben als solche erhalten.

### Offene Aufgaben bis zur Abgabe

#### Abgleich mit der ZHAW-Aufgabenstellung (historischer Stand 27.11.2026)

Aktualisierte Zuordnung aller neun Bewertungskriterien: [ZHAW-Bewertungsnachweise](../../docs/requirements/ZHAW-Bewertungsnachweise.md).

| Kriterium | Stand und verbleibender Nachweis |
|---|---|
| Kernfunktionalität & technische Qualität (15 P.) | Kernworkflow implementiert; Code und technische Abnahmen vorhanden. Vollständiger Abgleich mit sämtlichen verbindlichen Wochenübungen noch offen. |
| Nutzerzentrierung & Bedienbarkeit (15 P.) | Referenz-Mockup und User Journey vorhanden; Screenshots der fertigen App eingebunden; Nutzernachweise ergänzen. |
| Vorgehen (15 P.) | Phasen 3.1–3.4 dokumentiert; Artefakte und Entscheidungen vor Abgabe gegen Übungen prüfen. |
| Evaluation (10 P.) | Separate Demo technisch abgenommen; tatsächliche Nutzerevaluation, Stichprobe, Beobachtungen und Auswertung noch offen. |
| Dokumentation & Video (5 P.) | README, Screenshot-Referenzen und KI-Deklaration vorhanden; selbst gesprochener Walkthrough (ca. 5, maximal 10 Minuten) offen. |
| Erweiterungen (40 P. insgesamt) | Kapitel 4 dokumentierte am damaligen Stichtag 25 Erweiterungen; Bilddateien abschliessend verifizieren und Pilotabnahme ergänzen. Keine vorweggenommene Punktevergabe. |

Die Aufgabenstellung verlangt ausserdem Repository-URL und ZIP, Zugang für Dozierende, Einhaltung rechtlicher Vorgaben und transparente KI-Deklaration. Moodle-Fristen und konkrete Wochenübungen sind verbindlich; die vorliegende Übersicht ersetzt deren Prüfung nicht.

- [ ] Verbleibende Issues und bekannte Fehler bearbeiten; Abnahmen und Regressionstests dokumentieren.
- [ ] Finale Unit- und Integrationstestläufe, Coverage und statische Prüfungen mit Commit und Datum dokumentieren.
- [ ] Noch offene Sicherheits-, Mandantentrennungs-, Transaktions- und Parallelitätsfälle gezielt prüfen.
- [ ] Externe Versandwege, Bildspeicher und Deployment mit geeigneten Testkonten und Konfigurationen überprüfen.
- [ ] Usability-Evaluation durchführen, auswerten und Verbesserungen nachvollziehbar umsetzen.
- [ ] Moodle-Anforderungen, Anforderungsabdeckung und Artefakte abgleichen.
- [ ] Projektübersicht, Referenz-Mockup, Screenshot-Dateien, Testzugänge und finale Testversion abschliessend verifizieren.
- [ ] Abnahmetestprotokoll im Repository vervollständigen und verlinken; verbindliche README-Vorlage gemäss Moodle verwenden. Keine Word-/PDF-Ersatzabgabe.
- [ ] Finalen Abgabestand versionieren und Zugänglichkeit aller Links prüfen.
