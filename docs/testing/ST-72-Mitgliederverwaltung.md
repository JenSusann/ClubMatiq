# Abnahmetestprotokoll – Issue #72

Version: V2.0.0 · Umgebung: DEV, später DEMO · Status: ausstehend

Voraussetzungen: Indexmigration erfolgreich, Seed ausgeführt, Administrator angemeldet. Ausschliesslich Testdaten verwenden.

| ID | Durchführung | Erwartetes Ergebnis | Ergebnis |
|---|---|---|---|
| ST-72-01 | Mitglied mit Vor- und Nachnamen ohne ClubDesk-ID erstellen | Mitglied erscheint als Manuell mit stabiler ID | Offen |
| ST-72-02 | Pflichtfelder leer lassen | Keine Speicherung | Offen |
| ST-72-03 | Identischen Namen erneut erfassen, Warnung abbrechen | Keine Dublette gespeichert | Offen |
| ST-72-04 | Identischen Namen erneut erfassen und bestätigen | Separates Mitglied mit eigener ID | Offen |
| ST-72-05 | Adresse und aktive Riege ändern | Änderungen bleiben nach Neuladen erhalten | Offen |
| ST-72-06 | Mitglied deaktivieren und reaktivieren | Aktivfilter und Verkaufsauswahl berücksichtigen Status | Offen |
| ST-72-07 | ClubDesk-CSV erneut importieren | Manuelle Mitglieder und Erstbezugsdaten bleiben erhalten | Offen |
| ST-72-08 | Seed-Mitglieder nach Erstbezugsstatus filtern | Verfügbare, beanspruchte und nicht berechtigte Ansprüche korrekt angezeigt | Offen |
| ST-72-09 | Verfügbaren Erstbezug manuell beanspruchen | Status und Datum aktualisiert; kein Verkauf oder Lagerabgang | Offen |
| ST-72-10 | Manuell beanspruchten Erstbezug freigeben | Anspruch erneut verfügbar | Offen |
| ST-72-11 | Beanspruchten Erstbezug im Verkauf erneut anwenden | Server verweigert doppelten Erstbezug; keine Bestandsänderung | Offen |
| ST-72-12 | Freigegebenen Erstbezug im Verkauf anwenden | Berechtigter Erstbezug erfolgreich; Status und Verkaufsreferenz sichtbar | Offen |
| ST-72-13 | Erstbezug mit aktivem Verkauf freigeben | Freigabe blockiert; Verkaufsdaten unverändert | Offen |
| ST-72-14 | Erstbezugsstatus eines ClubDesk-Mitglieds ohne Verkauf ändern | Änderung und Rücknahme möglich | Offen |
| ST-72-15 | Nicht berechtigtes oder inaktives Mitglied prüfen | Kein neuer Erstbezug möglich | Offen |
| ST-72-16 | Als Benutzer ohne Mitgliederverwaltungsrecht zugreifen | Zugriff und Mutation verweigert | Offen |
| ST-72-17 | Fremde Mitglieder-ID über API ändern | Zugriff verweigert; fremder Datensatz unverändert | Offen |
| ST-72-18 | Zwei parallele Beanspruchungen desselben Anspruchs auslösen | Höchstens eine erfolgreich; keine doppelte Beanspruchung | Offen |
| ST-72-19 | Änderungshistorie in DEV-Datenbank kontrollieren | Anspruch, Aktion, Datum und Benutzer nachvollziehbar | Offen |
| ST-72-20 | Zwei manuelle Mitglieder ohne ClubDesk-ID speichern | Beide erfolgreich; ClubDesk-ID bleibt pro Verein eindeutig | Offen |

DEV-Abnahme: ausstehend. DEMO-Abnahme: ausstehend, vor Release V2.0.0.

Bei Fehlern: Test-ID, tatsächliches Ergebnis und Nachprüfung dokumentieren. Keine Freigabe vor bestandener CI und DEV-Abnahme.
