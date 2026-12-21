# ZHAW-Bewertungsnachweise – Schlusskontrolle

Stand 01.12.2026. Grundlage: «PT Projekt – Anforderungen und Bewertung_3.pdf», Bewertungsraster und Mindestanforderungen, sowie Vorlesung 12, Folien 19–20. Keine Selbstbenotung. Die folgenden Verweise sind Nachweisangebote, keine Bestätigung der Bewertung durch Dozierende.

| Kriterium | Max. | Konkrete Nachweise | Restprüfung |
|---|---:|---|---|
| A Kernfunktionalität & technische Qualität | 15 | [Artikel-API](../../src/routes/api/artikel/+server.ts), [Ausleih-API](../../src/routes/api/ausleihen/+server.ts), [Systemabnahme](../testing/System-Abnahmetestprotokoll.md), [README 3.4](../../README.md#34-prototype) | Mindestumfang aus Übungen und finalen Deploymentstand prüfen |
| A Nutzerzentrierung & Bedienbarkeit | 15 | [README 3.1–3.5](../../README.md#3-vorgehen--artefakte), [#2](https://github.com/JenSusann/ClubMatiq/issues/2), [#4](https://github.com/JenSusann/ClubMatiq/issues/4), [Pilotfeedback](Requirements-Traceability-Matrix.md) | Mockup-Nutzung und unabhängige Usability-Evaluation abschliessend belegen |
| A Vorgehen | 15 | [README 3](../../README.md#3-vorgehen--artefakte), [#3](https://github.com/JenSusann/ClubMatiq/issues/3), [#5](https://github.com/JenSusann/ClubMatiq/issues/5) | Zwischenartefakte und Entscheide vollständig prüfen |
| A Evaluation | 10 | [README 3.5](../../README.md#35-validate), [Pilotprotokoll](../testing/Pilotbetrieb.md), [#115](https://github.com/JenSusann/ClubMatiq/issues/115) | Formale Durchführung und Auswertung offen; Pilot ersetzt diese nicht |
| A Dokumentation & Video | 5 | [README](../../README.md), [KI-Deklaration](../../README.md#6-ki-deklaration), [#31](https://github.com/JenSusann/ClubMatiq/issues/31) | Video, Screenshot-Inhalte und Moodle-Vorlage abschliessend prüfen |
| B Hohe Qualität im Mindestumfang | 10 | [Systemabnahme](../testing/System-Abnahmetestprotokoll.md), [README 9](../entwicklung/Installation.md) | Finaler CI- und Usability-Nachweis |
| B Produkt-/Funktions-Erweiterungen | 15 | [README 4.1](../../README.md#41-software-erweiterungen), [Bestellbedarfslogik](../../src/lib/server/bestellbedarf.ts), [#170](https://github.com/JenSusann/ClubMatiq/issues/170) | Mehrwert und Abgrenzung je Erweiterung; produktive Freigabe separat |
| B Zusätzliche Methoden/Artefakte | 10 | [README 4.2](../../README.md#42-weitere-erweiterungen), [Story Map](User-Story-Map.md), [Matrix](Requirements-Traceability-Matrix.md), [Methodenbegründung](User-Story-Map.md) | Anerkennung als über Unterrichtsumfang hinausgehend durch Dozierende |
| B Projektorganisation | 5 | [README 5](../../README.md#5-projektorganisation-optional), [Issues](https://github.com/JenSusann/ClubMatiq/issues), [PR #174](https://github.com/JenSusann/ClubMatiq/pull/174) | Finalen Repository-Stand prüfen |

## Konkrete datierte Nachweise

- 01.12.2026: ST-170-01–20, 20/20 bestanden gemäss dokumentierter Ergebnisbestätigung im [Systemabnahmeprotokoll](../testing/System-Abnahmetestprotokoll.md); CI #1189 laut #170 erfolgreich. Kein produktives Deployment und kein separat nachgewiesener automatisierter MongoDB-Parallelitätstest.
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
| A Kernfunktionalität & technische Qualität | 15 | [Release-CI: 6071 Tests, vier Coverage-Werte über 95 %](../testing/Qualitaetsnachweise.md), [Funktionsübersicht](../entwicklung/Installation.md) | Online-Abnahme und Übungsumfang |
| A Nutzerzentrierung & Bedienbarkeit | 15 | [Drei Journeys](../konzeption/Nutzerzentrierung-Journeys.md), [Mockup-Vergleich](../konzeption/Mockup-V1-Vergleich.md) | Visueller Vergleich, tatsächliche Bedienprüfung |
| A Vorgehen | 15 | [Story Map](User-Story-Map.md), [Aktivitätsdiagramme](../konzeption/Mockup-V1-Vergleich.md), [ADR](../entwicklung/Architekturentscheidungen.md) | Ursprüngliche und retrospektive Artefakte unterscheiden |
| A Evaluation | 10 | [Testplan](../testing/Usability-Testplan.md), [Auswertungsvorlage](../testing/Usability-Testplan.md) | Durchführung, Beobachtungen, Auswertung und Verbesserungen fehlen |
| A Dokumentation & Video | 5 | [Index](../../README.md#dokumentenverzeichnis), [Installation](../entwicklung/Installation.md), [KI-Arbeitsprozess](../entwicklung/KI-Arbeitsprozess.md) | Moodle-Originalvorlage, Screenshots mit Beschreibungen, Video sämtlicher Workflows |
| B Hohe Qualität im Mindestumfang | 10 | [Sicherheitsreview](../testing/Qualitaetsnachweise.md), Release-CI | Offene Sicherheits-, Mobil- und Usability-Prüfungen |
| B Produkt-/Funktions-Erweiterungen | 15 | [V1-Funktionsübersicht](../entwicklung/Installation.md), [#165](https://github.com/JenSusann/ClubMatiq/issues/165), [#166](https://github.com/JenSusann/ClubMatiq/issues/166), [#170](https://github.com/JenSusann/ClubMatiq/issues/170) | Mehrwert und Abgrenzung zum Übungsminimum bestätigen |
| B Zusätzliche Methoden/Artefakte | 10 | [MoSCoW](User-Story-Map.md), [Traceability](Requirements-Traceability-Matrix.md), [Risikomatrix](../entwicklung/Architekturentscheidungen.md), [ADR](../entwicklung/Architekturentscheidungen.md), [Heuristik-Prüfplan](../testing/Usability-Testplan.md) | Unterrichtsabgrenzung, tatsächliche Anwendung und Nutzen belegen; Vorlagen allein keine Evaluation |
| B Projektorganisation | 5 | [DoD](../entwicklung/Definition-of-Done.md), [Index](../../README.md#dokumentenverzeichnis), PR #174 | Linkprüfung, Review und Merge |

Priorität nach Dokumentationsabschluss: formale Evaluation, Online-Zugänge, Moodle-Konformität und Video; danach offene Qualitätsnachweise. V1.0.0 gemäss dokumentierter Betriebsabnahme produktiv, nicht unabhängig online geprüft. Historische Nachweise oben bleiben datiert. Keine neuen Tests, keine Notenprognose. User Stories sind Unterrichtsstoff und nicht automatisch Zusatzpunkte.

## Ergänzende technische Nachweise aus der bisherigen README

Die folgenden Abschnitte übernehmen den bisherigen Dokumentationsstand; historische Angaben bleiben als solche erhalten.

### Offene Aufgaben bis zur Abgabe

#### Abgleich mit der ZHAW-Aufgabenstellung (historischer Stand 27.11.2026)

Aktualisierte Zuordnung aller neun Bewertungskriterien: siehe Abschnitt «Aktualisierung V1.0.0 – 02.12.2026» oben.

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

## Einzelprüfung der 27 Erweiterungsdeklarationen (02.12.2026)

Vorläufiger redaktioneller Abgleich der README mit den vier Erweiterungskriterien der ZHAW. Die Kategorie ist ein Zuordnungsvorschlag, keine Punktevergabe. Nachweise wurden anhand der README erfasst; keine erneute vollständige Code-, Screenshot- oder Testprüfung. Alle fünf Pflichtfelder sind vorhanden. Unterrichtsabgrenzung bleibt anhand sämtlicher Übungen abschliessend zu bestätigen.

| Kapitel | Erweiterung | Primärer Bewertungsbereich | Vorhandene Nachweise laut README | Restprüfung / Abgrenzung |
|---|---|---|---|---|
| 4.1.1 | Inventur | Produkt | Inventur-API, Screenshot | Historischen PDF-Fehler als behoben kennzeichnen; aktuelle Abnahme referenzieren |
| 4.1.2 | Kleiderverkauf | Produkt | Issue #34, Oberfläche und API; #169: 14/14 | Weitere Bestell- und Übergabenachweise prüfen |
| 4.1.3 | Lieferantenbestellungen | Produkt | PDF-API, Screenshot; #168: 11/11, #170: 20/20 | Separater automatisierter MongoDB-Parallelitätstest offen |
| 4.1.4 | Verrechnung | Produkt | API, Commits, Screenshots; #165/#166: 9/9 gemeinsam | Einzelne Anforderungsnachweise weiter abgleichen |
| 4.1.5 | Benutzerverwaltung | Produkt | Rollenlogik, PR #59 | Grundlegende Anmeldung nicht zusätzlich zählen |
| 4.1.6 | QR und Bewertung | Produkt | Oberflächen und Screenshots | Materialsuche Mindestworkflow |
| 4.1.7 | Lagerjournal | Produkt | Issue #51, Export | Konkrete Abnahme referenzieren |
| 4.1.8 | Schäden | Produkt | Upload und Oberfläche | Demo-Beschränkung beibehalten |
| 4.1.9 | Mitglieder | Produkt | Import, Zuordnung, Pilot | Keine direkte ClubDesk-API |
| 4.1.10 | Rabatte | Produkt | Issues #34, #71 | Aktuelle Stornoeinschränkungen prüfen |
| 4.1.11 | Retouren | Produkt | API und Abnahme | Gutschriftenbild fehlt |
| 4.1.12 | Mail | Produkt | Issue #63, Provider-Code | Versandkonfiguration statt Einladung doppelt zählen |
| 4.1.13 | Hilfe | Produkt | Systemhilfe, Screenshot | Nutzbarkeit noch evaluieren |
| 4.2.1 | Issues | Organisation | Issue #34, PR | Unterrichtsbezug prüfen; Organisation statt Methoden |
| 4.2.2 | KI-Workflow | Methoden | AGENTS, Ablauf | KI-Deklaration Mindestumfang; konkrete Vertiefung belegen |
| 4.2.3 | Datenmodell | Methoden | ER-Diagramm, Initialisierung | Schema-Artefakt vom Mindestumfang abgrenzen |
| 4.2.4 | Tests | Qualität | Release-CI, Protokoll | Keine Usability-Evaluation behaupten |
| 4.2.5 | Traceability | Methoden | Matrix | Retrospektiv, offene Einzelzuordnungen |
| 4.2.6 | Rechtekonzept | Methoden | Rollenmatrix | Nicht Softwarefunktion erneut zählen |
| 4.2.7 | Release | Organisation | Roadmap, Tags | Historische und aktuelle Planung unterscheiden |
| 4.2.8 | Pipeline | Qualität | Workflow, Release-CI | Automatisierung statt Teststrategie doppelt zählen |
| 4.2.9 | Umgebungen | Qualität | Seed, Pilotprotokoll | Pflichtdeployment nicht zusätzlich zählen |
| 4.2.10 | Backup | Qualität | Restore-Protokoll, Skripte | Kein vollständiger PROD-Restore |
| 4.2.11 | Repo-Hygiene | Organisation | PR #134, #174 | Merge und Linkprüfung offen |
| 4.2.12 | Pilot | Qualität | Pilotprotokoll | Keine formale Nutzerevaluation |
| 4.2.13 | Story Map | Methoden | Stories, INVEST, MoSCoW | Unterrichtsmethoden und retrospektive Planung abgrenzen |
| 4.2.14 | Agentenanleitungen | Methoden | Fünf Skills, drei Anwendungen | Nicht allgemeinen KI-Workflow erneut zählen |

## Aktualisierung V2.0.0 – 15.12.2026

Keine Selbstbenotung; V2 noch nicht veröffentlicht. Alle elf Entwicklungsissues geschlossen.

| Bewertungsbereich | Ergänzender Nachweis | Restarbeit |
|---|---|---|
| Kernfunktionalität und Qualität | [V2-Abnahmeindex](../testing/System-Abnahmetestprotokoll.md), Rollen und Finanzprozesse | Finale Regression und Sicherheits-Audit |
| Nutzerzentrierung | Rollenbasierte Dashboards, [Usability-Testplan mit UT-01–129 und Auswahlszenarien U01–U15](../testing/Usability-Testplan.md) | Hilfe-Center und tatsächliche Evaluation |
| Vorgehen und Organisation | [Roadmap](../releases/ROADMAP.md), [Release-Management](../releases/Release-Management.md), [Traceability](Requirements-Traceability-Matrix.md) | M3/M4 und Abgabestand abgleichen |
| Evaluation | Bestehende technische DEV-Abnahmen; separate Nutzertestvorlage | Externe Durchführung, Auswertung und Nachprüfung |
| Erweiterungen | Elf geschlossene V2-Issues gemäss Roadmap | Mehrwert und Abgrenzung zum Pflichtumfang prüfen |
| Dokumentation und Video | Versionsübergreifende Dokumente und Release-Checkliste | Moodle-Vorlage, Screenshots, Video und finalen Zugriff prüfen |

Historische V1-Nachweise bleiben erhalten. Keine neuen empirischen Resultate, keine erneute Prüfung der Original-Aufgabenstellung in diesem Arbeitsschritt.


## Vorbereitung Usability-Evaluation – 15.12.2026

Abgleich mit «14-PT-Evaluation.pdf» und «Uebung - Usability Evaluation.pdf» (Testablauf, Feedback Grid, Issue Map, Dokumentation): [konkreter Testtagsleitfaden](../testing/Usability-Testplan.md#durchführung-am-16122026--zhaw-usability-evaluation-v2-teststand) für den 16.12.2026, [README 3.5](../../README.md#35-validate). Mindestens zwei neue Mitstudierende, zwei gegenseitige Runden à zehn Minuten je Test, je drei vergleichbare Szenarien, anonymisierte Beobachtung, Kennzahlen, Feedback Grid und Issue Map mit Schweregrad 0–4 vorbereitet. Der bisherige technische DEMO-Abnahmenachweis (15/15 gemäss manueller Abnahme am 15.12.) ist von der empirischen Nutzerevaluation getrennt.

| Verbindlicher Evaluationsnachweis | Stand |
|---|---|
| Version/URL, Ziele, Methode, geplante Stichprobe, konkrete Aufgaben | vorbereitet; tatsächlichen Deployment-Commit und Stichprobe nachtragen |
| Messwerte, Beobachtungen, anonymisierte Nachweise | Vorlagen vorbereitet; Durchführung offen (#24) |
| Feedback Grid, Issue Map, Kurzfazit und priorisierte begründete Empfehlungen | Vorlagen vorbereitet; Auswertung offen (#25) |
| Gegebenenfalls Verbesserungen mit Commit/Nachprüfung in README Kapitel 4 | nach empirischen Befunden (#26); keine Umsetzung behauptet |

Das Bewertungskriterium A Evaluation (10 Punkte) und die Bestehensvoraussetzung bleiben bis zur tatsächlichen Durchführung und Auswertung offen. Keine Selbstbenotung.


## Bestätigter Evaluationsstand – 16.12.2026

Der qualitative Usability-Test wurde gemäss Testdokumentation auf dem Netlify-DEMO-Stand [`4c05d57`](https://github.com/JenSusann/ClubMatiq/commit/4c05d579754a20e8e55206bed9d3755b7c00818d) (Branch `develop/v2.0.0`, `clubmatiq-demo.netlify.app`, publiziert 16.12.2026 um 12:28 Uhr, Builds gestoppt) durchgeführt. Der vollständige Commit lautet `4c05d579754a20e8e55206bed9d3755b7c00818d`. Quelle: Netlify-Screenshot und dokumentierte Publish-Bestätigung. Der technische Abnahmenachweis des Vortags wird nicht auf diesen Commit übertragen.

[Auswertung und Verbesserungsmassnahmen](../testing/Usability-Testplan.md#auswertung-nach-dem-testtag) sowie [README 3.5](../../README.md#35-validate) enthalten die qualitativen Ergebnisse. Zwei Testpersonen führten die drei Szenarien durch; 24 verfügbare Springseile und ausreichender Bestand für drei Stück wurden korrekt gemeldet, Ausleihe und T-Shirt-Abgabe erfolgreich gespeichert, Preis CHF 0.00. Teilweise war Hilfe erforderlich. Individuelle Protokolle, Messwerte und Deployment-ID bleiben offen; keine Selbstbenotung. Historische Planungsstände oben bleiben erhalten.


## Nachprüfung M4 und V2 – 21.12.2026

- **M4 #24/#25:** Zwei externe Testpersonen am 16.12.2026 ausdrücklich bestätigt. Qualitative Auswertung mit FB-16-01, TASK-16-01 und dokumentiertem Evaluations-Commit, fünf Befunden und Folgeissues. Keine individuellen Zeiten bzw. gemessenen Schweregrade übermittelt. Umsetzung und Wirksamkeitsnachprüfung #26 offen; kein Anspruch auf eine bestimmte Note.
- **M4 #41:** V2-Sicherheitsaudit, DEV-/DEMO-HTTP-Audit 14/14, Rollenabnahme und separat kontrollierte Hosting-/Provider-Konfiguration gemäss manueller Sammelbestätigung bestanden. [Auditbericht](../entwicklung/Sicherheitsaudit.md) und [Systemabnahme](../testing/System-Abnahmetestprotokoll.md). Keine pauschale Sicherheitsgarantie und kein PROD-Release.
- **V2:** Alle zwölf Entwicklungsissues des GitHub-Meilensteins geschlossen (elf ursprüngliche sowie #295); [Hilfe-Screenshot-Katalog](../testing/Hilfe-Screenshot-Katalog.md) auf 95 Bilder / 34 von 36 bebilderte Artikel erweitert. HC-12 und finale Release-Regression bleiben offen.
- **M4 noch separat:** #26 Auswirkungen der Usability-Verbesserungen, #40 mobile Bedienung, #54 Tastatur-/Accessibility-Prüfung. #43 persönliche Schlussreflexion am 21.12.2026 bestätigt ([Lessons Learned](../entwicklung/Definition-of-Done.md)). M5-Abgabe und Video bleiben eigene Aufgaben.
