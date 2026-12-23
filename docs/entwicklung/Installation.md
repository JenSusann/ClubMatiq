# Installation, System- und Funktionsübersicht (#42)

Historischer Ausgangsstand: V1.0.0 (02.12.2026). Versionsbezogene Nachweise bleiben erhalten; spätere Stände werden in diesem Dokument ergänzt.

Stand 02.12.2026. Abgleich mit package.json, .env.example und mongodb.ts. Keine Neuinstallation ausgeführt.

## Voraussetzungen und Start
Node.js und npm, Git, erreichbare MongoDB mit separatem Entwicklungsbenutzer. Die genaue unterstützte Node-Version ist anhand der CI-Konfiguration zu bestätigen; package.json enthält keine engines-Vorgabe.

```sh
git clone https://github.com/JenSusann/ClubMatiq.git
cd ClubMatiq
git checkout v1.0.0
npm ci
```

.env.example als .env kopieren und eigene Zugangsdaten einsetzen. Keine Geheimwerte committen.

| Variable | Zweck |
|---|---|
| MONGODB_URI | Verbindung zur Entwicklungsdatenbank |
| MONGODB_DB_NAME | Lokal clubmatiq_dev |
| MONGODB_TEST_URI | Separate Testverbindung |
| PUBLIC_APP_URL | Vertrauenswürdige Anwendungs-Origin; in Produktion zwingend HTTPS ohne Pfad, Query oder Fragment |

```sh
npm run dev
npm run check
npm run test
npm run build
```

Integrationstests erst nach Prüfung der isolierten Testkonfiguration mit npm run test:integration starten; npm run test:all kombiniert Unit-, Integrationstests und Coverage. Optionale Mail-, Bild- und Backup-Konfiguration separat gemäss README und Skripten prüfen. Die vier Variablen entsprechen der Beispieldatei, nicht einer vollständigen Liste aller optionalen Dienste.

## Testzugänge für DEV und DEMO

Die folgenden DEMO-Konten werden durch [seed-demo.mjs](../../scripts/seed-demo.mjs) angelegt. Passwörter werden ausschliesslich über die jeweilige geschützte Umgebungskonfiguration bereitgestellt.

| Rolle | DEMO-E-Mail | Passwortvariable |
|---|---|---|
| Administrator | admin@clubmatiq.example | `DEMO_PASSWORD_ADMIN` |
| Materialverantwortliche | materialverantwortlich@clubmatiq.example | `DEMO_PASSWORD_MATERIALVERANTWORTLICH` |
| Leiter/in | leiter@clubmatiq.example | `DEMO_PASSWORD_LEITER` |
| Mitglied | mitglied@clubmatiq.example | `DEMO_PASSWORD_MITGLIED` |

DEMO: https://clubmatiq-demo.netlify.app. Die Konten sind für die separate Demo-Datenbank vorgesehen.

### DEV-Umgebung

Die folgenden Testkonten wurden am 02.12.2026 als Testkonten bestätigt. Die beiden fiktiven Vereine ermöglichen insbesondere vereinsübergreifende Berechtigungs- und Isolationstests.

| Rolle | Musterhausen | Beispieldorf |
|---|---|---|
| Administrator | admin@musterhausen.dev.clubmatiq.example | admin@beispieldorf.dev.clubmatiq.example |
| Materialverantwortliche | materialverantwortlich@musterhausen.dev.clubmatiq.example | materialverantwortlich@beispieldorf.dev.clubmatiq.example |
| Leiter/in | leiter@musterhausen.dev.clubmatiq.example | leiter@beispieldorf.dev.clubmatiq.example |
| Mitglied | mitglied@musterhausen.dev.clubmatiq.example | mitglied@beispieldorf.dev.clubmatiq.example |

Die DEV-Passwörter befinden sich in der lokalen geschützten Umgebungskonfiguration. Die konkreten Variablennamen und die erfolgreiche Anmeldung wurden in dieser Dokumentationsiteration nicht überprüft. DEV-Konten nicht für DEMO oder PROD verwenden.

Keine Passwortwerte, produktiven Konten oder .env-Dateien veröffentlichen. Die Zugangsdaten für die Hochschulabnahme separat bereitstellen.

## Projektstruktur
src/routes: UI und API; src/lib/server: serverseitige Logik; tests/unit und tests/integration: Tests; scripts: Datenbank- und Coverage-Werkzeuge; docs: Projektartefakte.

Unabhängige Installation, vollständige optionale Variablenliste und Initialisierung mit leeren Testdaten bleiben abzunehmen. Keine Produktionsdaten verwenden.


---

## System- und Umgebungsübersicht V1.0.0

Stand 02.12.2026. Grundlage README 10, package.json, mongodb.ts und Datenbankskripte. Fachliche Übersicht, kein vollständiger API-Katalog.

