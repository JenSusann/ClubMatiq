# ST-212 – Rollenbasiertes Dashboard

Zielrelease V2.0.0. DEV und DEMO getrennt abnehmen. Keine produktiven Daten verändern.

## Abnahme

| Test | Erwartung | DEV | DEMO |
| --- | --- | --- | --- |
| ST-212-01 | Mitglied: nur eigene aktive Meldungen, Materialsuche und Meldungen; keine QR-Code-Erstellung; keine Bestandszahlen. | Bestanden vor QR-Korrektur | Offen |
| ST-212-02 | Leiter: Bestand, offene Ausleihen, eigene Meldungen; keine Mindestbestands- oder Finanzzahlen. | Bestanden vor QR-Korrektur | Offen |
| ST-212-03 | Materialverantwortlich: Artikel, Bestand, Ausleihen, Meldungen, Mindestbestand, Bestellungen und Inventuren. | Bestanden vor QR-Korrektur | Offen |
| ST-212-04 | Kassier: offene und bezahlte Rechnungen, Gutschriften, direkter Verrechnungslink; keine operativen Kennzahlen. | Bestanden vor QR-Korrektur | Offen |
| ST-212-05 | Admin: kombinierte Übersicht; alle fünf Vorschaurollen wechseln; eigene Meldungen entsprechen dem Admin-Konto. | Bestanden vor QR-Korrektur | Offen |
| ST-212-06 | Echte Konten beider DEV-Vereine: keine fremden Daten; direkte geschützte API-Aufrufe bleiben gesperrt. | Bestanden vor QR-Korrektur | Offen |
| ST-212-07 | Aktualisieren, Nullwerte, Fehlerzustand, mobile Ansicht und Links prüfen. | Bestanden vor QR-Korrektur | Offen |

## Technik

- src/routes/dashboard/+page.server.ts: Abfragen nach tatsächlicher Sitzungsrolle, alle Filter mit vereinId, eigene Meldungen mit gemeldetVonId.
- src/routes/dashboard/+page.svelte: Darstellung nach tatsächlicher Rolle bzw. Admin-Vorschau. Vorschau ist keine Autorisierungsquelle.
- Finanzkennzahlen zählen Belege, keine CHF-Summen. Bestehende Rechte bleiben unverändert.
- tests/unit/dashboard-rollen.test.ts: sieben Fälle mit simulierten Datenbankzugriffen.
- Echte MongoDB-Integration und manuelle Abnahme noch ausstehend.
- CI und Coverage nach Durchführung dokumentieren.

DEV: Alle sieben Tests durch Anwenderin bestätigt. QR-Code-Erstellung anschliessend auf Admin und Materialverantwortliche eingeschränkt; gezielte Nachprüfung offen.
