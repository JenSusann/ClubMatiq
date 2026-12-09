# ST-208 – Kleiderbestellformulare

Zielrelease V2.0.0, PR #214. DEV und DEMO getrennt abnehmen; ausschliesslich Testdaten verwenden.

## Vorbereitung

Feature-Branch lokal aktualisieren, npm ci und npm run dev ausführen. Mit Admin oder Materialverantwortlichen anmelden. Vorhandene Beispielvorlage verwenden, sofern der Seed bereits eingespielt wurde; sonst eine Testvorlage anlegen. Kein Datenbankreset erforderlich. Für TWINT nur einen ausdrücklich freigegebenen Test-QR verwenden; keine Zahlung auslösen.

## Abnahme

| Test | Handlung und erwartetes Ergebnis | DEV | DEMO |
| --- | --- | --- | --- |
| ST-208-01 | Vorlage erstellen, speichern, erneut öffnen, bearbeiten, duplizieren, archivieren und reaktivieren. Löschen ohne gespeicherte Formularstände möglich; Original und Kopie unabhängig; archivierte Vorlage nicht neu ausgeben. | Bestanden | Offen |
| ST-208-02 | Abschnitte und Artikel umsortieren, Varianten auswählen, leere Variantenauswahl und grössenlosen Artikel prüfen. PDF übernimmt Reihenfolge und Grössen-Checkboxen. | Bestanden | Offen |
| ST-208-03 | Kinder/Damen/Herren/Unisex und keine Angabe auswählen; PDF zeigt gewählte Kennzeichnung. | Bestanden | Offen |
| ST-208-04 | Allgemeines Formular und riegenbezogenes Formular ausgeben. Allgemeine und passende Riegenabschnitte sowie handschriftliches Namensfeld prüfen. | Bestanden | Offen |
| ST-208-05 | Allgemeine Erstbezugshinweise und frei konfigurierbare Auswahloptionen prüfen; kein individueller Anspruch im Riegenformular. | Bestanden | Offen |
| ST-208-06 | Aktuellen Preis, Fixpreis, Richtpreis, offenen Preis und Druckkosten prüfen. Druckkosten nicht separat im PDF anzeigen, keine automatische Addition. | Bestanden | Offen |
| ST-208-07 | Pflichtartikel, Sonderaktion, Hinweise, Frist, Datum, Unterschrift, Bemerkungen und Gesamtbetrag konfigurieren; optionale Felder ein-/ausblenden. | Bestanden | Offen |
| ST-208-08 | Empfänger, IBAN, Zweck, Frist und Test-PNG hinterlegen; Vorschau, Download, QR-Lesbarkeit und Entfernen prüfen. Ungültige Datei ablehnen. | Bestanden | Offen |
| ST-208-09 | Umfangreiches Sortiment mit Logo und langen Hinweisen als A4-PDF ausgeben. Seitenumbrüche, Überschriften, Lesbarkeit und abgeschnittene Inhalte visuell prüfen. | Bestanden | Offen |
| ST-208-10 | Formularstand speichern, Stammdatenpreis ändern, neue Vorschau öffnen und alten Stand herunterladen. Alter Stand bleibt unverändert, auch nach Archivierung. | Bestanden | Offen |
| ST-208-11 | Vor und nach PDF-Ausgabe und Stand-Speicherung Lager, Bestellungen, Rechnungen, Zahlungen und Erstbezugsstatus vergleichen. Keine fachlichen Buchungen. | Bestanden | Offen |
| ST-208-12 | Mit Mitglied, Leiter und Kassier direkte URL/API prüfen; mit zweitem DEV-Verein fremde Vorlagen und Stände abrufen. Zugriff verweigert. | Bestanden | Offen |
| ST-208-13 | Hilfe-Center, Beispielvorlage, mobile Bedienung, Fehleranzeige bei veralteten Referenzen und paralleler Vorlagenänderung prüfen. | Bestanden | Offen |

## Technische Umsetzung

- Vorlagenmodell und Validierung: src/lib/server/kleiderbestellformular.ts; Referenzprüfung: kleiderbestellformular-referenzen.ts.
- Druckdaten: kleiderbestellformular-druckdaten.ts; PDF mit pdf-lib: kleiderbestellformular-pdf.ts.
- UI: src/routes/vereinskleider/bestellformulare; API: src/routes/api/vereinskleider/bestellformulare.
- MongoDB: vereinskleider_bestellformulare (Revision und Archivstatus), vereinskleider_bestellformular_staende (unveränderliche PDF-Bytes, Revision und Metadaten). Historienliste auf 100 neueste Stände begrenzt.
- Autorisierung verkauf:verwalten, Mandantenfilter vereinId, optimistische Revision bei Änderungen. Keine neue Rolle oder Migration erforderlich.
- Grössenkategorie optional pro Formularposition, keine automatische Grössenfilterung. Druckkosten werden im PDF nicht separat ausgewiesen. QR-PNG wird auf Format und Abmessungen geprüft; keine Prüfung des Zahlungsempfängers oder der tatsächlichen QR-Funktion.
- DEV-/DEMO-Seeds und Hilfeartikel ergänzt. Bestehende Seed-Vereine erhalten die Vorlage nicht zwingend durch erneuten Seed ohne Reset.

## Automatisierte Nachweise

CI [48413090750](https://github.com/JenSusann/ClubMatiq/actions/runs/48413090750), Commit b9082be: erfolgreich, einschliesslich Quality Gate. Unit-Tests, MongoDB-Integration, PDF-Erzeugung, Mandantentrennung, Revision, Preisarten, Grössenkategorien, Druckkosten, Erstbezugsansprüche und unveränderliche Stände. Keine visuelle oder manuelle Abnahme daraus ableiten. Exakte Coverage-Werte dieses Laufs hier nicht ausgewertet.

DEV: 13/13 am 09.12.2026 durch Anwenderin bestätigt (Sammelbestätigung; keine einzelnen Testprotokolle übermittelt). DEMO: 0/13 bestätigt. Keine produktive Abnahme.
