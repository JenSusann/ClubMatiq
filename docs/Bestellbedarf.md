# Bestellbedarf

## Zweck und Zugriff

Unter **Vereinskleider → Bestellbedarf** werden offene Mitgliederbestellungen je Artikel und Grösse mit dem Lagerbestand und laufenden Lieferantenbestellungen abgeglichen. Die API benötigt die Berechtigung `verkauf:verwalten`. Daten werden vereinsbezogen geladen.

## Übersicht und Berechnung

- Offen: aktive Bestellmenge abzüglich bereits übergebener Stücke. Stornierungen reduzieren die aktive Bestellmenge.
- Bestand: physischer Lagerbestand der jeweiligen Variante.
- Reserviert: noch nicht übergebene, für Kunden reservierte Stücke. Diese sind im physischen Bestand enthalten.
- Frei: Bestand abzüglich einer Anprobierreserve und reservierter Stücke, mindestens null.
- Bestellt: noch nicht eingegangene Mengen bereits ausgelöster Lieferantenbestellungen.
- Entwurf: Mengen vorbereiteter Lieferantenbestellungen.
- Nachbestellen: ungedeckter Kundenbedarf nach Berücksichtigung der Lagerdeckung, ausstehenden Lieferungen und Entwürfe, mindestens null.

Reservierungen werden nur bis zur tatsächlich vorhandenen Lagerdeckung angerechnet. Grössen werden getrennt betrachtet. Fehlende Bestände werden als unbekannt angezeigt; solche Positionen sind nicht für Entwürfe auswählbar.

## Filter und Excel

Die Übersicht lässt sich nach Artikel, Kategorie, Grösse, Lieferant und verbleibendem Nachbestellbedarf filtern. **Excel exportieren** lädt die aktuellen serverseitigen Daten mit denselben Filterparametern als `ClubMatiq_Bestellbedarf.xlsx`. Mengen sind numerisch, unbekannte Bestände ausdrücklich gekennzeichnet. Zwischen Anzeige und Export können sich Daten ändern.

## Lieferantenbestellungsentwurf

1. Positionen mit Nachbestellbedarf und demselben Standardlieferanten auswählen.
2. **Entwurf vorbereiten** öffnen.
3. Mengen prüfen und bei Bedarf reduzieren; optional einen anderen Vereinslieferanten auswählen.
4. **Entwurf speichern**. Es erfolgt kein automatischer Versand.
5. Die Übersicht wird aktualisiert. Der Entwurf ist in den Lieferantenbestellungen verfügbar.

Der Server prüft den aktuellen Bedarf erneut. Parallele Entwurfserstellungen werden über eine MongoDB-Transaktion mit einem gemeinsamen Revisionsfeld im Vereinsdokument serialisiert. Der Standardlieferant im Artikelstamm wird nicht geändert.

## Technische Komponenten

- `src/lib/server/bestellbedarf.ts`: zentrale Mengenberechnung.
- `src/lib/server/bestellbedarf-uebersicht.ts`: vereinsbezogene Datenaggregation.
- `src/routes/vereinskleider/bestellbedarf/+page.svelte`: Übersicht und Interaktion.
- `src/routes/api/vereinskleider/sammelbestellungen/+server.ts`: Übersicht und Entwurfserstellung.
- `src/routes/api/vereinskleider/bestellbedarf/excel/+server.ts`: gefilterter Excel-Export.

## Qualitätssicherung

Issue #170, Release v1.0.0. Implementierungsstand dokumentiert; CI, Integrationstests und manuelle Abnahme sind noch nicht bestätigt. Die Abnahmenachweise werden nach Durchführung im System-Abnahmetestprotokoll ergänzt.
