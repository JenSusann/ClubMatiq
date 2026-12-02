# KI-gestützter Entwicklungsprozess und Arbeitsanleitungen

Stand 02.12.2026. Die [AGENTS.md](../../AGENTS.md) definiert Projektregeln. Die folgenden Arbeitsanleitungen werden explizit gelesen; keine automatische Skill-Registrierung behauptet.

- [issue-bearbeiten](../agent-skills/issue-bearbeiten/SKILL.md)
- [system-abnahme](../agent-skills/system-abnahme/SKILL.md)
- [dokumentation-pflegen](../agent-skills/dokumentation-pflegen/SKILL.md)
- [security-review](../agent-skills/security-review/SKILL.md)
- [release-vorbereiten](../agent-skills/release-vorbereiten/SKILL.md)

## Entwicklungsworkflow (Soll)

```mermaid
flowchart TD
 A[Anforderung oder Pilotfeedback] --> B[GitHub Issue und Akzeptanzkriterien]
 B --> C[Branch und KI-gestützte Umsetzung]
 C --> D[Codeprüfung und automatisierte Tests]
 D --> E{CI erfolgreich?}
 E -- Nein --> C
 E -- Ja --> F[Manuelle fachliche Abnahme]
 F --> G{Freigabe?}
 G -- Nein --> C
 G -- Ja --> H[Merge und Release-Freigabe]
 H --> I[Deployment und Rückmeldungen]
 I --> A
```

## Werkzeuggrenzen

In dieser Dokumentationsiteration wurden GitHub-Connector-Aktionen zum Lesen und Ändern von Repository-Dateien und Erstellen von Commits verwendet. Das belegt Connector-Nutzung, nicht die Einrichtung eines eigenen MCP-Servers oder lokale Agent-Laufzeit. Lokale Tests und produktive Deployments wurden hier nicht ausgeführt.

## Erster Anwendungsnachweis: dokumentation-pflegen

Am 02.12.2026 wurde die Arbeitsanleitung explizit aus dem Repository gelesen (Blob 52dfad8d47e6bde424a00820c7b151bb863b634d). Anschliessend wurde README.md gelesen (Blob 42bfe7130ace8df73c504e673b71a8188c11e1bc), um die bestehende Dokumentation zu ergänzen. Die vorliegende Datei dokumentiert die Quellen, den Soll-Workflow und die Werkzeuggrenzen. Die README-Verlinkung erfolgt als separater Commit. Fachliche Freigabe und automatische Skill-Erkennung bleiben offen. Die anderen vier Anleitungen sind erstellt, aber noch nicht in einer separaten Anwendung nachgewiesen.

## Weitere explizite Anwendungen am 02.12.2026

| Anleitung | Anwendung | Nachweis | Grenze |
|---|---|---|---|
| security-review | Release-Quellcode und CI-Logs stichprobenartig geprüft, SEC-01 dokumentiert | [Sicherheitsreview](../testing/Sicherheitsreview-V1.md), Commits e51fe29 und 492b8bb | Kein Penetrationstest oder vollständiger Secret-Scan |
| system-abnahme | Technische Testfälle und Erfassungsfelder vorbereitet | [Abnahmeplan](../testing/Technischer-Abnahmeplan-V1.md), Commit c4d9ad9 | Planung, keine Ausführung |

Damit sind drei der fünf Arbeitsanleitungen explizit angewendet; issue-bearbeiten und release-vorbereiten bleiben ohne separaten Anwendungsnachweis. Keine automatische Skill-Erkennung behauptet.
