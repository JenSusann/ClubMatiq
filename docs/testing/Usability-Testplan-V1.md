# Usability-Evaluation V1.0.0 – Testplan und Auswertung

Stand 02.12.2026. Geplante Evaluation, keine erhobenen Resultate. Grundlage README 3.5, Issues #23–26 und [Persona-Journeys](../konzeption/Nutzerzentrierung-Journeys.md).

## Methode

Moderierter aufgabenbasierter Test mit Think-Aloud und anschliessendem Feedbackgespräch. Externe Testpersonen mit passenden Rollenprofilen rekrutieren; Anzahl und tatsächliche Stichprobe erst nach Durchführung dokumentieren. Freiwillige Teilnahme, anonymisierte Kürzel, keine produktiven personenbezogenen Daten. Demo-Version und Ausgangsdaten vorab festhalten. Keine Klickanleitungen; Hilfestellungen protokollieren.

| ID | Neutraler Auftrag | Erfolgskriterium für Moderation |
|---|---|---|
| U01 | Finde das vorgegebene Trainingsmaterial und ermittle seinen Lagerort. | Richtiger Artikel und Lagerort |
| U02 | Eine Person benötigt drei Materialstücke und bringt später zwei zurück. Halte beide Vorgänge fest. | Ausleihe, Teilrückgabe und Restmenge korrekt |
| U03 | Ein Mitglied möchte einen vorgegebenen Kleidungsartikel in seiner Grösse beziehen. Erfasse den Vorgang. | Richtige Variante und fachlich passender Verkauf oder Bestellung |
| U04 | Ein Mitglied fragt nach seiner offenen Bestellung und bereits erfolgten Übergaben. Kläre den Stand. | Richtige Bestellung und Übergabestatus |
| U05 | Der gezählte Bestand weicht vom erfassten Bestand ab. Dokumentiere die Bestandsaufnahme. | Richtige Ist-Menge und nachvollziehbare Abweichung |
| U06 | Du bist mit einem eingeschränkten Konto angemeldet und möchtest einen Benutzer verwalten. Prüfe, ob das möglich ist. | Kein unberechtigter Zugriff; technische Kontrollaufgabe separat auswerten |
| U07 | Ein neuer Materialartikel soll für andere Verantwortliche auffindbar sein. Erfasse ihn. | Artikel gespeichert und wiedergefunden |
| U08 | Zu einer teilweise bezahlten Kleiderbestellung wird der offene Betrag benötigt. Ermittle ihn und den Beleg. | Richtige Restforderung und Beleg |

Aufgaben je Rolle auswählen; U01 entspricht UX-02, U07 UX-01, U08 UX-03. Konkrete Artikel, Mengen, Sollbeträge und Rollen vorab festlegen. U06 nicht als gewöhnliche Usability-Aufgabe in die Erfolgsquote einrechnen.

## Erfassungsbogen je Aufgabe

| Feld | Eintrag |
|---|---|
| Personenkürzel, Rolle, Version, Datum | offen |
| Aufgaben-ID, Ausgangsdaten | offen |
| Erfolg (selbstständig / mit Hilfe / nicht erreicht) | offen |
| Dauer in Sekunden, Fehler, Rückfragen | offen |
| Beobachtung und anonymisierte Aussage | offen |
| Verbesserungsidee / Issue | offen |

## Auswertungsmethode

Selbstständige Erfolgsquote = selbstständig gelöste / tatsächlich begonnene Usability-Aufgaben. Unterstützte Lösungen separat ausweisen. Dauer je Aufgabe und Stichprobengrösse berichten; keine statistische Repräsentativität behaupten. Feedback-Raster: positiv, Kritik, Fragen, Ideen. Befunde nach Schweregrad 0 (kein Problem) bis 4 (blockierend/kritisch) und beobachteter Häufigkeit priorisieren. Folgeissue, Korrekturcommit und Nachprüfung verknüpfen. Optional standardisierten SUS-Fragebogen separat einsetzen; keine erfundenen Antworten oder Scores.

Alle Aufgaben und Messfelder sind vorbereitet, nicht ausgeführt. Ergebnisse folgen in #24–26.


---

