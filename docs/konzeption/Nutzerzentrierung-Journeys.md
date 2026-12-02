# Nutzerzentrierung – ergänzende Ist-/Soll-Journeys und Anwendungsszenarien

Stand: 02.12.2026. Retrospektive Modellierung auf Basis der dokumentierten Problemräume und Proto-Personas in [#1](https://github.com/JenSusann/ClubMatiq/issues/1), [#2](https://github.com/JenSusann/ClubMatiq/issues/2), [#4](https://github.com/JenSusann/ClubMatiq/issues/4) sowie README 3.1–3.4. Die ursprünglichen Artefakte bleiben erhalten: [Problemraum](problemraumanalyse.pdf), [Proto-Personas und ursprüngliche Journey](sketch-personas-entscheidung.pdf). Die PDF-Inhalte wurden für diese Ergänzung nicht erneut visuell geprüft; Grundlage sind die Issue-Abschlussnachweise und README. Ist-Abläufe und Emotionen sind Hypothesen, keine beobachteten Interviews oder Messungen. Soll-Abläufe sind Designziele, keine bestätigten Usability-Ergebnisse.

## Persona-Bezug

| Proto-Persona | Ziel | Informationsbedarf | Evaluationsfrage |
|---|---|---|---|
| Laura – Materialverantwortliche | Verlässliche Bestände pflegen | Artikel, Menge, Lagerort, Schäden | Kann sie einen Artikel ohne Hilfe erfassen und wiederfinden? |
| Nathalie – Leiterin | Material für das Training finden | Verfügbarkeit, Lagerort, Ausleihstatus | Findet sie geeignetes Material rechtzeitig? |
| Jennifer – Kassiererin | Inventarwerte und Verrechnungen nachvollziehen | Werte, Belege, offene Forderungen | Kann sie einen finanziellen Vorgang nachvollziehen? |

## Journey 1 – Laura: neuen Artikel erfassen

| Ebene | Vorbereitung | Erfassung | Kontrolle | Abschluss |
|---|---|---|---|---|
| Ist-Hypothese | Informationen zusammentragen | Dezentrale Liste ergänzen | Pflichtangaben manuell prüfen | Liste speichern und weitergeben |
| Möglicher Frust | Angaben fehlen | Mehrfachpflege | Unsicherheit über Vollständigkeit | Andere nutzen alten Stand |
| Soll mit ClubMatiq | Dashboard öffnen | Artikel mit Stammdaten erfassen | Eingaben prüfen | Speichern und Artikel wiederfinden |
| Touchpoint | Dashboard | Artikelformular | Validierung | Inventarübersicht |
| Gewünschtes Erleben | Orientierung | Sicherheit | Vertrauen | Erleichterung |
| Anforderung | [#8](https://github.com/JenSusann/ClubMatiq/issues/8) | [#9](https://github.com/JenSusann/ClubMatiq/issues/9) | #9 | [#37](https://github.com/JenSusann/ClubMatiq/issues/37) |

## Journey 2 – Nathalie: Material für ein Training finden

| Ebene | Bedarf | Suche | Entscheidung | Nutzung |
|---|---|---|---|---|
| Ist-Hypothese | Trainingsmaterial planen | Andere Personen fragen oder Lager prüfen | Verfügbarkeit abschätzen | Ausleihe separat abstimmen |
| Möglicher Frust | Zeitdruck | Suchaufwand | Unsicherer Bestand | Unklare Zuständigkeit |
| Soll mit ClubMatiq | Materialbedarf bestimmen | Inventar durchsuchen | Lagerort und Bestand prüfen | Ausleihe durch berechtigte Person erfassen lassen |
| Touchpoint | Trainingsplanung | Inventarübersicht | Artikeldetail | Ausleihübersicht |
| Gewünschtes Erleben | Klarheit | Orientierung | Vertrauen | Verlässlichkeit |
| Anforderung | [#37](https://github.com/JenSusann/ClubMatiq/issues/37) | #37 | [#10](https://github.com/JenSusann/ClubMatiq/issues/10) | [#44](https://github.com/JenSusann/ClubMatiq/issues/44) |

Die Ausleihe wird nicht automatisch als Berechtigung der Leiterinnenrolle vorausgesetzt.

## Journey 3 – Jennifer: Kleiderverrechnung nachvollziehen

| Ebene | Anlass | Recherche | Abgleich | Abschluss |
|---|---|---|---|---|
| Ist-Hypothese | Offene Verrechnung klären | Bestell- und Zahlungsinformationen zusammentragen | Beträge manuell abgleichen | Buchhaltung separat nachführen |
| Möglicher Frust | Unklare Zuständigkeit | Verteilte Informationen | Fehler bei Teilzahlungen | Fehlende Referenzen |
| Soll mit ClubMatiq | Verkauf identifizieren | Historie und Belege prüfen | Forderung und Zahlung vergleichen | Buchhaltungsabgleich anhand Beleg |
| Touchpoint | Verkaufshistorie | Rechnung/Gutschrift | Verrechnung | Externe Buchhaltung |
| Gewünschtes Erleben | Überblick | Sicherheit | Vertrauen | Nachvollziehbarkeit |
| Anforderung | [#49](https://github.com/JenSusann/ClubMatiq/issues/49) | [#68](https://github.com/JenSusann/ClubMatiq/issues/68) | [#70](https://github.com/JenSusann/ClubMatiq/issues/70), [#166](https://github.com/JenSusann/ClubMatiq/issues/166) | #70 |

Keine automatische ClubDesk-Buchung behauptet; für die Evaluation eine passende berechtigte Testrolle verwenden.

## Anwendungsszenarien für die spätere Evaluation

| ID | Kontext und neutraler Arbeitsauftrag | Erfolgskriterium (nur Moderation) |
|---|---|---|
| UX-01 | Laura erhält einen neuen Materialartikel. Erfasse ihn so, dass andere Verantwortliche ihn später finden können. | Artikel mit vorgegebenen Daten gespeichert und wiedergefunden |
| UX-02 | Nathalie plant ein Training mit einem bestimmten Material. Finde heraus, ob und wo es verfügbar ist. | Richtiger Lagerort und verfügbarer Bestand genannt |
| UX-03 | Jennifer erhält eine Rückfrage zu einer teilweise bezahlten Kleiderbestellung. Ermittle den noch offenen Betrag und den zugehörigen Beleg. | Richtige Restforderung und Belegreferenz identifiziert |

Testdaten, Rollen und Sollbeträge vor dem Test festlegen. Keine Klickanleitungen geben. Bearbeitungszeit, Hilfestellungen, Erfolg und Beobachtungen erst bei tatsächlicher Durchführung erfassen. Bezug: [#23](https://github.com/JenSusann/ClubMatiq/issues/23)–[#26](https://github.com/JenSusann/ClubMatiq/issues/26).

## Reflexion

Die ursprüngliche Laura-Journey bleibt der zeitgenössische Designnachweis. Die Ergänzung erweitert die Perspektiven auf Materialnutzung und Finanzen und macht Annahmen überprüfbar. Die Ist-Hypothesen sind in der Evaluation zu bestätigen oder zu korrigieren; keine empirische Emotionskurve wird vorgetäuscht. KI unterstützte die Strukturierung und Formulierung dieser Ergänzung; fachliche Freigabe steht aus.


---

## Wettbewerbsanalyse – ergänzende Desk Research

Stand 02.12.2026. Retrospektive Marktbetrachtung, keine ursprüngliche Marktstudie und keine Produkttests. Auswahl: verbreitete Vereinsverwaltung als Ergänzung, spezialisierte Inventarsoftware als direkte Alternative und integrierte Vereinssoftware als Überschneidung. Nicht genannte Funktionen gelten als nicht geprüft, nicht als fehlend.

| Alternative | Öffentlich beschriebener Schwerpunkt | Konsequenz für ClubMatiq |
|---|---|---|
| Excel / dezentrale Listen | Generischer, selbst gestaltbarer Arbeitsablauf; Vergleichshypothese aus Problemraum #1 | Gemeinsame Datenbasis und nachvollziehbare Bewegungen gegenüber manueller Pflege evaluieren |
| ClubDesk | Mitglieder, Kommunikation, Rechnungen, Buchhaltung [1] | Ergänzung statt Ersatz der Vereinsbuchhaltung; CSV und manueller Abgleich |
| Leihwart | Inventar, Lagerorte, QR, Ausleihe, Rückgabe und Wartung [2] | Direkter Vergleich für Materialverwaltung; QR allein ist kein Alleinstellungsmerkmal |
| letsclub | Breite Vereinsverwaltung inklusive Material, Kleider und Finanzen [3] | Überschneidung vorhanden; Detailtiefe der Kleiderprozesse nicht geprüft |
| ClubMatiq V1 | Inventur, Bestandsbewegungen, Grössenvarianten, Kleiderverkauf, Erstbezug, Beschaffung und Verrechnung laut Repository | Spezialisierter zusammenhängender Arbeitsablauf als Positionierungshypothese |

## Schlussfolgerung

Die Kombination von Grössenbeständen, Erstbezugsansprüchen, Teilübergaben, Lieferantenbedarf und finanzieller Korrektur ist für den betrachteten Vereinskontext relevant. Eine marktweit einzigartige Funktion oder bessere Bedienbarkeit ist nicht belegt. Die Evaluation soll den konkreten Arbeitsnutzen prüfen, nicht eine allgemeine Marktüberlegenheit. Keine Preise verglichen, da Abgabeziel primär fachliche Eignung ist.

## Quellen

Abruf 02.12.2026, Anbieterangaben:

1. [ClubDesk – Vereinssoftware](https://www.clubdesk.ch/de/startseite), [Rechnungen und Buchhaltung](https://www.clubdesk.ch/de/rechnungen-und-vereinsbuchhaltung)
2. [Leihwart – Inventarverwaltung](https://leihwart.de/)
3. [letsclub – Vereinssoftware](https://letsclub.ch/)

Projektbezug: [Problemraum](problemraumanalyse.pdf), [README](../../README.md), [User Stories](../requirements/User-Stories.md).
