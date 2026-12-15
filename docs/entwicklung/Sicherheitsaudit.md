# Sicherheitsaudit v2.0.0 – laufende Prüfung

Stand: 15.12.2026 · Branch: `fix/v2-security-audit` · PR #283 · Issue #41

## Nachweise
- GitHub Actions: CI-Lauf #1979 erfolgreich auf Commit `c3013385a9452b77e0c6a4bba2fa471da1db25ba`.
- Repository-Baum: 110 API-`+server.ts`-Dateien auf dem Audit-Branch identifiziert. Dies ist **keine** vollständige inhaltliche Prüfung aller Endpunkte.
- Manuell eingesehene Endpunkte: `api/test-db`, `api/upload`, `api/mitglieder`, `api/vereinskleider/verrechnung/[id]`, `api/benutzer/uebersicht/[id]`.
- `src/lib/server/passwort-reset-limit.ts`: atomarer MongoDB-Zähler mit TTL-Index; keine Last- oder Deploymentprüfung durchgeführt.

## Erste Ergebnisse
- Die fünf eingesehenen Endpunkte prüfen Anmeldung bzw. Berechtigungen serverseitig.
- Die eingesehenen Mitglieder- und Rechnungsabfragen verwenden den Vereinskontext aus `locals.benutzer` und nicht eine frei übergebene Vereins-ID.
- Rechnungsänderungen prüfen zusätzlich die Rechnungs-ID, Beträge und konkurrierende Änderungen.
- Uploads beschränken Dateigrösse und erlaubte Signaturen; die Cloudinary-Konfiguration und Zugriffsregeln benötigen eine separate Prüfung.

## Prüfhinweis (noch kein bestätigter Sicherheitsvorfall)
In `api/benutzer/uebersicht/[id]` erhöht die Transaktion `rollenRevision`, bevor nachfolgende Prüfungen für Akteur, Profil und Zielbenutzer erfolgen. Die Rückgabe einer 403-/404-Response innerhalb der Transaktion kann diese Revision trotzdem committen. Das ist ein möglicher Integritäts-/Verfügbarkeitsfehler und muss mit einem Negativtest bestätigt und gegebenenfalls durch eine andere Reihenfolge oder expliziten Transaktionsabbruch korrigiert werden.

## Offene Prüfungen vor Freigabe
1. Alle 110 API-Endpunkte systematisch auf Authentifizierung, rollenbasierte Rechte, Mandantentrennung und IDOR prüfen.
2. Besonders Export-, PDF-, Mitglieder-, Rollen-, Preis- und Finanz-Endpunkte sowie interne Serverhelfer kontrollieren.
3. Negativtests: nicht angemeldet (401), fehlende Berechtigung (403), fremder Verein (404/403), manipulierte IDs und konkurrierende Änderungen.
4. Rate-Limits unter mehreren Instanzen, Fehlerverhalten, Proxy-IP und Einladungsversand prüfen.
5. Geheimnisse, Logging, Cloudinary-Assets, CORS/CSRF und Session-Cookies prüfen.
6. Ergebnisse mit Test-IDs und Commit-Referenzen dokumentieren. **Keine Sicherheitsfreigabe**, bevor Blocker behoben und Tests bestätigt sind.
