# Definition of Done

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
