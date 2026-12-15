# Screenshot-Katalog – Hilfe-Center V2.0.0

Stand: 15.12.2026. 85 bereitgestellte WebP-Screenshots aus DEV und DEMO wurden visuell den entsprechenden Hilfeartikeln zugeordnet, darunter neun neu gelieferte Abbildungen (Bestellbedarf, Lieferantenbestellungen, Verkaufshistorie und rollenbezogene Dashboards). Die Werte und Namen in den Bildern sind fiktive Beispieldaten; Kennzahlen können zwischen DEV und DEMO abweichen.

## Aufnahme und Datenschutz

- Ausschliesslich isolierte DEV- oder DEMO-Seed-Daten verwenden; keine echten Mitglieder, Zugangsdaten, Zertifikate, Tokens oder Zahlungsinformationen abbilden.
- Die sichtbaren Beispiel-Zahlungs-QRs in den Bestellformularen sind in der Mitte unkenntlich gemacht. Keine echten Zahlungs-QRs verwenden; vor Freigabe kontrollieren.
- Browser auf einheitliche Breite und 100 % Zoom einstellen. Relevante Aktionen und Dialoge vollständig zeigen.
- WebP bevorzugen, alternativ PNG; Dateinamen klein und mit Bindestrichen. Bestehende Dateipfade bleiben erhalten.
- Bilder sind in `src/lib/hilfe.ts` beim passenden Abschnitt unter `bilder` mit lokalem `src` und beschreibendem `alt` referenziert. Originalgrösse ist über die verlinkte Abbildung aufrufbar.

## Eingebundene Abbildungen

