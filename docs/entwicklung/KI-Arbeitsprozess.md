# KI-Arbeitsprozess und Fallreflexion

Erster dokumentierter Stand 02.12.2026; Anwendungsnachweise fortgeführt bis 22.12.2026. Die [AGENTS.md](../../AGENTS.md) definiert Projektregeln. Die folgenden Arbeitsanleitungen werden explizit gelesen; keine automatische Skill-Registrierung behauptet.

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

Am 02.12.2026 wurde die Arbeitsanleitung explizit aus dem Repository gelesen (Blob 52dfad8d47e6bde424a00820c7b151bb863b634d). Anschliessend wurde README.md gelesen (Blob 42bfe7130ace8df73c504e673b71a8188c11e1bc), um die bestehende Dokumentation zu ergänzen. Die vorliegende Datei dokumentiert die Quellen, den Soll-Workflow und die Werkzeuggrenzen. Die README-Verlinkung wurde anschliessend separat ergänzt. Fachliche Freigabe und automatische Skill-Erkennung bleiben offen. Zum Zeitpunkt dieses ersten Nachweises waren die übrigen vier Anleitungen noch ohne separate Anwendung; der aktuelle Stand folgt im nächsten Abschnitt.

## Weitere explizite Anwendungen am 02.12.2026

| Anleitung | Anwendung | Nachweis | Grenze |
|---|---|---|---|
| security-review | Release-Quellcode und CI-Logs stichprobenartig geprüft, SEC-01 dokumentiert | [Sicherheitsreview](../testing/Qualitaetsnachweise.md), Commits e51fe29 und 492b8bb | Kein Penetrationstest oder vollständiger Secret-Scan |
| system-abnahme | Technische Testfälle und Erfassungsfelder vorbereitet | [Abnahmeplan](../testing/Technischer-Abnahmeplan.md), Commit c4d9ad9 | Planung, keine Ausführung |

Damit waren am 02.12.2026 drei der fünf Arbeitsanleitungen explizit angewendet; die beiden weiteren Anwendungen sind im nachfolgenden V2-Nachtrag belegt. Keine automatische Skill-Erkennung behauptet.

---

## Konkrete KI-Fallreflexion

02.12.2026. Direkte Nachweise dieser Dokumentationsiteration und historische Issue-Nachweise getrennt.

### Direkt beobachtete KI-Arbeit

