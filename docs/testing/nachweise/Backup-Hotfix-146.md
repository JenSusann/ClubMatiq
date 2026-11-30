# Backup-Nachweis – Inventur-Hotfix #146

Datum: 30.11.2026. Umgebung: PROD (`clubmatiq`). Nach Pilotbetrieb, vor Veröffentlichung von v0.9.3.

## Bereinigter Konsolenverlauf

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

Zusammenfassende Anwenderbestätigung vom 30.11.2026 liegt vor. Separater Konsolenverlauf, Archivname, Prüfsumme und Integritätsprüfung für dieses Backup liegen noch nicht vor.
