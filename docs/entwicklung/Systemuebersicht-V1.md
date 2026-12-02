# System- und Umgebungsübersicht V1.0.0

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

## Funktionsbereiche
Inventar und Stammdaten; Inventur und Bewertung; Ausleihe und Rückgabe; QR-Zugang; Schadensmeldungen; Vereinskleider und Ansprüche; Beschaffung und Bestellbedarf; Verrechnung und Korrekturen; Benutzer und Rollen; Mail und Mitgliederimport. Details: [README](../../README.md), [Story Map](../requirements/User-Story-Map.md), [Qualitätsnachweise](../testing/Qualitaetsnachweise-V1.md).

Keine Aussage über aktuelle Erreichbarkeit externer Dienste oder vollständige Sicherheitsfreigabe.
