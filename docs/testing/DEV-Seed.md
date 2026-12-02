# DEV-Testdaten (Issue #145)

## Umgebung und Sicherheit

DEV verwendet ausschliesslich die Datenbank `clubmatiq_dev` und den Benutzer `clubmatiq_dev_user` mit genau einer Rolle: `readWrite` auf dieser Datenbank. DEMO, TEST und PROD bleiben getrennt. Das Script prüft sowohl die lokale Konfiguration als auch die tatsächlich authentifizierten Rollen.

In der lokalen, nicht versionierten .env müssen MONGODB_DB_NAME und MONGODB_URI passend eingerichtet sein. Für jeden der beiden Vereine werden vier unterschiedliche Passwörter mit mindestens 16 Zeichen benötigt:

- DEV_PASSWORD_MUSTERHAUSEN_ADMIN
- DEV_PASSWORD_MUSTERHAUSEN_MATERIALVERANTWORTLICH
- DEV_PASSWORD_MUSTERHAUSEN_LEITER
- DEV_PASSWORD_MUSTERHAUSEN_MITGLIED
- DEV_PASSWORD_MUSTERHAUSEN_KASSIER
- DEV_PASSWORD_BEISPIELDORF_ADMIN
- DEV_PASSWORD_BEISPIELDORF_MATERIALVERANTWORTLICH
- DEV_PASSWORD_BEISPIELDORF_LEITER
- DEV_PASSWORD_BEISPIELDORF_MITGLIED
- DEV_PASSWORD_BEISPIELDORF_KASSIER

Keine echten Zugangsdaten versionieren. Die Benutzeradressen folgen dem Muster rolle@vereinskennung.dev.clubmatiq.example. Die ClubDesk-Integration ist deaktiviert.

## Kommandos

| Kommando | Wirkung |
| --- | --- |
| npm run db:seed:dev | Schreibfreie Vorschau |
| npm run db:seed:dev -- --apply | Erstbefüllung; vorhandene Seed-Vereine werden übersprungen |
| npm run db:reset:dev | Schreibfreie Reset-Vorschau |
| npm run db:reset:dev -- --apply --confirm=clubmatiq_dev | Löscht die Inhalte der erlaubten DEV-Collections und erstellt die Seed-Daten neu |

Vor einem Reset DEV-Backup erstellen und Zieldatenbank kontrollieren. Ein Reset löscht auch manuell erfasste DEV-Daten und Sessions. Unbekannte Collections verhindern den Reset. Löschungen, Befüllung und Konsistenzprüfung erfolgen in einer Transaktion. Eine wiederholte Befüllung ist keine Reparatur teilweise gelöschter Seed-Daten.

## Vorgesehene Testdaten

Zwei fiktive Vereine (Musterhausen und Beispieldorf), zehn Benutzer, 80 Artikel, 200 Artikelvarianten, 80 Mitglieder, Stammdaten, Ausleihen, Verkäufe mit Erstbezug und Rabatten, Teilzahlungen, Retouren, Stornierungen, Gutschriften, Sammelbestellungen, Schadensmeldungen, Lagerjournal, acht Inventuren und Inventarbewertungen. Die Mengen sind Sollwerte, keine bestätigten Ergebnisse eines Datenbanklaufs.

## Abnahme

| ID | Prüfung | Status |
| --- | --- | --- |
| ST-145-01 | Falsche Datenbank und Benutzer ablehnen | Sicherheitstests lokal gemäss Rückmeldung bestanden |
| ST-145-02 | Ungültige Reset-Parameter ablehnen | Sicherheitstests lokal gemäss Rückmeldung bestanden |
| ST-145-03 | Dry-Run ohne Änderungen | Offen |
| ST-145-04 | Beide Vereine vollständig befüllt | Offen |
| ST-145-05 | Wiederholung ohne Dokumentänderungen | Offen |
| ST-145-06 | Mandantentrennung und Bestandsabgleich | Offen |
| ST-145-07 | Rechnungen, Gutschriften und Reservierungen | Offen |
| ST-145-08 | Inventuren und Protokolle | Offen |
| ST-145-09 | Zusätzliche DB-Rechte ablehnen | Offen |
| ST-145-10 | Unbekannte Collection verhindert Reset | Offen |
| ST-145-11 | Vollständiger Rollback bei Schreibfehler | Offen |
| ST-145-12 | Bestätigter Reset und manuelle UI-Abnahme | Offen |

Die authentifizierten MongoDB-Integrationstests sind implementiert, aber noch nicht ausgeführt. Die CI-Einrichtung der separaten Instanz steht aus. Kein produktiver Einsatz und keine Freigabe allein aufgrund dieser Dokumentation.
