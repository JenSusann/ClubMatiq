# ST-206 – Artikelbezogene Massenpreiskorrektur

Version V2.0.0. DEV-Abnahme gemäss manueller Rückmeldung abgeschlossen; DEMO-Abnahme ausstehend. Ausschliesslich Testvereine verwenden. Vor Buchung Rechnungs-PDF, Zahlungsstände und Lagerbestand dokumentieren.

## Testaufbau

DEV-/DEMO-Seed enthält Hoodie, Grösse M, CHF 55, vier Verkäufe ST-206 Test 1–4 mit sieben Stück (2, 1, 3, 1). Die ersten zwei sind verrechnet, der erste bezahlt. Zielpreis CHF 45. Erwartet: CHF 30 Gutschriften (CHF 20 bezahlt, CHF 10 offen), CHF 40 offene Preiskorrekturen, total CHF 70. Separate Verkäufe für Rabatt, Retoure und Teilrechnung vorbereiten. Seed nur in der jeweiligen Testumgebung anwenden; bestehende Buchungen nicht ohne ausdrückliche Reset-Freigabe löschen.

| Test | Erwartung | Status |
| --- | --- | --- |
| ST-206-01 | Artikel, Grösse, Zeitraum und Preis filtern; sieben Stück ergeben CHF 70 Nettodifferenz ohne Rabatt. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-02 | Vorschau verändert keine Daten; offene und verrechnete Beträge getrennt sichtbar. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-03 | Verkauf ausschliessen; alle zugehörigen Positionen und Summen werden ausgeschlossen. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-04 | Ohne Bestätigung keine Buchung; ungültige Preise und fehlender Grund werden abgelehnt. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-05 | Offene Verkäufe werden preislich angepasst, ohne Gutschrift. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-06 | Verrechnete Verkäufe erhalten Gutschriften mit Originalrechnungsreferenz und eigenem PDF; Originalrechnung unverändert. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-07 | Bezahlte Rechnung zeigt Rückerstattungsanspruch; keine automatische Auszahlung. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-08 | Historischer Prozentrabatt, Fixbetrag und Erstbezug werden berücksichtigt; unklare Fälle bleiben gesperrt. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-09 | Retouren und Stornos werden nicht doppelt gutgeschrieben. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-10 | Teilrechnung: offene und verrechnete Mengen korrekt aufteilen; nächste Tranche übernimmt offene Korrektur. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-11 | Folgekorrektur CHF 45 auf CHF 40 berücksichtigt bereits gebuchte Gutschriften; bei unveränderten Originalrechnungen nach historischem Preis CHF 55 suchen. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-12 | Änderung eines Verkaufs nach Vorschau verhindert veraltete Buchung. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-13 | Wiederaufnahme mit Auftrags-ID und erneuter Ausführungsversuch erzeugen keine doppelten Gutschriften. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-14 | Zukünftige Preise bleiben ohne separate Bestätigung unverändert; bestätigte Auswahl wird angepasst. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-15 | Kassier darf historische Korrektur buchen, aber keine zukünftigen Preise ändern; Mitglied und Leiter erhalten keinen Zugriff. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-16 | Fremder Verein kann weder Auftrag noch Gutschrift lesen oder buchen. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-17 | Lagerbestand und Lagerjournal vor/nach Korrektur identisch. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-18 | Gutschriftenabgleich CSV enthält Preiskorrektur, Betrag und Auftragsreferenz. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-19 | Preiserhöhung wird nicht automatisch gebucht. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-20 | Mehrere Grössen und mobile Darstellung prüfen; PDF-Links und Rechnungsnummern stimmen. | DEV bestanden (09.12.2026); DEMO offen |

## DEV-Zwischenstand 09.12.2026

Manuelle Rückmeldung: CHF 70 Erstkorrektur (CHF 40 offen, CHF 30 Gutschriften), CHF 15 Folgekorrektur, zukünftiger Preis CHF 45 gespeichert. Vorschau, Ausschluss und Bestätigung bestätigt. Einzelne Negativvarianten (ungültige Preise/fehlender Grund) und explizite Zeitraumgrenzen nicht separat protokolliert.

Zusätzliche manuelle Abnahme: separate Historienseite, Systembuttons, Wiederaufnahme, Löschen vorbereiteter Aufträge, Sicherheitsabfrage und Erfolgsmeldung bestätigt. CSV und Sperre für Preiserhöhungen bestätigt. Direkter erneuter API-Ausführungsversuch und automatisierte Historien-/Löschtests nicht separat geprüft.

Abschliessende Rückmeldung der Testerin: sämtliche verbleibenden manuellen DEV-Tests bestanden (ST-206-08/09/10/17/20). Einzelne Testdaten und Beträge dieser Szenarien wurden nicht separat übermittelt.

## Abnahme

DEV: 20/20 gemäss manueller Rückmeldung bestanden. DEMO: offen. Automatisierte CI ersetzt keine manuelle Abnahme. Abweichungen mit Auftrags-ID, erwarteten und tatsächlichen Beträgen dokumentieren.