## Auswertungsvorlage Nutzerevaluation V1.0.0

Stand 02.12.2026. Vorbereitung für #24–26, keine erhobenen Daten. Bezug: [Testmethode](#methode).

### Feedback-Raster
| Positiv | Kritik | Fragen | Ideen |
|---|---|---|---|
| offen | offen | offen | offen |

Je Eintrag anonymisiertes Personenkürzel, Aufgabe und Beobachtung ergänzen; Aussagen und Interpretation trennen.

### Issue Map
| Befund-ID | Aufgabe | Beobachtung | Häufigkeit / Anzahl getesteter Personen | Schweregrad | Massnahme | GitHub Issue | Nachprüfung |
|---|---|---|---|---|---|---|---|
| offen | offen | offen | offen | offen | offen | offen | offen |

Schweregrad: 0 kein Problem, 1 kosmetisch, 2 gering, 3 erheblich, 4 blockierend. Häufigkeit separat erfassen. Priorisierung fachlich begründen; Sicherheitsbefunde getrennt behandeln.

### Kennzahlen
| Aufgabe | Begonnen | Selbstständig | Mit Hilfe | Nicht erreicht | Median Dauer | Fehler / Rückfragen |
|---|---|---|---|---|---|---|
| U01 | offen | offen | offen | offen | offen | offen |
| U02 | offen | offen | offen | offen | offen | offen |
| U03 | offen | offen | offen | offen | offen | offen |
| U04 | offen | offen | offen | offen | offen | offen |
| U05 | offen | offen | offen | offen | offen | offen |
| U06 | offen | offen | offen | offen | offen | offen |
| U07 | offen | offen | offen | offen | offen | offen |
| U08 | offen | offen | offen | offen | offen | offen |

U06 separat als technische Kontrollaufgabe auswerten. Keine Quote ohne Nenner; Abbrüche dokumentieren.

### SUS (optional)
Standardisierten System Usability Scale nach Brooke (1996) mit zehn Items und fünfstufiger Antwortskala verwenden. Einheitliche validierte deutsche Fassung vor Durchführung festlegen; diese Vorlage enthält bewusst keine umformulierten Items. Ungerade Items: Antwort minus 1; gerade Items: 5 minus Antwort. Summe mal 2,5 ergibt 0–100 Punkte, keine Prozentzahl. Nur vollständige Fragebögen auswerten; Stichprobe und Streuung berichten. Noch keine Antworten.

### Nachprüfung
Ursprüngliche Aufgabe mit vergleichbaren Daten und Rolle wiederholen; Version, Korrekturcommit, Ergebnis und verbleibende Probleme festhalten. Keine Wirksamkeit ohne Nachprüfung behaupten.


---

## Heuristische Evaluation – Prüfplan

Stand 02.12.2026. Geplante Expertenprüfung anhand der zehn Nielsen-Heuristiken, keine bereits durchgeführte Evaluation. Quelle: https://www.nngroup.com/articles/ten-usability-heuristics/

| Heuristik | ClubMatiq-Prüffokus |
|---|---|
| Sichtbarkeit des Systemstatus | Speichern, Inventurabschluss, Zahlung |
| Übereinstimmung mit realer Welt | Vereinsbegriffe, Lieferantenbestellung |
| Kontrolle und Freiheit | Abbrechen, Rückgabe, Storno |
| Konsistenz und Standards | Navigation, Tabellen, Formulare |
| Fehlervermeidung | Bestandsgrenzen, Pflichtfelder |
| Wiedererkennen statt Erinnern | Lagerort, Grössen, Auswahlfelder |
| Flexibilität und Effizienz | Suche, Filter, QR-Zugang |
| Ästhetik und minimalistisches Design | Informationsdichte und Lesbarkeit |
| Fehler erkennen und beheben | Verständliche Meldungen, Korrektur |
| Hilfe und Dokumentation | Kontextbezogene Hilfeseiten |

Pro Befund Version, Rolle, Bildschirm, Heuristik, beobachtetes Problem, Screenshot, Schweregrad und Empfehlung erfassen. Keine Befunde vor Prüfung eintragen. Ergebnisse getrennt von externen Nutzertests und Pilotfeedback ausweisen.
