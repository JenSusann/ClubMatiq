# Vereinskleider – Excel-Export (#169)

## Verwendung
Vereinskleider → Bestellungen: bestehende Filter verwenden und gefilterte Bestellungen als Excel exportieren. Bestell-Excel exportiert alle Bestellpositionen des jeweiligen Vorgangs.

In der Verkaufshistorie unter Anzeigen → Verkauf als Excel können auch Direktverkäufe und gemischte Verkäufe einzeln mit sechs Tabellenblättern exportiert werden. Der gefilterte Gesamtexport verwendet denselben Generator mit sechs Tabellenblättern und berücksichtigt die aktuellen Filter über alle Ergebnisseiten. Maximal 5000 Positionen.

## Technische Umsetzung
POST /api/vereinskleider/bestellungen/excel erwartet `{ positionen: [{ vorgangId, positionsIndex }] }`. Die Indizes sind nullbasiert. Maximal 5000 eindeutige Positionen. Berechtigung: verkauf:verwalten. Alle Datenbankabfragen sind auf den angemeldeten Verein eingeschränkt. Der Export ist lesend; die Antwort wird nicht gecacht.

| Tabellenblatt | Umfang |
|---|---|
| Bestellpositionen | Ausgewählte Positionen |
| Verkaufsvorgänge | Vollständige zugehörige Vorgänge, einmal je ID |
| Rechnungen | Vollständige zugehörige Rechnungen, einmal je ID |
| Stornierungen | Ausgewählte Positionen |
| Retouren | Ausgewählte Positionen |
| Gutschriften | Vollständige zugehörige Gutschriften, einmal je ID |

Geldbeträge sind numerisch in CHF; unbekannte Beträge bleiben leer. Historische Rabatte ohne eindeutige Positionszuordnung werden nicht geschätzt. Datum in Europe/Zurich. Beträge verschiedener Tabellenblätter nicht addieren: Sie stellen unterschiedliche Sichten auf dieselben Geschäftsvorgänge dar.

## Manuelle Abnahme

| ID | Prüfung | Erwartung |
|---|---|---|
| ST-169-01 | Einzelbestellung exportieren | XLSX öffnet sich, alle Bestellpositionen des Vorgangs vorhanden |
| ST-169-02 | Mitglied, Artikel, Grösse, Zeitraum und Status filtern | Positionsblatt entspricht gefilterter Übersicht |
| ST-169-03 | Keine Treffer | Export deaktiviert |
| ST-169-04 | Regelrabatt und manueller Rabatt | Beträge entsprechen gespeicherten Zuordnungen |
| ST-169-05 | Kostenloser Erstbezug | Bekannter Nettobetrag 0, Anspruch nachvollziehbar |
| ST-169-06 | Offener Preis | Unbekannte Beträge leer |
| ST-169-07 | Teilrechnungen und Zahlungen | Jeder Beleg einmal, Beträge korrekt |
| ST-169-08 | Teilstornierung | Mengen und Stornohistorie nachvollziehbar |
| ST-169-09 | Retoure und Gutschrift | Beträge und Rückerstattungen korrekt, keine doppelten Belege |
| ST-169-10 | Benutzer ohne Verkaufsrecht | Export nicht zugänglich, API verweigert Zugriff |
| ST-169-11 | Export wiederholen | Keine Änderung an Verkauf oder Lagerbestand |
| ST-169-12 | Kleine Bildschirmbreite | Filter und Export bedienbar |
| ST-169-13 | Programmhilfe öffnen | Export und Umfang der Finanzbelege erklärt |

| ST-169-14 | Einzel-Excel in der Verkaufshistorie | Direktverkauf und gemischter Verkauf vollständig exportiert |

ST-169-01 bis ST-169-13 gemäss Anwenderbestätigung bestanden. ST-169-14: alle neun Nachprüfungen gemäss Anwenderbestätigung bestanden. CI #1175 erfolgreich (5cbfe6d); abschliessende Dokumentations-CI ausstehend.
