# ST-215 – Bestellbemerkungen

Issue #215 | V2.0.0 | DEV / DEMO

Voraussetzung: Admin, mindestens eine Vereinskleiderbestellung mit mehrzeiliger Bemerkung und eine ältere Bestellung ohne Bemerkung.

| ID | Durchführung | Erwartung | DEV | DEMO |
|---|---|---|---|---|
| ST-215-01 | Bestellung mit Bemerkung erfassen, Übersicht neu laden | Originaltext sichtbar | Bestanden | Offen |
| ST-215-02 | Nach einem Wort der Bemerkung suchen | Passende Bestellung erscheint | Bestanden | Offen |
| ST-215-03 | Teilmenge und Rest übergeben | Bemerkung in Übersicht und Übergabehistorie erhalten | Bestanden | Offen |
| ST-215-04 | Andere Bestellung mit Grund stornieren | Ursprüngliche Bemerkung und Stornierungsgrund getrennt sichtbar | Bestanden | Offen |
| ST-215-05 | Alte Bestellung ohne Bemerkung öffnen | Keine leere Bemerkungsanzeige, kein Fehler | Bestanden | Offen |
| ST-215-06 | Gefilterte Bestellungen als Excel exportieren | Bemerkung in Bestellpositionen und Verkaufsvorgängen, bisherige Beträge unverändert | Bestanden | Offen |
| ST-215-07 | Lange und mehrzeilige Bemerkung prüfen | Lesbarer Umbruch ohne Überlagerung | Bestanden | Offen |
| ST-215-08 | Mit zweitem Verein und Mitglied prüfen | Keine fremden Bemerkungen, bestehende Rechte unverändert | Bestanden | Offen |
| ST-215-09 | Lieferantenbestellung mit Bemerkung öffnen und Einzel-PDF erzeugen | Bestehende Bemerkungsanzeige bleibt erhalten | Bestanden | Offen |

Keine Änderung an Lager-, Zahlungs- oder Buchungslogik. Gesamt-PDF für Lieferanten fasst Artikel zusammen; individuelle Verkaufsbemerkungen werden nicht automatisch an Lieferanten weitergegeben.

DEV: 9/9 am 10.12.2026 durch Anwenderin bestätigt (Sammelbestätigung). DEMO beim Release ausstehend.
