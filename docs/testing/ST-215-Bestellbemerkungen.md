# ST-215 – Bestellbemerkungen

Issue #215 | V2.0.0 | DEV / DEMO

Voraussetzung: Admin, mindestens eine Vereinskleiderbestellung mit mehrzeiliger Bemerkung und eine ältere Bestellung ohne Bemerkung.

| ID | Durchführung | Erwartung | DEV | DEMO |
|---|---|---|---|---|
| ST-215-01 | Bestellung mit Bemerkung erfassen, Übersicht neu laden | Originaltext sichtbar | Offen | Offen |
| ST-215-02 | Nach einem Wort der Bemerkung suchen | Passende Bestellung erscheint | Offen | Offen |
| ST-215-03 | Teilmenge und Rest übergeben | Bemerkung in Übersicht und Übergabehistorie erhalten | Offen | Offen |
| ST-215-04 | Andere Bestellung mit Grund stornieren | Ursprüngliche Bemerkung und Stornierungsgrund getrennt sichtbar | Offen | Offen |
| ST-215-05 | Alte Bestellung ohne Bemerkung öffnen | Keine leere Bemerkungsanzeige, kein Fehler | Offen | Offen |
| ST-215-06 | Gefilterte Bestellungen als Excel exportieren | Bemerkung in Bestellpositionen und Verkaufsvorgängen, bisherige Beträge unverändert | Offen | Offen |
| ST-215-07 | Lange und mehrzeilige Bemerkung prüfen | Lesbarer Umbruch ohne Überlagerung | Offen | Offen |
| ST-215-08 | Mit zweitem Verein und Mitglied prüfen | Keine fremden Bemerkungen, bestehende Rechte unverändert | Offen | Offen |
| ST-215-09 | Lieferantenbestellung mit Bemerkung öffnen und Einzel-PDF erzeugen | Bestehende Bemerkungsanzeige bleibt erhalten | Offen | Offen |

Keine Änderung an Lager-, Zahlungs- oder Buchungslogik. Gesamt-PDF für Lieferanten fasst Artikel zusammen; individuelle Verkaufsbemerkungen werden nicht automatisch an Lieferanten weitergegeben.
