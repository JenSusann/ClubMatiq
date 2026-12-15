# Technischer Abnahmeplan

Historischer Ausgangsstand: V1.0.0 (02.12.2026). Versionsbezogene Nachweise bleiben erhalten; spätere Stände werden in diesem Dokument ergänzt.

Stand 02.12.2026. Vorbereitung, keine Testausführung. Grundlage: Issues #30, #40, #41, #54 und README 3.5. Arbeitsanleitung system-abnahme gelesen (Blob 9e8996dfdb62788e388450577ebc8e48742162ce); Anwendung hier auf Testplanung beschränkt.

## Rahmen

Separate Demo mit fiktiven Daten verwenden; vor Beginn tatsächlich bereitgestellten Commit, URL, Datum, Browser, Gerät, Rolle und Testdaten festhalten. Keine produktiven Bestände verändern. Registrierung nur in freigegebener Testumgebung. Testdaten nach Freigabe zurücksetzen.

| ID | Issue | Aufgabe / Aktion | Erwartung |
|---|---|---|---|
| E2E-01 | #30 | Demo öffnen, anmelden | Seite erreichbar, richtige Rolle |
| E2E-02 | #30 | Testartikel erfassen, neu laden | Daten persistent, richtige Menge |
| E2E-03 | #30 | Ausleihe und Teilrückgabe erfassen | Bestand und offene Menge korrekt |
| E2E-04 | #30 | Testverein registrieren | Konto und Verein korrekt angelegt |
| E2E-05 | #30/#41 | Mit eingeschränkter Rolle administrative Aktion versuchen | Zugriff verweigert, keine Änderung |
| E2E-06 | #41 | Abmelden, geschützte Seite erneut öffnen | Kein Zugriff ohne neue Anmeldung |
| MOB-01 | #40 | Dashboard und Navigation bei 360 und 390 CSS-Pixeln | Bedienbar, kein unbeabsichtigter Seitenüberlauf |
| MOB-02 | #40 | Artikel suchen und erfassen, 768 CSS-Pixel | Felder und Aktionen erreichbar |
| MOB-03 | #40 | Inventur und breite Tabelle per Touch bedienen | Gezieltes Tabellenscrollen, keine verdeckten Aktionen |
| A11Y-01 | #54 | Anmeldung, Inventar, Ausleihe und Verkauf nur per Tastatur | Kernaktionen erreichbar, sichtbarer Fokus |
| A11Y-02 | #54 | Dialog öffnen und schliessen | Logischer Fokuswechsel und Rückkehr |
| A11Y-03 | #54 | Ungültige Eingabe und Erfolgsmeldung mit Screenreader prüfen | Verständliche Meldungen und Feldbezug |
| A11Y-04 | #54 | Textkontrast, Überschriften, zugängliche Namen prüfen | Befunde dokumentiert; keine pauschale WCAG-Freigabe |

## Protokoll je Ausführung

| Feld | Eintrag |
|---|---|
| Test-ID / Datum / Person (Kürzel) | offen |
| Version / URL / Gerät / Browser / Rolle | offen |
| Vorbedingung und Testdaten | offen |
| Tatsächliches Ergebnis | offen |
| Status (bestanden / fehlgeschlagen / blockiert) | nicht ausgeführt |
| Screenshot oder Log / Folgeissue / Nachprüfung | offen |

Alle 13 Fälle sind geplant, nicht ausgeführt. SEC-01 und weitere Sicherheitskorrekturen werden separat bearbeitet; siehe [Sicherheitsreview](Qualitaetsnachweise.md). Historische Demo-Abnahme vom 27.11.2026 ist kein neuer V1-Nachweis.
