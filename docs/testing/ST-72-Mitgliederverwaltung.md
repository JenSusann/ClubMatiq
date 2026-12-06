# Abnahmetestprotokoll – Issue #72

Version: V2.0.0 · Umgebung: DEV, später DEMO · Status: DEV-Abnahme bestanden

Voraussetzungen: Indexmigration erfolgreich, Seed ausgeführt, Administrator angemeldet. Ausschliesslich Testdaten verwenden.

| ID | Durchführung | Erwartetes Ergebnis | Ergebnis |
|---|---|---|---|
| ST-72-01 | Mitglied mit Vor- und Nachnamen ohne ClubDesk-ID erstellen | Mitglied erscheint als Manuell mit stabiler ID | Bestanden |
| ST-72-02 | Pflichtfelder leer lassen | Keine Speicherung | Bestanden |
| ST-72-03 | Identischen Namen erneut erfassen, Warnung abbrechen | Keine Dublette gespeichert | Bestanden |
| ST-72-04 | Identischen Namen erneut erfassen und bestätigen | Separates Mitglied mit eigener ID | Bestanden |
| ST-72-05 | Adresse und aktive Riege ändern | Änderungen bleiben nach Neuladen erhalten | Bestanden |
| ST-72-06 | Mitglied deaktivieren und reaktivieren | Aktivfilter und Verkaufsauswahl berücksichtigen Status | Bestanden |
| ST-72-07 | ClubDesk-CSV erneut importieren | Manuelle Mitglieder und Erstbezugsdaten bleiben erhalten | Bestanden |
| ST-72-08 | Seed-Mitglieder nach Erstbezugsstatus filtern | Verfügbare, beanspruchte und nicht berechtigte Ansprüche korrekt angezeigt | Bestanden |
| ST-72-09 | Verfügbaren Erstbezug manuell beanspruchen | Status und Datum aktualisiert; kein Verkauf oder Lagerabgang | Bestanden |
| ST-72-10 | Manuell beanspruchten Erstbezug freigeben | Anspruch erneut verfügbar | Bestanden |
| ST-72-11 | Beanspruchten Erstbezug im Verkauf erneut anwenden | Server verweigert doppelten Erstbezug; keine Bestandsänderung | Bestanden |
| ST-72-12 | Freigegebenen Erstbezug im Verkauf anwenden | Berechtigter Erstbezug erfolgreich; Status und Verkaufsreferenz sichtbar | Bestanden |
| ST-72-13 | Erstbezug mit aktivem Verkauf freigeben | Freigabe blockiert; Verkaufsdaten unverändert | Bestanden |
| ST-72-14 | Erstbezugsstatus eines ClubDesk-Mitglieds ohne Verkauf ändern | Änderung und Rücknahme möglich | Bestanden |
| ST-72-15 | Nicht berechtigtes oder inaktives Mitglied prüfen | Kein neuer Erstbezug möglich | Bestanden |
| ST-72-16 | Als Benutzer ohne Mitgliederverwaltungsrecht zugreifen | Zugriff und Mutation verweigert | Bestanden |
| ST-72-17 | Fremde Mitglieder-ID über API ändern | Zugriff verweigert; fremder Datensatz unverändert | Bestanden |
| ST-72-18 | Zwei parallele Beanspruchungen desselben Anspruchs auslösen | Höchstens eine erfolgreich; keine doppelte Beanspruchung | Bestanden |
| ST-72-19 | Änderungshistorie in DEV-Datenbank kontrollieren | Anspruch, Aktion, Datum und Benutzer nachvollziehbar | Bestanden |
| ST-72-20 | Zwei manuelle Mitglieder ohne ClubDesk-ID speichern | Beide erfolgreich; ClubDesk-ID bleibt pro Verein eindeutig | Bestanden |

DEV-Abnahme: 06.12.2026, ST-72-01 bis ST-72-20 bestanden (durch Anwenderin bestätigt). UI-Nachprüfung: programminterne Dialoge, Pflichtfelder und automatisches Scrollen bestanden.

Zusätzliche Nachprüfung ST-72-21: Herkunftsfilter Alle / Manuell / ClubDesk, kombinierbar mit bestehenden Filtern; bestanden (durch Anwenderin bestätigt am 06.12.2026).  DEMO-Abnahme: ausstehend, vor Release V2.0.0.

Bei Fehlern: Test-ID, tatsächliches Ergebnis und Nachprüfung dokumentieren. Keine Freigabe vor bestandener CI und DEV-Abnahme.
