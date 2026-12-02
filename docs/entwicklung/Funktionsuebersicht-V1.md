# Funktionsübersicht V1.0.0

Stand 02.12.2026. Übernommen aus README 10.2 und ergänzt anhand geschlossener V1-Issues. Issue-Status ist kein eigenständiger Deployment- oder Abnahmenachweis. Technische Pfade aus README übernommen, nicht einzeln erneut geprüft.

| Modul | Funktionsumfang | Technische Einbindung |
|---|---|---|
| Dashboard | Zentraler Einstieg und Übersicht | [Dashboard](../../src/routes/dashboard) |
| Inventar | Artikelanlage, Bearbeitung, Suche, Bestände, Grössenvarianten, Archivierung | [Inventar](../../src/routes/inventar), [Artikel-API](../../src/routes/api/artikel) |
| QR-Code | QR-gestützter Artikelzugriff | [QR-Code](../../src/routes/qr-code) |
| Ausleihen | Ausleihen und Rückgaben, Mengen- und Bestandsprüfung | [Ausleihen](../../src/routes/ausleihen), [API](../../src/routes/api/ausleihen) |
| Inventur | Anlegen, Zählen, Abschluss, Korrektur, Zurücksetzen, Stornierung, Korrekturhistorie und PDF | [Inventur](../../src/routes/inventur), [API](../../src/routes/api/inventuren) |
| Inventarbewertung | Übersicht der Inventarwerte und Inventarexport | [Inventarbewertung](../../src/routes/inventarbewertung), [Export](../../src/routes/api/export/inventar) |
| Lagerjournal | Artikelbezogene und übergreifende Lagerbewegungen, Historie und Export | [Lagerjournal](../../src/routes/inventar/lagerbewegungen), [Servermodul](../../src/lib/server/lagerbewegungen.ts), [Export](../../src/routes/api/export/lagerbewegungen) |
| Schadensmeldungen | Meldungen mit Bildanhängen und Bearbeitung | [Meldungen](../../src/routes/meldungen), [Upload](../../src/routes/api/upload) |
| Stammdaten | Kategorien, Lagerorte, Grössen, Lieferanten, Mitglieder und Rabatte | [Stammdaten](../../src/routes/stammdaten) |
| Vereinskleiderbestand | Bestände nach Artikel und Grösse | [Bestand](../../src/routes/vereinskleider/bestand) |
| Vereinskleiderverkauf | Verkauf, Preis- und Rabattverwaltung, Zahlungsarten | [Verkauf](../../src/routes/vereinskleider/verkauf), [API](../../src/routes/api/vereinskleider) |
| Bestellungen | Offene Bestellungen, Preisfestlegung, Teilzahlungen, Übergaben, Stornierungen und Historien | [Bestellungen](../../src/routes/vereinskleider/bestellungen), [API](../../src/routes/api/vereinskleider/bestellungen) |
| Lieferantenbestellungen | Lieferantenbezogene Bestellungen, Wareneingänge und PDF-Ausgabe | [Sammelbestellungen](../../src/routes/vereinskleider/sammelbestellungen), [API](../../src/routes/api/vereinskleider/sammelbestellungen) |
| Verrechnung | Rechnungen, Teilrechnungen, Zahlungsverwaltung, PDF- und Datenexporte | [Verrechnung](../../src/routes/vereinskleider/verrechnung), [API](../../src/routes/api/vereinskleider/verrechnung) |
| Retouren und Gutschriften | Retourenerfassung, Rückerstattungsstatus, Gutschriftenexport und Historie | [Retouren](../../src/routes/vereinskleider/retouren), [Retouren-API](../../src/routes/api/vereinskleider/retouren), [Gutschriften-API](../../src/routes/api/vereinskleider/gutschriften) |
| Verkaufshistorie | Nachvollziehbarkeit vergangener Verkäufe und zugehöriger Vorgänge | [Historie](../../src/routes/vereinskleider/historie) |
| Benutzer und Vereine | Registrierung, Anmeldung, Abmeldung, Passwortänderung, Benutzeranlage, Einladungen, Rollen, Statuswechsel und Session-Verwaltung | [Benutzerverwaltung](../../src/routes/benutzer), [Benutzer-API](../../src/routes/api/benutzer), [Session-API](../../src/routes/api/session) |
| Mail-Einstellungen | Vereinsbezogene Versandkonfiguration und Testversand | [Mail-Einstellungen](../../src/routes/mail-einstellungen), [API](../../src/routes/api/mail-einstellungen) |
| Dokumentation | In die Anwendung eingebundene Dokumentationsseiten | [Dokumentationsbereich](../../src/routes/docs) |


## Ergänzungen zum Releaseumfang

- [#148](https://github.com/JenSusann/ClubMatiq/issues/148): Nicht begonnene Inventur löschen
- [#149](https://github.com/JenSusann/ClubMatiq/issues/149): Bestellfilter
- [#158](https://github.com/JenSusann/ClubMatiq/issues/158): Lesbarkeit
- [#159](https://github.com/JenSusann/ClubMatiq/issues/159): Rabatt bei offenen Preisen
- [#160](https://github.com/JenSusann/ClubMatiq/issues/160): Tabellenscroll
- [#161](https://github.com/JenSusann/ClubMatiq/issues/161): Scroll zur Eingabemaske
- [#162](https://github.com/JenSusann/ClubMatiq/issues/162): Benennung Lieferantenbestellungen
- [#163](https://github.com/JenSusann/ClubMatiq/issues/163): Grössen während Inventur schützen
- [#165](https://github.com/JenSusann/ClubMatiq/issues/165): Rabattkorrektur mit Beleg
- [#166](https://github.com/JenSusann/ClubMatiq/issues/166): Zahlungskorrektur
- [#168](https://github.com/JenSusann/ClubMatiq/issues/168): Excel Lieferantenbestellungen
- [#169](https://github.com/JenSusann/ClubMatiq/issues/169): Excel Bestellungen und Verkäufe
- [#170](https://github.com/JenSusann/ClubMatiq/issues/170): Bestellbedarf mit Bestandsabgleich

Weitere Nachweise: [Story Map](../requirements/User-Story-Map.md), [Systemabnahme](../testing/System-Abnahmetestprotokoll.md), [Qualitätsnachweise](../testing/Qualitaetsnachweise-V1.md). Keine vollständige neue Funktionsabnahme.
