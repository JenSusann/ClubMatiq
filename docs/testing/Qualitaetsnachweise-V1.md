# Technische Qualitätsnachweise und Sicherheitsreview V1.0.0

**CI-Nachweis V1.0.0 vom 02.12.2026:** [Commit 0250cc6](https://github.com/JenSusann/ClubMatiq/commit/0250cc6fc6df50f87cc22644619be6cec2d1b9ac), [Workflow 46919394202](https://github.com/JenSusann/ClubMatiq/actions/runs/46919394202). 2'936 Unit-Tests (82 Dateien), 3'135 Integrationstests (106 Dateien), insgesamt 6'071 bestanden. Svelte-Check 0 Fehler / 0 Warnungen. Kombinierte Coverage: Statements 97,80 %, Branches 95,09 %, Functions 95,22 %, Lines 98,78 %. Alle vier CI-Jobs inklusive Release-Publikation erfolgreich. Werte direkt aus den Job-Logs; keine neue Testausführung. Browser-, Deployment- und Usability-Abnahme bleiben separat.

## Abgrenzung und Restprüfungen

| Bereich | Vorhandener Nachweis | Restprüfung |
|---|---|---|
| Automatisierte Tests #38 | Release-CI, 188 Dateien, 6071 Tests | Finalen Abgabecommit separat prüfen |
| Online-E2E #30 | Release-Publikation erfolgreich; kein Browsernachweis | Demo: Anmeldung, Artikel, Persistenz, Ausleihe, Rollen |
| Sicherheit #41 | Historisch 32 Unit- und 9 Integrationstestfälle als Teilzuordnung | Statische Stichprobe siehe Sicherheitsreview unten; Session, Fehlerantworten und Fremdmandant weiter prüfen |
| Responsive #40 | Historisch CSS-Media-Queries | Smartphone/Tablet, Touch, Überläufe |
| Accessibility #54 | Historische Codebeispiele | Tastatur, Fokus, Labels, Kontrast, Screenreader |
| Backup/Restore | README 4.2.10: DEV-Restore bestätigt, PROD offline verifiziert | Aktuellen Nachweis abgleichen; kein PROD-Restore behauptet |
| Performance #146 | Historischer HTTP 504 und Hotfix-Anforderungen | Lasttestlogs und Abnahme zuordnen |

## Quellen

- [CI-Run](https://github.com/JenSusann/ClubMatiq/actions/runs/46919394202), Jobs 143596306661 (Integration), 143596307385 (Quality), 143597146008 (Coverage), 143597531501 (Release).
- Issues [#30](https://github.com/JenSusann/ClubMatiq/issues/30), [#38](https://github.com/JenSusann/ClubMatiq/issues/38), [#40](https://github.com/JenSusann/ClubMatiq/issues/40), [#41](https://github.com/JenSusann/ClubMatiq/issues/41), [#54](https://github.com/JenSusann/ClubMatiq/issues/54), [#146](https://github.com/JenSusann/ClubMatiq/issues/146) und [README](../../README.md).

Keine neuen Tests ausgeführt; offene Issues bleiben offen. Coverage umfasst den konfigurierten TypeScript-Messumfang, nicht die gesamte UI.


---

## Sicherheitsreview V1.0.0 – Issue #41

02.12.2026. Statische Stichprobe am Release-Tag v1.0.0 (0250cc6) und Auswertung des [Release-CI-Laufs](https://github.com/JenSusann/ClubMatiq/actions/runs/46919394202). Keine neue Testausführung, kein Penetrationstest.

### Skill-Anwendung

Arbeitsanleitung [security-review](../agent-skills/security-review/SKILL.md) explizit gelesen (Blob 30e0002dc6eb95b7f5e1acf486745dd1003ed76d). Hooks, Rollenmatrix, Anmeldung, Abmeldung, Artikel-GET/PATCH (Ausschnitt), Datenbankkonfiguration und Testquellen geprüft. Vier zunächst auf dem Dokumentationsbranch gelesene Dateien anhand identischer Blob-SHAs mit dem Release abgeglichen.

### Befunde

| Bereich | Befund | Grenze |
|---|---|---|
| Authentifizierung | Argon2, zufällige 32-Byte-Tokens, SHA-256-Tokenhash, HttpOnly, SameSite=Lax, Secure im Produktionsmodus | Tatsächliche Cookie-Header im Deployment offen |
| Session | 30 Minuten Inaktivität, maximal 2 Stunden, aktive Benutzer, Widerruf bei Logout, erzwungener Startpasswortwechsel | Browserabnahme offen |
| Rollen | 13 Berechtigungen, vier Rollen, unbekannte Rolle ohne Rechte, 401/403 | Nicht alle API-Routen einzeln geprüft |
| Mandant | Artikel-GET/PATCH und referenzierte Stammdaten in geprüftem Ausschnitt mit vereinId aus locals gefiltert | Vollständiger Routenreview offen |
| Eingaben | Typ-, ID-, Mengen- und Wertvalidierung im Artikel-PATCH; Login validiert JSON und Strings | Keine vollständige Eingabeprüfung |
| Geheimnisse | MongoDB-URI aus Umgebung, Datenbankname per Allowlist | Secret-Scan und Betriebsrechte offen |
| Fehler | Generische 500-Antworten in Login, Logout und Artikel-GET | Serverlogs und übrige Antworten nicht vollständig geprüft |
| Missbrauchsschutz | Im geprüften Login-Handler keine Rate-Limit-Logik sichtbar | Vorgelagerte Schutzmassnahmen und Rate-Limit separat prüfen; keine bestätigte Schwachstelle |

### CI-Teilnachweise

| Datei | Bestanden |
|---|---:|
| tests/unit/benutzer/berechtigungen.test.ts | 64 |
| tests/unit/infrastruktur/hooks-server.test.ts | 43 |
| tests/integration/benutzer/auth-sessions.integration.test.ts | 12 |
| tests/integration/inventar/berechtigungen-inventar.integration.test.ts | 3 |
| tests/integration/meldungen/schadensstatus-berechtigungen.integration.test.ts | 5 |
| Gesamt | 127 |

Job 143596307385 (Unit), 143596306661 (Integration). Inventarberechtigungstest nutzt DB-Mocks; Auth-Session-Test verwendet Testdatenbank. Keine Gleichsetzung mit Browser-E2E. Schadensstatus-Testgruppe anhand CI-Log, nicht einzeln im Code geprüft.

### Rollenmatrix

| Recht | Admin | Material | Leiter | Mitglied |
|---|---|---|---|---|
| inventar:lesen | Ja | Ja | Ja | Ja |
| inventar:bearbeiten | Ja | Ja | Nein | Nein |
| ausleihen:lesen | Ja | Ja | Ja | Nein |
| ausleihen:verwalten | Ja | Ja | Ja | Nein |
| stammdaten:verwalten | Ja | Ja | Nein | Nein |
| benutzer:verwalten | Ja | Nein | Nein | Nein |
| inventur:lesen | Ja | Ja | Ja | Nein |
| inventur:erstellen | Ja | Ja | Nein | Nein |
| inventur:zaehlen | Ja | Ja | Ja | Nein |
| inventur:abschliessen | Ja | Ja | Nein | Nein |
| rabatte:verwalten | Ja | Ja | Nein | Nein |
| verkauf:verwalten | Ja | Ja | Nein | Nein |
| mitglieder:verwalten | Ja | Nein | Nein | Nein |

### Quellen und Freigabe

- [src/hooks.server.ts](https://github.com/JenSusann/ClubMatiq/blob/v1.0.0/src/hooks.server.ts)
- [src/lib/server/berechtigungen.ts](https://github.com/JenSusann/ClubMatiq/blob/v1.0.0/src/lib/server/berechtigungen.ts)
- [src/routes/api/anmelden/+server.ts](https://github.com/JenSusann/ClubMatiq/blob/v1.0.0/src/routes/api/anmelden/+server.ts)
- [src/routes/api/abmelden/+server.ts](https://github.com/JenSusann/ClubMatiq/blob/v1.0.0/src/routes/api/abmelden/+server.ts)
- [src/routes/api/artikel/[id]/+server.ts](https://github.com/JenSusann/ClubMatiq/blob/v1.0.0/src/routes/api/artikel/%5Bid%5D/+server.ts)
- [src/lib/server/mongodb.ts](https://github.com/JenSusann/ClubMatiq/blob/v1.0.0/src/lib/server/mongodb.ts)

Issue #41 bleibt offen: vollständige Mandantenprüfung, Fehler-/Secret-Prüfung, Betriebs- und Browserabnahme fehlen. Keine Produktionsänderung.

### Vertiefung 02.12.2026

Statische Prüfung weiterer Release-Dateien:

- `src/routes/api/benutzer/[id]/+server.ts`: Adminrecht, Vereinsfilter bei Lesen/Ändern/Löschen, Session-Widerruf, Schutz vor Selbstdeaktivierung und Selbstlöschung.
- `src/routes/api/ausleihen/+server.ts`: Vereinsfilter bei GET und geprüften Bestandsoperationen, Vereins-ID aus locals.
- `src/routes/api/mail-einstellungen/+server.ts`: Adminrecht, Vereinsfilter, explizite GET-Feldauswahl ohne Passwort oder private Schlüssel, verschlüsselte Speicherung.
- `src/lib/server/mail-einstellungen.ts`: AES-256-GCM, zufälliger 12-Byte-IV, Authentifizierungstag, Schlüssel aus Umgebung.
- `src/routes/api/registrieren/+server.ts`: Argon2id.
- `.gitignore`: .env und .env.* ausgeschlossen, Ausnahmen .env.example und .env.test. Letztere am Release-Pfad nicht abrufbar (404); Beispielkonfiguration nur auf Variablennamen geprüft, kein vollständiger Secret-Scan.

#### Befund SEC-01 (Priorität mittel, vorläufig)

POST Ausleihen gibt im catch-Block error.message für beliebige Error-Instanzen als HTTP 400 zurück. Unerwartete Datenbankfehler könnten interne Informationen offenlegen. Keine tatsächliche Offenlegung nachgewiesen. Empfehlung: erwartete fachliche Fehler explizit unterscheiden, unerwartete Fehler generisch als 500 beantworten und serverseitig angemessen protokollieren; Regressionstest mit simuliertem unerwartetem Fehler. Separater Hotfix nach Freigabe, keine Codeänderung im Dokumentationsbranch.

#### Restprüfung

Vollständiger Secret-Scan inklusive Git-Historie, Hosting-Schutz gegen Anmeldeversuche, vollständiger API-Routenreview und Online-Abnahme fehlen weiterhin. Keine neue Testausführung. Issue #41 bleibt offen.
