# Release-Freigabecheckliste

Wiederverwendbare Vorlage für den nächsten Release-Kandidaten. Pro Freigabe die ausgefüllte Checkliste im zugehörigen Issue oder Pull Request dokumentieren; historische Nachweise bleiben im Testprotokoll und in den [Qualitätsnachweisen](../testing/Qualitaetsnachweise-V1.md).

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
- [ ] Ergebnis in `docs/entwicklung/Passwort-Reset-V2.md` dokumentieren; bei Fehler Release-Verantwortliche informieren.

DEV-Abnahme vom 07.12.2026: 19/20 bestanden; ST-88-18 bis PROD-Release zurückgestellt.
