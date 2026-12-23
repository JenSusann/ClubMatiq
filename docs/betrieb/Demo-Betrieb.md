# ClubMatiq – Demo-Betrieb

## Zweck und Zugang

Separate Umgebung für die ZHAW-Zwischen- und Schlussabgabe: https://clubmatiq-demo.netlify.app. Ausschliesslich fiktive Daten des Turnvereins Musterhausen. Die öffentlichen Testkonto-Adressen stehen in der [Installationsanleitung](../entwicklung/Installation.md#testzugänge-für-dev-und-demo). Passwörter ausschliesslich geschützt konfigurieren und separat über Moodle bereitstellen, niemals im Repository.

## Umgebungen

| Umgebung | Datenbank | Start |
|---|---|---|
| Development | clubmatiq_dev | npm run dev |
| Demo | clubmatiq_demo | npm run dev:demo (Port 5174) |
| Integrationstests | clubmatiq_test | npm run test:integration |
| Production | clubmatiq | bestehendes Netlify-Projekt |

Die CI nutzt gemäss [Pilotbetrieb](../testing/Pilotbetrieb.md) eine temporäre lokale MongoDB-Instanz. Demo verwendet einen eigenen MongoDB-Benutzer mit readWrite ausschliesslich auf clubmatiq_demo. Lokale Konfiguration in .env.demo.local, nicht committen.

## Initialisierung und Reset

```powershell
npm run db:init:demo
npm run db:init:demo -- --apply
npm run db:seed:demo
# V2: Schreibvorgang nur über bestätigten Reset (siehe unten)
```

Vor Reset Demo-Zugriffe und parallele Schreibvorgänge unterbinden. Reset löscht Demo-Daten und erstellt den Seed innerhalb einer Transaktion neu; bestehende Indizes bleiben erhalten. Manuell erzeugte Testfälle gehen verloren; manuell erfasste Vorgänge werden nicht wiederhergestellt. Der V2-Seed enthält eigene fiktive Teilzahlungen, Retouren und Gutschriften.

```powershell
npm run db:reset:demo
npm run db:reset:demo -- --apply --confirm=clubmatiq_demo
```

Anschliessend Anmeldung und Datenbestand prüfen. Keine produktiven Zugangsdaten verwenden.

## Netlify

Eigenes Projekt clubmatiq-demo, Repository JenSusann/ClubMatiq, historischer V1-Quellbranch main, Build npm run build. V2-DEMO wird separat aus dem geprüften V2-Commit manuell veröffentlicht; das Produktionsprojekt bleibt unverändert. Publish-Verzeichnis anhand erfolgreicher Projektkonfiguration beibehalten. MONGODB_URI nur mit Demo-Benutzer, MONGODB_DB_NAME=clubmatiq_demo, PUBLIC_APP_URL=https://clubmatiq-demo.netlify.app, SECRETS_SCAN_OMIT_KEYS=MONGODB_DB_NAME. Secrets Scanner nicht vollständig deaktivieren. Keine produktiven Mail-, Cloudinary- oder Verschlüsselungszugangsdaten hinterlegen.

## Abnahme und Freigabe

**Release V1.0.0 (02.12.2026):** Demo veröffentlicht, 13/13 Release-Abnahmetests in der manuellen Abnahme bestanden. Keine erneute unabhängige Online-Prüfung in dieser Dokumentationsiteration. Die nachfolgenden Nachweise betreffen den früheren Stand vom 27.11.2026.

Historische lokale Abnahme 10/10, Online-Abnahme 15/15 gemäss dokumentierter Ergebnisbestätigung am 27.11.2026, siehe [Systemabnahmetestprotokoll](../testing/System-Abnahmetestprotokoll.md). Foto-Upload und E-Mail-Einstellungen gesperrt; vorgesehene Isolationsprüfungen gemäss dokumentierter Ergebnisbestätigung bestanden; kein unabhängiger Penetrationstest.

- [x] Automatische Builds gestoppt (Screenshot 27.11.2026).
- [x] Stand d2c2d1e am 27.11.2026 um 16:45 Uhr veröffentlicht (Netlify-Screenshot); interne Deployment-ID nicht erfasst.
- [x] Demo-Banner, Foto-Hinweis und Schadensmeldung ohne Foto nachgeprüft.
- [x] Vorgesehene Prüfungen externer Schnittstellen und Datenbanktrennung bestanden (schriftliche Ergebnisbestätigung 27.11.2026; finale Nachprüfung 7/7).
- [x] Finaler Demo-Reset durchgeführt und erwarteter Datenbestand gemäss dokumentierter Ergebnisbestätigung am 27.11.2026 geprüft.
- [ ] Demo-Link, Repository-Link und Zugangsdaten über Moodle bereitstellen.

## Usability-Testtag 16.12.2026 – V2-Teststand

