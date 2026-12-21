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

## V2.0.0 – Release-Regression (15.12.2026)

Geplant, nicht ausgeführt. Bestehende ST-Fälle gemäss [Systemabnahme](System-Abnahmetestprotokoll.md) wiederverwenden; keine zweite Testfallliste pflegen.

| ID | Prüfschwerpunkt | Erwartung |
|---|---|---|
| E2E-07 | Rollenwechsel, Einladungen, Sessionwiderruf und direkte API | Rechte serverseitig wirksam, keine fremden Daten |
| E2E-08 | Verkauf, Teilrechnung, Massenpreiskorrektur und Gutschrift | Beträge und Historie konsistent, Lager unverändert durch Preiskorrektur |
| E2E-09 | Bestellformular und Lieferantenbestellungsentwurf | PDF korrekt, Entwurf bearbeitbar, keine unbeabsichtigte Buchung |
| E2E-10 | Passwort-Reset | ST-88-18 separat im PROD-Zieldeployment; DEMO ohne Versand |
| MOB-04 | Rollenverwaltung, Dashboard, Hilfe-Center | Navigation, Dialoge und Tabellen bedienbar |
| A11Y-05 | Klappbare Rechtegruppen und Hilfeartikel | Tastaturbedienung, sichtbarer Fokus und verständliche Beschriftungen |

Vor Freigabe vollständigen Sicherheits-Audit und Regression dokumentieren. Keine produktiven Testbuchungen ohne Freigabe.

### Finale V2-Nachprüfung (21.12.2026)

Keine erneute Gesamtabnahme der bereits bestätigten ST-Fälle erforderlich, sondern gezielte Regression am finalen Kandidaten in DEV und veröffentlichter DEMO mit fiktiven Daten. Version 2.0.0 im Footer, URL und genaues Commit festhalten. E2E-01–06 sowie E2E-07–10 und HC-12 wiederverwenden; ergänzend Inventarfilter/Archiv, QR-Code, Export und Lieferantenbestellungsentwurf (V1.0.1) prüfen. Je Umgebung `npm run audit:http -- --environment=dev --url=http://localhost:5173 --require-csp` bzw. `npm run audit:http -- --environment=demo --url=https://clubmatiq-demo.netlify.app --require-csp`. Die früheren 7/7-Resultate pro Umgebung bleiben erhalten. Neue Ergebnisse im Systemabnahmetestprotokoll erfassen. ST-40-01/02 und ST-54-01/02 können zusammen mit MOB/A11Y geprüft werden; persönliche Dokumentationsfreigabe und produktiver ST-88-18 bleiben separat.