```mermaid
flowchart LR
 U[Browser] --> S[SvelteKit UI und Server-API]
 S --> A[Session und Rollenprüfung]
 A --> D[(MongoDB)]
 S --> M[Mailprovider]
 S --> P[PDF und Excel]
 S --> C[Cloudinary]
```

| Umgebung | Datenbank | Zweck |
|---|---|---|
| Entwicklung | clubmatiq_dev | Lokale Entwicklung |
| Demo | clubmatiq_demo | Fiktive Daten und Abnahme |
| Test | clubmatiq_test | Automatisierte Integration |
| Produktion | clubmatiq | Reale Vereinsdaten |
| Restore | clubmatiq_restore | Isoliertes Wiederherstellungsziel des Restore-Skripts, keine reguläre App-Datenbank |

Die App akzeptiert nur die ersten vier Datenbanknamen. Das Demo-Startskript prüft zusätzlich Benutzer und Datenbankrolle. Backup-Skripte unterscheiden DEV, DEMO und PROD. Trotz npm-Skriptname db:restore:test verlangt das aktuelle Restore-Skript clubmatiq_restore und einen dedizierten Benutzer; es verarbeitet DEV-Archive. Keine Wiederherstellung ausführen, bevor Konfiguration und Ziel geprüft sind. Historische Restore-Nachweise nicht als aktuelle Ausführung ausweisen.

### Funktionsbereiche
Inventar und Stammdaten; Inventur und Bewertung; Ausleihe und Rückgabe; QR-Zugang; Schadensmeldungen; Vereinskleider und Ansprüche; Beschaffung und Bestellbedarf; Verrechnung und Korrekturen; Benutzer und Rollen; Mail und Mitgliederimport. Details: [README](../../README.md), [Story Map](../requirements/User-Story-Map.md), [Qualitätsnachweise](../testing/Qualitaetsnachweise.md).

Keine Aussage über aktuelle Erreichbarkeit externer Dienste oder vollständige Sicherheitsfreigabe.


---

## Funktionsübersicht V1.0.0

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


### Ergänzungen zum Releaseumfang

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

Weitere Nachweise: [Story Map](../requirements/User-Story-Map.md), [Systemabnahme](../testing/System-Abnahmetestprotokoll.md), [Qualitätsnachweise](../testing/Qualitaetsnachweise.md). Keine vollständige neue Funktionsabnahme.

## Ergänzende technische Nachweise aus der bisherigen README

Die folgenden Abschnitte übernehmen den bisherigen Dokumentationsstand; historische Angaben bleiben als solche erhalten.

### Inventur anlegen, zählen und verwalten

Historischer Funktionsstand vom 11.11.2026.

- Inventurtypen: Gesamtinventur oder Inventur für einen bestimmten Lagerort.
- Inventurpositionen enthalten Artikel, optionale Grösse, Soll-Bestand, Ist-Bestand, Differenz und Bemerkung.
- Suche und Filter nach offenen, gezählten oder abweichenden Positionen; Fortschrittsanzeige und Kennzahlen.
- Ist-Mengen werden positionsweise gespeichert; Eingaben müssen ganze Zahlen ab null sein oder für eine noch offene Zählung `null`.
- Offene Zählungen können zurückgesetzt werden, ohne die eigentlichen Lagerbestände zu verändern.
- Abschluss erst, wenn alle Positionen gezählt und gespeichert sind. Bestandsdifferenzen werden bei Abschluss ins Inventar übernommen.

### Abschluss, Korrekturen und Stornierung

- **Abschluss:** Verbindliche Übernahme der Differenzen, Statuswechsel auf `abgeschlossen`, Protokollierung des Vorgangs.
- **Nachträgliche Korrektur:** Bei abgeschlossenen Inventuren kann eine gezählte Menge mit Begründung korrigiert werden. Nur die zusätzliche Bestandsdifferenz wird gebucht; ursprüngliche Werte bleiben über das Protokoll nachvollziehbar.
- **Stornierung:** Offene oder abgeschlossene Inventuren können mit Begründung storniert werden. Bei abgeschlossenen Inventuren werden die durch die Inventur gebuchten Differenzen unter den serverseitigen Sicherheitsprüfungen rückgebucht. Spätere unabhängige Ausleihen und Rückgaben sollen bestehen bleiben.
- **Schutz vor konkurrierenden Änderungen:** Inventuren führen eine `version`. Vor kritischen Aktionen werden Status und Version erneut geprüft; Transaktionen halten zusammengehörige Datenbankänderungen konsistent.
- **Protokollierung:** In `inventurprotokoll` werden insbesondere Abschlüsse, nachträgliche Korrekturen und Stornierungen mit Zeitstempel und Benutzerreferenz dokumentiert. Für ältere Inventuren können einzelne historische Angaben fehlen.

