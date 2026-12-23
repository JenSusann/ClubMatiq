# Release-Freigabecheckliste

Wiederverwendbare Vorlage für den nächsten Release-Kandidaten. Pro Freigabe die ausgefüllte Checkliste im zugehörigen Issue oder Pull Request dokumentieren; historische Nachweise bleiben im Testprotokoll und in den [Qualitätsnachweisen](../testing/Qualitaetsnachweise.md).

Kandidat: ausfüllen | Freigabe-Commit/Tag: ausfüllen | Datum: ausfüllen | Verantwortlich: ausfüllen

- [ ] Umfang und Abhängigkeiten geprüft
- [ ] Vorgesehene Issues und Akzeptanzkriterien abgeschlossen oder ausdrücklich abgegrenzt
- [ ] npm run check erfolgreich
- [ ] Unit-Tests erfolgreich (`npm test`)
- [ ] Produktions-Build erfolgreich (`npm run build`)
- [ ] MongoDB-Integrationstests erfolgreich (`npm run test:integration`)
- [ ] Coverage separat dokumentiert
- [ ] Manuelle System- und Abnahmetests dokumentiert
- [ ] Regression und Sicherheitsprüfung abgeschlossen
- [ ] Migrationen, Backup und Rollback geprüft
- [ ] README und Hilfe-Center aktualisiert
- [ ] CHANGELOG, package.json und package-lock.json konsistent
- [ ] Versionsanzeige im Footer entspricht dem Release-Kandidaten
- [ ] Automatisierte Release-Prüfungen erfolgreich (falls eingerichtet)
- [ ] Deployment und Smoke-Test erfolgreich
- [ ] Git-Tag und GitHub-Release auf geprüftem Commit erstellt
- [ ] Evaluation separat deployt und referenziert (falls relevant)

Freigabeentscheidung: offen. Abweichungen und Nachweise ergänzen.

## V2.0.0 – nachgelagerte produktive Abnahme (#88)

