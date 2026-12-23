# Technische Qualitätsnachweise und Sicherheitsreview

Historischer Ausgangsstand: V1.0.0 (02.12.2026). Versionsbezogene Nachweise bleiben erhalten; spätere Stände werden in diesem Dokument ergänzt.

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

## Ergänzende technische Nachweise aus der bisherigen README

Die folgenden Abschnitte übernehmen den bisherigen Dokumentationsstand; historische Angaben bleiben als solche erhalten.

### Qualitätskontrolle

Die Qualitätssicherung erfolgt entwicklungsbegleitend. Änderungen werden anhand der Anforderungen und Akzeptanzkriterien der GitHub-Issues geprüft. Automatisierte Tests, manuelle System- und Abnahmetests sowie die unabhängige Usability-Evaluation ergänzen sich.

```bash
npm run check
```

Der Befehl führt die SvelteKit-Synchronisierung sowie TypeScript- und Svelte-Prüfungen aus. Ein fehlerfreier Check ersetzt keine funktionalen Tests.

### Automatisierte Tests

ClubMatiq verwendet Vitest mit V8-Coverage. Unit-Tests prüfen isolierte Geschäftslogik, Validierungen, API-Verhalten und Berechtigungen. Integrationstests prüfen das Zusammenspiel von Komponenten und API-Endpunkten mit der Datenbank, insbesondere Datenpersistenz, Vereinsisolation, Bestandsänderungen und fachliche Abläufe.

| Testart | Ablage | Ausführung |
|---|---|---|
| Unit-Tests | `tests/unit/` | `npm run test` |
| Unit-Tests mit Coverage | `tests/unit/` | `npm run test:coverage` |
| Integrationstests mit Coverage | `tests/integration/` | `npm run test:integration` |
| Kombinierte Coverage und Quality Gate | `coverage/combined/` | `npm run coverage:merge` |
| Vollständiger Testlauf | Unit, Integration, kombinierte Coverage | `npm run test:all` |

Integrationstests sind mit der vorgesehenen Testdatenbank und Testkonfiguration auszuführen, nicht mit produktiven Vereinsdaten. Die separate Konfiguration befindet sich in `vitest.integration.config.ts`.

### Code Coverage und Qualitätsziel