- Erfolg: AGENTS und fünf Arbeitsanleitungen per GitHub-Connector erstellt; explizite Anwendung dokumentation-pflegen im [Arbeitsprozess](#erster-anwendungsnachweis-dokumentation-pflegen) mit Blob-Referenzen. Die abschliessende fachliche Freigabe bleibt offen.
- Fehler: Versuch, .github als Datei zu lesen, scheiterte, weil der Pfad ein Verzeichnis ist. Keine Verzeichnisinhalte behauptet. Konsequenz: konkrete Dateipfade oder geeignete Verzeichnisaktion verwenden.
- Grenze: Aus einem geschlossenen Issue darf kein vollständiger Testnachweis abgeleitet werden. #146 und #159 zeigen geschlossenen Status, aber fehlende bzw. offene Einzelbelege. Keine automatische Schliessung von Checkboxen.

### Historische technische Fälle zur gemeinsamen Reflexion

| Fall | Dokumentierter Befund | Lernpunkt | KI-Anteil |
|---|---|---|---|
| [#63](https://github.com/JenSusann/ClubMatiq/issues/63) | CI nach Testkorrektur erfolgreich gemeldet, 10/10 manuelle Abnahme, externer Versand durch manuelle Ergebnisbestätigung belegt | Externe Integration benötigt reale Prüfung zusätzlich zu automatisierten Tests | Konkrete Zuordnung von KI-Vorschlag und menschlicher Korrektur noch bestätigen |
| [#146](https://github.com/JenSusann/ClubMatiq/issues/146) | HTTP 504 nach 30,668 s; gebündelte Datenbankoperationen gefordert | Funktionale Korrektheit allein genügt nicht; Last und Fehlerantworten prüfen | Konkreter KI-Anteil und separate Testergebnisse im Issue nicht belegt |
| [#159](https://github.com/JenSusann/ClubMatiq/issues/159) | Rabatt bei gemischten Warenkörben blockierte Speicherung | Fachliche Randfälle und offene Preise explizit modellieren | KI-Anteil und Abnahmebelege noch bestätigen |

Keine erfundenen Prompts, Zeitersparnisse oder KI-Erfolgsquoten. Für die finale KI-Deklaration konkrete historische Beiträge mit den tatsächlichen eigenen Arbeitsschritten abgleichen.

### Weitere konkrete Fälle aus der Abgabephase

- Erfolg: Release-CI anhand der Job-Logs ausgewertet und 6'071 bestandene Tests samt Coverage dem Release-Commit zugeordnet ([Nachweise](../testing/Qualitaetsnachweise.md)). Keine erneute Testausführung.
- Erfolg: Statischer Sicherheitsreview identifizierte die potenzielle Weitergabe unerwarteter Exception-Nachrichten (SEC-01). Ich entschied, Korrekturen zugunsten der Dokumentationsarbeit zurückzustellen. Keine tatsächliche Offenlegung oder behobene Schwachstelle behauptet.
- Grenze: Der Abruf von svelte.config.js am angenommenen Pfad ergab 404. Daraus folgt nicht, dass keine Svelte-Konfiguration existiert. Die Installationsanleitung bleibt unabhängig abzunehmen.
- Lernpunkt: KI kann Testpläne und Auswertungsvorlagen erzeugen, aber keine fehlenden Nutzerbeobachtungen ersetzen. Geplante und ausgeführte Prüfungen bleiben getrennt.


### Anwendungsnachweis: Vorbereitung der Nutzerevaluation (15.12.2026)

Ich stellte die ZHAW-Unterlagen «14-PT-Evaluation.pdf» und «Uebung - Usability Evaluation.pdf» bereit und beauftragte die KI mit der Vorbereitung. ChatGPT las die projektinternen Leitlinien [AGENTS.md](../../AGENTS.md) und [dokumentation-pflegen](../agent-skills/dokumentation-pflegen/SKILL.md) (Blob `675134b`), die vorhandene README, den Testplan, die Bewertungsschlusskontrolle, die Issues #23–26 und den Seed-Quellstand. Die KI konkretisierte daraus die drei Szenarien, Zeitplanung, getrennten fiktiven Testdaten, Erhebungs- und Auswertungsvorlagen im bestehenden [Testplan](../testing/Usability-Testplan.md#durchführung-am-16122026--zhaw-usability-evaluation-v2-teststand) und ergänzte die Verweise. Historische Testnachweise blieben erhalten. Ich prüfe den tatsächlich veröffentlichten Demo-Stand und die Ausgangsdaten, moderiere selbst, erhebe die realen Aussagen/Messwerte und entscheide über Verbesserungen; KI darf erst danach die dokumentierten Befunde zur Auswertung aufbereiten. Keine Durchführung, Ergebniserfindung, lokalen Softwaretests oder Deployment in dieser reinen Dokumentationsarbeit.


### Anwendung: Hilfe-Center-Bilder V2 (15.12.2026)

Ich erstellte die fiktiven DEV- und DEMO-Screenshots. ChatGPT prüfte die 76 vorhandenen und neun neu bereitgestellten Dateien visuell, ordnete sie 32 der 36 Hilfeartikel zu, ergänzte Alternativtexte und den Screenshot-Katalog und erweiterte den Integrationstest gegen unreferenzierte Bilddateien. Die lokale statische Prüfung bestätigte 85 eindeutige Bildreferenzen, vorhandene Dateien und Alternativtexte; die vollständige CI und manuelle Darstellungsprüfung bleiben davon getrennt. Keine neue Nutzerevaluation oder Änderung des publizierten DEMO-/PROD-Stands.

### Anwendung: Redaktionelle Perspektive der Projektdokumentation (21.12.2026)

Vor der persönlichen Durchsicht für V2 wurden alle 31 Markdown-Dateien des Entwicklungsstands `45207a4` gelesen und auf uneinheitliche Erzählperspektiven geprüft (projektinterne Anleitung [dokumentation-pflegen](../agent-skills/dokumentation-pflegen/SKILL.md) explizit angewendet). Die KI unterstützt die sprachliche Überarbeitung: sachliche technische Dokumentation, eindeutige Nachweisarten und Ich-Form bei meiner persönlichen Reflexion und Eigenleistung. Historische Zahlen, Testergebnisse, Nachweisgrenzen und die Deklaration umfangreicher KI-Mitwirkung bleiben erhalten. Keine neue Testausführung oder fachliche Freigabe durch die sprachliche Bearbeitung. Die vollständige persönliche Durchsicht folgt separat vor dem Merge nach main.

### Anwendung: Aktualisierung des ER-Diagramms für V2 (21.12.2026)

Auf Basis der bestehenden Dokumentation, des Referenzschemas, der projektinternen Leitlinien und 184 Server-/Script-Dateien des Entwicklungsstands `cc4301e` ermittelte ChatGPT 35 im Code verwendete Collections, prüfte die zentralen Attribute und logischen Referenzen und visualisierte sie mit Graphviz. Das vorhandene ER-Diagramm wurde als PNG und skalierbare SVG-Datei mit bearbeitbarer DOT-Quelle aktualisiert. Die README und die [technische Erläuterung](Installation.md#logisches-datenmodell) halten die fünf Abweichungen zum Referenzschema ausdrücklich fest. Der Abgleich und das Rendern sind technische Dokumentationsprüfungen; eine Live-Abfrage von MongoDB, eine Migration oder eine neue fachliche Abnahme wurden nicht durchgeführt. Die persönliche Prüfung der Dokumentation folgt vor der Freigabe.

### Anwendung: Persönliche Schlussreflexion (21.12.2026)

Auf meinen Auftrag hin ergänzte ChatGPT die bestehenden Projektorganisationsabschnitte in der [README](../../README.md#51-selbstreflexion) um Selbstreflexion, ausdrücklich als KI-Perspektive gekennzeichnetes Feedback zur Projektleitung und persönliches Fazit. Grundlage waren die am 21.12.2026 bestätigten Lessons Learned (#43), die dokumentierten Projektbeispiele, die vorhandene KI-Deklaration und die inhaltlich wiederauffindbare Reflexion vom 02.12.2026. Die ursprüngliche Antwort konnte nicht wortgetreu wiederhergestellt werden; die Texte sind neu formulierte Entwürfe und keine bereits persönlich freigegebene Schlussreflexion. Die projektinterne Anleitung [dokumentation-pflegen](../agent-skills/dokumentation-pflegen/SKILL.md) wurde angewendet. Keine neue Testausführung, keine nachträgliche Leistungsbewertung und keine produktive Freigabe. Ich prüfe und überarbeite die persönlichen Formulierungen selbst vor der Abgabe.

### V2-Nachtrag: alle fünf Arbeitsanleitungen (Stand 22.12.2026)

| Anleitung | Konkreter Anwendungsnachweis |
| --- | --- |
| dokumentation-pflegen | Erstnachweis 02.12.; Evaluation 15.12.; redaktionelle Bereinigung, ER-Diagramm und persönliche Reflexion 21.12. |
| security-review | Sicherheitsreview 02.12.; strukturierte API- und Datenintegritätsprüfung 16.–21.12., [Audit #41](Sicherheitsaudit.md) |
| system-abnahme | Abnahmeplanung 02.12. im [technischen Abnahmeplan](../testing/Technischer-Abnahmeplan.md); tatsächliche Testergebnisse bleiben getrennt |
| issue-bearbeiten | Explizit bei der Sicherheits-/Issue-Bearbeitung (u. a. Änderungen an Einladungen und Bestandsintegrität im [Sicherheitsaudit #41](Sicherheitsaudit.md), 16.–21.12.) |
| release-vorbereiten | Explizit in der [V2-Freigabecheckliste](../releases/Release-Checkliste.md#v200--historischer-vorbereitungsstand-22122026) am 21.12. |

Damit sind alle fünf Anleitungen mit dokumentierten Anwendungen belegt. Die Nachweise betreffen das explizite Lesen und Anwenden der projektinternen Markdown-Anleitungen, keine automatische Registrierung, keine eigenständige KI-Freigabe.

### Anwendung: Persönliche README-Durchsicht und DEV-Kennzeichnung (22.12.2026)

Ich identifizierte veraltete Daten und fehlende V2-Funktionen in Kapitel 4 und 6 der README. ChatGPT prüfte den V2-Quellstand `61f6917`, die Abnahmen, die fünf Anwendungsnachweise, die Bildzuordnungen und CI #2154; die bestehenden Kapitel wurden gezielt ergänzt und historische Abnahmen getrennt beibehalten. Die explizite Anforderung eines sichtbaren DEV-Banners wurde nach meiner Klarstellung mit serverseitiger Umgebungskennzeichnung, eigenem Banner und neuen Unit-Prüfungen umgesetzt. AGENTS.md, [dokumentation-pflegen](../agent-skills/dokumentation-pflegen/SKILL.md) und [issue-bearbeiten](../agent-skills/issue-bearbeiten/SKILL.md) wurden gelesen und angewendet. CI für die Änderung sowie die eigenständige visuelle Abnahme und ein aktueller DEV-Screenshot bleiben gesonderte Nachweise; keine Live-Änderung, kein Deployment, keine zusätzliche manuelle Abnahme behauptet.


### Anwendung: Abgabedokumentation und Anforderungen synchronisieren (22.12.2026)

Nach meinem Auftrag wurden die bisherigen 95 User Stories mit den GitHub-Issue-Ständen abgeglichen und 64 neuere Stories aus V2, Usability-Evaluation und Produkt-Roadmap übernommen. ChatGPT aktualisierte parallel dazu Story Map, MoSCoW, Traceability, Roadmap, Release-Checkliste und das Benutzer- und Berechtigungskonzept anhand des Quellcodes am V2-Integrationscommit `70efb0f`, der bereits dokumentierten Tests und der grünen CI #2156. Die Rechtekataloge wurden aus den 120 typisierten Schlüsseln bzw. 21 expliziten Standardrechten abgeleitet. Die Bewertungsmatrix wurde auf meinen Wunsch als separates Dokument entfernt; Nachweise zur Evaluation, den Anforderungen und den Abgabeaufgaben bleiben in den jeweiligen Fachdateien. Ich stellte die tatsächliche DEV-Startseitenaufnahme bereit; diese belegt die sichtbare Umgebungskennzeichnung, jedoch nicht alle ST-ENV-Fälle. AGENTS.md, [dokumentation-pflegen](../agent-skills/dokumentation-pflegen/SKILL.md) und [release-vorbereiten](../agent-skills/release-vorbereiten/SKILL.md) wurden angewendet. V2 bleibt voraussichtlicher Abgabestand, noch kein veröffentlichter Release. Keine neue manuelle Abnahme, keine produktive Freigabe oder Bewertung behauptet. Die persönliche Dokumentationsprüfung und ausdrückliche Freigabe bleiben Voraussetzung für die Übernahme nach main.


### Anwendung: V2-Release und Abschlussnachweise (23.12.2026)

Ich bestätigte die persönliche Dokumentationsfreigabe und die gebündelten DEV-/DEMO- sowie Backup-/Rollback-/Konfigurationsprüfungen. ChatGPT prüfte die CI-Läufe #2158 und #2159 und mergte PR #304 nach main. Nach grüner Main-CI #2160 erstellte und pushte ich den Tag lokal, da der GitHub-Connector keine Tag-Erstellung unterstützt. ChatGPT verifizierte den Tag-Commit, [Release-CI #2161](https://github.com/JenSusann/ClubMatiq/actions/runs/51310904635), die drei Release-Artefakte und die Original-Joblogs; 8'984 bestandene Unit- und Integrationstests, fünf übersprungene Integrationstests, separat fünf DEV-Seed-Sicherheitstests, alle kombinierten Coverage-Werte über 95 %. Die zwölf V2-Entwicklungsissues wurden auf Released umgestellt; die bestehenden Dokumente werden mit datierten Nachweisen fortgeführt. AGENTS.md, [dokumentation-pflegen](../agent-skills/dokumentation-pflegen/SKILL.md) und [release-vorbereiten](../agent-skills/release-vorbereiten/SKILL.md) wurden erneut gelesen und angewendet. [GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0) wurde am 23.12.2026 um 11:37 MEZ publiziert. Keine eigenständige Live-Prüfung oder bestätigte produktive Freigabe im Tool durchgeführt. Keine Änderung an persönlicher Reflexion oder historischen Evaluationsergebnissen.

Nach dem GitHub-Release veröffentlichte ich beide Netlify-Projekte manuell auf `main@01bae1d` (PROD 11:43 MEZ, DEMO 11:45 MEZ) und stellte Screenshots der veröffentlichten Deployments bereit. ChatGPT dokumentierte den Publish getrennt von der funktionalen Betriebsabnahme; die automatischen Builds blieben gestoppt.

Beim produktiven Reset-Test identifizierte ChatGPT anhand der Netlify-Buildmeldungen die fehlerhafte Reset-URL und anschliessend eine Fehlklassifikation der öffentlichen URL als Secret. Ich korrigierte die URL und ergänzte die gezielte Scanner-Ausnahme, ohne den gesamten Scanner zu deaktivieren. Nach dem erfolgreichen Build bestätigte ich am 23.12.2026 den vollständigen Passwort-Reset und die übrigen produktiven Smoke-Tests. ChatGPT erfasste die schriftliche Bestätigung und die anonymisierte Beschreibung der Bildnachweise, zunächst ohne die Original-E-Mail-Screenshots zu veröffentlichen. Auf meinen anschliessenden Auftrag hin wurden die Empfänger in beiden E-Mail-Bildern dauerhaft geschwärzt und die anonymisierten Dateien zusammen mit dem leeren Reset-Formular in der README (4.2.12) und im Systemabnahmeprotokoll als Nachweise ergänzt.