- [ ] Vor PROD-Publish Reset-URL, Datenbankindizes und Vereins-Mailkonfiguration prüfen.
- [ ] Nach PROD-Publish ST-88-18: Netlify Scheduled Function im Dashboard prüfen, automatische Verarbeitung und vollständigen Reset mit autorisiertem Testkonto bestätigen.
- [ ] Ergebnis in [System-Abnahmetestprotokoll](../testing/System-Abnahmetestprotokoll.md#v2--passwort-reset-st-88) dokumentieren; bei Fehler Release-Verantwortliche informieren.

DEV-Abnahme vom 07.12.2026: 19/20 bestanden; ST-88-18 bis PROD-Release zurückgestellt.

## V2.0.0 – historischer Zwischenstand (15.12.2026)

- [x] Alle 11 Entwicklungsissues geschlossen (GitHub-Meilenstein 9).
- [x] #99 DEV-Abnahme 28/28 und Merge-CI #1956 erfolgreich; technische DEV-Testfreigabe zurückgenommen.
- [x] V1.0.1 in V2 integriert (PR #276).
- [ ] Hilfe-Center inklusive ausstehender Screenshots abschliessen.
- [ ] Dokumentation und Testfallkatalog konsolidieren.
- [ ] Vollständiges API-Sicherheitsaudit, Vereinsisolation, Rechte und Abhängigkeiten prüfen.
- [ ] Finale DEV-Regression, CI und Coverage am Release-Kandidaten dokumentieren.
- [ ] DEMO veröffentlichen und abnehmen; Version und Commit festhalten.
- [ ] Produktionsbackup, Migration und Rückrollverfahren prüfen.
- [ ] Versionsdateien, Changelog, Merge, Tag und Release-CI prüfen.
- [ ] PROD-Publish ausdrücklich freigeben und produktive Abnahme inklusive ST-88-18 durchführen.
- [ ] Release-Nachweise, Issue-Labels und Versionsmeilenstein abschliessen.

Die drei bestätigten Punkte ersetzen keine finale Release-Abnahme. ZHAW-Evaluation und Abgabe folgen separat.

## V2.0.0 – historischer Vorbereitungsstand (22.12.2026)

- [x] 12/12 Entwicklungsissues geschlossen; #295 ergänzt.
- [x] Sicherheits-Audit #41 abgeschlossen: DEV/DEMO HTTP je 7/7 inklusive CSP; separate HTTPS-/Proxy-/Provider-Prüfung manuell als bestanden bestätigt.
- [x] Hilfe-Center: 95 Bilder in 34/36 Artikeln; keine weiteren Pflichtaufnahmen (Umfangsentscheid vom 21.12.2026); PR #297 gemergt, [CI #2145](https://github.com/JenSusann/ClubMatiq/actions/runs/50787619505) erfolgreich.
- [x] V1.0.1-Hotfix in V2 integriert (#276); Historie mit main abgeglichen. Der V2-Code mit aktuelleren Sicherheits- und Rechteprüfungen bleibt erhalten.
- [x] Versionsdateien auf 2.0.0 und Changelog unter Unreleased vorbereitet.
- [x] DEV-Kennzeichnung integriert; [CI #2156](https://github.com/JenSusann/ClubMatiq/actions/runs/51039714847) am Integrationscommit `70efb0f` erfolgreich. Screenshot der DEV-Startseite vorhanden; vollständige Sichtprüfungen ST-ENV-01–03 offen.
- [x] User Stories, Story Map, Traceability, Roadmap und Rechtekonzept auf aktuellen V2-Stand gebracht; ZHAW-Abgabe voraussichtlich mit V2.0.0. Redaktionelle Prüfung durch die Verfasserin bleibt separat.
- [ ] **Persönliche redaktionelle Prüfung und Überarbeitung aller Dokumentationen. Explizite Freigabe vor Merge nach main.**
- [ ] CI, Coverage und finale DEV-/DEMO-Regression am tatsächlich freizugebenden Commit (inkl. HC-12, ST-212-05, ST-ENV-01/02 und Versionsanzeige 2.0.0); siehe technischer Abnahmeplan.
- [ ] Vor PROD: aktuelles verschlüsseltes Backup, Integritäts-/Rückrollnachweis, Indexmigrationen und Konfiguration prüfen (insbesondere #72 und #88); keine Reset-/Seed-Operationen in PROD.
- [ ] Nach persönlicher Freigabe: Merge nach main, CI am Main-Commit, Tag und GitHub-Release gemäss Release-Management. PROD-Publish separat freigeben, Smoke-Tests, ST-ENV-03 und ST-88-18 dokumentieren.
- [ ] Aktuelle Release-Nachweise, Statuslabels und Meilenstein nach Veröffentlichung abschliessen; V3 erst danach synchronisieren.

M4-Tests #40/#54 und die priorisierte Usability-Nachprüfung #26 bleiben separat nachzuweisen. Der Merge bzw. Versionswechsel allein ist keine Produktionsfreigabe. Arbeitsanleitung `docs/agent-skills/release-vorbereiten/SKILL.md` angewendet. Keine neuen Abnahmen behauptet.

## V2.0.0 – Release-Freigabe und Veröffentlichung (23.12.2026)

Release: [GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0) · Commit `01bae1dddc5d6e43f1f268a156df6e45d33c2486` · Tag `v2.0.0` · 23.12.2026, 11:37 MEZ.

- [x] 12/12 Entwicklungsissues geschlossen; Sicherheits-Audit #41 und Hilfe-Bildumfang dokumentiert.
- [x] Persönliche Dokumentationsfreigabe, DEV-/DEMO-Nachprüfungen und Backup-/Index-/Rollback-Vorbereitung gemäss Sammelbestätigung im [PR #304](https://github.com/JenSusann/ClubMatiq/pull/304) (keine einzelnen Protokolle oder exakte Live-Deployment-ID übermittelt).
- [x] Version 2.0.0 in package.json und Lockfile; Merge nach main, [Main-CI #2160](https://github.com/JenSusann/ClubMatiq/actions/runs/51309792049) und [Release-CI #2161](https://github.com/JenSusann/ClubMatiq/actions/runs/51310904635) erfolgreich.
- [x] Tag zeigt auf den geprüften Main-Commit; GitHub Release veröffentlicht, drei Coverage-Artefakte vorhanden.
- [x] Zwölf Issues von Ready for Release auf Released umgestellt; fachliche und Versionslabels unverändert.
- [ ] V2-Versionsmeilenstein schliessen; Abschlussdokumentation mergen, nicht benötigte Branches nach Ancestry-Prüfung entfernen; V3 erst nach Freigabe synchronisieren.
- [x] PROD und DEMO auf `main@01bae1d` veröffentlicht (23.12.2026, PROD 11:43 MEZ, DEMO 11:45 MEZ; Netlify-Screenshots, automatische Builds gestoppt).
- [ ] Genaue Netlify-Deployment-IDs und Backup-/Index-/Rollback-Einzelbelege bei Bedarf ergänzen.
- [x] Produktive Betriebsabnahme: Login, Footer 2.0.0, ST-ENV-03, zentrale Funktionen und ST-88-18 gemäss schriftlicher Bestätigung am 23.12.2026 bestanden. Keine Seed- oder Datenbank-Reset-Operationen in PROD.

Am 23.12.2026 wurden persönliche Dokumentationsfreigabe, finale DEV-/DEMO-Nachprüfungen (HC-12, ST-212-05, ST-ENV-01/02, Footer 2.0.0) sowie Backup-/Rollback-, Index- und Mail-/Reset-Vorbereitung auf die gebündelte Rückfrage mit «ja» bestätigt. Die Bestätigung ist im Release-PR als Sammelnachweis dokumentiert; keine einzelnen Messwerte, Backup-Artefakte oder Deployment-IDs wurden vorgelegt. Die Netlify-Veröffentlichungen auf `main@01bae1d` sind durch die am 23.12.2026 bereitgestellten Screenshots belegt: [PROD](https://clubmatiq.netlify.app) 11:43 MEZ, [DEMO](https://clubmatiq-demo.netlify.app) 11:45 MEZ; automatische Builds in beiden Projekten gestoppt. Nach Korrektur der produktiven Reset-URL und einem erfolgreichen erneuten Build bestätigte die Verfasserin am 23.12.2026 die produktiven Smoke-Tests einschliesslich ST-ENV-03 und ST-88-18 als bestanden. Die Reset-E-Mail um 12:12 MEZ, das Reset-Formular und die Sicherheitsbenachrichtigung um 12:13 MEZ vom 23.12. wurden mit anonymisierten Bildnachweisen belegt; die weitere Funktionsprüfung wurde schriftlich bestätigt. Exakte Deployment-ID des erneuten Deployments und separate Worker-Logs wurden nicht übermittelt.

## ZHAW-Abgabe – vorgesehener Release V2.0.0 (23.12.2026)

- [x] Evaluation am 16.12. mit zwei externen Testpersonen und qualitative Auswertung (#24/#25) dokumentiert; [Usability-Testplan](../testing/Usability-Testplan.md). Der Evaluations-Commit bleibt vom finalen Abgabestand unterschieden.
- [x] Sicherheitsprüfung #41 und bestätigte Lessons Learned #43 dokumentiert.
- [ ] M4 #26, #40, #54: offene Nachprüfungen durchführen bzw. transparent abgrenzen; spätere UI-Verbesserungen in V2.1/V3 sind nicht Teil der geplanten V2-Abgabe.
- [ ] #55: Anforderungen und Testnachweise abschliessend prüfen, offene Teilabdeckungen kennzeichnen; [Traceability Matrix](../requirements/Requirements-Traceability-Matrix.md).
- [ ] Persönliche Schlussreflexion, README und verlinkte Artefakte mit verbindlicher Moodle-Vorlage abgleichen; vollständigen Mindestumfang, KI-Deklaration und rechtliche Vorgaben prüfen.
- [ ] #31: Walkthrough-Video gemäss Aufgabenstellung erstellen, Abgabe-Links und ZIP vorbereiten; Dozierenden-Zugriff auf Repository, App und Artefakte bestätigen. Testzugänge separat und ohne veröffentlichte Secrets bereitstellen.
- [ ] Finalen Abgabe-Commit, Datum, URL, Version und erreichten Teststand eindeutig angeben; Abgabe und Veröffentlichung sind getrennte Entscheidungen.

Die Bewertungsmatrix wird nicht als separates Abgabedokument geführt; die fachlichen Nachweise verbleiben in README, Traceability und Testprotokollen. Keine Selbstbenotung. V2.1.0 und spätere Versionen bleiben nach der Abgabe geplant.