### Inventurverlauf und Korrekturhistorie

Die Detailseite zeigt einen chronologischen **Inventurverlauf** (unter anderem Erstellung, Abschluss, Korrektur, Stornierung) sowie eine separate Tabelle **Nachträgliche Korrekturen**. Die Historie enthält Artikel/Grösse, vorherige und neue Menge, Buchungsdifferenz, Begründung, Zeitpunkt und – soweit auflösbar – den Namen der bearbeitenden Person. Die ursprünglichen Abschlusszählungen sind im Verlauf einsehbar. Historie und Verlauf können aktualisiert werden.

### Inventurbericht als PDF

- Bibliothek: `pdf-lib` (über npm installiert).
- Serverroute: `GET /api/inventuren/[id]/pdf`.
- Zugriff aus der Inventurdetailseite über **«Inventurbericht als PDF herunterladen»**.
- Bericht mit Inventurinformationen, Positionen und Soll-/Ist-/Differenzvergleich sowie Informationen zu Abschluss, nachträglichen Korrekturen und gegebenenfalls Stornierung.
- Die Unterscheidung zwischen ursprünglichem Abschlussbestand und späteren Korrekturen ist für die Nachvollziehbarkeit wesentlich.
- **Bekannte Einschränkung:** Im ersten PDF-Stand können Grössen als IDs statt als lesbare Bezeichnungen erscheinen. Dies sollte vor der Abgabe verbessert und mit verschiedenen Inventurtypen getestet werden.

### Wichtige Dateien und API-Routen

| Datei / Route | Aufgabe |
|---|---|
| `src/routes/inventur/[id]/+page.svelte` | Detailansicht, Zählung, Abschluss, Korrektur, Stornierung, Verlauf und PDF-Button |
| `src/routes/api/inventuren/[id]/+server.ts` | `GET` Inventur und Positionen; `PATCH` einzelne Zählposition speichern |
| `src/routes/api/inventuren/[id]/abschliessen/+server.ts` | Inventur abschliessen und Bestandsdifferenzen übernehmen |
| `src/routes/api/inventuren/[id]/zuruecksetzen/+server.ts` | Zählung einer offenen Inventur zurücksetzen |
| `src/routes/api/inventuren/[id]/korrigieren/+server.ts` | Nachträgliche Bestandskorrektur mit Begründung |
| `src/routes/api/inventuren/[id]/stornieren/+server.ts` | Inventur stornieren, gegebenenfalls Rückbuchungen |
| `src/routes/api/inventuren/[id]/korrekturhistorie/+server.ts` | Korrekturhistorie und chronologischen Verlauf liefern |
| `src/routes/api/inventuren/[id]/pdf/+server.ts` | PDF-Bericht aus MongoDB-Daten erstellen |
| `src/lib/server/mongodb.ts` | MongoDB-Verbindung und Client für Transaktionen |
| `src/lib/server/berechtigungen.ts` | Zentrale Berechtigungsprüfung |

Die Route für den PDF-Bericht wird separat von der bestehenden Inventur-`GET`/`PATCH`-API geführt. Dadurch muss der bereits funktionierende Datenabruf nicht für die PDF-Ausgabe umgebaut werden.

### Relevante Datenbank-Collections

| Collection | Zweck |
|---|---|
| `inventuren` | Inventurkopf mit Name, Typ, Lagerort, Status, Version und Zeitstempeln |
| `inventurpositionen` | Einzelne Zählpositionen mit Soll-/Ist-Bestand, Bemerkungen und Artikelbezug |
| `inventurprotokoll` | Historische Aktionen und nachträgliche Korrekturen |
| `artikel`, `artikelvarianten` | Tatsächliche Artikelbestände und grössenabhängige Bestände |
| `groessen`, `lagerorte`, `kategorien` | Stammdaten |
| `vereine`, `benutzer`, `sessions` | Mandantentrennung, Benutzer und Anmeldung |
| `ausleihen` | Ausleihen und Rückgaben |

**Mandantentrennung:** Inventurdaten werden mit der `vereinId` des angemeldeten Benutzers abgefragt und verändert. Der API-Zugriff muss zusätzlich anhand der erforderlichen Berechtigung geprüft werden (z. B. `inventur:lesen`, `inventur:zaehlen`, `inventur:abschliessen`). Die vollständige Rechteabdeckung aller Endpunkte ist weiterhin zu testen.



**Technische Dokumentation V1.0.0:** [Installationsanleitung](../../docs/entwicklung/Installation.md) und [System- und Umgebungsübersicht](../../docs/entwicklung/Installation.md). Statischer Abgleich mit Konfiguration und Skripten; unabhängige Installation und praktische Restore-Abnahme bleiben offen.

### Voraussetzungen

