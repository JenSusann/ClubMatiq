# Lokale Installation V1.0.0 (#42)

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

## Projektstruktur
src/routes: UI und API; src/lib/server: serverseitige Logik; tests/unit und tests/integration: Tests; scripts: Datenbank- und Coverage-Werkzeuge; docs: Projektartefakte.

Unabhängige Installation, vollständige optionale Variablenliste und Initialisierung mit leeren Testdaten bleiben abzunehmen. Keine Produktionsdaten verwenden.
