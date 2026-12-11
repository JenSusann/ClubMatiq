# Abnahme #99 – Benutzerdefinierte Rollen

Status: offen. Keine produktive Freigabe. DEV/DEMO enthalten unzugewiesene Beispielprofile; bestehende Standardkonten bleiben unverändert.

| ID | Prüfung | Erwartung | Ergebnis |
|---|---|---|---|
| ST-99-01 | Neuer Verein | Eigene Rollen standardmässig deaktiviert | Offen |
| ST-99-02 | Standardadmin aktiviert Rollenverwaltung | Profile verwaltbar, technische Session-Freigabe separat | Offen |
| ST-99-03 | Profil erstellen, bearbeiten, duplizieren | Name eindeutig, Revision und Rechte korrekt | Offen |
| ST-99-04 | Reservierte Namen und Adminrechte | Server verweigert | Offen |
| ST-99-05 | Profilkonto manuell erstellen | Nur zugewiesene Rechte nach technischer Freigabe | Offen |
| ST-99-06 | Profil per Einladung zuweisen | Annahme prüft Referenz und Freigabe erneut | Offen |
| ST-99-07 | Bestehendes Konto umstellen | Alte Sessions ungültig | Offen |
| ST-99-08 | Inventar Leseteam | Nur erlaubte Ansichten, keine Schreibaktionen oder Preise | Offen |
| ST-99-09 | Ausleih Leseteam | Übersicht ohne Erfassung und Rückgabe | Offen |
| ST-99-10 | Ohne Fachrechte | Keine fachlichen Daten oder Aktionen | Offen |
| ST-99-11 | Rechte während Session entziehen | Nächster Request verweigert | Offen |
| ST-99-12 | Fremde Rollen-ID und direkte API-Aufrufe | Kein mandantenfremder Zugriff | Offen |
| ST-99-13 | Zugewiesenes Profil löschen oder Funktion deaktivieren | Konflikt, keine verwaiste Referenz | Offen |
| ST-99-14 | Rückwechsel Standardrolle | Profilreferenz entfernt, Sessions widerrufen | Offen |
| ST-99-15 | Selbstzuweisung und letzter Admin | Geschützt | Offen |
| ST-99-16 | Zwei parallele Änderungen | Veraltete Revision abgewiesen | Offen |
| ST-99-17 | Alle fünf Standardrollen | Bestehende Funktionen unverändert | Offen |
| ST-99-18 | Audit-Historie | Akteur, Verein, Zeitpunkt, vorher/nachher korrekt | Offen |

Vor ST-99-05 bis ST-99-12 technische Freigabe ausschliesslich in isolierter Testumgebung nach Sicherheitsprüfung. Keine echten Mitgliederdaten verwenden. Ergebnisse und Abweichungen dokumentieren.

DEV-Vorbereitung und Rücknahme: siehe [ROLLEN-BEDIENUNG.md](ROLLEN-BEDIENUNG.md).