**CI-Nachweis V1.0.0 vom 02.12.2026:** [Commit 0250cc6](https://github.com/JenSusann/ClubMatiq/commit/0250cc6fc6df50f87cc22644619be6cec2d1b9ac), [Workflow 46919394202](https://github.com/JenSusann/ClubMatiq/actions/runs/46919394202). 2'936 Unit-Tests (82 Dateien), 3'135 Integrationstests (106 Dateien), insgesamt 6'071 bestanden. Svelte-Check 0 Fehler / 0 Warnungen. Kombinierte Coverage: Statements 97,80 %, Branches 95,09 %, Functions 95,22 %, Lines 98,78 %. Alle vier CI-Jobs inklusive Release-Publikation erfolgreich. Werte direkt aus den Job-Logs; keine neue Testausführung. Browser-, Deployment- und Usability-Abnahme bleiben separat.

[Technische Qualitätsnachweise und Restprüfungen](../../docs/testing/Qualitaetsnachweise.md)

[Technischer Abnahmeplan V1.0.0](../../docs/testing/Technischer-Abnahmeplan.md) · [Sicherheitsreview V1.0.0](../../docs/testing/Qualitaetsnachweise.md). Die geplanten Abnahmen sind noch nicht ausgeführt; Sicherheitskorrekturen erfolgen separat.

**CI-Nachweis vom 26.11.2026 (Version 0.9.0, [Commit 2767612](https://github.com/JenSusann/ClubMatiq/commit/27676128d882fe431967ece1eca8dd3aa92d143b), [Workflow-Lauf 45735645776](https://github.com/JenSusann/ClubMatiq/actions/runs/45735645776)):** 2'423 Unit-Tests und 2'590 Integrationstests erfolgreich (5'013 Tests in 159 Dateien, keine Fehler). Kombinierte Coverage: 98,22 % Statements, 95,05 % Branches, 96,42 % Functions, 98,94 % Lines. Das Quality Gate von mindestens 95 % je Kennzahl ist bestanden.

| Testart | Dateien | Bestanden | Fehlgeschlagen |
|---|---:|---:|---:|
| Unit | 59 | 2'423 | 0 |
| Integration | 100 | 2'590 | 0 |
| Gesamt | 159 | 5'013 | 0 |

| Kennzahl | Unit | Kombiniert | Abgedeckt | Ziel |
|---|---:|---:|---:|---:|
| Statements | 92,30 % | 98,22 % | 5'413 / 5'511 | ≥ 95 % |
| Branches | 86,34 % | 95,05 % | 5'137 / 5'404 | ≥ 95 % |
| Functions | 85,55 % | 96,42 % | 621 / 644 | ≥ 95 % |
| Lines | 93,35 % | 98,94 % | 4'764 / 4'815 | ≥ 95 % |

Die Istanbul-Coverage-Maps der beiden Testläufe werden durch [merge-coverage.mjs](../../scripts/merge-coverage.mjs) zusammengeführt, nicht gemittelt. Der Messumfang umfasst TypeScript-Dateien in src/routes/api und src/lib sowie src/hooks.server.ts; die Svelte-Oberflächen sind nicht vollständig Bestandteil dieser Messung. Die Berichte liegen unter coverage/unit, coverage/integration und coverage/combined und werden als separate CI-Artefakte bereitgestellt. Das Quality Gate prüft die exakten Zähler aller vier Kennzahlen und beendet den Lauf bei Unterschreitung mit einem Fehler. Ein Release über den CI-Workflow setzt erfolgreiche Prüfungen voraus. Die Release-Publikation V1.0.0 ist durch den oben genannten CI-Lauf nachgewiesen; das Hosting-Deployment wird separat abgenommen.

**GitHub-Issue:** [#38 – Automatisierte Tests für zentrale Funktionen implementieren](https://github.com/JenSusann/ClubMatiq/issues/38)

### Manuelle System- und Abnahmetests

Vor dem Abschluss eines Issues werden relevante Funktionen anhand konkreter manueller Testfälle aus Benutzersicht geprüft. Dabei werden reguläre Geschäftsprozesse, Fehlerfälle, Berechtigungen und unzulässige Aktionen berücksichtigt.

Die laufende Dokumentation enthält pro Issue Test-IDs, Aufgaben, erwartete Ergebnisse, bestätigte Resultate, Fehlerkorrekturen und Nachtests sowie verfügbare technische Nachweise.

**Artefakt:** [System- und Abnahmetestprotokoll](System-Abnahmetestprotokoll.md)

Historischer Auszug vom 25.11.2026 (nicht der aktuelle Gesamtstand):

| Issue | Prüfbereich | Abschliessend bestanden |
|---|---|---:|
| [#14](https://github.com/JenSusann/ClubMatiq/issues/14) | Session-Verwaltung | 8/8 |
| [#15](https://github.com/JenSusann/ClubMatiq/issues/15) | Benutzerverwaltung (erneute Abnahme) | 21/21 |
| [#16](https://github.com/JenSusann/ClubMatiq/issues/16) | Rollenbasierte Berechtigungen | 10/10 |
| [#21](https://github.com/JenSusann/ClubMatiq/issues/21) | PDF-Inventurbericht | 9/9 |
| [#22](https://github.com/JenSusann/ClubMatiq/issues/22) | Bestandskonsistenz | 10/10 |
| [#71](https://github.com/JenSusann/ClubMatiq/issues/71) | ClubDesk-Gruppenzuordnung und Riegenverwaltung | 20/20 |
| [#34](https://github.com/JenSusann/ClubMatiq/issues/34) | Vereinskleider, Erstbezüge und Stornierungen | 20/20 |
| **Gesamt** | | **98/98** |

Die Ergebnisse beziehen sich auf die jeweiligen dokumentierten Abnahmen, nicht auf eine vollständige Prüfung des aktuellen Gesamtstands. Der zunächst festgestellte Grössenfehler bei #21 wurde korrigiert und erfolgreich nachgeprüft. Historisch rekonstruierte Aufgaben sind im Protokoll gekennzeichnet. Weitere 56 Regressionstestfälle sind dort als geplant erfasst und nicht in der Erfolgsquote enthalten. Massgeblich für den laufenden Stand ist das verlinkte Protokoll. Dessen Übersicht weist bei Einsicht am 27.11.2026 463/463 quantifizierte Prüfungen aus; Demo-Prüfungen (32/32) und technische Nachprüfungen sind separat aufgeführt.

### Usability-Tests und Evaluation

Die Usability-Evaluation gemäss [Kapitel 3.5 Validate](../../README.md#35-validate) ergänzt die funktionale Qualitätssicherung durch unabhängige Testpersonen. Im Vordergrund stehen Verständlichkeit, Erlernbarkeit, Effizienz und Benutzerfreundlichkeit. Erfolgreiche funktionale Abnahmen ersetzen diese Evaluation nicht. Die Ergebnisse werden separat nach Durchführung dokumentiert.

### Test- und Abnahmeprozess

1. Anforderungen und Akzeptanzkriterien des Issues prüfen.
2. Änderungen implementieren und statische Prüfungen durchführen.
3. Unit- und Integrationstests ergänzen und ausführen.
4. Manuelle Abnahmetests definieren und durchführen.
5. Abweichungen korrigieren und betroffene Tests wiederholen.
6. Tatsächliche Ergebnisse im System- und Abnahmetestprotokoll und im Issue dokumentieren.
7. Issue nach erfolgreicher Abnahme abschliessen; verbleibende Einschränkungen transparent festhalten.

Vor der Abgabe werden die finalen automatisierten Testergebnisse und Coverage-Werte für den festgelegten Abgabestand erhoben. Das laufende Abnahmetestprotokoll wird zentral als [Markdown im Repository](System-Abnahmetestprotokoll.md) gepflegt.

### Sicherheit, Datenintegrität und Nachvollziehbarkeit

- Rollenbasierte Zugriffe für Administratoren, Materialverantwortliche, Leitende und Mitglieder; serverseitige Prüfung unabhängig von der sichtbaren Navigation.
- Vereinsbezogene Datenfilter und Prüfung der Zugehörigkeit bei Zugriffen.
- Session-Verwaltung mit Inaktivitätswarnung, automatischer Abmeldung und Invalidierung bei Rollenwechsel oder Deaktivierung.
- Schutz vor Selbstdeaktivierung und Verlust der letzten aktiven Administratorberechtigung.
- Validierung von IDs, Mengen, E-Mail-Adressen und fachlichen Eingaben.
- Bestätigungsdialoge bei kritischen Aktionen sowie Historien für Bestandsänderungen, Übergaben, Stornierungen und Retouren.
- Transaktionen und Versionskontrollen in ausgewählten bestandsverändernden Abläufen.
- Bild-Upload mit Anmeldung, Dateityp- und Signaturprüfung, maximal 5 MB sowie Registrierung der Bildreferenz in MongoDB.
- Geheimnisse ausschliesslich serverseitig konfigurieren; keine produktiven Zugangsdaten oder persönlichen Testdaten veröffentlichen.

**Nachweise:** [Berechtigungsmodul](../../src/lib/server/berechtigungen.ts) · [Testprotokoll](System-Abnahmetestprotokoll.md) · [Installation und Systemübersicht](../entwicklung/Installation.md)

Die dokumentierten Massnahmen ersetzen keinen vollständigen Sicherheits-, Datenschutz- oder Lasttest.

### Entwicklungsstand und Qualitätssicherung

Stand der Dokumentationsüberarbeitung: 02.12.2026. V1.0.0 ist gemäss dokumentierter Betriebsabnahme produktiv. Die Funktionsübersicht basiert auf dem Repository-Baum, ausgewählten Implementierungsdateien und abgeschlossenen Issues. Dokumentierte manuelle Release-Abnahme: Demo 13/13 und Produktion 15/15; unabhängige erneute Online-Prüfung und formale Nutzerevaluation bleiben offen.

| Bereich | Dokumentierter Stand |
|---|---|
| Fachliche Module | Oberflächen und API-Routen gemäss [Funktionsübersicht](../entwicklung/Installation.md) vorhanden |
| Externe Dienste | Implementierungen gemäss [Systemübersicht](../entwicklung/Installation.md) vorhanden; Live-Nachweise je Dienst separat erforderlich |
| Automatisierte Tests | 6'071/6'071 bestanden; kombiniertes 95-%-Quality-Gate bestanden (02.12.2026, Release-CI 46919394202) |
| Manuelle Abnahmen | 463/463 quantifizierte Prüfungen gemäss Übersicht im Testprotokoll (eingesehen am 27.11.2026); Demo-Prüfungen (32/32) separat dokumentiert |
| Regressionstests | Weitere 56 Fälle geplant; laufende Issue-Abnahmen ergänzen den Katalog |
| Usability | Unabhängige Evaluation noch durchzuführen bzw. auszuwerten |
| Abgabedokumentation | Laufende Pflege; finaler Abgabestand noch festzulegen |

Die detaillierte Änderungshistorie wird über [GitHub-Commits](https://github.com/JenSusann/ClubMatiq/commits/main/) und [GitHub-Issues](https://github.com/JenSusann/ClubMatiq/issues) geführt. Das [Abnahmetestprotokoll](System-Abnahmetestprotokoll.md) ist die zentrale Quelle für manuelle Testresultate. Der Grössenfehler im Inventur-PDF wurde im Rahmen von #21 korrigiert und erfolgreich nachgeprüft.

## V2.0.0 – Qualitätsstand 15.12.2026

V1.0.1 integriert; alle elf V2-Entwicklungsissues geschlossen. #99: [Merge-CI #1956](https://github.com/JenSusann/ClubMatiq/actions/runs/49566655435) erfolgreich, DEV 28/28 gemäss dokumentierter Ergebnisbestätigung. Weitere Einzel-CIs und manuelle Nachweise im [System-Abnahmetestprotokoll](System-Abnahmetestprotokoll.md). Keine neuen Gesamtzahlen oder Coverage-Werte abgeleitet.

Vor Release offen: vollständiges API-Inventar und Sicherheits-Audit, Authentifizierung, Berechtigungen, Vereinsisolation, Datenminimierung, Abhängigkeiten, finale Regression und Coverage, DEMO- und PROD-Abnahme. ST-88-18 bleibt produktiver Prüffall. Historische Sicherheitsreviews sind keine Freigabe des V2-Gesamtstands.

## V2.0.0 – Automatisierter Qualitätsnachweis 21.12.2026

[Entwicklungs-CI #2154](https://github.com/JenSusann/ClubMatiq/actions/runs/50795031176) auf [Commit 61f6917](https://github.com/JenSusann/ClubMatiq/commit/61f6917cfba7f4c6960fb5ab851864aea4e37f45) erfolgreich. Die folgenden Kennzahlen wurden aus den Original-Job-Logs gelesen, nicht neu ausgeführt. Dieser Nachweis betrifft den Entwicklungsstand vor der ergänzenden DEV-Banner-Änderung vom 22.12. und ist kein Release- oder Produktivnachweis.

| Testart | Bestanden | Übersprungen | Fehlgeschlagen |
| --- | ---: | ---: | ---: |
| Unit (176 Dateien) | 5'505 | 0 | 0 |
| Integration (125 Dateien bestanden, 1 übersprungen) | 3'472 | 5 | 0 |
| Unit und Integration | 8'977 | 5 | 0 |
| DEV-Seed-Sicherheit (separater Job) | 5 | 0 | 0 |

| Kombinierte Coverage | Abgedeckt / Gesamt | Ergebnis |
| --- | ---: | ---: |
| Statements | 11'148 / 11'455 | 97,31 % |
| Branches | 11'924 / 12'509 | 95,32 % |
| Functions | 1'666 / 1'732 | 96,18 % |
| Lines | 9'238 / 9'356 | 98,73 % |

Quality Gate (mindestens 95 % je Kennzahl) bestanden. Svelte-Check 0 Fehler / 0 Warnungen, Produktions-Build, Abhängigkeitssicherheitsprüfung, HTTP-Audit-Selbsttests, Secret-/Git-Historien-Audit und separate DEV-Seed-Sicherheitsprüfung bestanden. Job «Publish GitHub Release» erwartungsgemäss übersprungen. Keine erneute manuelle Abnahme oder Aussage über den Live-Stand. Vor Freigabe werden die Kennzahlen am tatsächlich freizugebenden Commit erneut erhoben.


## V2.0.0 – Release-Qualitätsnachweis 23.12.2026

Geprüfter Main-/Tag-Commit: [`01bae1dddc5d6e43f1f268a156df6e45d33c2486`](https://github.com/JenSusann/ClubMatiq/commit/01bae1dddc5d6e43f1f268a156df6e45d33c2486); [Main-CI #2160](https://github.com/JenSusann/ClubMatiq/actions/runs/51309792049) und [Release-CI #2161](https://github.com/JenSusann/ClubMatiq/actions/runs/51310904635) vollständig erfolgreich. [GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0), veröffentlicht am 23.12.2026 um 11:37 MEZ. Die folgenden Werte stammen aus den Original-Joblogs des **Tag-Laufs**, nicht aus einer neuen lokalen Testausführung.

| Testart | Bestanden | Übersprungen | Fehlgeschlagen |
|---|---:|---:|---:|
| Unit (177 Dateien) | 5'512 | 0 | 0 |
| Integration (125 Dateien bestanden, 1 übersprungen) | 3'472 | 5 | 0 |
| Unit und Integration gesamt | 8'984 | 5 | 0 |
| DEV-Seed-Sicherheit (separater Job) | 5 | 0 | 0 |

| Kombinierte Coverage | Ergebnis | Ziel |
|---|---:|---:|
| Statements | 97,31 % | ≥ 95 % |
| Branches | 95,32 % | ≥ 95 % |
| Functions | 96,18 % | ≥ 95 % |
| Lines | 98,73 % | ≥ 95 % |

Svelte-Check 0 Fehler/0 Warnungen, Produktions-Build, Abhängigkeitsprüfung, HTTP-Audit-Selbsttests, Secret-/Git-Historien-Audit und DEV-Seed-Sicherheitsprüfung erfolgreich. Quality Gate bestanden. Job «Publish GitHub Release» erfolgreich; Release enthält `unit-test-coverage.zip`, `integration-test-coverage.zip` und `combined-test-coverage.zip`. Keine Addition separater DEV-Seed-Tests zur Unit-/Integrationssumme. Die Netlify-Veröffentlichungen auf `main@01bae1d` sind durch die am 23.12.2026 bereitgestellten Screenshots belegt: [PROD](https://clubmatiq.netlify.app) 11:43 MEZ, [DEMO](https://clubmatiq-demo.netlify.app) 11:45 MEZ; automatische Builds in beiden Projekten gestoppt. Nach Korrektur der produktiven Reset-URL und einem erfolgreichen erneuten Build bestätigte die Verfasserin am 23.12.2026 die produktiven Smoke-Tests einschliesslich ST-ENV-03 und ST-88-18 als bestanden. Die Reset-E-Mail um 12:12 MEZ, das Reset-Formular und die Sicherheitsbenachrichtigung um 12:13 MEZ vom 23.12. wurden mit anonymisierten Bildnachweisen belegt; die weitere Funktionsprüfung wurde schriftlich bestätigt. Exakte Deployment-ID des erneuten Deployments und separate Worker-Logs wurden nicht übermittelt.

Am 23.12.2026 wurden persönliche Dokumentationsfreigabe, finale DEV-/DEMO-Nachprüfungen (HC-12, ST-212-05, ST-ENV-01/02, Footer 2.0.0) sowie Backup-/Rollback-, Index- und Mail-/Reset-Vorbereitung auf die gebündelte Rückfrage mit «ja» bestätigt. Die Bestätigung ist im Release-PR als Sammelnachweis dokumentiert; keine einzelnen Messwerte, Backup-Artefakte oder Deployment-IDs wurden vorgelegt. [System-Abnahme](System-Abnahmetestprotokoll.md).