- Node.js und npm
- Zugriff auf die konfigurierte MongoDB-Instanz
- Lokale Umgebungsvariablen in `.env` gemäss Projektkonfiguration; **niemals Zugangsdaten ins Git-Repository übernehmen**

```bash
npm install
npm run dev
```

Die lokale Anwendung ist üblicherweise unter `http://localhost:5173` erreichbar, sofern Vite keinen anderen Port meldet.

### Architektur und technische Entscheidungen

ClubMatiq ist eine webbasierte, mandantenfähige Vereinsverwaltung. SvelteKit verbindet die Benutzeroberfläche mit serverseitigen API-Endpunkten; MongoDB dient als gemeinsame Datenbasis. Die fachlichen Module greifen auf gemeinsame Stammdaten und Berechtigungen zu.

| Technologie | Verwendung und Begründung |
|---|---|
| Svelte 5 / SvelteKit | Reaktive Oberfläche, Routing und serverseitige API |
| TypeScript | Typisierte Datenstrukturen und statische Qualitätsprüfung |
| Node.js / Vite | Entwicklungs- und Laufzeitumgebung |
| MongoDB | Dokumentenorientierte Speicherung, flexible Artikelvarianten und vereinsbezogene Daten |
| Argon2 | Bibliothek für Passwort-Hashing |
| pdf-lib | Serverseitige PDF-Erstellung |
| ExcelJS | Excel-Exporte |
| qrcode | QR-Code-Erstellung |
| Nodemailer | SMTP-Mailversand |
| Vitest / V8 | Automatisierte Tests und Coverage |
| GitHub | Versionsverwaltung, Issues und nachvollziehbare Änderungen |
| Netlify | Bereitstellung der Webanwendung |

Die Architektur verwendet vereinsbezogene Datenfilter, serverseitige Berechtigungsprüfungen, Eingabevalidierungen sowie Transaktionen und Versionskontrollen in dafür vorgesehenen Geschäftsprozessen. Historien und Lagerbewegungen unterstützen die Nachvollziehbarkeit. Eine flächendeckende atomare Verarbeitung sämtlicher Endpunkte ist damit nicht automatisch nachgewiesen.

**Technische Grundlagen:** [package.json](../../package.json) · [Servermodule](../../src/lib/server) · [API-Routen](../../src/routes/api) · [ER-Diagramm](../images/ER-Diagram_ClubMatiq.svg)

### Logisches Datenmodell

