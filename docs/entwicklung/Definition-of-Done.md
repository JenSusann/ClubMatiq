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
| Sicherheit ist ein fortlaufender Prozess | [Sicherheitsreview](../testing/Qualitaetsnachweise-V1.md), SEC-01 | Befunde dokumentieren, Korrekturen getrennt freigeben |

### Zielerreichung und Grenzen

V1.0.0 ist laut Projektleitung produktiv. Die Release-CI ist erfolgreich dokumentiert. Die Anwendung unterstützt Inventar, Inventur, Ausleihe, Kleiderprozesse, Beschaffung und Verrechnung. Nutzerfreundlichkeit, vollständige Sicherheitsfreigabe und aktuelle Browserabnahme sind noch nicht abschliessend nachgewiesen. Weiterentwicklung gemäss [Roadmap](../releases/ROADMAP.md), ohne neue Releasezusagen.

### Vor finaler Abgabe ergänzen

Persönliche Reflexion der Projektleitung, tatsächliche Evaluationsergebnisse, priorisierte Verbesserungen und deren Nachprüfung. Keine subjektiven Lernerfahrungen als bestätigt ausgeben, bevor die Projektleitung den Entwurf freigegeben hat.
