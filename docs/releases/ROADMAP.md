# ClubMatiq – Produkt-Roadmap

Stand: 23.12.2026 ([GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0) veröffentlicht; produktive Smoke-Tests am 23.12.2026 bestätigt). Zielversionen sind Planungswerte, keine Lieferzusagen. GitHub-Issues sind führend für den Umsetzungsstatus. Die technische Umsetzung und Veröffentlichung richten sich nach der [Entwicklungs- und Release-Strategie](Release-Management.md).

## Evaluation und Abgabe

- v0.9.x: Pilot- und Evaluationsphase. Produktive Abnahme v0.9.2 und separater Demo-Stand sind im [Pilotbetrieb](../testing/Pilotbetrieb.md) und [Demo-Betrieb](../betrieb/Demo-Betrieb.md) dokumentiert.
- v1.0.0: erste stabile Version am 02.12.2026 veröffentlicht; DEMO 13/13 und PROD 15/15 gemäss dokumentierter Ergebnisbestätigung bestanden.
- v1.0.1: Hotfix für Lieferantenbestellungen am 15.12.2026 veröffentlicht, 12/12 manuelle Prüfungen; in V2 integriert.
- **v2.0.0: vorgesehener ZHAW-Abgabestand.** [GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0) am 23.12.2026, 12/12 Entwicklungsissues geschlossen und als Released gekennzeichnet. Persönliche Freigabe und Main-Merge in [PR #304](https://github.com/JenSusann/ClubMatiq/pull/304), [Release-CI #2161](https://github.com/JenSusann/ClubMatiq/actions/runs/51310904635) erfolgreich. Die Evaluation am 16.12.2026 fand auf einem separaten V2-DEMO-Teststand statt, nicht auf dem finalen Release. [Auswertung](../testing/Usability-Testplan.md#auswertung-nach-dem-testtag). Die Netlify-Veröffentlichungen auf `main@01bae1d` sind durch die am 23.12.2026 bereitgestellten Screenshots belegt: [PROD](https://clubmatiq.netlify.app) 11:43 MEZ, [DEMO](https://clubmatiq-demo.netlify.app) 11:45 MEZ; automatische Builds in beiden Projekten gestoppt. Nach Korrektur der produktiven Reset-URL und einem erfolgreichen erneuten Build bestätigte die Verfasserin am 23.12.2026 die produktiven Smoke-Tests einschliesslich ST-ENV-03 und ST-88-18 als bestanden. Die Reset-E-Mail um 12:12 MEZ, das Reset-Formular und die Sicherheitsbenachrichtigung um 12:13 MEZ vom 23.12. wurden mit anonymisierten Bildnachweisen belegt; die weitere Funktionsprüfung wurde schriftlich bestätigt. Exakte Deployment-ID des erneuten Deployments und separate Worker-Logs wurden nicht übermittelt.
- v2.1.0 und später: Weiterentwicklung nach der ZHAW-Abgabe. Der Release-Umfang wird vorher nicht durch neue Funktionen erweitert.

## Entwicklungsreihenfolge und Veröffentlichung

Die Roadmap beschreibt den geplanten Funktionsumfang der Releases, nicht die Reihenfolge der Implementierung. Issues dürfen versionsübergreifend vorgezogen werden, sofern ihre fachlichen und technischen Abhängigkeiten erfüllt sind. Die nachfolgende priorisierte Reihenfolge ist der vereinbarte Entwicklungsplan; Abhängigkeiten können eine begründete Anpassung erfordern.

- `main` enthält seit 23.12.2026 den freigegebenen V2.0.0-Code; produktiver Publish und Abnahme am 23.12.2026 bestätigt. Die ZHAW-Abgabe ist mit V2 vorgesehen; der historische Evaluationsstand bleibt separat nachvollziehbar.
- Versionsbranches folgen dem Muster `develop/vX.Y.Z` und werden bei Bedarf erstellt. `develop/v2.0.0` und `develop/v3.0.0` sind bereits eingerichtet.
- Einzelne Issues werden in Feature Branches umgesetzt, getestet und nach manueller Abnahme in den vorgesehenen Versionsbranch integriert.
- Die Statuslabels `In Development`, `Ready for Testing`, `Ready for Release` und `Released` bilden den Fortschritt ab. Ein implementiertes, abgenommenes, dokumentiertes und in den Zielbranch gemergtes Issue wird geschlossen und erhält `Ready for Release`. Nach Veröffentlichung wird dieses Label durch `Released` ersetzt. Der Zielmeilenstein bleibt erhalten.
- Vor der Veröffentlichung werden freigegebene Vorgängerversionen und Hotfixes integriert und Regressionstests durchgeführt. Erst nach Freigabe erfolgt die Übernahme in `main`, das Tagging und der Abschluss der zugehörigen Issues.
- Eine frühere Veröffentlichung einer Funktion erfordert eine bewusste Anpassung ihres Zielmeilensteins und der Roadmap.

## Priorisierte Zielversionen

Stand 22.12.2026: V2.0.0 mit 12/12 geschlossenen Entwicklungsissues; die offenen Produktissues wurden anhand ihrer GitHub-Meilensteine abgeglichen. V2.1.0 umfasst zusätzlich #293 (Trainingsplanung). Die Reihenfolge innerhalb eines Meilensteins ist keine neue Priorisierung. Die M4-/M5-Abgabeaufgaben werden separat geführt.

| Zielversion | Schwerpunkt | Offene Issues |
|---|---|---:|
| v2.0.0 | Vereins- und Benutzerverwaltung | 0 |
| v2.1.0 | Inventarverwaltung, UI-Optimierungen und Trainingsplanung | 14 |
| v2.2.0 | Ausleihen und QR-Codes | 6 |
| v2.3.0 | Vereinskleider und Finanzen | 10 |
| v3.0.0 | Plattform und Kundenbeteiligung | 16 |
| v3.1.0 | Intelligente Inventarverwaltung und Plattformoptimierung | 10 |
| v3.2.0 | Datenmanagement und Datensicherheit | 6 |
| v3.3.0 | Materialreservierung und Bestandsplanung | 3 |
| v3.5.0 | Digitale Arbeitsprozesse und mobile Nutzung | 7 |
| v4.0.0 | Erweiterte Vereins- und Ressourcenverwaltung | 15 |
| v4.1.0 | Erweitertes Reservierungs- und Kassenmanagement | 2 |
| v5.0.0 | Systemintegration und Plattformskalierung | 9 |

## v2.0.0 – Vereins- und Benutzerverwaltung

| Issue | Funktion | GitHub-Status 23.12.2026 |
| --- | --- | --- |
| [#72](https://github.com/JenSusann/ClubMatiq/issues/72) | Mitgliederverwaltung: Manuelle Mitgliederanlage und Bearbeitung ohne ClubDesk | Geschlossen; Released |
| [#76](https://github.com/JenSusann/ClubMatiq/issues/76) | Optionale Funktionserweiterung: Vereinsbezogene Einstellungen und Vereinslogo verwalten | Geschlossen; Released |
| [#79](https://github.com/JenSusann/ClubMatiq/issues/79) | Funktionserweiterung: Benutzerrolle Kassier/in und finanzbezogene Berechtigungen | Geschlossen; Released |
| [#88](https://github.com/JenSusann/ClubMatiq/issues/88) | Optionale Funktionserweiterung: Passwort vergessen und selbstständige Passwortzurücksetzung per E-Mail | Geschlossen; Released |
| [#99](https://github.com/JenSusann/ClubMatiq/issues/99) | Optionale Funktionserweiterung: Benutzerdefinierte Rollen und vereinsbezogene Berechtigungsprofile | Geschlossen; Released |
| [#126](https://github.com/JenSusann/ClubMatiq/issues/126) | Usability: Bereits zugeordnete ClubDesk-Gruppen aus Auswahl ausblenden | Geschlossen; Released |
| [#145](https://github.com/JenSusann/ClubMatiq/issues/145) | Technische Erweiterung: Reproduzierbare DEV-Testdaten und sicheres Seed-Script | Geschlossen; Released |
| [#206](https://github.com/JenSusann/ClubMatiq/issues/206) | Vereinskleider: Nachträgliche artikelbezogene Massenpreiskorrektur mit Gutschriften | Geschlossen; Released |
| [#208](https://github.com/JenSusann/ClubMatiq/issues/208) | Vereinskleider: Konfigurierbare Kleiderbestellformulare erstellen und als PDF exportieren | Geschlossen; Released |
| [#212](https://github.com/JenSusann/ClubMatiq/issues/212) | Dashboard: Rollenbasierte Kennzahlen, Aufgaben und Schnellzugriffe | Geschlossen; Released |
| [#215](https://github.com/JenSusann/ClubMatiq/issues/215) | Vereinskleider: Erfasste Bestellbeschreibungen und Bemerkungen in Übersicht und Historie anzeigen | Geschlossen; Released |
| [#295](https://github.com/JenSusann/ClubMatiq/issues/295) | Granulare Rollenverwaltungsrechte: Lesen, Erstellen, Bearbeiten und Löschen | Geschlossen; Released |

Alle 11 ursprünglichen Issues geschlossen (historischer Stand 15.12.2026), keine offenen Entwicklungsissues im Meilenstein. #99: DEV-Abnahme 28/28 bestätigt, PR #218 gemergt, [Merge-CI #1956](https://github.com/JenSusann/ClubMatiq/actions/runs/49566655435) erfolgreich. Hilfe-Center, Dokumentation, vollständiger Sicherheits-Audit, Release-Regression sowie DEMO- und Produktivabnahme waren zu diesem Stand vor Veröffentlichung offen. #101 ist V3.0.0 zugeordnet.

**Aktualisierung 21.12.2026:** GitHub-Meilenstein v2.0.0: 12/12 Entwicklungsissues geschlossen, einschliesslich [#295](https://github.com/JenSusann/ClubMatiq/issues/295) (granulare Rollenverwaltung). #41 fachlich abgeschlossen gemäss dokumentierten CI-/ST-Nachweisen und separater Hosting-/Provider-Sammelbestätigung. Das Hilfe-Center enthält 95 Abbildungen in 34 von 36 Artikeln; Bildumfang für V2 abgeschlossen. Persönliche Dokumentationsprüfung, HC-12 und finale Release-Regression sowie Freigabe/Veröffentlichung bleiben eigene Aufgaben. Keine PROD-Veröffentlichung.

**Aktualisierung 22.12.2026:** [CI #2156](https://github.com/JenSusann/ClubMatiq/actions/runs/51039714847) nach Integration der README-Erweiterung und DEV-Kennzeichnung erfolgreich. Am 23.12.2026 folgt die Freigabe und GitHub-Veröffentlichung (siehe nächster Nachtrag). M4 #26/#40/#54 sowie M5 #55/#31 sind separate Abschlussaufgaben. [Release-Checkliste](Release-Checkliste.md).

**Aktualisierung 23.12.2026:** [GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0), [Release-CI #2161](https://github.com/JenSusann/ClubMatiq/actions/runs/51310904635) und Tag-Commit `01bae1d` verifiziert; alle zwölf zugehörigen Statuslabels auf Released geändert. Die Netlify-Veröffentlichungen auf `main@01bae1d` sind durch die am 23.12.2026 bereitgestellten Screenshots belegt: [PROD](https://clubmatiq.netlify.app) 11:43 MEZ, [DEMO](https://clubmatiq-demo.netlify.app) 11:45 MEZ; automatische Builds in beiden Projekten gestoppt. Nach Korrektur der produktiven Reset-URL und einem erfolgreichen erneuten Build bestätigte die Verfasserin am 23.12.2026 die produktiven Smoke-Tests einschliesslich ST-ENV-03 und ST-88-18 als bestanden. Die Reset-E-Mail um 12:12 MEZ, das Reset-Formular und die Sicherheitsbenachrichtigung um 12:13 MEZ vom 23.12. wurden mit anonymisierten Bildnachweisen belegt; die weitere Funktionsprüfung wurde schriftlich bestätigt. Exakte Deployment-ID des erneuten Deployments und separate Worker-Logs wurden nicht übermittelt.

## v2.1.0 – Inventarverwaltung, UI-Optimierungen und Trainingsplanung

| Issue | Funktion | Status |
|---|---|---|
| [#75](https://github.com/JenSusann/ClubMatiq/issues/75) | Optionale Funktionserweiterung: Intelligente Nachbestellvorschläge | Offen |
| [#82](https://github.com/JenSusann/ClubMatiq/issues/82) | Optionale Funktionserweiterung: Inventarartikel duplizieren | Offen |
| [#83](https://github.com/JenSusann/ClubMatiq/issues/83) | Optionale Funktionserweiterung: Lagerortwechsel mit Bewegungsprotokoll | Offen |
| [#85](https://github.com/JenSusann/ClubMatiq/issues/85) | Optionale Funktionserweiterung: Artikelbilder und Bildergalerie im Inventar | Offen |
| [#89](https://github.com/JenSusann/ClubMatiq/issues/89) | Optionale Funktionserweiterung: Massenbearbeitung von Inventarartikeln | Offen |
| [#90](https://github.com/JenSusann/ClubMatiq/issues/90) | Optionale Funktionserweiterung: Materialaussonderung und dokumentierte Inventarabgänge | Offen |
| [#98](https://github.com/JenSusann/ClubMatiq/issues/98) | Optionale Funktionserweiterung zu #36: Materialbedarf und Neuanschaffungen mit Freigabeprozess | Offen |
| [#103](https://github.com/JenSusann/ClubMatiq/issues/103) | Optionale Funktionserweiterung: Verbrauchsmaterialverwaltung und Verbrauchsbuchungen | Offen |
| [#108](https://github.com/JenSusann/ClubMatiq/issues/108) | Optionale Funktionserweiterung: Anschaffungsdatum, Materialalter und Garantieverwaltung | Offen |
| [#109](https://github.com/JenSusann/ClubMatiq/issues/109) | Optionale Funktionserweiterung: Persönliche Favoriten für Inventarartikel | Offen |
| [#285](https://github.com/JenSusann/ClubMatiq/issues/285) | Usability: Verkaufsfunktion und Untermenüs | Offen |
| [#286](https://github.com/JenSusann/ClubMatiq/issues/286) | Usability: Komplexe Benutzeroberflächen vereinfachen | Offen |
| [#287](https://github.com/JenSusann/ClubMatiq/issues/287) | Usability: Lesbarkeit und Schriftgrössen nach Evaluation verbessern | Offen |
| [#293](https://github.com/JenSusann/ClubMatiq/issues/293) | Eigenständiges Modul Trainingsplanung mit Vorlagen, Sonderanlässen, Auswertung und Veröffentlichung | Offen; nach ZHAW-Abgabe |

## v2.2.0 – Ausleihen und QR-Codes

| Issue | Funktion | Status |
|---|---|---|
| [#73](https://github.com/JenSusann/ClubMatiq/issues/73) | Optionale Funktionserweiterung: QR-Code-Schnellaktionen für Ausleihe, Rückgabe und Verkauf | Offen |
| [#80](https://github.com/JenSusann/ClubMatiq/issues/80) | Funktionserweiterung: Ausleihfristen und Überfälligkeitsanzeige im Dashboard | Offen |
| [#81](https://github.com/JenSusann/ClubMatiq/issues/81) | Optionale Funktionserweiterung: Kostenpflichtige Materialausleihe an externe Vereine | Offen |
| [#84](https://github.com/JenSusann/ClubMatiq/issues/84) | Optionale Funktionserweiterung: QR-Code-Etikettenbogen als PDF | Offen |
| [#110](https://github.com/JenSusann/ClubMatiq/issues/110) | Optionale Funktionserweiterung: Ausleihbestätigung als PDF für interne Materialausleihen | Offen |
| [#111](https://github.com/JenSusann/ClubMatiq/issues/111) | Optionale Funktionserweiterung: Materialsets und gemeinsame Ausleihe mehrerer Artikel | Offen |

## v2.3.0 – Vereinskleider und Finanzen

| Issue | Funktion | Status |
|---|---|---|
| [#74](https://github.com/JenSusann/ClubMatiq/issues/74) | Optionale Funktionserweiterung: Packliste für Vereinskleiderbestellungen | Offen |
| [#86](https://github.com/JenSusann/ClubMatiq/issues/86) | Optionale Funktionserweiterung: Zentrale Zahlungsübersicht und offene Forderungen im Dashboard | Offen |
| [#87](https://github.com/JenSusann/ClubMatiq/issues/87) | Optionale Funktionserweiterung: Vereinsinterner Onlineshop und Mitglieder-Selbstbestellung | Offen |
| [#92](https://github.com/JenSusann/ClubMatiq/issues/92) | Optionale Funktionserweiterung: Umtauschanfragen für Vereinskleider durch Mitglieder | Offen |
| [#94](https://github.com/JenSusann/ClubMatiq/issues/94) | Optionale Funktionserweiterung: Automatische Zahlungserinnerungen für offene Rechnungen | Offen |
| [#96](https://github.com/JenSusann/ClubMatiq/issues/96) | Optionale Funktionserweiterung: Abschreibungen und Restwertberechnung langlebiger Inventarartikel | Offen |
| [#97](https://github.com/JenSusann/ClubMatiq/issues/97) | Optionale Funktionserweiterung: Verkaufsauswertung mit Umsatz, Einkaufskosten und Verkaufsmarge | Offen |
| [#106](https://github.com/JenSusann/ClubMatiq/issues/106) | Optionale Funktionserweiterung: Artikelspezifische Grössentabellen für Vereinskleider | Offen |
| [#107](https://github.com/JenSusann/ClubMatiq/issues/107) | Optionale Funktionserweiterung: Personalisierte Vereinskleider mit Namen, Initialen und individuellen Aufdrucken | Offen |
| [#129](https://github.com/JenSusann/ClubMatiq/issues/129) | Usability: Kleidungsartikel ohne erfassten Verkaufspreis filtern und anzeigen | Offen |

## v3.0.0 – Plattform und Kundenbeteiligung

| Issue | Funktion | Status |
|---|---|---|
| [#77](https://github.com/JenSusann/ClubMatiq/issues/77) | Optionale Funktionserweiterung: Bestellbestätigung für Vereinskleider | Offen |
| [#78](https://github.com/JenSusann/ClubMatiq/issues/78) | Optionale Funktionserweiterung: Automatische Erinnerungs-E-Mails für Rückgaben und Kleiderabholungen | Offen |
| [#91](https://github.com/JenSusann/ClubMatiq/issues/91) | Optionale Funktionserweiterung: Selbstausleihe und Materialanfragen durch Mitglieder | Offen |
| [#93](https://github.com/JenSusann/ClubMatiq/issues/93) | Optionale Funktionserweiterung: Vereinsinterne Zweite-Hand-Kleiderbörse | Offen |
| [#95](https://github.com/JenSusann/ClubMatiq/issues/95) | Optionale Funktionserweiterung: Individuelle Rechnungs- und Gutschriftsnummernkreise pro Verein | Offen |
| [#100](https://github.com/JenSusann/ClubMatiq/issues/100) | Optionale Funktionserweiterung: Zwei-Faktor-Authentifizierung (2FA) für Benutzerkonten | Offen |
| [#101](https://github.com/JenSusann/ClubMatiq/issues/101) | Optionale Funktionserweiterung: Mehrere Rollen pro Benutzer und kombinierte Berechtigungen | Offen |
| [#102](https://github.com/JenSusann/ClubMatiq/issues/102) | Optionale Funktionserweiterung: Progressive Web App (PWA) und Smartphone-Installation | Offen |
| [#104](https://github.com/JenSusann/ClubMatiq/issues/104) | Optionale Funktionserweiterung: Plattformadministration, Vereinsübersicht und Lizenzverrechnung | Offen |
| [#105](https://github.com/JenSusann/ClubMatiq/issues/105) | Optionale Funktionserweiterung: Allgemeines Audit-Protokoll für Stammdaten und Einstellungen | Offen |
| [#112](https://github.com/JenSusann/ClubMatiq/issues/112) | Optionale Funktionserweiterung: Persönliche Wunschliste für Vereinskleider im Mitglieder-Onlineshop | Offen |
| [#113](https://github.com/JenSusann/ClubMatiq/issues/113) | Optionale Funktionserweiterung: Vereinsindividuelles PDF-Design und Dokumentvorlagen | Offen |
| [#114](https://github.com/JenSusann/ClubMatiq/issues/114) | Optionale Funktionserweiterung: Vereinsübergreifendes Feedback- und Ideenforum mit Feature-Wünschen | Offen |
| [#139](https://github.com/JenSusann/ClubMatiq/issues/139) | Optionale Funktionserweiterung: Release-Roadmap und Changelog innerhalb von ClubMatiq | Offen |
| [#216](https://github.com/JenSusann/ClubMatiq/issues/216) | Usability: Interaktives Onboarding, geführte Seitentouren, Kurzhilfe und Begriffserklärungen (z. B. Erstbezug) | Offen |
| [#219](https://github.com/JenSusann/ClubMatiq/issues/219) | Zentrale Mitglieder- und Benutzerverwaltung mit gruppenweisen Einladungen | Offen |

## v3.1.0 – Intelligente Inventarverwaltung und Plattformoptimierung

| Issue | Funktion | Status |
|---|---|---|
| [#220](https://github.com/JenSusann/ClubMatiq/issues/220) | Einzelstückverwaltung | Offen |
| [#221](https://github.com/JenSusann/ClubMatiq/issues/221) | Digitaler Materiallebenslauf | Offen |
| [#222](https://github.com/JenSusann/ClubMatiq/issues/222) | Materialzustand | Offen |
| [#223](https://github.com/JenSusann/ClubMatiq/issues/223) | Lagerort-Hierarchien | Offen |
| [#224](https://github.com/JenSusann/ClubMatiq/issues/224) | Lagerplatzetiketten | Offen |
| [#225](https://github.com/JenSusann/ClubMatiq/issues/225) | Globale Suche | Offen |
| [#226](https://github.com/JenSusann/ClubMatiq/issues/226) | Benachrichtigungscenter | Offen |
| [#227](https://github.com/JenSusann/ClubMatiq/issues/227) | Persönliche Benachrichtigungseinstellungen | Offen |
| [#228](https://github.com/JenSusann/ClubMatiq/issues/228) | Modulare Funktionsaktivierung | Offen |
| [#229](https://github.com/JenSusann/ClubMatiq/issues/229) | Einrichtungsassistent für neue Vereine | Offen |

## v3.2.0 – Datenmanagement und Datensicherheit

| Issue | Funktion | Status |
|---|---|---|
| [#230](https://github.com/JenSusann/ClubMatiq/issues/230) | Dokumentenverwaltung pro Artikel | Offen |
| [#231](https://github.com/JenSusann/ClubMatiq/issues/231) | Individuelle Zusatzfelder | Offen |
| [#232](https://github.com/JenSusann/ClubMatiq/issues/232) | Inventarimport aus Excel | Offen |
| [#233](https://github.com/JenSusann/ClubMatiq/issues/233) | Preislisten mit Gültigkeitszeitraum | Offen |
| [#234](https://github.com/JenSusann/ClubMatiq/issues/234) | Datenschutzverwaltung | Offen |
| [#235](https://github.com/JenSusann/ClubMatiq/issues/235) | Vereinsbezogene Datensicherung und Wiederherstellung | Offen |

## v3.3.0 – Materialreservierung und Bestandsplanung

| Issue | Funktion | Status |
|---|---|---|
| [#236](https://github.com/JenSusann/ClubMatiq/issues/236) | Verbrauchs- und Bestandsprognosen | Offen |
| [#237](https://github.com/JenSusann/ClubMatiq/issues/237) | Materialreservierungskalender | Offen |
| [#238](https://github.com/JenSusann/ClubMatiq/issues/238) | Wiederkehrende Reservierungen | Offen |

## v3.5.0 – Digitale Arbeitsprozesse und mobile Nutzung

| Issue | Funktion | Status |
|---|---|---|
| [#239](https://github.com/JenSusann/ClubMatiq/issues/239) | Digitale Übergabe- und Rückgabecheckliste | Offen |
| [#240](https://github.com/JenSusann/ClubMatiq/issues/240) | Fotodokumentation bei Übergabe | Offen |
| [#241](https://github.com/JenSusann/ClubMatiq/issues/241) | Stellvertretende Rückgabe | Offen |
| [#242](https://github.com/JenSusann/ClubMatiq/issues/242) | Sammelabholung pro Riege | Offen |
| [#243](https://github.com/JenSusann/ClubMatiq/issues/243) | Zeitlich begrenzte Rabattaktionen | Offen |
| [#244](https://github.com/JenSusann/ClubMatiq/issues/244) | Zuletzt verwendete Funktionen | Offen |
| [#245](https://github.com/JenSusann/ClubMatiq/issues/245) | Offline-Inventur | Offen |

## v4.0.0 – Erweiterte Vereins- und Ressourcenverwaltung

| Issue | Funktion | Status |
|---|---|---|
| [#246](https://github.com/JenSusann/ClubMatiq/issues/246) | Veranstaltungsbezogene Materialplanung | Offen |
| [#247](https://github.com/JenSusann/ClubMatiq/issues/247) | Kleiderbörsen- und Kassenmodus | Offen |
| [#248](https://github.com/JenSusann/ClubMatiq/issues/248) | Obligatorische Grundausstattung pro Riege | Offen |
| [#249](https://github.com/JenSusann/ClubMatiq/issues/249) | Mitgliederbezogene Kleiderhistorie | Offen |
| [#250](https://github.com/JenSusann/ClubMatiq/issues/250) | Sortimentswechsel und Auslaufartikel | Offen |
| [#251](https://github.com/JenSusann/ClubMatiq/issues/251) | Permanente Inventur | Offen |
| [#252](https://github.com/JenSusann/ClubMatiq/issues/252) | Blindinventur | Offen |
| [#253](https://github.com/JenSusann/ClubMatiq/issues/253) | Inventuraufgaben zuweisen | Offen |
| [#254](https://github.com/JenSusann/ClubMatiq/issues/254) | Historische Stichtagsbewertung | Offen |
| [#255](https://github.com/JenSusann/ClubMatiq/issues/255) | Kostenstellen und Riegenzuordnung | Offen |
| [#256](https://github.com/JenSusann/ClubMatiq/issues/256) | Budgetverwaltung für Material | Offen |
| [#257](https://github.com/JenSusann/ClubMatiq/issues/257) | Persönliche Aufgabenliste | Offen |
| [#258](https://github.com/JenSusann/ClubMatiq/issues/258) | Gespeicherte Filter | Offen |
| [#259](https://github.com/JenSusann/ClubMatiq/issues/259) | Integrierte Fehlermeldung an Support | Offen |
| [#260](https://github.com/JenSusann/ClubMatiq/issues/260) | Individuelle Vereinsfarben | Offen |

## v4.1.0 – Erweitertes Reservierungs- und Kassenmanagement

| Issue | Funktion | Status |
|---|---|---|
| [#261](https://github.com/JenSusann/ClubMatiq/issues/261) | Warteliste für reserviertes Material | Offen |
| [#262](https://github.com/JenSusann/ClubMatiq/issues/262) | Kassenabschluss | Offen |

## v5.0.0 – Systemintegration und Plattformskalierung

| Issue | Funktion | Status |
|---|---|---|
| [#263](https://github.com/JenSusann/ClubMatiq/issues/263) | Automatischer QR-Zahlungsabgleich | Offen |
| [#264](https://github.com/JenSusann/ClubMatiq/issues/264) | Buchhaltungsschnittstellen | Offen |
| [#265](https://github.com/JenSusann/ClubMatiq/issues/265) | Individuell konfigurierbare Tabellen | Offen |
| [#266](https://github.com/JenSusann/ClubMatiq/issues/266) | Mehrsprachigkeit | Offen |
| [#267](https://github.com/JenSusann/ClubMatiq/issues/267) | Vereinsvorlagen | Offen |
| [#268](https://github.com/JenSusann/ClubMatiq/issues/268) | Vollständiger Vereinsdatenexport | Offen |
| [#269](https://github.com/JenSusann/ClubMatiq/issues/269) | API und Webhooks | Offen |
| [#270](https://github.com/JenSusann/ClubMatiq/issues/270) | Automatisierte ClubDesk-Synchronisation | Offen |
| [#271](https://github.com/JenSusann/ClubMatiq/issues/271) | Testumgebung pro Verein | Offen |

## Abhängigkeiten und Freigabe

- #76 vor #113 und #77; #99 vor #101; #79 und #105 vor erweiterten Freigabeprozessen; #88/#100 vor Mitglieder-Selbstbedienung.
- #80 vor #78 und #110; #110 vor #111; #63 muss für Mailfunktionen freigegeben sein.
- #72 und #87 vor #92/#112; #85/#106/#107 mit Shop abstimmen.
- #108/#90 vor #96; #79/#95 vor Finanzautomatisierung; #104 vor #114 und #139; #139 und #114 gemeinsam abstimmen.
- Major-Nummern sind Produktplanungsziele; bei strikt kompatiblen Änderungen wird die tatsächliche SemVer-Nummer vor Freigabe angepasst.
- Bestehende Projektmeilensteine M1–M5 bleiben erhalten. Die Zuordnungen oben entsprechen dem aktuellen GitHub-Stand; GitHub erlaubt nur einen Meilenstein pro Issue. Statuslabels ergänzen die Versionszuordnung, ersetzen sie aber nicht.
- Keine geplante Funktion gilt ohne Umsetzung, Testnachweis und manuelle Abnahme als bereit zur Veröffentlichung. Der Issue-Abschluss erfolgt nach Abnahme und Merge in den Zielbranch; erst bei Veröffentlichung wechselt das Statuslabel auf Released.

- Vor Umsetzung insbesondere #105 für Freigabeprozesse, #110 für Materialsets und #90 für Abschreibungen prüfen. Diese nicht priorisierten Issues werden nicht automatisch vorgezogen.
- GitHub bleibt führend; neue Issues und Änderungen der Zielversion bei der nächsten Dokumentationspflege übernehmen.