Vor dem bestätigten Reset Demo-Backup erstellen und Schreibzugriffe unterbinden. Nur DEMO auf den geprüften V2-Commit umstellen, niemals das Produktionsprojekt. Fünf Testkonten, 44 Mitglieder, zwölf Gruppenzuordnungen, drei eigene Rollenprofile, 15 Verkäufe, vier Inventuren sowie Lieferungen, Retouren und Gutschriften sind vorgesehen. Keine echten Zahlungen oder Mailversand. Nach Reset Anmeldung aller Rollen, Bestellformular, offene Inventur, Teilzahlung, Retouren und Preiskorrektur-Vorschau prüfen. Testpersonen zeitlich oder nach Aufgaben trennen, damit gemeinsame Testdaten nicht gleichzeitig verändert werden. Historischer Planungsstand vor der Durchführung; bestätigter Stand siehe nächster Abschnitt.


### Bestätigter technischer Stand – 15.12.2026

- Reset ausschliesslich in `clubmatiq_demo` nach Migration des veralteten ClubDesk-Mitgliederindex erfolgreich; Konsistenzprüfung erfolgreich gemäss Terminalausgabe. Die vorangegangene fehlgeschlagene Transaktion (E11000) wurde nicht als Erfolg gewertet.
- V2-Stand [`8613c28`](https://github.com/JenSusann/ClubMatiq/commit/8613c285d92fe591b12dbb6a9f6951c103939216) gemäss dokumentierter Publish-Bestätigung im separaten Netlify-DEMO-Projekt publiziert, automatische Builds gestoppt. 15/15 technische Demo-Abnahmen schriftlich als bestanden bestätigt; Anzeigeanzahlen hängen von Statusfiltern ab. Keine erneute unabhängige Live-Prüfung; Backup-Erstellung nicht separat bestätigt.
- [`3805663`](https://github.com/JenSusann/ClubMatiq/commit/38056630267c166fb2292904a7c4d845451d0994) korrigiert die fiktiven Namen im Seed; Merge-CI [49653669400](https://github.com/JenSusann/ClubMatiq/actions/runs/49653669400) erfolgreich. Die Namenskorrektur im laufenden DEMO-Datenbestand ist noch zu prüfen; kein automatischer Reset oder Publish erforderlich.
- Für den Testtag gelten der [Testtagsleitfaden, die getrennten Testdaten und das anonymisierte Protokoll](../testing/Usability-Testplan.md#durchführung-am-16122026--zhaw-usability-evaluation-v2-teststand). Vor Beginn aktuellen Publish-Commit, Ausgangsbestände und verfügbare Erstbezugsansprüche prüfen. Keine Datenbank- oder Deployment-Änderung während der Evaluation. Die technischen Abnahmen ersetzen keine externe Nutzerevaluation.


## V2 – Vorschau der E-Mail-Einstellungen (16.12.2026)

Die Kachel E-Mail-Einstellungen ist für Administratoren in der Demo sichtbar. Resend, SMTP und Microsoft 365 können ohne externe Verbindung anhand fester Beispieldaten angesehen werden. Die Eingabefelder, Speicherung und der Testversand sind deaktiviert; die Mail-API bleibt vollständig gesperrt. Es werden keine gespeicherten Vereinszugangsdaten geladen. Keine echten Zugangsdaten in der Demo hinterlegen.

Manuelle Nachprüfung nach einem freigegebenen Demo-Publish: Als Demo-Admin unter Administration die Kachel öffnen, alle drei Versandmethoden auswählen, fiktive Felder und deaktivierte Aktionen prüfen. Als Standardmitglied Direktzugriff prüfen. Automatisierte Negativtests sichern die serverseitige API-Sperre ab. Der neue Stand ersetzt nicht den historischen Abnahmenachweis; Live-Publish und manuelle Abnahme sind offen.

### Bestätigter Evaluationsstand – 16.12.2026

Die Usability-Evaluation wurde gemäss Testdokumentation auf `clubmatiq-demo.netlify.app` mit dem V2-Teststand [`4c05d57`](https://github.com/JenSusann/ClubMatiq/commit/4c05d579754a20e8e55206bed9d3755b7c00818d) (`4c05d579754a20e8e55206bed9d3755b7c00818d`, Branch `develop/v2.0.0`) durchgeführt. Netlify zeigt die Veröffentlichung um **12:28 Uhr** am 16.12.2026 und gestoppte Builds; Grundlage ist der bereitgestellte Screenshot. Keine erneute technische Abnahme, Deployment-ID oder Datenbankprüfung nachgewiesen. Die 15/15 technischen Prüfungen des 15.12. bleiben historisch separat. Qualitatives Feedback und offene Einzelmesswerte: [Usability-Testplan](../testing/Usability-Testplan.md#auswertung-nach-dem-testtag).

### V2.0.0 – veröffentlicht am 23.12.2026

[ClubMatiq DEMO](https://clubmatiq-demo.netlify.app) wurde um 11:45 MEZ auf `main@01bae1d` veröffentlicht, gemäss bereitgestelltem Netlify-Screenshot (Published; Builds gestoppt). Der Commit entspricht [GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0). Dieser Publish ist vom Evaluationsstand am 16.12. zu unterscheiden. Genaue Deployment-ID und Datenstand sind nicht separat belegt; kein neuer Reset oder technischer Test aus dem Publish abgeleitet. [Systemabnahme](../testing/System-Abnahmetestprotokoll.md).
