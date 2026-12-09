# Artikelbezogene Massenpreiskorrektur (#206)

## Architektur

Die Oberfläche /vereinskleider/preiskorrekturen verwendet die API /api/vereinskleider/preiskorrekturen mit den Endpunkten vorschau, vorbereiten, ausfuehren, status und zukunftspreise. Die serverseitigen Module vereinskleider-preiskorrektur* trennen historische Preisermittlung, Belegzuordnung, Buchungsplan, offene Verkäufe, Teilrechnungssaldi und Gutschriften.

## Ablauf und Datenintegrität

1. Vorschau: historische Verkäufe anhand Artikel, Grösse, Preis und Zeitraum auswählen; Nettodifferenz aus historischen Rabattinformationen berechnen. Unklare Zuordnungen nicht buchen.
2. Vorbereitung: Fingerabdruck und Ausschlüsse prüfen; Auftrag und Buchungsplan mandantengebunden speichern.
3. Ausführung: ausdrückliche Bestätigung, erneute Prüfung der Datenbasis und transaktionale Buchung. Dieselbe Auftrags-ID darf keine zweite Gutschrift erzeugen.
4. Status: Auftrag anhand ID im Sitzungsverein abrufen. Gutschrift-PDF über ursprüngliche Rechnungs-ID und Gutschrift-ID öffnen.
5. Zukunftspreise: separate Bestätigung und Prüfung der bisherigen Preise; nur mit Finanz- und Inventarbearbeitungsrecht.

Collection vereinskleider_preiskorrekturauftraege speichert Auftragsstatus, Plan und Referenzen. Gutschriften vom Typ preiskorrektur enthalten Positionskorrekturen und Auftragsreferenz. Offene und teilweise verrechnete Verkäufe führen Korrekturhistorien. Originalrechnungen bleiben erhalten. Keine Lagerbewegung und keine automatische Auszahlung.

## Grenzen

Automatische Nachbelastungen bei Preiserhöhungen sind nicht Bestandteil der Buchung. Nicht eindeutig rekonstruierbare historische Rabatte, Belegzuordnungen und Korrekturketten müssen vor Buchung geklärt werden. Bei veralteter Vorschau neuen Auftrag vorbereiten. Bei unklarem Netzwerkresultat zuerst Auftragsstatus prüfen.

## Release und Betrieb

- CI inklusive kombinierter Coverage unverändert bestehen.
- DEV-Seed zunächst ohne Apply prüfen; erst danach gezielt anwenden. Kein Reset ohne ausdrückliche Freigabe.
- ST-206 in DEV durchführen und tatsächliche Ergebnisse dokumentieren.
- PR #211 erst nach erfolgreicher Abnahme integrieren.
- DEMO-Seed und DEMO-Abnahme vor Veröffentlichung V2.0.0 durchführen.
- Vor produktiver Veröffentlichung Backup und bestehende Release-Checkliste beachten.

Die Abnahme ist zum Zeitpunkt dieser Dokumentation noch offen. Keine produktiven Datenänderungen durch diese Dokumentation.
