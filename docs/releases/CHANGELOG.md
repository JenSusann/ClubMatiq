# Changelog

Diese Datei dokumentiert Änderungen an ClubMatiq. Geplante Funktionen stehen in der [Produkt-Roadmap](ROADMAP.md). Die Versionierung orientiert sich an Semantic Versioning.

## [Unreleased]

Noch keine Änderungen nach V2.0.0.

## [2.0.0] – Vereins- und Benutzerverwaltung (23.12.2026)

[GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0) veröffentlicht um 11:37 MEZ auf `01bae1d`. Alle 12 Entwicklungsissues geschlossen und als Released gekennzeichnet.

- #76: Vereinseinstellungen und Vereinslogo.
- #145: Reproduzierbare DEV-Testdaten und sicheres Seed-Script.
- #79: Kassierrolle und finanzbezogene Berechtigungen.
- #72: Manuelle Mitgliederverwaltung ohne ClubDesk.
- #126: Verbesserte ClubDesk-Gruppenzuordnung.
- #88: Selbstständige Passwortzurücksetzung per E-Mail.
- #99: Vereinsbezogene Rollenprofile mit Einzelberechtigungen, geschützten Standardrollen, Audit-Historie, serverseitiger Rollenauflösung, Sessionwiderruf und Revisionskonflikten. DEV-Abnahme 28/28 gemäss dokumentierter Ergebnisbestätigung; technische DEV-Testfreigabe zurückgenommen. PR #218 gemergt; [Merge-CI #1956](https://github.com/JenSusann/ClubMatiq/actions/runs/49566655435) erfolgreich.
- #206: Artikelbezogene Massenpreiskorrekturen und Gutschriften.
- #208: Konfigurierbare Kleiderbestellformulare mit PDF-Ausgabe.
- #212: Rollenbasierte Dashboard-Kennzahlen, Aufgaben und Schnellzugriffe.
- #215: Bestellbeschreibungen und Bemerkungen in Übersicht und Historie.

- #295: Getrennte Rechte für Lesen, Erstellen, Bearbeiten und Löschen von Rollenprofilen mit serverseitiger Delegationsgrenze.
- #41: Sicherheits-Audit und CSP-Härtung; HTTP-Prüfung in DEV und DEMO je 7/7 mit verpflichtender CSP, separate Hosting-/Provider-Prüfung gemäss manueller Sammelbestätigung bestanden.
- DEV-Umgebungskennzeichnung: sichtbarer Banner auf allen Seiten bei exakt `clubmatiq_dev`; DEMO und PROD unverändert. Automatisierte Prüfungen ergänzt; DEV-/DEMO-Sichtprüfung am 23.12. gesammelt bestätigt, PROD separat.
- Hilfe-Center: 95 Abbildungen in 34 von 36 Artikeln; Bildumfang bestätigt. PR #297 gemergt, [Merge-CI #2145](https://github.com/JenSusann/ClubMatiq/actions/runs/50787619505) erfolgreich.