| Artikel-Slug | Abschnitt | Dateipfad | Alternativtext |
|---|---|---|---|
| erste-schritte | Verein registrieren | `static/hilfe/grundlagen/erste-schritte-01.webp` | Registrierungsformular für einen Verein mit Administratorkonto |
| erste-schritte | Nach der Anmeldung | `static/hilfe/grundlagen/erste-schritte-02.webp` | Anmeldemaske mit Link zum Zurücksetzen des Passworts |
| dashboard-rollen | Deine Übersicht | `static/hilfe/grundlagen/dashboard-rollen-01.webp` | Vereinsübersicht im Dashboard eines Administrators |
| dashboard-rollen | Aktualisieren und öffnen | `static/hilfe/grundlagen/dashboard-rollen-02.webp` | Schnellzugriffe eines Administrators auf die verfügbaren Module |
| dashboard-rollen | Rollenvorschau | `static/hilfe/grundlagen/dashboard-rollen-03.webp` | Administrator in der Vorschau für Materialverantwortliche mit Rollenwahl und Vorschau-Banner |
| dashboard-rollen | Materialverantwortliche | `static/hilfe/grundlagen/dashboard-rollen-04.webp` | Kennzahlen und Schnellzugriffe für Materialverantwortliche in der Rollenvorschau |
| dashboard-rollen | Leiter/in | `static/hilfe/grundlagen/dashboard-rollen-05.webp` | Leitendenansicht mit Bestand, Ausleihen, eigenen Schadensmeldungen und Schnellzugriffen |
| dashboard-rollen | Mitglied | `static/hilfe/grundlagen/dashboard-rollen-06.webp` | Mitgliederansicht mit eigenen Schadensmeldungen, Materialsuche und Schadensmeldung |
| dashboard-rollen | Kassier/in | `static/hilfe/grundlagen/dashboard-rollen-07.webp` | Kassieransicht mit Finanzübersicht, Materialsuche, Inventarbewertung und Verrechnung |
| rollen-berechtigungen | Eigene Rollen | `static/hilfe/administration/rollenverwaltung-01.webp` | Formular für ein eigenes Rollenprofil mit gruppierten Einzelrechten |
| rollen-berechtigungen | Eigene Rollen | `static/hilfe/administration/rollenverwaltung-02.webp` | Übersicht eigener Rollen mit Bearbeiten, Duplizieren und Löschen |
| benutzerverwaltung | Benutzer verwalten | `static/hilfe/administration/administration-01.webp` | Administrationsübersicht mit Rollenverwaltung, Benutzerverwaltung, Vereinseinstellungen und E-Mail-Einstellungen |
| benutzerverwaltung | Benutzer hinzufügen | `static/hilfe/administration/benutzerverwaltung-01.webp` | Formular zum Einladen oder manuellen Anlegen eines Benutzers |
| benutzerverwaltung | Benutzer hinzufügen | `static/hilfe/administration/benutzerverwaltung-03.webp` | Übersicht der Einladungen und ihres Versandstatus |
| benutzerverwaltung | Benutzer bearbeiten | `static/hilfe/administration/benutzerverwaltung-02.webp` | Vereinsbenutzer mit Rollen, Status und verfügbaren Verwaltungsaktionen |
| vereinseinstellungen | Vereinsprofil bearbeiten | `static/hilfe/administration/vereinseinstellungen-01.webp` | Vereinseinstellungen mit Vereinsdaten, Adresse und Kontaktinformationen |
| vereinseinstellungen | Vereinslogo verwalten | `static/hilfe/administration/vereinseinstellungen-02.webp` | Einstellungen für Vereinslogo, eigene Rollen und E-Mail-Versand |
| e-mail-einstellungen | Alternative: Eigener SMTP-Server | `static/hilfe/administration/email-einstellungen-02.webp` | SMTP-Konfiguration mit Server, Port und leeren Zugangsdatenfeldern |
| e-mail-einstellungen | Alternative: Resend (ClubMatiq) | `static/hilfe/administration/email-einstellungen-01.webp` | Auswahl von Resend als Versandmethode |
| e-mail-einstellungen | 6. Microsoft 365 in ClubMatiq einrichten und testen | `static/hilfe/administration/email-einstellungen-03.webp` | Microsoft-365-Konfigurationsformular mit leeren Zertifikats- und Schlüsselfeldern |
| inventar | Artikel erfassen | `static/hilfe/stammdaten/inventar-06.webp` | Formular zum Erfassen eines neuen Inventarartikels |
| inventar | Artikel bearbeiten | `static/hilfe/inventar/inventar-04.webp` | Bearbeitungsmaske mit Artikelname, Kategorie, Lagerort und Standardlieferant |
| inventar | Artikel bearbeiten | `static/hilfe/inventar/inventar-05.webp` | Bearbeitung von Bestand, Mindestbestand und Einzelwert je Grössenvariante |
| inventar | Suchen und exportieren | `static/hilfe/inventar/inventar-01.webp` | Inventarübersicht mit Kennzahlen, Filtern und Artikelliste |
| inventar | Suchen und exportieren | `static/hilfe/inventar/inventar-02.webp` | Gefilterte Artikelliste mit aufgeklappten Grössenbeständen |
| inventar | Suchen und exportieren | `static/hilfe/inventar/inventar-03.webp` | Artikeldetails mit Lagerort, Lieferant und Grössenvarianten |
| lagerjournal | Journal öffnen | `static/hilfe/inventar/lagerjournal-02.webp` | Lagerbewegungsjournal mit Such- und Datumsfiltern sowie Bewegungsmengen |
| qr-code | Verwendung | `static/hilfe/qr-code/qr-code-01.webp` | QR-Code-Verwaltung mit Artikelauswahl und Code-Vorschau |
| ausleihen | Ausleihe | `static/hilfe/ausleihen/ausleihen-01.webp` | Formular für Materialauswahl, ausleihende Person und Rückgabedatum |
| ausleihen | Rückgabe | `static/hilfe/ausleihen/ausleihen-02.webp` | Ausleihübersicht mit offenen und überfälligen Ausleihen sowie Rückgabe-Aktion |
| inventur | Inventur durchführen | `static/hilfe/inventur/inventur-01.webp` | Inventurübersicht mit offenen, abgeschlossenen und stornierten Aufnahmen |
| inventur | Inventur durchführen | `static/hilfe/inventur/inventur-02.webp` | Formular zur Anlage einer Inventur und Wahl der Inventurart |
| inventur | Zählung und Abschluss | `static/hilfe/inventur/inventur-03.webp` | Offene Inventur mit Zählfortschritt, Soll- und Ist-Bestand sowie Speichern pro Position |
| inventur | Korrektur und Stornierung | `static/hilfe/inventur/inventur-04.webp` | Aktionen zum Zurücksetzen, Abschliessen und Stornieren einer Inventur |
| inventur | Korrektur und Stornierung | `static/hilfe/inventur/inventur-05.webp` | Inventurverlauf mit protokollierten Bestandskorrekturen |
| inventarbewertung | Bewertung | `static/hilfe/inventarbewertung/inventarbewertung-01.webp` | Inventarbewertung mit Kennzahlen und gespeicherten Bewertungsaufnahmen |
| inventarbewertung | Bewertungsaufnahmen | `static/hilfe/inventarbewertung/inventarbewertung-02.webp` | Gespeicherte Stichtagsbewertung mit Bewertungspositionen und historischem CSV-Export |
| inventarbewertung | Auswertung und Export | `static/hilfe/inventarbewertung/inventarbewertung-03.webp` | Bewertungspositionen mit Filtern und CSV-Export |
| inventarbewertung | Auswertung und Export | `static/hilfe/inventarbewertung/inventarbewertung-04.webp` | Gruppierte Auswertung nach Kategorie mit Artikelanzahl, Bestand und Inventarwert |
| schadensmeldungen | Schaden melden | `static/hilfe/schadensmeldungen/schadensmeldungen-01.webp` | Formular für einen neuen Schaden mit Artikel, Beschreibung und optionalem Foto |
| schadensmeldungen | Bearbeitung | `static/hilfe/schadensmeldungen/schadensmeldungen-02.webp` | Schadensmeldungen mit Statusfilter, Bearbeitungsnotiz und Verlauf |
| stammdaten | Allgemeine Stammdaten | `static/hilfe/stammdaten/stammdaten-01.webp` | Stammdatenübersicht mit verfügbaren Verwaltungsbereichen |
| stammdaten | Kategorien und Lagerorte | `static/hilfe/stammdaten/stammdaten-02.webp` | Verwaltung von Materialkategorien |
| stammdaten | Kategorien und Lagerorte | `static/hilfe/stammdaten/stammdaten-03.webp` | Verwaltung von Lagerorten |
| stammdaten | Kleidergrössen und Lieferanten | `static/hilfe/stammdaten/stammdaten-04.webp` | Verwaltung und Sortierung von Kleidergrössen |
| stammdaten | Kleidergrössen und Lieferanten | `static/hilfe/stammdaten/stammdaten-05.webp` | Lieferantenübersicht mit Kontaktinformationen und Aktionen |
| stammdaten | Kleidergrössen und Lieferanten | `static/hilfe/stammdaten/stammdaten-06.webp` | Dialog zum Erfassen eines neuen Lieferanten |
| mitglieder-import | CSV-Import | `static/hilfe/stammdaten/mitglieder-import-01.webp` | ClubDesk-CSV-Import und Übersicht importierter Mitglieder |
| mitglieder-verwalten | Mitglieder pflegen | `static/hilfe/stammdaten/mitglieder-verwalten-01.webp` | Formular zum Hinzufügen eines manuellen Mitglieds mit Riegenzuordnung |
| mitglieder-verwalten | Erstbezugsstatus | `static/hilfe/stammdaten/mitglieder-verwalten-02.webp` | Mitgliederliste mit Herkunfts- und Riegenfiltern sowie Erstbezugsansprüchen |
| riegen | Riegen erstellen | `static/hilfe/stammdaten/riegen-01.webp` | Riegenverwaltung mit Bereich, Status und Deaktivierungsaktion |
| riegen | ClubDesk-Gruppen zuordnen | `static/hilfe/stammdaten/riegen-02.webp` | Zuordnung von ClubDesk-Gruppen und Funktionen zu Vereinsriegen |
| rabatte-erstbezug | Rabattregel erstellen | `static/hilfe/stammdaten/rabatte-erstbezug-01.webp` | Rabattregeln mit Rabattart, Riegen, Gültigkeit und einmaligem Bezug |
| rabatte-erstbezug | Erstbezug im Verkauf | `static/hilfe/vereinskleider/verkauf-04.webp` | Warenkorb mit aktivierten Rabattregeln und berechneten Vergünstigungen |
| vereinskleider | Kleider verwalten | `static/hilfe/vereinskleider/vereinskleider-01.webp` | Modulübersicht der Vereinskleider mit Verkaufs-, Bestell- und Verwaltungsfunktionen |
| kleiderbestellformulare | Vorlage erstellen | `static/hilfe/vereinskleider/bestellformulare-02.webp` | Formularvorlage mit allgemeinen Angaben, Riegen und Abschnitten |
| kleiderbestellformulare | Vorlage erstellen | `static/hilfe/vereinskleider/bestellformulare-03.webp` | Artikelauswahl mit Grössen, Preisarten und Hinweisen im Bestellformular |
| kleiderbestellformulare | PDF ausgeben | `static/hilfe/vereinskleider/bestellformulare-05.webp` | Beispiel-PDF eines Kleiderbestellformulars mit Grössen, Preisen und unkenntlich gemachtem Zahlungs-QR |
| kleiderbestellformulare | Zahlungsinformationen | `static/hilfe/vereinskleider/bestellformulare-04.webp` | Optionale Zahlungsinformationen und unkenntlich gemachter Beispiel-Zahlungs-QR |
| kleiderbestellformulare | Formularstände | `static/hilfe/vereinskleider/bestellformulare-01.webp` | Vorlagenübersicht mit PDF-Vorschau, Download und gespeicherten Formularständen |
| kleiderpreise | Preise pflegen | `static/hilfe/vereinskleider/kleiderbestand-01.webp` | Übersicht der Vereinskleider mit Beständen und Zugang zu Grössen und Preisen |
| kleiderpreise | Preise pflegen | `static/hilfe/vereinskleider/kleiderbestand-02.webp` | Grössenübersicht mit Bestand, Reserven, Verkaufspreisen und Preisbearbeitung |
| kleiderverkauf | Verkauf erfassen | `static/hilfe/vereinskleider/verkauf-01.webp` | Verkaufserfassung mit Käufer, Riegen, Artikelauswahl und Warenkorb |
| kleiderverkauf | Bestellung oder Übergabe | `static/hilfe/vereinskleider/verkauf-02.webp` | Auswahl zwischen automatischer Aufteilung, Direktverkauf und Bestellung |
| kleiderverkauf | Zahlungen | `static/hilfe/vereinskleider/verkauf-03.webp` | Auswahl der Zahlungsart Rechnung, TWINT oder Barzahlung |
| bestellungen | Bestellungen finden | `static/hilfe/vereinskleider/bestellungen-01.webp` | Bestellübersicht mit Filtern, Kennzahlen und Excel-Export |
| bestellungen | Übergabe erfassen | `static/hilfe/vereinskleider/bestellungen-02.webp` | Bestellpositionen mit Aktionen für Zahlung, Rechnung, Übergabe und Stornierung |
| bestellungen-stornieren | Historien | `static/hilfe/vereinskleider/bestellungen-03.webp` | Stornierungs- und Übergabehistorie mit Suchfunktion |
| bestellbedarf | Mengen verstehen | `static/hilfe/vereinskleider/bestellbedarf-01.webp` | Bestellbedarf mit offenen, freien, reservierten und bereits bestellten Mengen sowie Nachbestellbedarf |
| sammelbestellungen | Entwurf erstellen | `static/hilfe/vereinskleider/sammelbestellungen-01.webp` | Neue Lieferantenbestellung in der Ansicht Lagerreserven mit Lieferant, Artikeln und Bestellmengen |
| sammelbestellungen | Bestellung und PDF | `static/hilfe/vereinskleider/sammelbestellungen-02.webp` | Fiktives Lieferantenbestell-PDF mit Bestellnummer, Lieferant, Artikel, Grösse und Menge |
| vereinskleider-excel | Verkaufshistorie exportieren | `static/hilfe/vereinskleider/vereinskleider-excel-01.webp` | Verkaufshistorie mit Suchfiltern, Zahlungsständen und Excel-Export für gefilterte Verkäufe |
| preiskorrekturen | Vorschau erstellen | `static/hilfe/vereinskleider/preiskorrekturen-01.webp` | Formular für artikelbezogene Preiskorrektur mit Auftragssuche und Suchkriterien |
| preiskorrekturen | Vorschau erstellen | `static/hilfe/vereinskleider/preiskorrekturen-02.webp` | Preiskorrektur-Vorschau mit betroffenen Verkäufen und berechneter Differenz |
| preiskorrekturen | Buchen | `static/hilfe/vereinskleider/preiskorrekturen-03.webp` | Bestätigung der verbindlichen Preiskorrektur mit Auftrags-ID und Gesamtbetrag |
| preiskorrekturen | Zukünftige Preise | `static/hilfe/vereinskleider/preiskorrekturen-04.webp` | Ergebnis einer gebuchten Preiskorrektur und optionale zukünftige Preise nach Grösse |
| retouren | Retoure erfassen | `static/hilfe/vereinskleider/retouren-01.webp` | Retourenübersicht mit möglichen Retouren und Retourenhistorie |
| verrechnung | Beleg erstellen | `static/hilfe/vereinskleider/verrechnung-01.webp` | Verrechnung mit Kennzahlen und Verkäufen ohne Beleg |
| verrechnung | Teilrechnungen | `static/hilfe/vereinskleider/verrechnung-07.webp` | Fiktive Rechnung mit Originaltotal, erfasster Teilzahlung und offenem Restbetrag |
| verrechnung | Zahlung erfassen | `static/hilfe/vereinskleider/verrechnung-03.webp` | Erstellte Belege mit Status und Aktionen für Zahlung, Rabattkorrektur und Buchungsabgleich |
| verrechnung | Korrekturen | `static/hilfe/vereinskleider/verrechnung-04.webp` | Dialog zur begründeten Rabattkorrektur einer Rechnung |
| verrechnung | Korrekturen | `static/hilfe/vereinskleider/verrechnung-06.webp` | Dialog zur Korrektur eines bereits dokumentierten Zahlungsbetrags |
| verrechnung | Status | `static/hilfe/vereinskleider/verrechnung-02.webp` | Rechnungen und zugeordnete Gutschriften mit Originalbetrag, Nettobetrag, Zahlung und offenem Betrag |
| gutschriften | Gutschrift prüfen | `static/hilfe/vereinskleider/verrechnung-08.webp` | Fiktives Gutschrift-PDF zu einer Preiskorrektur mit ursprünglichem und neuem Preis |
| clubdesk-abgleich | Verbuchung bestätigen | `static/hilfe/vereinskleider/verrechnung-05.webp` | Dialog zum Bestätigen einer bereits extern erfolgten Verbuchung |

