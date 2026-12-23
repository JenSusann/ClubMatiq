# Pilotbetrieb – Issue #115

Historischer Pilottermin: 28.11.2026. Die nachfolgenden Einträge dokumentieren den jeweiligen damaligen Stand. V1.0.0 ist gemäss dokumentierter Betriebsabnahme seit 02.12.2026 produktiv; eine erneute Online-Abnahme und die vollständige Auswertung des Pilotverkaufs bleiben offen.

## Inhaltsverzeichnis

- [Umgebungen](#umgebungen)
- [Freigabe – aktueller Stand 27.11.2026](#freigabe--aktueller-stand-27112026)
- [Live-Test](#live-test)
- [Abnahmenachweis Datenbankumgebungen – 27.11.2026](#abnahmenachweis-datenbankumgebungen--27112026)
- [Produktive Abnahme – 27.11.2026](#produktive-abnahme--27112026)
- [Backup-Abnahme – 27.11.2026](#backup-abnahme--27112026)
- [Produktive Abnahme v0.9.2 – 27.11.2026](#produktive-abnahme-v092--27112026)
- [PROD-Backup vor Pilotbetrieb – 27.11.2026](#prod-backup-vor-pilotbetrieb--27112026)
- [Abschlussabnahme Issue #125 – 27.11.2026](#abschlussabnahme-issue-125--27112026)
- [Inventur-Hotfix #146](#inventur-hotfix-146--30112026)
- [Backup-Nachweis](#backup-nachweis--inventur-hotfix-146)

## Umgebungen

| Umgebung | Datenbank | Atlas-Benutzer |
|---|---|---|
| Produktion (main) | clubmatiq | clubmatiq_prod_user |
| Entwicklung | clubmatiq_dev | clubmatiq_dev_user |
| Lokale Integrationstests | clubmatiq_test | clubmatiq_test_user |
| Demo | clubmatiq_demo | clubmatiq_demo_user |

CI verwendet eine temporäre lokale MongoDB-Instanz. MONGODB_DB_NAME muss explizit gesetzt sein. MONGODB_TEST_URI bleibt für echte Integrationstests separat. Keine produktiven Geheimnisse in Preview-Deployments. Testdatenbereinigung ist für clubmatiq gesperrt. Produktive Journalindexänderungen erfordern --confirm-production.

## Freigabe – aktueller Stand 27.11.2026

Die nachfolgenden historischen Nachweise bleiben unverändert; frühere offene Punkte können durch spätere Nachweise erledigt sein.
- [x] CI erfolgreich (Stand 3633ad09)
- [x] Verschlüsselte DEV-Wiederherstellung und PROD-Archivprüfung bestanden (kein vollständiger PROD-Restore)
- [x] Datenbanktrennung und produktiver Smoke-Test bestätigt
- [x] Lesende Zugriffsprüfung je Datenbank inklusive verweigerter Fremdzugriffe
- [ ] Alte Admin-Verbindung überall ersetzt und erst danach Benutzer entfernen
- [ ] Vollständige Prüfung der Vereinsdaten, Bestände, Preise und Erstbezüge (produktive Kurzabnahme v0.9.2 vorhanden)
- [ ] Generalprobe und Rückfalllösung verfügbar

## Live-Test
Ergebnisse erst nach tatsächlicher Durchführung erfassen: Verkäufe, Zahlungsarten, Übergaben, Bestandsänderungen, Fehler, Feedback und Kassenabgleich. Keine personenbezogenen Nachweise im Repository.

## Abnahmenachweis Datenbankumgebungen – 27.11.2026

Manuell lokal ausgeführt und schriftlich bestätigt: Referenzschema exportiert; DEV und DEMO initialisiert; PROD, DEV und DEMO jeweils 28 Collections und 35 Indizes. Erneute DEMO-Initialisierung erfolgreich. Netlify-Variablen gespeichert, produktive Laufzeit noch nicht abgenommen.

| Benutzer | PROD | DEV | DEMO | TEST |
|---|---|---|---|---|
| PROD | erlaubt | verweigert | verweigert | verweigert |
| DEV | verweigert | erlaubt | verweigert | verweigert |
| DEMO | verweigert | verweigert | erlaubt | verweigert |
| TEST | verweigert | verweigert | verweigert | erlaubt |

16/16 Prüfungen mittels listCollections bestanden. Keine Schreibzugriffe getestet. Keine Zugangsdaten protokolliert. Backup, produktiver Smoke-Test und Entfernung des alten Administrators bleiben offen.

## Produktive Abnahme – 27.11.2026

Netlify Production: main@cce1443 veröffentlicht, Auto Publishing Locked aktiv (Screenshot). Manuelle Ergebnisse schriftlich bestätigt.

| Test | Prüfung | Ergebnis |
|---|---|---|
| ST-115-01 | Startseite erreichbar | Bestanden |
| ST-115-02 | Turnverein Weiningen registrieren | Bestanden |
| ST-115-03 | Abmelden und erneut anmelden | Bestanden |
| ST-115-04 | Administration öffnen | Bestanden |
| ST-115-05 | Kategorie erstellen | Bestanden |
| ST-115-06 | Lagerort erstellen | Bestanden |
| ST-115-07 | Speicherung in clubmatiq kontrollieren | Bestanden |
| ST-115-08 | Keine entsprechenden Daten in DEV und DEMO | Bestanden |
| ST-115-09 | E-Mail-Testversand | Ausstehend – Konfiguration erneut erforderlich |

8/9 bestanden, 1 ausstehend. Backup/Wiederherstellung, Ablösung des alten Atlas-Administrators und Pilotbetrieb bleiben offen.

## Backup-Abnahme – 27.11.2026

MongoDB Database Tools 100.20.1 installiert. DEV-Backup um 01:23:33 MEZ und PROD-Backup um 01:23:54 MEZ erfolgreich laut lokaler Konsolenausgabe. Archive ausserhalb des Repositorys gespeichert. Verschlüsselung und Wiederherstellung noch nicht nachgewiesen. Vor und nach der Kleiderbörse erneut sichern; Schreibvorgänge während der Sicherung pausieren.

### Wiederherstellungsprüfung

- Nicht leere Restore-Datenbank: erwarteter Abbruch vor mongorestore, bestanden.
- Isolierter Restore des DEV-Archivs vom 27.11.2026, 01:23:33 MEZ: erfolgreich.
- 28 Collections und 35 Indizes laut Konsolenausgabe wiederhergestellt; Anzahl entspricht dem bekannten Schema.
- Alle Collections enthielten 0 Dokumente. Wiederherstellung von Dokumentinhalten und exakte Indexdefinitionen noch nicht nachgewiesen.
- Verschlüsselte Ablage weiterhin offen.

- Zweiter DEV-Restore (Backup 01:33:40 MEZ): 28 Collections, 9 Dokumente, 36 Indizes erfolgreich wiederhergestellt. Exakter Vergleich noch ausstehend.

- Automatisierter Vergleich mit scripts/verify-restore.mjs: alle 28 Collections mit inhalte=true und indizes=true; 9 Dokumente und 36 Indizes. DEV-Restore-Abnahme bestanden. Kein produktiver Restore durchgeführt. Verschlüsselte Ablage weiterhin offen.

### Verschlüsselter Backup-Test

- Windows-Tool-Erkennung: DEV-Backup um 01:36:45 MEZ erfolgreich.
- AES-256-GCM DEV-Backup vom 27.11.2026, 11:41:15 MEZ erfolgreich wiederhergestellt.
- Automatisierter Datenvergleich: 28 Collections, 9 Dokumente, 36 Indizes; alle Inhalte und Indexdefinitionen stimmen überein.
- BitLocker-Status mangels Administratorrechten nicht überprüfbar. DEV-Testschlüssel nicht für PROD verwenden.
- PROD-Verschlüsselung, sichere Schlüsselablage und CI-Sicherheitstests noch offen.

- Lokale Unit-Tests zur Backup-Kryptografie laut Rückmeldung erfolgreich: Roundtrip, falscher Schlüssel, manipulierte Daten und Authentifizierungstag, abgeschnittenes Archiv, unterschiedliche Nonces. CI und produktive verschlüsselte Sicherung noch ausstehend.

- Verschlüsseltes PROD-Backup am 27.11.2026 gemäss dokumentierter Ergebnisbestätigung erstellt.
- JSDoc-Typisierung korrigiert; lokale Prüfung und CI gemäss dokumentierter Ergebnisbestätigung erfolgreich (Commit a148e20).
- Offline-Archivprüfung PROD und sichere Schlüsselablage noch nicht bestätigt. Kein vollständiger PROD-Restore durchgeführt.

- PROD-Offline-Archivprüfung bestanden: `clubmatiq_2026-11-27T10-46-12-010Z.archive.gz.enc` (27.11.2026, 11:46:12 MEZ). AES-GCM-Authentifizierung und GZIP-Integrität erfolgreich. Kein produktiver Restore durchgeführt. Sichere Schlüsselablage weiterhin separat zu bestätigen.

- Lokale Backup-Bereinigung bestätigt: drei unverschlüsselte DEV-Archive und ein unverschlüsseltes PROD-Archiv entfernt. Verbleibend: verschlüsseltes DEV-Archiv (2980 Bytes) und PROD-Archiv (2750 Bytes). Keine forensisch sichere Löschung nachgewiesen. Sichere separate Schlüsselaufbewahrung noch zu bestätigen.

### Ergänzende Pilotabnahme – 27.11.2026

- ST-115-09 – Microsoft-365-Testversand: Bestanden. Screenshot bestätigt Eingang der Test-E-Mail «ClubMatiq – Microsoft-365-Testversand» beim Empfänger Kasse TVW.
- Separate sichere Aufbewahrung der DEV- und PROD-Backup-Schlüssel inklusive geschützter PROD-Ersatzkopie schriftlich bestätigt.
- PR #123 erfolgreich in main gemergt (d09a234); finale PR-CI: 5 erfolgreich, 3 übersprungen, 0 fehlgeschlagen.


## Produktive Abnahme v0.9.2 – 27.11.2026

Release: [v0.9.2](https://github.com/JenSusann/ClubMatiq/releases/tag/v0.9.2), Merge-Commit `0fa4d3943d222d8bb489c448278b8b1fd5dac568`, PR #131. PR-CI 46014689417, Main-CI 46015038832 und Tag-CI 46015282887 erfolgreich.

| Prüfung | Ergebnis |
|---|---|
| Footer zeigt v0.9.2 | Bestanden |
| Anmeldung beim Turnverein Weiningen | Bestanden |
| Bestehende Mitglieder und Artikel vorhanden | Bestanden |
| Kombinierbare Erstbezugsrabatte auswählbar | Bestanden |
| Gwändli und Hosen mit korrektem Gesamtpreis | Bestanden |
| Massenbearbeitung der Verkaufspreise verfügbar | Bestanden |
| Navigation bei neuer Artikelanlage korrekt | Bestanden |

Einzelbestätigung: 7/7 bestanden. Manuelle DEV-Abnahme #130: 13/13 bestanden. Produktive Kurzabnahme bestätigt die genannten Funktionen, nicht sämtliche Stornierungsvarianten. Bestehende Sperren für bezahlte Verkäufe ohne Beleg, rabattierte Teilrechnungen und zusätzliche manuelle Rabatte bei Stornierungen bleiben bestehen. Der eigentliche Pilotverkauf (#115) steht noch aus.


## PROD-Backup vor Pilotbetrieb – 27.11.2026

`clubmatiq_2026-11-27T14-36-43-377Z.archive.gz.enc`: Erstellung und AES-GCM-/GZIP-Verifizierung erfolgreich. Kein vollständiger PROD-Restore durchgeführt.


## Abschlussabnahme Issue #125 – 27.11.2026

ClubDesk-Gruppenimport korrigiert in PR #124, produktiv seit v0.9.1. ST-125-01 bis ST-125-08: Versionsanzeige, erneuter Import, keine Duplikate, Gruppenauswahl, Zuordnung, automatische Mitgliederzuordnung, Mehrfachmitgliedschaften und Funktionen bestanden. ST-125-09 Erstbezugsrabatt und ST-125-10 Riegenrabatte schriftlich bestätigt. Gesamt: 10/10 bestanden. Hotfix in beide Entwicklungsbranches übernommen (PR #132 und #133).

## Inventur-Hotfix #146 – 30.11.2026

Produktiver Inventurabschluss meldete zunächst eine deaktivierte Grössenvariante, danach HTTP 504 nach rund 30 Sekunden. Verschlüsseltes PROD-Backup vor Hotfix: `clubmatiq_2026-11-30T08-25-07-397Z.archive.gz.enc`, 51’412 Bytes; AES-GCM-Authentifizierung und GZIP-Prüfung erfolgreich. Kein vollständiger PROD-Restore. Hotfix basiert auf dem veröffentlichten Commit `0fa4d39`. Release v0.9.3 (Commit `6b05f7f`, PR #147) erstellt; PR-, Main- und Tag-CI erfolgreich. Main-CI nach Wiederholung wegen MongoDB-Containerstart erfolgreich; Tag-CI 46390285361. Produktiver Abschluss der Inventur mit 172 Positionen und Nachprüfungen (Bestandskorrekturen, Lagerjournal, PDF) am 30.11.2026 gemäss dokumentierter Ergebnisbestätigung erfolgreich. Backup nach Hotfix zusammenfassend bestätigt; Archivname, Prüfsumme und Integritätsprüfung nicht separat belegt. Produktive API-Laufzeit und Netlify-Commit nicht separat verifiziert.

Technischer Nachweis des PROD-Backups vor Hotfix: [Backup-Nachweis](#backup-nachweis--inventur-hotfix-146).


---

## Backup-Nachweis – Inventur-Hotfix #146

Datum: 30.11.2026. Umgebung: PROD (`clubmatiq`). Nach Pilotbetrieb, vor Veröffentlichung von v0.9.3.

### Bereinigter Konsolenverlauf

Auszüge aus der tatsächlichen PowerShell-Sitzung. Persönliche Pfade und Schlüsselablage anonymisiert; Tabellenausgaben auf relevante Spalten reduziert. Keine Schlüsselwerte oder Zugangsdaten enthalten.

### Vorhandene Archive

```powershell
Get-ChildItem "$env:USERPROFILE\ClubMatiq-Backups" -Recurse -Force -File |
    Select-Object FullName
```

```text
<BACKUP_DIR>\dev\clubmatiq_dev_2026-11-27T10-41-15-741Z.archive.gz.enc
<BACKUP_DIR>\prod\clubmatiq_2026-11-27T10-46-12-010Z.archive.gz.enc
<BACKUP_DIR>\prod\clubmatiq_2026-11-27T14-36-43-377Z.archive.gz.enc
```

### Schlüsselprüfung und Erstellung

```powershell
$keyDir = "<GESCHUETZTER_SCHLUESSELPFAD>"
Get-ChildItem -LiteralPath $keyDir -Force -File | Select-Object Name, FullName
$env:CLUBMATIQ_BACKUP_KEY_FILE = Join-Path $keyDir "clubmatiq-prod-backup.key"
Test-Path $env:CLUBMATIQ_BACKUP_KEY_FILE -PathType Leaf
```

Ausgabe: `True`. Dies belegt die Existenz der Schlüsseldatei, nicht die Sicherheit ihres Speicherorts.

```powershell
node scripts/backup-database.mjs prod
```

```text
Backup erstellt: <BACKUP_DIR>\prod\clubmatiq_2026-11-30T08-25-07-397Z.archive.gz.enc
```

```powershell
Get-ChildItem "$env:USERPROFILE\ClubMatiq-Backups\prod" |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 3 Name, Length, LastWriteTime
```

| Archiv | Bytes | LastWriteTime (MEZ) |
|---|---:|---|
| clubmatiq_2026-11-30T08-25-07-397Z.archive.gz.enc | 51412 | 30.11.2026 09:25:14 |
| clubmatiq_2026-11-27T14-36-43-377Z.archive.gz.enc | 37446 | 27.11.2026 15:36:51 |
| clubmatiq_2026-11-27T10-46-12-010Z.archive.gz.enc | 2750 | 27.11.2026 11:46:16 |

### Prüfsumme

```powershell
$backupFile = Get-ChildItem "$env:USERPROFILE\ClubMatiq-Backups\prod" -Filter "*.archive.gz.enc" |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1
Get-FileHash -Path $backupFile.FullName -Algorithm SHA256
```

```text
SHA256 DC6108286DF29B0BF097FC2DECE05659BC051BC47D79E9A46DAE812B347D1743
```

### Offline-Integritätsprüfung

```powershell
node --input-type=module -e "import {loadKey,decrypt} from './scripts/backup-crypto.mjs'; import {readFile} from 'node:fs/promises'; import {gunzipSync} from 'node:zlib'; const data=decrypt(await readFile(process.argv[1]),await loadKey()); const raw=gunzipSync(data); console.log('AES-256-GCM: OK'); console.log('GZIP: OK'); console.log('Archivgroesse:',raw.length,'Bytes');" "$($backupFile.FullName)"
```

```text
AES-256-GCM: OK
GZIP: OK
Archivgroesse: 536716 Bytes
```

## Ergebnis und Grenzen

Erstellung, authentifizierte Entschlüsselung und GZIP-Prüfung bestanden. SHA-256 als Referenz ermittelt; kein Vergleich mit einer früheren Prüfsumme dokumentiert. Kein vollständiger PROD-Restore oder Prüfung aller Datenbankinhalte durchgeführt. Der Nachweis betrifft den Stand vor dem Hotfix, nicht den Stand nach Inventurabschluss.

## Backup nach Hotfix

Schriftliche Sammelbestätigung vom 30.11.2026 liegt vor. Separater Konsolenverlauf, Archivname, Prüfsumme und Integritätsprüfung für dieses Backup liegen noch nicht vor.
