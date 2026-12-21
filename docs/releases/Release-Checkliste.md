# Release-Freigabecheckliste

Wiederverwendbare Vorlage für den nächsten Release-Kandidaten. Pro Freigabe die ausgefüllte Checkliste im zugehörigen Issue oder Pull Request dokumentieren; historische Nachweise bleiben im Testprotokoll und in den [Qualitätsnachweisen](../testing/Qualitaetsnachweise.md).

Kandidat: offen | Freigabe-Commit/Tag: offen | Datum: offen | Verantwortlich: offen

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

## V2.0.0 – konkrete Abschlusscheckliste (15.12.2026)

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

## V2.0.0 – Freigabestand am 21.12.2026

- [x] 12/12 Entwicklungsissues geschlossen; #295 ergänzt.
- [x] Sicherheits-Audit #41 abgeschlossen: DEV/DEMO HTTP je 7/7 inklusive CSP; separate HTTPS-/Proxy-/Provider-Prüfung manuell als bestanden bestätigt.
- [x] Hilfe-Center: 95 Bilder in 34/36 Artikeln; keine weiteren Pflichtaufnahmen (Umfangsentscheid vom 21.12.2026); PR #297 gemergt, [CI #2145](https://github.com/JenSusann/ClubMatiq/actions/runs/50787619505) erfolgreich.
- [x] V1.0.1-Hotfix in V2 integriert (#276); Historie mit main abgeglichen. Der V2-Code mit aktuelleren Sicherheits- und Rechteprüfungen bleibt erhalten.
- [x] Versionsdateien auf 2.0.0 und Changelog unter Unreleased vorbereitet.
- [ ] **Persönliche redaktionelle Prüfung und Überarbeitung aller Dokumentationen. Explizite Freigabe vor Merge nach main.**
- [ ] CI, Coverage und finale DEV-/DEMO-Regression am tatsächlich freizugebenden Commit (inkl. HC-12 und Versionsanzeige 2.0.0); siehe technischer Abnahmeplan.
- [ ] Vor PROD: aktuelles verschlüsseltes Backup, Integritäts-/Rückrollnachweis, Indexmigrationen und Konfiguration prüfen (insbesondere #72 und #88); keine Reset-/Seed-Operationen in PROD.
- [ ] Nach persönlicher Freigabe: Merge nach main, CI am Main-Commit, Tag und GitHub-Release gemäss Release-Management. PROD-Publish separat freigeben, Smoke-Tests und ST-88-18 dokumentieren.
- [ ] Aktuelle Release-Nachweise, Statuslabels und Meilenstein nach Veröffentlichung abschliessen; V3 erst danach synchronisieren.

M4-Tests #40/#54 und die priorisierte Usability-Nachprüfung #26 bleiben separat nachzuweisen. Der Merge bzw. Versionswechsel allein ist keine Produktionsfreigabe. Arbeitsanleitung `docs/agent-skills/release-vorbereiten/SKILL.md` angewendet. Keine neuen Abnahmen behauptet.
