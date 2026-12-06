# Passwort zurücksetzen – V2.0.0 (Issue #88)

## Bedienung
Auf der Anmeldung «Passwort vergessen» wählen und die hinterlegte E-Mail-Adresse eingeben. Bei identischer E-Mail-Adresse in mehreren Vereinen zusätzlich die Vereins-ID eingeben (bei der Vereinsadministration erfragen). Die Rückmeldung ist unabhängig davon, ob ein Konto gefunden wurde. Bei einem berechtigten Konto und funktionierendem Vereins-Mailversand wird ein Link zugestellt. Dieser gilt 30 Minuten. Nur der neueste Link ist gültig. Das neue Passwort muss 12 bis 1024 Zeichen umfassen, sich vom bisherigen unterscheiden und zweimal eingegeben werden. Nach erfolgreicher Änderung erneut anmelden. Bei fehlender E-Mail die Vereinsadministration kontaktieren.

## Betrieb und Deployment
- Serverseitige Umgebungsvariable `PASSWORD_RESET_BASE_URL` auf die vertrauenswürdige HTTPS-Origin der jeweiligen Umgebung setzen (ohne Pfad, Query oder Fragment). Lokal ist HTTP für localhost bzw. 127.0.0.1 ausserhalb der Produktion zulässig.
- Vereinsbezogenen Mailprovider konfigurieren und Testversand prüfen. Keine globale Ersatzkonfiguration. Passwort-Reset unterstützt SMTP, Microsoft 365 und ausdrücklich vom Verein ausgewähltes Resend. Resend verwendet die vorhandenen zentralen Umgebungsvariablen RESEND_API_KEY und RESEND_FROM_EMAIL; ohne explizite Auswahl erfolgt kein Versand.
- Datenbankschema inklusive Reset-Hash-Index, Ablaufdatum-Index und TTL-Index der Rate-Limits mit dem bestehenden Initialisierungsskript je Zielumgebung abgleichen.
- Demo: Reset deaktiviert. Keine echten Reset-Mails aus der Demo.
- Keine Tokens, Passwörter oder Mail-Zugangsdaten in Logs oder Testnachweisen speichern.
- Abgelaufene eingebettete Reset-Daten werden bei neuer Ausstellung bereinigt. Keinen TTL-Index auf Benutzerdokumente setzen.

## Sicherheitsgrenzen
Die Mindestantwortdauer von 1,5 Sekunden reduziert einfache Timing-Unterschiede, garantiert jedoch keine Ununterscheidbarkeit bei langsamen Mailprovidern. Vor Freigabe Timing-Schutz weiter prüfen; eine dauerhaft gespeicherte asynchrone Verarbeitung wäre eine mögliche Architektur. Keine ungesicherten Hintergrund-Promises in Serverless-Funktionen verwenden. Mehrdeutige E-Mail-Zuordnungen ohne Vereins-ID werden neutral abgelehnt. Eine optionale Vereins-ID grenzt die Suche ein. Die reguläre Registrierung erzwingt einen global eindeutigen E-Mail-Index; identische Adressen sind daher im regulären Betrieb nicht vorgesehen. Vor Freigabe den Index in der Zielumgebung verifizieren.

## Manuelle Abnahme (offen)
| ID | Prüfung | Erwartung |
|---|---|---|
| ST-88-01 | Anmeldung und Reset-Link | Formular erreichbar |
| ST-88-02 | Aktives Konto mit Mailprovider | Reset-Mail erhalten |
| ST-88-03 | Unbekanntes/deaktiviertes Konto | Gleiche neutrale Rückmeldung, keine Mail |
| ST-88-04 | Neuer Link angefordert | Alter Link ungültig |
| ST-88-05 | Link nach 30 Minuten | Abgelehnt |
| ST-88-06 | Ungültiges oder bisheriges Passwort | Keine Änderung |
| ST-88-07 | Gültiges neues Passwort | Anmeldung nur mit neuem Passwort möglich |
| ST-88-08 | Zweite Nutzung desselben Links | Abgelehnt |
| ST-88-09 | Zweiter Browser mit bestehender Sitzung | Sitzung invalidiert |
| ST-88-10 | Vereins-Mailprovider nicht verfügbar | Neutrale Rückmeldung |
| ST-88-11 | Demo | Kein Reset-Versand |
| ST-88-12 | Rate-Limits | Weitere Anfragen begrenzt |
| ST-88-13 | Browser-Netzwerk und URL | Token nicht in Query, keine Weitergabe per Referrer |
| ST-88-14 | Erfolgreicher Reset | Sicherheitsbenachrichtigung erhalten |
| ST-88-15 | Vergleich Antwortzeiten | Keine belastbare Kontounterscheidung; separat messen |
| ST-88-17 | Explizit ausgewähltes Resend und fehlende Mailkonfiguration | Versand nur bei expliziter Auswahl und gültigen Zugangsdaten |
| ST-88-16 | Vereins-ID passend oder unpassend; Mehrdeutigkeit nur im isolierten Test | Nur eindeutig zugeordnetes Konto erhält einen Reset-Link |

Automatisierte Prüfung: npm run check, npm test, npm run test:integration. Integration ausschliesslich gegen clubmatiq_test. CI #1364 (Commit ff18db2): Code Quality & Tests, Integration Tests & Coverage, DEV Seed Security Tests und Combined Coverage bestanden. https://github.com/JenSusann/ClubMatiq/actions/runs/47656861672. Nachfolgende Änderungen erneut prüfen; manuelle Abnahme offen.
