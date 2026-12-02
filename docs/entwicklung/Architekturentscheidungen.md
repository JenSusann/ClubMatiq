# Architecture Decision Records (ADR)

Retrospektive Rekonstruktion, 02.12.2026. Entscheidungen sind im Projekt umgesetzt bzw. dokumentiert; Alternativen und Trade-offs sind nachträgliche analytische Einordnung, keine historischen Entscheidungsprotokolle.

| ADR | Entscheidung und Kontext | Alternative / Trade-off | Nachweis |
|---|---|---|---|
| 001 | SvelteKit mit TypeScript für UI und API in einem Projekt | Separate Frontend-/Backend-Projekte: unabhängige Deployments, mehr Integrationsaufwand | [package.json](../../package.json), [README](../../README.md) |
| 002 | MongoDB für Artikel, Varianten und Vereinsdaten | Relationale Datenbank: explizite Relationen und Constraints; Dokumentmodell erfordert sorgfältige Validierung | [package.json](../../package.json), README Datenmodell |
| 003 | Serverseitige Berechtigungen und Vereinsfilter | Nur UI-Schutz ist unzureichend; zentrale Prüfungen erfordern konsequente Anwendung | [#17](https://github.com/JenSusann/ClubMatiq/issues/17), 17 dokumentierte Teilnachweise |
| 004 | Transaktionen und Versionskontrolle bei Bestandsänderungen | Einzelbuchungen ohne atomaren Abschluss riskieren Teilbuchungen; Transaktionen erhöhen Aufwand und Laufzeit | [#22](https://github.com/JenSusann/ClubMatiq/issues/22), ST-22-01–10; [#146](https://github.com/JenSusann/ClubMatiq/issues/146) |
| 005 | Vereinsbezogene Mailprovider mit SMTP, Resend und Microsoft 365 | Ein Provider wäre einfacher, aber weniger flexibel; mehrere Provider erhöhen Konfigurations- und Sicherheitsaufwand | [#63](https://github.com/JenSusann/ClubMatiq/issues/63), ST-63-01–10 |
| 006 | Vitest Unit- und Integrationstests mit kombinierter Coverage | Nur manuelle Tests sind schwer reproduzierbar; automatisierte Tests ersetzen keine Nutzerevaluation | [package.json](../../package.json), [AGENTS.md](../../AGENTS.md) |

Fachliche Bestätigung der rekonstruierten Entscheidungsgründe offen. Keine neue Architekturänderung.


---

## Risikomatrix

Stand 02.12.2026. Qualitative retrospektive Einschätzung, keine gemessenen Eintrittswahrscheinlichkeiten. Eintritt E und Auswirkung A jeweils 1 (gering) bis 3 (hoch); Score E × A. Ab 6 hoch, 3–4 mittel, 1–2 gering. Bewertungen sind Vorschläge zur fachlichen Bestätigung.

| Risiko | E | A | Score | Massnahme / vorhandener Nachweis | Restprüfung |
|---|---:|---:|---:|---|---|
| Fremde Vereinsdaten sichtbar | 2 | 3 | 6 | Serverfilter und Negativtests [#17](https://github.com/JenSusann/ClubMatiq/issues/17) | Security-Review #41 |
| Teil- oder Doppelbuchung | 2 | 3 | 6 | Transaktionen und Versionen [#22](https://github.com/JenSusann/ClubMatiq/issues/22) | Parallelitätsfälle |
| Inventur-Timeout | 2 | 3 | 6 | Hotfix-Anforderungen [#146](https://github.com/JenSusann/ClubMatiq/issues/146) | Lastnachweis und Produktionsabnahme abgleichen |
| Falsche Rabattzuordnung | 2 | 3 | 6 | Regression und fachliche Kriterien [#159](https://github.com/JenSusann/ClubMatiq/issues/159) | Offene Checkboxen prüfen |
| Mailgeheimnisse offengelegt | 2 | 3 | 6 | Verschlüsselung und Admin-Zugriff [#63](https://github.com/JenSusann/ClubMatiq/issues/63) | Security-Review |
| Datenverlust | 2 | 3 | 6 | Backup-/Restore-Skripte in package.json | Aktuellen Restore-Nachweis prüfen |
| Bedienprobleme im Ehrenamt | 3 | 2 | 6 | Journeys und geplante Nutzertests | #23–26 durchführen |
| KI erzeugt falsche Nachweise | 2 | 3 | 6 | AGENTS, Quellenprüfung, menschliche Freigabe | Stichproben und finale Review |

Risiken sind nicht als eingetreten oder vollständig behoben zu interpretieren. Verantwortlichkeit für Freigabe liegt bei der Projektleitung.
