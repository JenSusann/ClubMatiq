# ZHAW-Bewertungsnachweise – Schlusskontrolle

Stand 01.12.2026. Grundlage: «PT Projekt – Anforderungen und Bewertung_3.pdf», Bewertungsraster und Mindestanforderungen, sowie Vorlesung 12, Folien 19–20. Keine Selbstbenotung. Die folgenden Verweise sind Nachweisangebote, keine Bestätigung der Bewertung durch Dozierende.

| Kriterium | Max. | Konkrete Nachweise | Restprüfung |
|---|---:|---|---|
| A Kernfunktionalität & technische Qualität | 15 | [Artikel-API](../../src/routes/api/artikel/+server.ts), [Ausleih-API](../../src/routes/api/ausleihen/+server.ts), [Systemabnahme](../testing/System-Abnahmetestprotokoll.md), [README 3.4](../../README.md#34-prototype) | Mindestumfang aus Übungen und finalen Deploymentstand prüfen |
| A Nutzerzentrierung & Bedienbarkeit | 15 | [README 3.1–3.5](../../README.md#3-vorgehen--artefakte), [#2](https://github.com/JenSusann/ClubMatiq/issues/2), [#4](https://github.com/JenSusann/ClubMatiq/issues/4), [Pilotfeedback](Pilotfeedback-Traceability.md) | Mockup-Nutzung und unabhängige Usability-Evaluation abschliessend belegen |
| A Vorgehen | 15 | [README 3](../../README.md#3-vorgehen--artefakte), [#3](https://github.com/JenSusann/ClubMatiq/issues/3), [#5](https://github.com/JenSusann/ClubMatiq/issues/5) | Zwischenartefakte und Entscheide vollständig prüfen |
| A Evaluation | 10 | [README 3.5](../../README.md#35-validate), [Pilotprotokoll](../testing/Pilotbetrieb.md), [#115](https://github.com/JenSusann/ClubMatiq/issues/115) | Formale Durchführung und Auswertung offen; Pilot ersetzt diese nicht |
| A Dokumentation & Video | 5 | [README](../../README.md), [KI-Deklaration](../../README.md#6-ki-deklaration), [#31](https://github.com/JenSusann/ClubMatiq/issues/31) | Video, Screenshot-Inhalte und Moodle-Vorlage abschliessend prüfen |
| B Hohe Qualität im Mindestumfang | 10 | [Systemabnahme](../testing/System-Abnahmetestprotokoll.md), [README 9](../../README.md#9-lokale-installation-und-tests) | Finaler CI- und Usability-Nachweis |
| B Produkt-/Funktions-Erweiterungen | 15 | [README 4.1](../../README.md#41-software-erweiterungen), [Bestellbedarfslogik](../../src/lib/server/bestellbedarf.ts), [#170](https://github.com/JenSusann/ClubMatiq/issues/170) | Mehrwert und Abgrenzung je Erweiterung; produktive Freigabe separat |
| B Zusätzliche Methoden/Artefakte | 10 | [README 4.2](../../README.md#42-weitere-erweiterungen), [Story Map](User-Story-Map.md), [Matrix](Requirements-Traceability-Matrix.md), [Methodenbegründung](Methodenbegruendung.md) | Anerkennung als über Unterrichtsumfang hinausgehend durch Dozierende |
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
