# Installation, System- und Funktionsübersicht V1.0.0 (#42)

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
| PUBLIC_APP_URL | Basis-URL der Anwendung |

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

Die folgenden Testkonten wurden am 02.12.2026 durch die Projektleitung bestätigt. Die beiden fiktiven Vereine ermöglichen insbesondere vereinsübergreifende Berechtigungs- und Isolationstests.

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
Inventar und Stammdaten; Inventur und Bewertung; Ausleihe und Rückgabe; QR-Zugang; Schadensmeldungen; Vereinskleider und Ansprüche; Beschaffung und Bestellbedarf; Verrechnung und Korrekturen; Benutzer und Rollen; Mail und Mitgliederimport. Details: [README](../../README.md), [Story Map](../requirements/User-Story-Map.md), [Qualitätsnachweise](../testing/Qualitaetsnachweise-V1.md).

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

Weitere Nachweise: [Story Map](../requirements/User-Story-Map.md), [Systemabnahme](../testing/System-Abnahmetestprotokoll.md), [Qualitätsnachweise](../testing/Qualitaetsnachweise-V1.md). Keine vollständige neue Funktionsabnahme.