**Stand:** 21.12.2026, V2.0.0-Quellstand [`cc4301e`](https://github.com/JenSusann/ClubMatiq/commit/cc4301e671e7ffd657a58f40092e4c33dab6a2dc). Die Analyse umfasst die Collection-Zugriffe und Dokumentstrukturen in Servermodulen, API-Routen, Seed-/Initialisierungsskripten und dem Referenzschema. Es handelt sich um ein logisches Modell, nicht um einen Export der aktuell befüllten Atlas-Datenbanken.

- [ER-Diagramm (SVG, skalierbar)](../images/ER-Diagram_ClubMatiq.svg) · [PNG](../images/ER-Diagram_ClubMatiq.png) · [Graphviz-Quelle (DOT)](../images/ER-Diagram_ClubMatiq.dot).
- Jede Entität bezeichnet eine MongoDB-Collection; die dargestellten Attribute sind eine Auswahl, keine vollständige Schema- oder Validierungsdefinition. `_id` bezeichnet die MongoDB-Dokument-ID. Die meisten fachlichen Referenzen werden als ID-Strings gespeichert; einzelne Felder (z. B. `clubdesk_gruppenzuordnungen.riegeId`) verwenden ObjectId.
- Die Kardinalitäten und Kanten beschreiben fachliche Referenzen oder historische Zuordnungen. Es gibt keine relationalen Fremdschlüssel. Die Mandantentrennung erfolgt über `vereinId` und serverseitige Berechtigungs- und Abfrageprüfungen. Mandantenbezüge sind zur besseren Lesbarkeit zusammengefasst; bei Passwort-Reset-Anfragen kann die Vereinszuordnung noch fehlen, und Reset-Limits verwenden einen gehashten Schlüssel statt einer direkten Vereinsreferenz.
- Unterobjekte und Arrays (z. B. Inventurpositionen sind eigene Dokumente, Bewertungszeilen, Verkaufspositionen, Zahlungen, Retouren, Bestellformularabschnitte und Versandkonfiguration dagegen eingebettete Strukturen) bilden nicht automatisch weitere Collections. Namen und Preise können als historische Momentaufnahmen gespeichert sein; ClubDesk-Riegenzuordnungen verwenden teilweise Namen statt direkter ID-Referenzen.
- Benutzer besitzen eine Standardrolle und optional eine eigene Rollenprofil-Referenz. Die Rollenprofile speichern Berechtigungen; die Rollenhistorie bildet Änderungen ab. Preiskorrekturaufträge und Gutschriften können über die Auftrags-ID innerhalb desselben Vereins verbunden sein. Bestellformularstände dokumentieren die zugehörigen Formularstände.

**Abgrenzung zum Referenzschema:** [`database-schema.json`](../../database-schema.json) enthält 30 Collections als Grundlage für [`init-database.mjs`](../../scripts/init-database.mjs). Im V2-Code sind 35 Collections nachweisbar. Fünf weitere Collections sind im Diagramm mit einem Stern (★) markiert:

| Collection | Neuer Fachbereich |
| --- | --- |
| `rollenprofile` | Eigene Rollen und Berechtigungen |
| `rollenhistorie` | Historie der Rollenänderungen |
| `vereinskleider_preiskorrekturauftraege` | Massenpreiskorrekturen |
| `vereinskleider_bestellformulare` | Konfigurierbare Bestellformulare |
| `vereinskleider_bestellformular_staende` | Bestellformularstände |

Das Referenzschema wurde bei dieser Dokumentationsaktualisierung nicht verändert. Zusätzliche Collections können im laufenden Betrieb durch Schreibzugriffe bzw. Indexinitialisierung entstehen. Die tatsächliche Existenz und die Indexkonfiguration in den einzelnen Umgebungen sind vor einer produktiven Freigabe gesondert zu prüfen; aus dem Diagramm folgt kein Nachweis einer Datenbankmigration.

**Diagramm aktualisieren:** Bei einer Änderung der Datenmodelle die DOT-Quelldatei anhand des Quellcodes pflegen und SVG und PNG neu erzeugen (Graphviz installiert, vom Repository-Stamm aus):

```powershell
dot -Tsvg docs/images/ER-Diagram_ClubMatiq.dot -o docs/images/ER-Diagram_ClubMatiq.svg
dot -Tpng -Gdpi=180 docs/images/ER-Diagram_ClubMatiq.dot -o docs/images/ER-Diagram_ClubMatiq.png
```


### Funktionsübersicht und Modulverknüpfungen

Die folgende Übersicht beschreibt den im Repository vorhandenen Funktionsumfang anhand der Oberflächen, API-Routen und Servermodule. Sie ist keine vollständige Abnahme sämtlicher Funktionen.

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
| Lieferantenbestellungen | Lieferantenbezogene Bestellungen, Wareneingänge und PDF-Ausgabe | [Lieferantenbestellungen](../../src/routes/vereinskleider/sammelbestellungen), [API](../../src/routes/api/vereinskleider/sammelbestellungen) |
| Verrechnung | Rechnungen, Teilrechnungen, Zahlungsverwaltung, PDF- und Datenexporte | [Verrechnung](../../src/routes/vereinskleider/verrechnung), [API](../../src/routes/api/vereinskleider/verrechnung) |
| Retouren und Gutschriften | Retourenerfassung, Rückerstattungsstatus, Gutschriftenexport und Historie | [Retouren](../../src/routes/vereinskleider/retouren), [Retouren-API](../../src/routes/api/vereinskleider/retouren), [Gutschriften-API](../../src/routes/api/vereinskleider/gutschriften) |
| Verkaufshistorie | Nachvollziehbarkeit vergangener Verkäufe und zugehöriger Vorgänge | [Historie](../../src/routes/vereinskleider/historie) |
| Benutzer und Vereine | Registrierung, Anmeldung, Abmeldung, Passwortänderung, Benutzeranlage, Einladungen, Rollen, Statuswechsel und Session-Verwaltung | [Benutzerverwaltung](../../src/routes/benutzer), [Benutzer-API](../../src/routes/api/benutzer), [Session-API](../../src/routes/api/session) |
| Mail-Einstellungen | Vereinsbezogene Versandkonfiguration und Testversand | [Mail-Einstellungen](../../src/routes/mail-einstellungen), [API](../../src/routes/api/mail-einstellungen) |
| Dokumentation | In die Anwendung eingebundene Dokumentationsseiten | [Dokumentationsbereich](../../src/routes/docs) |

**Modulübergreifende Abläufe:** Stammdaten bilden die Grundlage für Inventar und Vereinskleider. Ausleihen, Rückgaben, Verkäufe, Wareneingänge, Retouren und Inventuren können Bestände verändern; das Lagerjournal dient der Nachvollziehbarkeit. Bestellungen verbinden Bedarf, Beschaffung, Übergabe und Verrechnung. Rechnungen, Teilzahlungen, Gutschriften und Rückerstattungen bilden die finanzielle Abwicklung innerhalb des Prototyps ab. Die vollständige Finanzbuchhaltung bleibt ausserhalb von ClubMatiq.

### Externe Dienste und Schnittstellen

| Dienst | Einbindung | Abgrenzung |
|---|---|---|
| MongoDB / Atlas | [Datenbankverbindung](../../src/lib/server/mongodb.ts), Speicherung der Vereins- und Geschäftsdaten | Konfiguration und Betriebsnachweis separat prüfen |
| Netlify | Hosting der [Webanwendung](https://clubmatiq.netlify.app) | Deployment des finalen Abgabestands verifizieren |
| Cloudinary | [Bild-Upload](../../src/routes/api/upload) für Schadensmeldungen; vereinsbezogene Bildreferenzen in MongoDB | Zugriffsschutz, Aufbewahrung und Löschung im Betrieb prüfen |
| Resend | HTTP-API für Einladungs-E-Mails; Standardmethode ohne individuelle Versandkonfiguration | Versandannahme ist kein Zustellnachweis |
| SMTP | Vereinsbezogener Versand über Nodemailer und TLS | Benötigt gültige SMTP-Konfiguration |
| Microsoft 365 | Microsoft Graph sendMail mit OAuth-Client-Credentials und Zertifikatsauthentifizierung | Benötigt Entra-App, passende Berechtigungen und gültige vereinsbezogene Zertifikate |
| ClubDesk | CSV-basierter Mitgliederdatenaustausch und manuelle Buchungsbestätigung für Rechnungen und Gutschriften | Keine direkte ClubDesk-API-Synchronisation |
| TWINT | Abbildung der Zahlungsart im Verkaufs- und Verrechnungsprozess | Keine hier nachgewiesene direkte Zahlungsanbieter-API oder automatische Zahlungsbestätigung |

**ClubDesk:** [Testmitglieder-CSV](../../docs/testdaten/ClubMatiq_ClubDesk_Testmitglieder.csv) · [Mitgliederverwaltung](../../src/routes/stammdaten/mitglieder) · [Buchungsabgleich](../../src/routes/api/vereinskleider/clubdesk-abgleich). Der Buchungsabgleich speichert Datum, Referenz und erfassende Person; er löst keine Zahlung und keine externe Buchung aus.

**Riegen und Erstbezug (#71):** Beim CSV-Import werden ClubDesk-Gruppen und Gruppenfunktionen übernommen. Vereinsbezogene [Riegenstammdaten](../../src/routes/stammdaten/riegen) erlauben die Zuordnung zu Jugend- und Aktivbereichen sowie Mehrfachmitgliedschaften. Die [Zuordnungslogik](../../src/lib/server/riegenzuordnung.ts) berücksichtigt Gruppenfunktionen und aktive Riegen. Im Verkauf werden die aktuellen Riegen über eine [berechtigungsbeschränkte Mitgliedersuche](../../src/routes/api/vereinskleider/mitglieder) übernommen; die Erstbezugsberechtigung wird serverseitig erneut geprüft. Gemeinsame Erstbezugsansprüche können artikelübergreifend konfiguriert werden. Es erfolgt keine direkte ClubDesk-Synchronisation.

**Erstbezugsstornierungen (#34):** Positionsbezogene Rabattzuordnungen ermöglichen die Korrektur unverrechneter und verrechneter Bestellmengen. Reguläre Stücke werden zuerst storniert; der Anspruch wird erst bei vollständiger Stornierung der begünstigten Position freigegeben. Die [Stornierungs-API](../../src/routes/api/vereinskleider/stornierungen) erstellt Nettogutschriften und merkt Rückerstattungen vor. Rabattierte Verkäufe mit mehreren Teilrechnungen bleiben geschützt. Die manuelle Abnahme umfasst 20 bestandene Fälle inklusive Gutschriften-PDF.

**Dateiaustausch:** PDF-Berichte für Inventuren, Lieferantenbestellungen und Rechnungen sowie Excel-/Datenexporte für Inventar, Lagerjournal und finanzielle Vorgänge unterstützen die Weiterverarbeitung ausserhalb der Anwendung.

### E-Mail-Versand und Konfiguration

Administratoren können die Versandmethode vereinsbezogen konfigurieren. Der Einladungsprozess unterstützt Resend, SMTP und Microsoft 365. Einladungen können erneut versendet und widerrufen werden. Die integrierte Programmhilfe beschreibt die drei Versandmethoden.

- [E-Mail-Versand](../../src/lib/server/email.ts)
- [Microsoft-365-Anbindung](../../src/lib/server/microsoft365.ts)
- [Mail-Konfiguration und Verschlüsselung](../../src/lib/server/mail-einstellungen.ts)
- [Einladungs-API](../../src/routes/api/benutzer/einladen)
- [E-Mail-Hilfe im System](../../src/routes/docs)

SMTP-Geheimnisse und Microsoft-365-Zertifikatsdaten werden serverseitig mit AES-256-GCM geschützt. Microsoft 365 verwendet vereinsbezogene Zertifikate und private Schlüssel ohne globalen Zertifikats-Fallback. Die Implementierung prüft Gültigkeitszeitraum und Übereinstimmung des Schlüssels mit dem Zertifikat. Der tatsächliche Versand über alle Anbieter muss mit geeigneten Testkonfigurationen separat nachgewiesen werden.

| Umgebungsvariable | Zweck |
|---|---|
| `MONGODB_URI` | Datenbankverbindung |
| `PUBLIC_APP_URL` | Vertrauenswürdige HTTPS-Origin für Einladungslinks; Produktion benötigt diese Variable zwingend |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Resend-Versand |
| `MAIL_ENCRYPTION_KEY` | Schlüssel zur Verschlüsselung der Mail-Zugangsdaten (32 Byte, hexadezimal) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Bildspeicher |

Diese Übersicht enthält keine geheimen Werte und ist keine abschliessende Liste aller Laufzeit- und Testvariablen.

### Betriebsgrenzen und Weiterentwicklung

V1.0.0 ist gemäss dokumentierter Publish-Bestätigung produktiv veröffentlicht. Für den weiteren Betrieb sind insbesondere Datenschutz, Aufbewahrungs- und Löschkonzepte, Backup und Wiederherstellung, Monitoring, Missbrauchsschutz, Schlüsselrotation, Zertifikatserneuerung sowie Betriebsverantwortlichkeiten zu klären. Zustellstatus und Bounces bei Resend benötigen gegebenenfalls Webhooks. Echte Last- und Parallelitätstests sind gesondert zu planen.

Eine direkte ClubDesk-Synchronisation oder TWINT-Zahlungsintegration ist nicht als umgesetzt nachgewiesen. Solche Erweiterungen benötigen eine separate technische und fachliche Prüfung. Der Prototyp bleibt auch ohne direkte Anbindung an eine externe Vereinsbuchhaltung nutzbar.

> **Dokumentationsregel:** Implementierung, bestätigte Testergebnisse und geplante Erweiterungen getrennt ausweisen. Änderungen über Issues, Commits und Testprotokoll nachvollziehbar halten.


## V2 – Passwort zurücksetzen (Issue #88)

### Bedienung
Auf der Anmeldung «Passwort vergessen» wählen und die hinterlegte E-Mail-Adresse eingeben. Bei identischer E-Mail-Adresse in mehreren Vereinen zusätzlich die Vereins-ID eingeben (bei der Vereinsadministration erfragen). Die Rückmeldung ist unabhängig davon, ob ein Konto gefunden wurde. Bei einem berechtigten Konto und funktionierendem Vereins-Mailversand wird ein Link nach Verarbeitung der Warteschlange zugestellt. Dies kann einige Minuten dauern. Dieser gilt 30 Minuten. Nur der neueste Link ist gültig. Das neue Passwort muss 12 bis 1024 Zeichen umfassen, sich vom bisherigen unterscheiden und zweimal eingegeben werden. Nach erfolgreicher Änderung erneut anmelden. Bei fehlender E-Mail die Vereinsadministration kontaktieren.

### Betrieb und Deployment
- Serverseitige Umgebungsvariable `PASSWORD_RESET_BASE_URL` auf die vertrauenswürdige HTTPS-Origin der jeweiligen Umgebung setzen (ohne Pfad, Query oder Fragment). Lokal ist HTTP für localhost bzw. 127.0.0.1 ausserhalb der Produktion zulässig.
- Vereinsbezogenen Mailprovider konfigurieren und Testversand prüfen. Keine globale Ersatzkonfiguration. Passwort-Reset unterstützt SMTP, Microsoft 365 und ausdrücklich vom Verein ausgewähltes Resend. Resend verwendet die vorhandenen zentralen Umgebungsvariablen RESEND_API_KEY und RESEND_FROM_EMAIL; ohne explizite Auswahl erfolgt kein Versand.
- Datenbankschema inklusive Reset-Hash-Index, Ablaufdatum-Index und TTL-Index der Rate-Limits mit dem bestehenden Initialisierungsskript je Zielumgebung abgleichen.
- Demo: Reset deaktiviert. Keine echten Reset-Mails aus der Demo.
- Keine Tokens, Passwörter oder Mail-Zugangsdaten in Logs oder Testnachweisen speichern.
- Abgelaufene eingebettete Reset-Daten werden bei neuer Ausstellung bereinigt. Keinen TTL-Index auf Benutzerdokumente setzen.

### Asynchrone Verarbeitung und Netlify
- Die API speichert gültige, rate-limitierte Anfragen unabhängig vom Kontostatus in `passwort_reset_anfragen`. Keine Kontosuche und kein Mailversand im HTTP-Anfragepfad.
- TTL-Index auf `ablaufdatum` (10 Minuten), Verarbeitungsindex auf `status, erstelltAm`. Die TTL-Bereinigung erfolgt verzögert durch MongoDB; abgelaufene Anfragen werden unabhängig davon nicht übernommen.
- `netlify/functions/passwort-reset-worker.mts` ist für minütliche Ausführung konfiguriert. Pro Lauf maximal 20 Übernahmen, keine weitere Übernahme nach 15 Sekunden; laufende Provideraufrufe können länger dauern.
- Vor Freigabe im Netlify-Dashboard prüfen, ob die Funktion erkannt wird, tatsächlich geplant läuft und die richtige Datenbank sowie Mail- und URL-Umgebungsvariablen erhält. Scheduled Functions laufen nicht automatisch in allen Preview- oder Branch-Deployments. DEV-Abnahme benötigt eine Umgebung mit funktionierender Ausführung.
- Bei Providerfehler oder Prozessabbruch wird kein automatischer Wiederholungsversand garantiert. Betroffene Benutzer können nach Ablauf der Rate-Limits erneut anfragen. Keine personenbezogenen Daten oder Tokens protokollieren.

### Sicherheitsgrenzen
Die Mindestantwortdauer von 1,5 Sekunden bleibt bestehen. Kontosuche und Mailversand erfolgen ausschliesslich im separaten Worker; damit entfällt die direkte Abhängigkeit der HTTP-Antwortzeit vom Mailprovider und Kontostatus. Timing-Messungen und tatsächliche Worker-Ausführung bleiben Teil der Abnahme. Mehrdeutige E-Mail-Zuordnungen ohne Vereins-ID werden neutral abgelehnt. Eine optionale Vereins-ID grenzt die Suche ein. Die reguläre Registrierung erzwingt einen global eindeutigen E-Mail-Index; identische Adressen sind daher im regulären Betrieb nicht vorgesehen. Vor Freigabe den Index in der Zielumgebung verifizieren.

### Lokaler DEV-Betrieb

DEV läuft lokal, nicht auf Netlify. In der lokalen `.env` muss `MONGODB_DB_NAME=clubmatiq_dev` und `PASSWORD_RESET_BASE_URL=http://localhost:5173` gesetzt sein. Nach der Datenbankinitialisierung (`npm run db:init:dev -- --apply`) in getrennten Terminals `npm run dev` und `npm run dev:reset-worker` starten. Der Worker verarbeitet Anfragen im Minutenintervall. Für Resend muss der Verein Resend ausdrücklich auswählen; API-Key und Absender müssen lokal konfiguriert sein. Bei onboarding@resend.dev gelten die Empfängerbeschränkungen des Resend-Testbetriebs.

#### Windows: HTTPS-Zertifikate

Bei `UNABLE_TO_GET_ISSUER_CERT_LOCALLY` unter Node.js 26 kann der vertrauenswürdige Windows-Zertifikatsspeicher eingebunden werden:

```powershell
$env:NODE_USE_SYSTEM_CA = "1"
node -e "fetch('https://api.resend.com').then(r => console.log('HTTP-Status:', r.status)).catch(e => console.error(e.message, e.cause?.code))"
npm run dev:reset-worker
```

Die TLS-Prüfung darf nicht deaktiviert werden. Die lokale Zertifikatslösung wurde am 07.12.2026 als erfolgreich bestätigt; die vollständige manuelle Reset-Abnahme ist separat zu protokollieren. DEMO bleibt ohne Reset-Versand. Der produktive Scheduled Worker muss bei der Freigabe separat verifiziert werden.


[Abnahme ST-88](../testing/System-Abnahmetestprotokoll.md#v2--passwort-reset-st-88).

### Produktive Inbetriebnahme am 23.12.2026

`PASSWORD_RESET_BASE_URL` ist die öffentliche HTTPS-Origin der PROD-Instanz, ohne Pfad. Netlify kann die öffentliche URL bei der Secret-Prüfung beanstanden, wenn sie in Dokumentation oder Quellcode steht. Für diesen konkreten, nicht geheimen Wert kann im jeweiligen Projekt `PASSWORD_RESET_BASE_URL` gezielt zur bestehenden kommaseparierten `SECRETS_SCAN_OMIT_KEYS`-Liste hinzugefügt werden. Keine Scan-Ausnahme für Passwörter, Verschlüsselungsschlüssel, Datenbank-URIs oder API-Schlüssel; globalen Scanner nicht abschalten. Neue Umgebungswerte erfordern ein erneutes Deployment. Nach Korrektur und erfolgreichem Build wurde ST-88-18 am 23.12.2026 als bestanden bestätigt; siehe [Systemabnahme](../testing/System-Abnahmetestprotokoll.md#v2--passwort-reset-st-88).