## Stand der Abdeckung

- 85 Dateien, 32 von 36 Hilfeartikeln mit Bildern. Alle bereitgestellten Bilddateien werden referenziert.
- Weiterhin bewusst textbasiert bzw. noch ohne eigene Aufnahme: `passwort-zuruecksetzen`, `m365-mehrere-vereine-netlify`, `artikel-archiv`, `session-passwort`. Verwandte Anleitungen können bestehende Abbildungen ergänzen. Keine fehlenden Abbildungen als vorhanden ausweisen.
- Weitere Detailaufnahmen bei Bedarf: Wareneingang, Passwortfunktionen, Artikelarchiv sowie weitere Rückerstattungs- und Stornierungsdialoge. Technische Anleitungen ohne geeignete sichere Aufnahme können textbasiert bleiben.
- Prüfung: Bildbytes und Dateipfade aller vorhandenen Abbildungen abgeglichen; Zuordnung visuell geprüft. Der erweiterte Integrationstest prüft, dass die Bilder vorhanden sind und alle bereitgestellten Dateien in den Artikeln referenziert werden. CI für Commit `20787f5` erfolgreich ([Lauf 49657951235](https://github.com/JenSusann/ClubMatiq/actions/runs/49657951235)). Die Projektleitung bestätigte am 15.12.2026 alle acht manuellen Fälle HC-01–08. Die nachträglich ergänzte Bereichsnavigation wurde ebenfalls durch die Projektleitung abgenommen (HC-09–11, Stand `8d0a6d5`, 15.12.2026; [CI-Lauf 49660261438](https://github.com/JenSusann/ClubMatiq/actions/runs/49660261438) erfolgreich). Insgesamt HC-01–11 bestanden; siehe [Systemabnahme](System-Abnahmetestprotokoll.md).
- Rollenvorschau zeigt die Darstellung einer anderen Rolle, ändert nicht die Berechtigungen des angemeldeten Administrators. Kein zusätzlicher Berechtigungsnachweis durch Screenshots.

Arbeitsnachweis: projektinterne Anleitung `docs/agent-skills/dokumentation-pflegen/SKILL.md` angewendet (bestehende Inhalte und Dateien geprüft, Bildbezüge und Nachweiskatalog aktualisiert, offene Prüfungen gekennzeichnet).
