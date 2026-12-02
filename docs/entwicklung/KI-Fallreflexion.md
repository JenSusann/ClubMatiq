# Konkrete KI-Fallreflexion

02.12.2026. Direkte Nachweise dieser Dokumentationsiteration und historische Issue-Nachweise getrennt.

## Direkt beobachtete KI-Arbeit

- Erfolg: AGENTS und fünf Arbeitsanleitungen per GitHub-Connector erstellt; explizite Anwendung dokumentation-pflegen im [Arbeitsprozess](KI-Arbeitsprozess.md) mit Blob-Referenzen. Menschliche fachliche Freigabe bleibt offen.
- Fehler: Versuch, .github als Datei zu lesen, scheiterte, weil der Pfad ein Verzeichnis ist. Keine Verzeichnisinhalte behauptet. Konsequenz: konkrete Dateipfade oder geeignete Verzeichnisaktion verwenden.
- Grenze: Aus einem geschlossenen Issue darf kein vollständiger Testnachweis abgeleitet werden. #146 und #159 zeigen geschlossenen Status, aber fehlende bzw. offene Einzelbelege. Keine automatische Schliessung von Checkboxen.

## Historische technische Fälle zur gemeinsamen Reflexion

| Fall | Dokumentierter Befund | Lernpunkt | KI-Anteil |
|---|---|---|---|
| [#63](https://github.com/JenSusann/ClubMatiq/issues/63) | CI nach Testkorrektur erfolgreich gemeldet, 10/10 manuelle Abnahme, externer Versand laut Entwicklerin bestätigt | Externe Integration benötigt reale Prüfung zusätzlich zu automatisierten Tests | Konkrete Zuordnung von KI-Vorschlag und menschlicher Korrektur noch bestätigen |
| [#146](https://github.com/JenSusann/ClubMatiq/issues/146) | HTTP 504 nach 30,668 s; gebündelte Datenbankoperationen gefordert | Funktionale Korrektheit allein genügt nicht; Last und Fehlerantworten prüfen | Konkreter KI-Anteil und separate Testergebnisse im Issue nicht belegt |
| [#159](https://github.com/JenSusann/ClubMatiq/issues/159) | Rabatt bei gemischten Warenkörben blockierte Speicherung | Fachliche Randfälle und offene Preise explizit modellieren | KI-Anteil und Abnahmebelege noch bestätigen |

Keine erfundenen Prompts, Zeitersparnisse oder KI-Erfolgsquoten. Für die finale KI-Deklaration konkrete historische Beiträge mit Entwicklerin abgleichen.

## Weitere konkrete Fälle aus der Abgabephase

- Erfolg: Release-CI anhand der Job-Logs ausgewertet und 6071 bestandene Tests samt Coverage dem Release-Commit zugeordnet ([Nachweise](../testing/Qualitaetsnachweise-V1.md)). Keine erneute Testausführung.
- Erfolg: Statischer Sicherheitsreview identifizierte die potenzielle Weitergabe unerwarteter Exception-Nachrichten (SEC-01). Die Projektleitung entschied, Korrekturen zugunsten der Dokumentationsarbeit zurückzustellen. Keine tatsächliche Offenlegung oder behobene Schwachstelle behauptet.
- Grenze: Der Abruf von svelte.config.js am angenommenen Pfad ergab 404. Daraus folgt nicht, dass keine Svelte-Konfiguration existiert. Die Installationsanleitung bleibt unabhängig abzunehmen.
- Lernpunkt: KI kann Testpläne und Auswertungsvorlagen erzeugen, aber keine fehlenden Nutzerbeobachtungen ersetzen. Geplante und ausgeführte Prüfungen bleiben getrennt.
