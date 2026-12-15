# ClubMatiq – Demo-Betrieb

## Zweck und Zugang

Separate Umgebung für die ZHAW-Zwischen- und Schlussabgabe: https://clubmatiq-demo.netlify.app. Ausschliesslich fiktive Daten des Turnvereins Musterhausen. Die öffentlichen Testkonto-Adressen stehen in der [Installationsanleitung](../entwicklung/Installation-V1.md#testzugänge-für-dev-und-demo). Passwörter ausschliesslich geschützt konfigurieren und separat über Moodle bereitstellen, niemals im Repository.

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

Eigenes Projekt clubmatiq-demo, Repository JenSusann/ClubMatiq, Branch main, Build npm run build. Publish-Verzeichnis anhand erfolgreicher Projektkonfiguration beibehalten. MONGODB_URI nur mit Demo-Benutzer, MONGODB_DB_NAME=clubmatiq_demo, PUBLIC_APP_URL=https://clubmatiq-demo.netlify.app, SECRETS_SCAN_OMIT_KEYS=MONGODB_DB_NAME. Secrets Scanner nicht vollständig deaktivieren. Keine produktiven Mail-, Cloudinary- oder Verschlüsselungszugangsdaten hinterlegen.

## Abnahme und Freigabe

**Release V1.0.0 (02.12.2026):** Demo veröffentlicht, 13/13 Release-Abnahmetests gemäss Projektleitung bestanden. Keine erneute unabhängige Online-Prüfung in dieser Dokumentationsiteration. Die nachfolgenden Nachweise betreffen den früheren Stand vom 27.11.2026.

Historische lokale Abnahme 10/10, Online-Abnahme 15/15 gemäss Anwenderbestätigung am 27.11.2026, siehe [Systemabnahmetestprotokoll](../testing/System-Abnahmetestprotokoll.md). Foto-Upload und E-Mail-Einstellungen gesperrt; vorgesehene Isolationsprüfungen gemäss Anwenderbestätigung bestanden; kein unabhängiger Penetrationstest.

- [x] Automatische Builds gestoppt (Screenshot 27.11.2026).
- [x] Stand d2c2d1e am 27.11.2026 um 16:45 Uhr veröffentlicht (Netlify-Screenshot); interne Deployment-ID nicht erfasst.
- [x] Demo-Banner, Foto-Hinweis und Schadensmeldung ohne Foto nachgeprüft.
- [x] Vorgesehene Prüfungen externer Schnittstellen und Datenbanktrennung bestanden (Anwenderbestätigung 27.11.2026; finale Nachprüfung 7/7).
- [x] Finaler Demo-Reset durchgeführt und erwarteter Datenbestand gemäss Anwenderbestätigung am 27.11.2026 geprüft.
- [ ] Demo-Link, Repository-Link und Zugangsdaten über Moodle bereitstellen.

## Usability-Testtag 16.12.2026 – V2-Teststand

Vor dem bestätigten Reset Demo-Backup erstellen und Schreibzugriffe unterbinden. Nur DEMO auf den geprüften V2-Commit umstellen, niemals das Produktionsprojekt. Fünf Testkonten, 44 Mitglieder, zwölf Gruppenzuordnungen, drei eigene Rollenprofile, 15 Verkäufe, vier Inventuren sowie Lieferungen, Retouren und Gutschriften sind vorgesehen. Keine echten Zahlungen oder Mailversand. Nach Reset Anmeldung aller Rollen, Bestellformular, offene Inventur, Teilzahlung, Retouren und Preiskorrektur-Vorschau prüfen. Testpersonen zeitlich oder nach Aufgaben trennen, damit gemeinsame Testdaten nicht gleichzeitig verändert werden. Seed-Ausführung und Online-Abnahme noch nicht bestätigt.
