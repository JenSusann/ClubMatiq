# ST-126 – ClubDesk-Gruppenzuordnung

DEV-Abnahme: 06.12.2026, 9/9 bestanden gemäss Anwenderbestätigung. Keine Bemerkungen. DEMO-Abnahme vor Release V2.0.0.

| Test | Erwartung | Status |
| --- | --- | --- |
| ST-126-01 | Riege wählen; bestehende Zuordnung derselben Gruppe und Funktion zu dieser Riege fehlt in der Auswahl. | Bestanden |
| ST-126-02 | Andere Funktion derselben Gruppe bleibt separat auswählbar. | Bestanden |
| ST-126-03 | Dieselbe Gruppe und Funktion einer anderen aktiven Riege zuordnen. | Bestanden |
| ST-126-04 | Nach Speichern verschwindet die Kombination ohne Neuladen der Seite. | Bestanden |
| ST-126-05 | Nach Entfernen erscheint die Kombination wieder. | Bestanden |
| ST-126-06 | Suche nach Gruppe und Funktion, Gross-/Kleinschreibung und leere Trefferliste prüfen. | Bestanden |
| ST-126-07 | Riegenwechsel und Suchänderung setzen alte Gruppenauswahl zurück. | Bestanden |
| ST-126-08 | Hinweis zur automatischen Mitgliederzuordnung stimmt mit Mitgliederübersicht überein. | Bestanden |
| ST-126-09 | Bestehende Zuordnungen und Riegenverwaltung bleiben unverändert funktionsfähig. | Bestanden |

Keine Datenbankmigration erforderlich. Bestehende API und Eindeutigkeitsregel (Verein, Gruppe, Funktion, Riege) bleiben unverändert.
