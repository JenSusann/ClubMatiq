# ST-212 – Rollenbasiertes Dashboard

Zielrelease V2.0.0. DEV und DEMO getrennt abnehmen. Keine produktiven Daten verändern.

## Abnahme

| Test | Erwartung | DEV | DEMO |
| --- | --- | --- | --- |
| ST-212-01 | Mitglied: nur eigene aktive Meldungen, Materialsuche und Meldungen; keine QR-Code-Erstellung; keine Bestandszahlen. | Bestanden | Offen |
| ST-212-02 | Leiter: Bestand, offene Ausleihen, eigene Meldungen; keine Mindestbestands- oder Finanzzahlen. | Bestanden | Offen |
| ST-212-03 | Materialverantwortlich: Artikel, Bestand, Ausleihen, Meldungen, Mindestbestand, Bestellungen und Inventuren. | Bestanden | Offen |
| ST-212-04 | Kassier: offene und bezahlte Rechnungen, Gutschriften, direkter Verrechnungslink; keine operativen Kennzahlen. | Bestanden | Offen |
| ST-212-05 | Admin: kombinierte Übersicht; alle fünf Vorschaurollen wechseln; eigene Meldungen entsprechen dem Admin-Konto. | Bestanden | Offen |
| ST-212-06 | Echte Konten beider DEV-Vereine: keine fremden Daten; direkte geschützte API-Aufrufe bleiben gesperrt. | Bestanden | Offen |
| ST-212-07 | Aktualisieren, Nullwerte, Fehlerzustand, mobile Ansicht und Links prüfen. | Bestanden | Offen |

## Technik

- src/routes/dashboard/+page.server.ts: Abfragen nach tatsächlicher Sitzungsrolle oder validierter Admin-Vorschau, alle Filter mit vereinId, eigene Meldungen mit gemeldetVonId.
- src/routes/dashboard/+page.svelte: Darstellung nach tatsächlicher Rolle bzw. Admin-Vorschau. Vorschau ist keine Autorisierungsquelle. Nur Administratoren dürfen den Parameter rolle für die Kennzahlenabfrage verwenden; während des Wechsels werden alte Kennzahlen ausgeblendet.
- Finanzkennzahlen zählen Belege, keine CHF-Summen. Bestehende Rechte bleiben unverändert.
- tests/unit/dashboard-rollen.test.ts: 16 Fälle mit simulierten Datenbankzugriffen.
- Separate echte MongoDB-Integration der Dashboard-Abfragen ausstehend; manuelle DEV-Abnahme bestätigt.
- CI nach QR-Korrektur gemäss Anwenderin grün. DEMO-Abnahme ausstehend.

DEV: Alle sieben Tests durch Anwenderin bestätigt. QR-Code-Erstellung anschliessend auf Admin und Materialverantwortliche eingeschränkt; gezielte Nachprüfung durch Anwenderin bestanden.

Nachprüfung ST-212-05 nach serverseitiger Vorschaukorrektur: offen. CI der Korrektur gemäss Anwenderin grün; neue Vorschautests noch nicht ausgewertet.
