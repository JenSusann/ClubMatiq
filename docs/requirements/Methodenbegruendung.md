# Methodenbegründung

Stand 01.12.2026. Die Artefakte wurden KI-gestützt nachträglich aus bestehenden Issues, Roadmap und Testprotokoll aufbereitet. Sie ersetzen weder ursprüngliche Designartefakte noch empirische Evaluation.

## User Stories und INVEST

Vorlesung 12 (Folien 7–10) stellt funktionale Anforderungen aus Rolle, Ziel und Nutzen sowie INVEST vor. Technische Aufgaben und reine Fehlerkorrekturen werden separat geführt. Independent: fachliche Abhängigkeiten explizit in Issues belassen; Negotiable: keine Implementierung in der Story vorschreiben; Valuable: Nutzen nennen; Estimable und Small: Umfang anhand Akzeptanzkriterien prüfen, grosse Issues bei Bedarf aufteilen; Testable: beobachtbare Kriterien und Nachweise verknüpfen. Die vollständige individuelle INVEST-Prüfung ist noch offen; eine Story pro Issue ist nicht automatisch ein unabhängiger Vertical Slice.

## User Story Mapping

Die [Story Map](User-Story-Map.md) ordnet Anforderungen nach fachlichen Aktivitäten und Release-Schnitten. Sie ergänzt die Roadmap um Nutzerperspektiven und macht Lücken sichtbar. Die Methode wird als Vertiefung der im Unterricht behandelten User Stories eingesetzt, nicht als garantiert zusätzlicher Bewertungspunkt.

## Requirements Traceability

Die [Matrix](Requirements-Traceability-Matrix.md) verbindet Stories mit Issues und vorhandenen Testfall-IDs. Sie erweitert die kompakte README-Matrix, vermeidet doppelte Testprotokolle und kennzeichnet fehlende Zuordnungen. Pilotfeedback (#115) ist als Quelle von Verbesserungsissues zu unterscheiden von der formalen Nutzerevaluation (#23–26). Keine nachträgliche Behauptung neuer Tests oder ursprünglicher Planung.

## Quellen

ZHAW, Prototyping – Vorlesung 12, Weitere Tools und Methoden, Folien 7–10 und 19–20; [INVEST](https://xp123.com/articles/invest-in-good-stories-and-smart-tasks/); [Projekt-Roadmap](../../ROADMAP.md); [README](../../README.md).

## INVEST – exemplarische Prüfung

| Story | I / N / V | E / S | T | Entscheidung |
|---|---|---|---|---|
| US-9 | Fachlicher Nutzen klar; Stammdaten vorausgesetzt | Erfassen und Bearbeiten gemeinsam; Aufwand nicht separat geschätzt | Akzeptanzkriterien im Issue | Bei Bedarf in Anlage und Bearbeitung teilen |
| US-34 | Nutzen klar; Abhängigkeiten zu Mitgliedern und Bestand | Breiter Funktionsumfang, kein kleiner Slice | ST-34 und weitere Verkaufsabnahmen | Als Epic-ähnliche Story behandeln; Teilfunktionen über Folgeissues |
| US-148 | Nutzen klar; Inventur vorausgesetzt | Enger Löschvorgang; Aufwand im Issue vorläufig klein | Kriterien für begonnene und unbegonnene Inventur | Geeigneter kleiner Slice, Nachweis separat prüfen |
| US-170 | Nutzen klar; Bestellungen und Lager vorausgesetzt | Übersicht, Export und Entwurfserstellung zusammen; Aufwand nicht separat geschätzt | ST-170-01–20 bestanden | Breiter Slice; bei weiterer Planung in Übersicht, Export und Entwurf trennen |

Die Prüfung ist exemplarisch, keine vollständige INVEST-Zertifizierung aller Stories. [Pilotfeedback-Zuordnung](Pilotfeedback-Traceability.md).
