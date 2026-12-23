# Definition of Done und Lessons Learned

## Definition of Done

Vorschlag ab 02.12.2026, abgeleitet aus [AGENTS.md](../../AGENTS.md) und [package.json](../../package.json). Nicht rückwirkend als erfüllter Standard ausweisen.

| Prüfschritt | Erforderlicher Nachweis |
|---|---|
| Anforderungen | Issue, Scope, überprüfbare Akzeptanzkriterien |
| Implementierung | Reviewbarer Commit, keine unbeabsichtigte Änderung bestehender Abläufe |
| Sicherheit | Berechtigungen, Mandantentrennung, Validierung und Geheimnisse geprüft, soweit betroffen |
| Automatisierte Qualität | npm run check, npm run test:all, npm run build; CI-Nachweis; kombinierte Coverage mindestens 95 % je Kennzahl gemäss AGENTS |
| Fachliche Abnahme | Testversion, Testfall, Ergebnis und offene Abweichungen im Protokoll |
| Dokumentation | README und betroffene Artefakte aktualisiert, Links geprüft |
| Freigabe | Verantwortliche Person bestätigt Abschluss; Issue erst danach schliessen |

Für reine Dokumentationsänderungen sind Softwaretests nur bei tatsächlicher Relevanz erforderlich; stattdessen Quellen, Links und fachliche Aussagen prüfen und nicht ausgeführte Tests kennzeichnen. Release-Freigabe zusätzlich separat nach Arbeitsanleitung. Ausnahmen mit Begründung und Freigabe dokumentieren.

---

## Lessons Learned – Zwischenreflexion zur Abgabe

Stand 02.12.2026, V1.0.0. Retrospektiver Entwurf zur persönlichen Bestätigung, keine abgeschlossene Nutzerevaluation.

| Erkenntnis | Projektbezug | Konsequenz |
|---|---|---|
| Fachliche Anforderungen benötigen überprüfbare Kriterien | 95 User Stories und 25 konkretisierte Soll-Szenarien | Anforderungen und Testreferenzen früh verbinden |
| Funktionale Korrektheit genügt nicht für Belastbarkeit | [#146](https://github.com/JenSusann/ClubMatiq/issues/146) Inventur-Timeout | Last- und Parallelitätsprüfungen separat planen |
| Reale Vereinsprozesse enthalten Sonderfälle | [#159](https://github.com/JenSusann/ClubMatiq/issues/159) Rabatt und offene Preise | Randfälle und finanzielle Korrekturen explizit modellieren |
| Automatisierte Tests ersetzen keine Nutzerbeobachtung | [Release-CI](https://github.com/JenSusann/ClubMatiq/actions/runs/46919394202), 6'071 bestandene Tests | Externe Evaluation und Nachprüfung separat durchführen |
| KI benötigt überprüfbare Quellen und Freigaben | [KI-Fallreflexion](KI-Arbeitsprozess.md#konkrete-ki-fallreflexion) | Keine erfundenen Testnachweise; Arbeitsanleitungen und Review nutzen |
| Sicherheit ist ein fortlaufender Prozess | [Sicherheitsreview](../testing/Qualitaetsnachweise.md), SEC-01 | Befunde dokumentieren, Korrekturen getrennt freigeben |

### Zielerreichung und Grenzen

V1.0.0 ist gemäss dokumentierter Betriebsabnahme produktiv. Die Release-CI ist erfolgreich dokumentiert. Die Anwendung unterstützt Inventar, Inventur, Ausleihe, Kleiderprozesse, Beschaffung und Verrechnung. Nutzerfreundlichkeit, vollständige Sicherheitsfreigabe und aktuelle Browserabnahme sind noch nicht abschliessend nachgewiesen. Weiterentwicklung gemäss [Roadmap](../releases/ROADMAP.md), ohne neue Releasezusagen.

### Vor finaler Abgabe ergänzen

Persönliche Reflexion, tatsächliche Evaluationsergebnisse, priorisierte Verbesserungen und deren Nachprüfung. Subjektive Lernerfahrungen aus dem Entwurf erst nach persönlicher Bestätigung übernehmen.


## Projektabschluss – bestätigte Reflexion nach V2-Entwicklung (21.12.2026)

Die folgenden Aussagen fassen dokumentierte Projektergebnisse zusammen. Die am 21.12.2026 bestätigten Lessons Learned entsprechen meiner persönlichen Reflexion. V2 ist in Release-Vorbereitung, keine produktive V2-Freigabe.

| Themenfeld | Dokumentierter Projektbefund | Konsequenz / Lesson Learned |
|---|---|---|
| Zielerreichung | Kernworkflow Inventar, Materialsuche, Ausleihe und Rückgabe umgesetzt; V1.0.0 produktiv veröffentlicht, DEMO 13/13 und PROD 15/15 bestätigt. V2 ergänzt zwölf abgeschlossene Entwicklungsissues. | Ich will zuerst einen lauffähigen Mindestumfang sicherstellen und Erweiterungen getrennt versionieren und abnehmen. |
| Fachliche Komplexität | Preise, Erstbezüge, Stornos, Bestellmengen und Inventurabschluss erforderten fachliche Randfallregeln (u. a. #146 und #206). | Ich möchte Akzeptanzkriterien, Bestands- und Finanzkonsistenz sowie Regressionstests künftig früher definieren. |
| KI und Qualität | CI #2141 für die letzte V2-Sicherheitserweiterung vollständig grün; manuelle Rollen- und CSP-Abnahme. | Ich nutze KI zur Beschleunigung von Änderungen, übernehme aber selbst die fachliche Validierung und Release-Freigabe. |
| Nutzerzentrierung | Externe Testpersonen bestätigten Nutzen und Funktionsumfang; Schriftgrösse, Navigation, Verkauf und Erstbezug benötigten Verbesserung. | Ich möchte die Bedienbarkeit künftig früher mit Personen ausserhalb des Entwicklungsteams prüfen und konkrete Folgeissues priorisieren, statt neue Funktionen ohne Bedarf hinzuzufügen. |
| Sicherheit | #41 nach strukturellem API-Review, Zugriffstests, Secret-/Git-Historien-Scan, DEV/DEMO und separat bestätigter Provider-Prüfung abgeschlossen. | Ich möchte Sicherheits- und Mandantentrennungstests dauerhaft in CI und Release-Abnahme integrieren und Geheimnisse aus Hilfenachweisen heraushalten. |
| Umfang und Zeitplanung | Hilfe-Center auf 95 Bilder erweitert; weitere Funktionalität und UX-Massnahmen in Roadmap auf spätere Versionen verteilt. | Ich möchte den Release-Umfang begrenzen, nutzbare Versionen abschliessen und neue Anforderungen nachvollziehbar einplanen. |

**Grenzen:** kleine, qualitative Evaluation ohne individuelle Messwerte; noch offene mobile-/Accessibility-Tests und Wirksamkeitsnachprüfung (#40, #54, #26); HC-12 und finale V2-Release-Abnahme separat. Weiterentwicklungen gemäss Roadmap. Persönliche Schlussreflexion am 21.12.2026 bestätigt (#43).