V1.0.1 integriert, Paketversion und Lockfile 2.0.0. [PR #304](https://github.com/JenSusann/ClubMatiq/pull/304) gemergt; [Main-CI #2160](https://github.com/JenSusann/ClubMatiq/actions/runs/51309792049) und [Release-CI #2161](https://github.com/JenSusann/ClubMatiq/actions/runs/51310904635) erfolgreich. 8'984 bestandene Unit- und Integrationstests (5'512 Unit, 3'472 Integration; fünf Integrationstests übersprungen), separat fünf DEV-Seed-Sicherheitstests. Svelte-Check 0 Fehler und 0 Warnungen; kombinierte Coverage 97,31 % Statements, 95,32 % Branches, 96,18 % Functions und 98,73 % Lines. Release-Artefakte vorhanden. Am 23.12.2026 wurden persönliche Dokumentationsfreigabe, finale DEV-/DEMO-Nachprüfungen (HC-12, ST-212-05, ST-ENV-01/02, Footer 2.0.0) sowie Backup-/Rollback-, Index- und Mail-/Reset-Vorbereitung auf die gebündelte Rückfrage mit «ja» bestätigt. Die Bestätigung ist im Release-PR als Sammelnachweis dokumentiert; keine einzelnen Messwerte, Backup-Artefakte oder Deployment-IDs wurden vorgelegt. Die Netlify-Veröffentlichungen auf `main@01bae1d` sind durch die am 23.12.2026 bereitgestellten Screenshots belegt: [PROD](https://clubmatiq.netlify.app) 11:43 MEZ, [DEMO](https://clubmatiq-demo.netlify.app) 11:45 MEZ; automatische Builds in beiden Projekten gestoppt. Nach Korrektur der produktiven Reset-URL und einem erfolgreichen erneuten Build bestätigte die Verfasserin am 23.12.2026 die produktiven Smoke-Tests einschliesslich ST-ENV-03 und ST-88-18 als bestanden. Die Reset-E-Mail um 12:12 MEZ, das Reset-Formular und die Sicherheitsbenachrichtigung um 12:13 MEZ vom 23.12. wurden mit anonymisierten Bildnachweisen belegt; die weitere Funktionsprüfung wurde schriftlich bestätigt. Exakte Deployment-ID des erneuten Deployments und separate Worker-Logs wurden nicht übermittelt. Siehe [Systemabnahme](../testing/System-Abnahmetestprotokoll.md) und [Release-Checkliste](Release-Checkliste.md).

## [1.0.1] – Lieferantenbestellungen (15.12.2026)

- PR #272: Reguläre Lieferantenbestellungsentwürfe mit explizitem Standardlieferanten wieder möglich.
- Entwürfe bearbeiten und löschen; Mengen, Positionen und Bemerkungen anpassen. Vereins- und Statusprüfung serverseitig.
- CI-Lauf [1931](https://github.com/JenSusann/ClubMatiq/actions/runs/49520455766) erfolgreich; 12/12 manuelle Abnahmetests gemäss dokumentierter Ergebnisbestätigung bestanden.
- DEV und Produktion am 15.12.2026 veröffentlicht und abgenommen gemäss dokumentierter Ergebnisbestätigung.
- [Release-CI](https://github.com/JenSusann/ClubMatiq/actions/runs/49522328501) erfolgreich; [V1.0.1](https://github.com/JenSusann/ClubMatiq/releases/tag/v1.0.1) veröffentlicht.
- Synchronisation V2 (PR #276) und V3 (PR #275) abgeschlossen; beide Merge-CIs erfolgreich.

## [1.0.0] – Erste stabile Version (02.12.2026)

- Inventar, Ausleihen, Inventur, Vereinskleider, Verrechnung und Stammdaten bilden den funktionalen Umfang der Erstversion.
- #165: Nachträgliche Rabattkorrektur mit Korrekturbeleg; #166: Korrektur falsch erfasster Zahlungen mit nachvollziehbarer Historie.
- Sechs zusätzliche Integrationstests für Verrechnungskorrekturen; PR #191 erfolgreich geprüft und gemergt. Neun manuelle Prüfungen bestätigt.
- Security-Fix #197: cross-spawn 7.1.2; PR-CI #1301 erfolgreich. Finale Audits, Datensicherungen, Schemaprüfungen sowie Main- und Tag-CI gemäss dokumentierter Ergebnisbestätigung erfolgreich.
- Release-CI [46919394202](https://github.com/JenSusann/ClubMatiq/actions/runs/46919394202): 6'071 Tests bestanden; kombinierte Coverage 97,80 % / 95,09 % / 95,22 % / 98,78 % (Statements / Branches / Functions / Lines). [Qualitätsnachweise](../testing/Qualitaetsnachweise.md).
- Demo und Produktion am 02.12.2026 veröffentlicht; 13/13 Demo- und 15/15 Produktivprüfungen bestanden. Siehe [System-Abnahmetestprotokoll](../testing/System-Abnahmetestprotokoll.md).

## [0.9.3] – Inventur-Hotfix (produktive Abnahme 30.11.2026)

- #146: Gebündelte Artikel- und Variantenabfragen, Bestandskorrekturen per BulkWrite und Lagerjournal per InsertMany innerhalb derselben Transaktion.
- Verständliche Meldungen bei HTTP 504 und ungültigen Abschlussantworten; Statusprüfung vor erneutem Versuch.
- Lokaler Nachweis vom 30.11.2026: Svelte-Check 0 Fehler/0 Warnungen, 30 Unit-Tests und 49 unterschiedliche Integrationstests bestanden (48 im vollständigen Dateilauf, fünf im anschliessenden gefilterten Lauf inklusive eines neuen Grössenlasttests).
- Gemessene API-Laufzeiten ohne Grössenvarianten: 100 Positionen 2,483 s; 500 Positionen 5,204 s; 1000 Positionen 10,416 s. Ziel unter 10 s bei 1000 Positionen knapp verfehlt. Grössenlasttest mit 1000 Positionen und reaktivierten Nullbeständen: gesamter Testfall 20,397 s, reine API-Laufzeit noch nicht dokumentiert.
- Rollback bei Protokollfehler, Doppelabschluss und 900 Grössenkorrekturen erfolgreich geprüft. PR-, Main- und Tag-CI erfolgreich (Main-CI nach Wiederholung wegen MongoDB-Containerstart). Produktiver Abschluss mit 172 Positionen und Nachprüfungen gemäss dokumentierter Ergebnisbestätigung erfolgreich. Siehe [Pilotbetrieb](../testing/Pilotbetrieb.md).


## [0.9.2] – Pilot-Hotfix (produktive Abnahme 27.11.2026)

- #130: Kombinierbare Erstbezugs- und weitere Rabattregeln mit stückbezogener Verteilung, Preisübersicht und Rabattkorrektur bei unterstützten Bestellstornierungen.
- #127: Navigation bei neuer Artikelanlage korrigiert.
- #128: Verkaufspreise aktiver Grössen gemeinsam bearbeiten.
- Lokale Regression fehlerfrei gemeldet; manuelle Abnahme #130: 13/13 bestanden. #127 und #128 positiv zusammenfassend bestätigt.
- Stornierungen bezahlter Verkäufe ohne Beleg, rabattierter Teilrechnungen und zusätzlicher manueller Rabatte bleiben gesperrt. Produktive Kurzabnahme 7/7 und PR-, Main- und Tag-CI erfolgreich; siehe [Pilotbetrieb](../testing/Pilotbetrieb.md).

## [0.9.1] – Hotfix (produktiv veröffentlicht)

### Behoben

- ClubDesk-Gruppenimport mit `[Gruppen]` und bisherigen Spaltennamen korrigiert (#125, #115).
- Gruppenleerzeichen normalisiert und Riegenberechnung bei einzelnen Gruppenspalten erweitert; bisherige explizite Riegenimporte bleiben kompatibel.

### Qualitätssicherung

- PR #124, CI-Lauf 45989603629: 5 erfolgreich, 3 übersprungen, 0 fehlgeschlagen.
- Kombinierte Coverage: Statements 98.45 %, Branches 95.51 %, Functions 96.39 %, Lines 99.10 %.
- Produktiver Gruppenimport am 27.11.2026 mit 10/10 Prüfungen abgenommen; siehe [Pilotbetrieb](../testing/Pilotbetrieb.md).

## [0.9.0] – Pilotversion

### Hinzugefügt

- Sechs Versionsmeilensteine für die Erstveröffentlichung und die langfristige Produktentwicklung.
- Zuordnung von 43 optionalen Issues zu fünf zukünftigen Releases anhand ihrer Zielversionslabels.
- Beschreibungen der Versionsmeilensteine.
- Automatische Anzeige der Softwareversion im globalen Footer über die Vite-Konfiguration.

### Geändert

- Interne Entwicklungsversion von `0.0.1` auf `0.9.0` erhöht; Versionsnummer zentral in `package.json` gepflegt.
- ZHAW-Projektmeilensteine und zukünftige Release-Meilensteine getrennt.

### Qualitätssicherung

- Für die Versionierungsänderung (Commit `f56bf71`) wurden Svelte-Check, automatisierte Tests und Produktions-Build lokal als erfolgreich gemeldet. Detaillierte Testzahlen und separate MongoDB-Integrationstestnachweise sind hier nicht erfasst.

### Freigabestatus

Die Version 0.9.0 wurde für den Pilotbetrieb manuell veröffentlicht (#115); eine stabile Freigabe ist damit nicht verbunden. Die erste stabile Veröffentlichung ist als 1.0.0 vorgesehen.
