# ClubMatiq – System- und Abnahmetestprotokoll

ZHAW · Prototyping HS2026 · Laufende Dokumentation

## Schnellübersicht

| Nachweis | Ergebnis | Bezug |
|---|---|---|
| Automatisierte Tests | 5'013/5'013 | CI 26.11., v0.9.0 |
| Quantifizierte Issue-Abnahmen | 463/463 | Summe der Übersicht unten |
| Demo-Prüfungen | 32/32 | 27.11., teilweise überlappend |
| Release-Abnahme v1.0.0 | 13/13 Demo; 15/15 Produktion | 02.12.2026, schriftliche Ergebnisbestätigung |
| Produktive Abnahmen und Backup | separat | [Pilotbetrieb](Pilotbetrieb.md) |

Keine gemeinsame Gesamtquote über unterschiedliche Testarten oder Softwarestände.

**Nachweisarten:** Die manuellen System- und Abnahmetests sind eigene fachliche Prüfungen. Historische Ergebnisse wurden mit KI-Unterstützung anhand der schriftlichen Einzel- oder Sammelbestätigungen im Projektchat, vorhandener Screenshots, Konsolenausgaben und CI-Nachweise dokumentiert. Eine Ergebnisbestätigung ohne separaten Log oder Einzelprotokoll ist kein unabhängiger technischer Nachweis; solche Einschränkungen bleiben bei den jeweiligen Testfällen ausgewiesen. Die externe Nutzerevaluation ist davon getrennt.

## Inhaltsverzeichnis

- [1. Ziel und Methodik](#1-ziel-und-methodik)
- [Automatisierter Testnachweis – Issue #38 (26.11.2026)](#automatisierter-testnachweis--issue-38-26112026)
- [2. Bisherige Abnahmen](#2-bisherige-abnahmen)
- [3. Geplanter Regressionstestkatalog](#3-geplanter-regressionstestkatalog)
- [4. Vorlage für weitere Issue-Abnahmen](#4-vorlage-für-weitere-issue-abnahmen)
- [5. Pflegeprozess](#5-pflegeprozess)
- [Manuelle Abnahme #50 – 26.11.2026](#manuelle-abnahme-50--26112026)
- [Technischer Abschluss – 26.11.2026](#technischer-abschluss--26112026)
- [Manuelle Abnahme #51 – 26.11.2026](#manuelle-abnahme-51--26112026)
- [Manuelle Abnahme #65](#manuelle-abnahme-65)
- [Issue #130 – Kombinierbare Erstbezugsrabatte (27.11.2026)](#issue-130--kombinierbare-erstbezugsrabatte-27112026)
- [Abschlussabnahme Issue #125 – 27.11.2026](#abschlussabnahme-issue-125--27112026)
- [Separate Demo-Abnahme – 27.11.2026](#separate-demo-abnahme--27112026)

## 1. Ziel und Methodik

Manuelle funktionale Systemtests ergänzen die automatisierten Unit- und Integrationstests und dienen der Abnahme der GitHub-Issues. Usability-Tests mit unabhängigen Testpersonen werden separat dokumentiert.

Test-ID: ST-[Issue]-[Nummer]. Status: Offen, Bestanden, Fehler, Blockiert, Erneut bestanden. Sammelbestätigungen werden von einzeln belegten Ergebnissen und rekonstruierten Testfällen unterschieden.

## Automatisierter Testnachweis – Issue #38 (26.11.2026)

Separater Nachweis, nicht Bestandteil der manuellen Abnahmequote.

[Erfolgreicher CI-Lauf 45735645776](https://github.com/JenSusann/ClubMatiq/actions/runs/45735645776), [Commit 2767612](https://github.com/JenSusann/ClubMatiq/commit/27676128d882fe431967ece1eca8dd3aa92d143b), Version 0.9.0.

| Testart | Dateien | Bestanden | Fehlgeschlagen |
|---|---:|---:|---:|
| Unit | 59 | 2'423 | 0 |
| Integration | 100 | 2'590 | 0 |
| Gesamt | 159 | 5'013 | 0 |

| Kombinierte Coverage | Ergebnis | Ziel |
|---|---:|---:|
| Statements | 98,22 % | ≥ 95 % |
| Branches | 95,05 % | ≥ 95 % |
| Functions | 96,42 % | ≥ 95 % |
| Lines | 98,94 % | ≥ 95 % |

Quality Gate bestanden. Nachweis anhand der CI-Ausgabe und des erfolgreichen Workflow-Status. Ausführung lokal mit `npm run test:all`; kombinierter Bericht unter `coverage/combined/`. Details und Messumfang: [Qualitätsnachweise](Qualitaetsnachweise.md). Keine zusätzliche manuelle Abnahme oder vollständige UI-Abdeckung daraus ableitbar.

## 2. Bisherige Abnahmen

| Issue | Bereich | Bestanden | Nachweis |
|---|---|---:|---|
| #130 | Kombinierbare Erstbezugsrabatte | 13/13 | Einzelbestätigung 27.11.2026 |
| #14 | Session-Verwaltung | 8/8 | Original-Screenshot |
| #15 | Benutzerverwaltung | 21/21 | Erneute manuelle Abnahme, Einzelbestätigung 25.11.2026 |
| #16 | Rollenbasierte Berechtigungen | 10/10 | Original-Screenshot |
| #21 | Inventur | 9/9 | Sammelbestätigung laut bisherigem Protokoll |
| #22 | Bestandskonsistenz | 10/10 | Screenshot |
| #71 | ClubDesk-Gruppenzuordnung und Riegenverwaltung | 20/20 | Screenshot und Einzelbestätigung 25.11.2026 |
| #34 | Vereinskleider und Erstbezüge | 20/20 | Einzelbestätigung 25.11.2026 |
| #35 | Inventarbewertung (Teilabnahme) | 27/27 | Einzelbestätigung, Stichtagsfilter und Netlify-Funktionstest |
| #36 | Schadensmeldungen und Bearbeitungshistorie | 8/8 | Manuelle Sammelbestätigung 26.11.2026 |
| #37 | Materialsuche, Filter und Weiterleitung | 11/11 | Manuelle Sammelbestätigung 26.11.2026 |
| #44 | Materialausleihe und Rückgabe | 18/18 | Nach Korrektur ffbed03 |
| #39 | Benutzerfeedback und Datenaktualisierung | 26/26 | Sammelbestätigung nach Korrektur |
| #46 | Lieferantenverwaltung und Sammelbestellungen | 16/16 | Einzelbestätigung 26.11.2026 |
| #47 | Bestell-PDF inkl. #116/#117 | 20/20 | Nachprüfung 26.11.2026 |
| #48 | Stornierungen und Gutschriften inkl. #118 | 20/20 | Nachprüfung 26.11.2026 |
| #49 | Verkaufshistorie inkl. #119 | 38/38 | Nachprüfung 26.11.2026 |
| #32 | Admin-Dashboard | 10/10 | Sammelbestätigung 26.11.2026 |
| #62 | Manuelle Benutzeranlage | 20/20 | Sammelbestätigung 26.11.2026 |
| #64 | Benutzerlöschung und Einladungswiderruf | 15/15 | Einzelbestätigung 26.11.2026 |
| #68 | Offene Preise und gemischte Teilzahlungen | 25/25 | Einzelbestätigung 26.11.2026 |
| #70 | Gutschriften und Rückerstattungen inkl. #121 | 30/30 | Einzelbestätigung 26.11.2026 |
| #50 | Dashboard | 17/17 | Sammelbestätigung 26.11.2026 |
| #51 | Lagerbewegungsjournal | 21/21 | Sammelbestätigung 26.11.2026 |
| #65 | Übergabe letztes Lagerstück | 10/10 | Sammelbestätigung |
| #63 | Vereinsbezogene E-Mail-Einstellungen | 10/10 | Einzelbestätigung 27.11.2026 |
| #125 | ClubDesk-Gruppenimport | 10/10 | Abschlussabnahme 27.11.2026 |
| Gesamt | Quantifizierte manuelle Prüfungen | 463/463 | Summe der aufgeführten Zeilen |

Die frühere Summe 430/430 enthielt #130 (13/13) noch nicht. Die aktualisierte Summe enthält zusätzlich #63 und #125; Nachprüfungen und Demo-Prüfungen werden nicht nochmals addiert. Die Übersicht übernimmt die bisherige Chat-Dokumentation; fehlende Originalprotokolle und genaue Testdaten sind nachzutragen. Die Quote bezieht sich nicht auf die gesamte Anwendung.

### Issue #14 – Session-Verwaltung

Nachweis: Original-Screenshot der manuellen Session-Abnahme, 8/8 bestanden.

| ID | Testfall | Aufgabe | Erwartung | Ergebnis |
|---|---|---|---|---|
| ST-14-01 | Anmeldung | Erneut anmelden | Dashboard erscheint | Bestanden |
| ST-14-02 | Inaktivitätswarnung | 90 Sekunden nichts machen | Warnungsdialog erscheint | Bestanden |
| ST-14-03 | Countdown | Countdown im Warnungsdialog beobachten | Countdown läuft von 30 Sekunden herunter | Bestanden |
| ST-14-04 | Session verlängern | «Angemeldet bleiben» anklicken | Dialog verschwindet | Bestanden |
| ST-14-05 | Automatische Abmeldung | Zwei Minuten inaktiv bleiben und Warnung ignorieren | Automatische Abmeldung | Bestanden |
| ST-14-06 | Mehrere Tabs | In einem Tab aktiv bleiben | Zweiter Tab berücksichtigt die Aktivität | Bestanden |
| ST-14-07 | Maximale Sitzungsdauer | Fünf Minuten aktiv bleiben | Trotzdem erfolgt die Abmeldung | Bestanden |
| ST-14-08 | Erneute Anmeldung | Nach automatischer Abmeldung wieder anmelden | Anmeldung erfolgreich | Bestanden |

Abnahme: 8/8 bestanden. Zeitgrenzen entsprechen der getesteten Konfiguration.

### Issue #15 – Benutzerverwaltung

- Testdatum: 25.11.2026
- Testart: Erneute manuelle funktionale Abnahme im Browser
- Nachweis: Rückmeldung der Testperson mit allen 21 einzeln bestätigten Testfällen
- Testumgebung und getesteter Commit: nicht separat angegeben
- Historische Browser-Abnahme: bereits bestätigt; ursprüngliche Einzeltestliste nicht verfügbar und nicht zusätzlich gezählt.

| ID | Testfall | Aufgabe | Erwartung | Ergebnis |
|---|---|---|---|---|
| ST-15-01 | Benutzerübersicht | Als Administrator die Benutzerverwaltung öffnen. | Alle Benutzer des eigenen Vereins werden übersichtlich angezeigt. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-02 | Benutzerdaten bearbeiten | Vorname, Nachname und E-Mail-Adresse eines Testbenutzers ändern und speichern. | Änderungen werden erfolgreich übernommen. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-03 | Dauerhafte Speicherung | Nach der Bearbeitung die Seite neu laden. | Die geänderten Benutzerdaten bleiben erhalten. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-04 | Ungültige E-Mail-Adresse | Eine ungültige E-Mail-Adresse eingeben und speichern. | Speicherung wird verhindert und eine Fehlermeldung erscheint. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-05 | Doppelte E-Mail-Adresse | Einem Benutzer die E-Mail-Adresse eines bereits vorhandenen Kontos zuweisen. | Änderung wird abgewiesen. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-06 | Rollenänderung | Die Rolle eines Testbenutzers ändern und speichern. | Die neue Rolle wird korrekt angezeigt und gespeichert. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-07 | Session bei Rollenänderung | Testbenutzer in einem zweiten Browser anmelden. Anschliessend als Administrator dessen Rolle ändern. | Die bestehende Session des Testbenutzers wird ungültig. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-08 | Benutzer deaktivieren – Abbrechen | Deaktivierung eines Testbenutzers auslösen und den Dialog abbrechen. | ClubMatiq-interner Bestätigungsdialog erscheint. Benutzer bleibt aktiv. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-09 | Benutzer deaktivieren – Bestätigen | Deaktivierung erneut auslösen und bestätigen. | Benutzer wird deaktiviert, das Konto bleibt erhalten. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-10 | Session bei Deaktivierung | Einen angemeldeten Testbenutzer deaktivieren und im zweiten Browser eine geschützte Seite aufrufen. | Bestehende Session wird ungültig. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-11 | Anmeldung deaktivierter Benutzer | Mit einem deaktivierten Benutzer eine neue Anmeldung versuchen. | Anmeldung wird verhindert. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-12 | Benutzer reaktivieren – Abbrechen | Reaktivierung auslösen und den Bestätigungsdialog abbrechen. | Benutzer bleibt deaktiviert. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-13 | Benutzer reaktivieren – Bestätigen | Reaktivierung bestätigen und mit dem Testbenutzer anmelden. | Benutzer ist wieder aktiv und kann sich anmelden. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-14 | Selbstdeaktivierung | Als Administrator versuchen, das eigene Konto zu deaktivieren. | Aktion wird verhindert oder steht nicht zur Verfügung. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-15 | Eigene Administratorrolle | Versuchen, die eigene Administratorrolle zu entfernen. | Änderung wird verhindert. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-16 | Letzter aktiver Administrator | In einem separaten Testverein mit nur einem aktiven Administrator versuchen, diesen zu deaktivieren oder herabzustufen. | Mindestens ein aktiver Administrator bleibt erhalten. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-17 | Unberechtigter Zugriff | Als Mitglied oder Leiter/in die Benutzerverwaltung direkt über die URL aufrufen. | Zugriff wird verweigert. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-18 | Benutzer löschen – Abbrechen | Löschung eines entbehrlichen Testkontos auslösen und abbrechen. | Interner Bestätigungsdialog erscheint. Konto bleibt erhalten. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-19 | Benutzer löschen – Bestätigen | Löschung des entbehrlichen Testkontos bestätigen. | Konto wird gelöscht und erscheint nicht mehr in der Übersicht. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-20 | Einladung widerrufen – Abbrechen | Widerruf einer offenen Einladung auslösen und abbrechen. | Interner Bestätigungsdialog erscheint. Einladung bleibt bestehen. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |
| ST-15-21 | Einladung widerrufen – Bestätigen | Widerruf der offenen Testeinladung bestätigen. | Einladung ist nicht mehr gültig. | Bestanden – Erwartung gemäss Rückmeldung erfüllt |

**Auswertung:** 21/21 bestanden, 0 fehlgeschlagen, 0 blockiert, 0 offen. Keine Bemerkungen oder Abweichungen gemeldet. Keine Fehlerkorrektur oder weitere Nachprüfung aufgrund dieses Durchlaufs erforderlich.

**Automatisierte Begleitnachweise:** Laut [Issue #15](https://github.com/JenSusann/ClubMatiq/issues/15) sind 41 relevante automatisierte Tests (21 Unit, 20 Integration) dokumentiert. Diese wurden nicht im Rahmen dieser manuellen Nachprüfung erneut ausgeführt oder unabhängig verifiziert. Vereinsübergreifende API-Zugriffe und Passwort-Hash-Ausschluss sind automatisierte Nachweise, keine zusätzlichen manuellen Tests. Gleichzeitige Administratoränderungen und atomare Kopplung von Rollenänderung und Session-Invalidierung bleiben gesondert nicht nachgewiesen.

**Abnahmeentscheidung:** Erneute manuelle Abnahme erfolgreich; bestehender Completed-Status bleibt bestehen.

### Issue #16 – Rollenbasierte Berechtigungen

Nachweis: Original-Screenshot der manuellen Abnahme, 10/10 bestanden.

| ID | Testfall | Aufgabe | Erwartung | Ergebnis |
|---|---|---|---|---|
| ST-16-01 | Administrator | Als Administrator vorgesehene Module aufrufen | Alle vorgesehenen Module zugänglich | Bestanden |
| ST-16-02 | Materialverantwortliche | Inventar bearbeiten und Vereinskleider verwalten | Beide Funktionen möglich | Bestanden |
| ST-16-03 | Materialverantwortliche | Benutzerverwaltung aufrufen | Benutzerverwaltung nicht zugänglich | Bestanden |
| ST-16-04 | Leiter/in | Ausleihen und Rückgaben durchführen | Beide Funktionen möglich | Bestanden |
| ST-16-05 | Leiter/in | Inventar bearbeiten versuchen | Bearbeitung nicht möglich | Bestanden |
| ST-16-06 | Mitglied | Inventar lesen und bearbeiten versuchen | Lesen möglich, Bearbeiten nicht | Bestanden |
| ST-16-07 | Direkter Seitenzugriff | Geschützte Funktionen über direkte URL aufrufen und Zugriff kontrollieren | Zugriff entsprechend Berechtigungen beschränkt | Bestanden |
| ST-16-08 | Rollenänderung | Administrator ändert Rolle eines angemeldeten Testbenutzers | Dessen Session wird ungültig | Bestanden |
| ST-16-09 | Erneute Anmeldung | Nach Rollenänderung erneut anmelden | Neue Berechtigungen gelten | Bestanden |
| ST-16-10 | Rollenvorschau | Administrator wechselt Rollenansicht | Tatsächliche Rolle bleibt unverändert | Bestanden |

Abnahme: 10/10 bestanden. Unit- und Integrationstests ebenfalls erfolgreich gemeldet.

### Issue #21 – PDF-Inventurbericht

Quelle: [Testabschluss im Issue #21](https://github.com/JenSusann/ClubMatiq/issues/21), 25.11.2026. Aufgaben und Erwartungen redaktionell aus den bestätigten Prüfgegenständen rekonstruiert. Einzelnummern ausser ST-21-05 nicht gesichert.

| Prüfgegenstand | Aufgabe | Erwartung | Ergebnis gemäss Sammelbestätigung |
|---|---|---|---|
| PDF-Download | Inventurbericht herunterladen | PDF wird bereitgestellt | Bestanden |
| PDF öffnen | Bericht öffnen | PDF ist lesbar | Bestanden |
| Stammdaten | Stammdaten im Bericht vergleichen | Angaben stimmen überein | Bestanden |
| Mengen | Soll-, Ist- und Differenzmengen vergleichen | Mengen stimmen überein | Bestanden |
| ST-21-05 – Grössen | Bericht mit Kleidungsgrössen prüfen | Bezeichnungen statt MongoDB-IDs | Erneut bestanden |
| Korrekturprotokoll | Bericht nach Korrektur prüfen | Korrekturen nachvollziehbar | Bestanden |
| Stornierung | Bericht einer stornierten Inventur prüfen | Stornierung dargestellt | Bestanden |
| Layout | PDF visuell kontrollieren | Inhalte lesbar | Bestanden |
| Wiederholter Export | Bericht erneut exportieren | Export funktioniert erneut | Bestanden |

Fehler: Grössen-IDs statt Bezeichnungen. Vereinsbezogene Grössenauflösung korrigiert, auch im Korrekturprotokoll. Vier manuelle Nachprüfungen erfolgreich bestätigt. Zwei parametrisierte Regressionstestfälle ergänzt. Bestehende Unit- und Integrationstests erfolgreich gemeldet. Commits: 04f2ab3, 31e7750, 3d0771b. Abnahme: 9/9 bestanden.

### Issue #22 – Bestandskonsistenz

Quelle: [Testabschluss im Issue #22](https://github.com/JenSusann/ClubMatiq/issues/22), 25.11.2026. Testfallnamen und Ergebnisse bestätigt; Aufgaben und Erwartungen ab ST-22-04 rekonstruiert.

| ID | Testfall | Aufgabe | Erwartung | Ergebnis |
|---|---|---|---|---|
| ST-22-01 | Inventurabschluss | Soll 10, Ist 8 erfassen und abschliessen | Bestand 8 | Bestanden |
| ST-22-02 | Doppelter Inventurabschluss | Dieselbe Inventur erneut abschliessen | Keine zweite Bestandsbuchung | Bestanden |
| ST-22-03 | Nachträgliche Korrektur | Abgeschlossene Inventur von 8 auf 9 korrigieren | Bestand 9, Korrektur protokolliert | Bestanden |
| ST-22-04 | Versionskonflikt | Konkurrierende Änderungen einer Inventurposition in zwei Tabs speichern | Veraltete Änderung überschreibt aktuellen Stand nicht | Bestanden |
| ST-22-05 | Gleichzeitige Ausleihe | Ausleihe bei begrenztem Bestand in zwei Tabs auslösen | Kein unzulässiger negativer Bestand | Bestanden |
| ST-22-06 | Doppelte Rückgabe | Dieselbe Rückgabe mehrfach auslösen | Keine doppelte Bestandsgutschrift | Bestanden |
| ST-22-07 | Gleichzeitiger Verkauf | Verkauf bei begrenztem Bestand in zwei Tabs auslösen | Kein unzulässiger Lagerabgang | Bestanden |
| ST-22-08 | Doppelte Stornierung | Dieselbe Stornierung mehrfach auslösen | Keine doppelte Verarbeitung | Bestanden |
| ST-22-09 | Inventurstornierung | Abgeschlossene Inventur stornieren | Bestandskorrektur gemäss Stornierungslogik | Bestanden |
| ST-22-10 | Erneute Inventurstornierung | Stornierte Inventur erneut stornieren | Keine erneute Bestandskorrektur | Bestanden |

Abnahme: 10/10 bestanden. Zusätzlich 10 Unit- und 4 Integrationstests dokumentiert. Keine produktive Codeänderung erforderlich. Zwei-Tab-Szenarien sind keine echten Lasttests; Rollback wurde automatisiert geprüft.

### Issue #71 – ClubDesk-Gruppenzuordnung und Riegenverwaltung

- Nachweis: Screenshot der manuellen Abnahme, eingereicht am 25.11.2026.
- Testbereich: Stammdaten → Mitglieder.
- Voraussetzungen: Importierte ClubDesk-Gruppen und konfigurierte Riegenzuordnungen.
- Testumgebung, genauer Durchführungszeitpunkt und getesteter Commit: nicht separat angegeben.
- Testfallnamen und Ergebnisse gemäss Screenshot; Aufgaben und Erwartungen redaktionell konkretisiert.

| ID | Testfall | Aufgabe | Erwartung | Ergebnis |
|---|---|---|---|---|
| ST-71-01 | Mitgliederübersicht | Stammdaten → Mitglieder öffnen | Mitgliederübersicht öffnet sich fehlerfrei | Bestanden |
| ST-71-02 | ClubDesk-Gruppen | Importierte Mitglieder mit Gruppenzugehörigkeiten ansehen | Importierte ClubDesk-Gruppen werden angezeigt | Bestanden |
| ST-71-03 | Gruppenfunktionen | Funktionen innerhalb der importierten Gruppen kontrollieren | Funktionen innerhalb der Gruppen sind sichtbar | Bestanden |
| ST-71-04 | Riegenzuordnung | Mitglieder mit zugeordneten Riegen kontrollieren | Zugeordnete Riegen werden angezeigt | Bestanden |
| ST-71-05 | Mehrfachmitgliedschaften | Mitglied mit mehreren Zugehörigkeiten ansehen | Mehrfachmitgliedschaften werden korrekt angezeigt | Bestanden |
| ST-71-06 | Riegenfilter | Nach einer Riege filtern | Filter nach Riege funktioniert | Bestanden |
| ST-71-07 | JUKO-Filter | Filter JUKO auswählen | Filter nach JUKO funktioniert | Bestanden |
| ST-71-08 | Aktivriegenfilter | Filter Aktivriege auswählen | Filter nach Aktivriege funktioniert | Bestanden |
| ST-71-09 | Nicht zugeordnet | Filter «Nicht zugeordnet» auswählen | Filter «Nicht zugeordnet» funktioniert | Bestanden |
| ST-71-10 | Aktualisierte Gruppenzuordnung | Gruppenzuordnung ändern und Mitgliederübersicht aktualisieren | Geänderte Gruppenzuordnung wird nach Aktualisierung angezeigt | Bestanden |

**Teilabnahme 1:** 10/10 bestanden, 0 fehlgeschlagen, 0 blockiert.

#### Teilabnahme 2 – Rabattstammdaten und Verkauf

- Testdatum: 25.11.2026
- Nachweis: schriftliche Einzelbestätigung aller zehn Testfälle im Projektchat; [GitHub-Abnahme](https://github.com/JenSusann/ClubMatiq/issues/71#issuecomment-7170658320).
- Testumgebung: lokale Browseranwendung; exakter getesteter Commit nicht separat protokolliert.

| ID | Testfall | Aufgabe | Erwartung | Ergebnis |
|---|---|---|---|---|
| ST-71-11 | Dynamische Rabattstammdaten | Stammdaten → Rabatte öffnen | Selbst angelegte aktive Riegen werden angezeigt | Bestanden |
| ST-71-12 | Automatische Riegenauswahl | JUKO-Mitglied im Verkaufsformular auswählen | Zugeordnete Riegen werden automatisch markiert | Bestanden |
| ST-71-13 | Mehrfachmitgliedschaft | Mitglied mit mehreren Riegen auswählen | Alle zugeordneten Riegen werden markiert | Bestanden |
| ST-71-14 | Mitglied wechseln | Anderes Mitglied auswählen | Vorherige Riegen und Rabatte werden zurückgesetzt | Bestanden |
| ST-71-15 | Berechtigter Erstbezug | JUKO-Mitglied auswählen und Erstbezug aktivieren | Passende Rabattregel ist verfügbar | Bestanden |
| ST-71-16 | Unberechtigter Erstbezug | Aktivmitglied auswählen | JUKO-Erstbezugsrabatt ist nicht verfügbar | Bestanden |
| ST-71-17 | Mitglied ohne Riege | Mitglied ohne Zuordnung auswählen | Entsprechender Hinweis erscheint | Bestanden |
| ST-71-18 | Deaktivierte Riege | Riege deaktivieren | Bei neuen Verkäufen nicht mehr auswählbar | Bestanden |
| ST-71-19 | Materialverantwortliche | Mitgliedersuche im Verkauf und Mitgliederverwaltung prüfen | Suche funktioniert, Mitgliederverwaltung bleibt gesperrt | Bestanden |
| ST-71-20 | Manueller Verkauf | Käufer ohne ClubDesk-Mitgliedschaft eingeben und Riege manuell auswählen | Normaler Verkauf funktioniert | Bestanden |

**Fehler und Korrekturen:** Die Deklarationsreihenfolge im Rabattformular verursachte zwei TypeScript-Fehler (Korrektur: 9199584). Die Bedienung des einmaligen Bezugs wurde durch automatische Vorkonfiguration und Validierungshinweise verbessert (03fedd9). Gemeinsame Erstbezugsansprüche werden über eine verständliche Auswahl statt eines technischen Schlüssels konfiguriert (ae5ebcd).

**Automatisierte Prüfungen:** Erfolgreiche lokale Prüfungen schriftlich bestätigt, zuletzt auch nach der Formularänderung. Erwarteter Gesamtumfang gemäss vorherigem Teststand: 2’561 Tests in 100 Dateien; kein separater abschliessender Konsolenauszug vorgelegt. Neue Tests umfassen Riegenzuordnung, CSV-Duplikate, serverseitige Erstbezugsberechtigung und eingeschränkte Mitgliedersuche. Datenbankzugriffe in den neuen Integrationstests sind simuliert.

**Auswertung und Abnahmeentscheidung:** Beide manuellen Durchläufe zusammen 20/20 bestanden, 0 fehlgeschlagen, 0 blockiert. Die dokumentierte funktionale Abnahme ist erfolgreich. Nicht separat belegte Randfälle, reale Parallelzugriffe und unabhängige Usability-Tests sind dadurch nicht nachgewiesen.

### Issue #34 – Vereinskleiderverwaltung und Erstbezüge

Testdatum: 25.11.2026. Schriftliche Einzelbestätigung; genauer Commit nicht separat angegeben.

| ID | Testfall | Aufgabe | Erwartung | Ergebnis |
|---|---|---|---|---|
| ST-34-01 | Kostenloses T-Shirt | JUKO-Mitglied und Erstbezug auswählen | CHF 0.00 | Bestanden |
| ST-34-02 | Lagerbestand | Kostenloses T-Shirt direkt übergeben | Bestand minus ein Stück | Bestanden |
| ST-34-03 | Kostenlose Verrechnung | Verrechnung öffnen | Keine offene CHF-0-Rechnung | Bestanden |
| ST-34-04 | Gwändli-Erstbezug | Gwändli für dasselbe Mitglied bestellen | CHF 50.00 | Bestanden |
| ST-34-05 | Rechnungsstellung | Gwändli-Rechnung erstellen | CHF 50.00 | Bestanden |
| ST-34-06 | Erneuter T-Shirt-Bezug | Erneut T-Shirt verkaufen | Normalpreis, kein Erstbezugsrabatt | Bestanden |
| ST-34-07 | Artikelvarianten | Alternative mit gemeinsamem Anspruch wählen | Kein erneuter Erstbezug | Bestanden |
| ST-34-08 | Verkaufshistorie | Erstbezüge kontrollieren | Mitglied, Preis und Vergünstigung nachvollziehbar | Bestanden |
| ST-34-09 | Mehrere Stück | Zwei T-Shirts für neues berechtigtes Mitglied verkaufen | Ein Stück kostenlos, eines zum Normalpreis | Bestanden |
| ST-34-10 | Stornierung | Nicht übergebenen und unverrechneten Erstbezug vollständig stornieren | Anspruch wieder verfügbar | Bestanden |

| ST-34-11 | Unverrechnete Teilstornierung | Zwei T-Shirts, eines kostenlos; ein Stück stornieren | Rest CHF 0; Anspruch bleibt | Bestanden |
| ST-34-12 | Letztes Stück | Reststück stornieren | Anspruch erneut verfügbar | Bestanden |
| ST-34-13 | Verrechnete Teilstornierung | Zwei Gwändli à CHF 80, Erstbezug CHF 50; eines stornieren | Gutschrift CHF 80; Rest CHF 50 | Bestanden |
| ST-34-14 | Zweite Gutschrift | Restliches Gwändli stornieren | Gutschrift CHF 50; Anspruch frei | Bestanden |
| ST-34-15 | Gutschriften-PDF | Beide Gutschriften öffnen | Preise, Rabatte und Endbeträge korrekt | Bestanden |
| ST-34-16 | Vollzahlung | CHF 130 bezahlt; beide Stücke stornieren | Rückerstattung insgesamt CHF 130 | Bestanden |
| ST-34-17 | Teilzahlung | CHF 70 bezahlt; beide Stücke stornieren | Rückerstattung insgesamt CHF 70 | Bestanden |
| ST-34-18 | Kostenloses Reststück | Verrechnete Bestellung mit kostenlosem Reststück stornieren | Keine CHF-0-Gutschrift | Bestanden |
| ST-34-19 | Bereits übergeben | Rabattiertes Stück übergeben; anderes stornieren | Anspruch bleibt | Bestanden |
| ST-34-20 | Stornierungshistorie | Historie kontrollieren | Mengen, Gründe, Datum und Person korrekt | Bestanden |

**Auswertung:** 20/20 bestanden, 0 fehlgeschlagen, 0 blockiert; Einzelbestätigung vom 25.11.2026. `npm run check` und Vitest lokal ohne Fehler bestätigt; erwarteter Umfang 2’584 Tests, kein abschliessender Konsolenauszug. Teststand: `dd14731`. Integrationstests mit simulierten Datenbankzugriffen; keine echte Parallelitätsprüfung. Rückerstattungen werden vorgemerkt, nicht automatisch ausgezahlt. Rabattierte Verkäufe mit mehreren Teilrechnungen bleiben geschützt.

### Issue #35 – Inventarbewertung für die Buchhaltung

Nachweis: manuelle Browser-Abnahme mit einzeln markierten Ergebnissen im Chat; Screenshot zum Fehler ST-35-04 und Sammelbestätigung aller sieben Nachprüfungen. Exakter Testzeitpunkt und getesteter Commit nicht separat angegeben.

| ID | Testfall | Aufgabe | Erwartung | Ergebnis |
|---|---|---|---|---|
| ST-35-01 | Einzelwert erfassen | 10 Stück à CHF 25 | CHF 250 | Bestanden |
| ST-35-02 | Grössenbewertung | 5 Stück à CHF 20 und 3 à CHF 30 | CHF 190 | Bestanden |
| ST-35-03 | Gesamtwert | Positionen summieren | Total stimmt | Bestanden |
| ST-35-04 | Fehlende Preise | Artikel ohne Einzelwert erfassen | Preis fehlt | Zunächst Fehler; erneut bestanden gemäss Nachprüfung |
| ST-35-05 | Nullpreis | CHF 0 erfassen | Preis vorhanden | Bestanden |
| ST-35-06 | Filter | Suche, Kategorie, Lagerort, fehlende Preise prüfen | Filter korrekt | Bestanden |
| ST-35-07 | Aktueller CSV-Export | CSV öffnen | Mengen, Preise, Filter und Datum korrekt | Bestanden |
| ST-35-08 | Bewertungsaufnahme | Aktuellen Stand speichern | Aufnahme auswählbar | Bestanden |
| ST-35-09 | Historischer Bestand | Bestand ändern | Alter Bestand bleibt | Bestanden |
| ST-35-10 | Historischer Einzelwert | Preis ändern | Alter Preis bleibt | Bestanden |
| ST-35-11 | Mehrere Aufnahmen | Weitere Aufnahme erstellen und wechseln | Beide abrufbar | Bestanden |
| ST-35-12 | Dauerhafte Speicherung | Seite neu laden | Aufnahmen bleiben | Bestanden |
| ST-35-13 | Historischer CSV | Alte Aufnahme exportieren | Ursprüngliche Werte und Datum | Bestanden |
| ST-35-14 | Berechtigungen | Als Mitglied Aufnahmen prüfen | Kein Erstellen oder Abrufen | Bestanden |

#### Fehlerkorrektur und Nachprüfung

ST-35-04: Die Erfassungsmaske setzte fehlende Einzelwerte automatisch auf CHF 0.00. POST/PATCH akzeptierten keine expliziten Nullwerte. Korrektur in Artikel-APIs und Erfassungs-, Bearbeitungs- und Detailansicht (2492546, 69aa3b2, eb3a44a, 1cb15bb, f5e53c1). Bestehende Nullpreise und gespeicherte Aufnahmen bleiben unverändert.

| ID | Aufgabe | Erwartung | Ergebnis |
|---|---|---|---|
| ST-35-04a | Artikel ohne Einzelwert erstellen | Preis fehlt | Bestanden |
| ST-35-04b | Artikel mit CHF 0 erstellen | Nullpreis vorhanden | Bestanden |
| ST-35-04c | Grössen mit unterschiedlichen und fehlenden Preisen erstellen | Preise getrennt | Bestanden |
| ST-35-04d | Fehlenden Einzelwert nachtragen | Preis gespeichert | Bestanden |
| ST-35-04e | Einzelwert entfernen | Preis fehlt | Bestanden |
| ST-35-04f | Inventarbewertung und CSV kontrollieren | Fehlende Preise gekennzeichnet | Bestanden |
| ST-35-04g | Aufnahme mit fehlenden Preisen erstellen | Fehlende Preise erhalten | Bestanden |

**Auswertung:** Erstlauf 13/14 bestanden, ein Fehler. Nachprüfung 7/7 bestanden; ursprünglicher Fehler behoben. Final 21/21 dokumentierte Testfälle erfolgreich (14 ursprüngliche und 7 zusätzliche; kein zusätzlicher Zähler für den fehlgeschlagenen Erstversuch).

**Automatisierte Nachweise:** Drei neue MongoDB-Integrationstests (f97af77) ohne Fehler gemeldet. Weiterer Regressionstest für explizite Nullwerte (114f82b) ergänzt, Ausführung noch nicht bestätigt. Erwarteter Gesamtumfang 2’588 Tests; kein abschliessender Konsolenauszug. Direkte POST/PATCH-Regressionstests noch offen.

#### Nachprüfung Stichtagsfilter (26.11.2026)

Implementierung: Commit [5ab1618](https://github.com/JenSusann/ClubMatiq/commit/5ab1618a523ebb17740851f077e7db91f93311ac). Ergebnis gemäss schriftlicher Sammelbestätigung: alle fünf Fälle bestanden.

| ID | Aufgabe | Erwartung | Ergebnis |
|---|---|---|---|
| ST-35-15 | Datum mit vorhandener Aufnahme auswählen | Passende Aufnahmen erscheinen | Bestanden |
| ST-35-16 | Datum ohne Aufnahme auswählen | Entsprechender Hinweis erscheint | Bestanden |
| ST-35-17 | Datumsfilter entfernen | Alle Aufnahmen erscheinen | Bestanden |
| ST-35-18 | Historische Aufnahme exportieren | Ursprüngliche Bewertungsdaten bleiben erhalten | Bestanden |
| ST-35-19 | Bei aktivem Filter eine neue Aufnahme erstellen | Neue Aufnahme wird angezeigt | Bestanden |

#### Automatische Bewertungsaufnahme (26.11.2026)

| ID | Aufgabe | Erwartung | Ergebnis |
|---|---|---|---|
| ST-35-20 | Netlify-Funktion manuell auslösen und Bewertungsübersicht kontrollieren | Neue Aufnahme sichtbar | Bestanden gemäss dokumentierter Ergebnisbestätigung |

Netlify erkannte den Zeitplan `55 21,22 * * *`; Screenshot zeigt einen Funktionsaufruf ohne sichtbaren Fehler. Eine neue Aufnahme ist schriftlich bestätigt. Die Zuordnung zum konkreten Aufruf ist nicht unabhängig verifiziert; der Aufruf ausserhalb des vorgesehenen Schweizer Zeitfensters steht im Widerspruch zur Zeitprüfung im Code. Reguläre zeitgesteuerte Ausführung um 23:55 Uhr bleibt separat zu bestätigen.

Automatisierte Nachweise: lokaler TypeScript-Check und erweiterte Integrationstests erfolgreich gemäss dokumentierter Ergebnisbestätigung; [CI-Lauf 45736896601](https://github.com/JenSusann/ClubMatiq/actions/runs/45736896601) erfolgreich inklusive kombiniertem Quality Gate. Netlify-Deployment erfolgreich gemäss dokumentierter Ergebnisbestätigung.

**Gesamtergebnis #35:** 27/27 dokumentierte manuelle Testfälle gemäss Bestätigungen bestanden. Historische Auswertung nur für tatsächlich gespeicherte Aufnahmen; keine rückwirkende Rekonstruktion. Jahresendaufnahme geplant um 23:55 Uhr, nicht exakt Mitternacht. Regulärer Zeitlauf noch nicht nachgewiesen.

### Issue #36 – Schadensmeldungen und Materialbedarf

Testdatum: 26.11.2026. Manuelle Abnahme gemäss schriftlicher Sammelbestätigung. Implementierungscommits: 0d1447c, 59b5f58, aa12e58.

| ID | Testfall | Erwartung | Ergebnis |
|---|---|---|---|
| ST-36-01 | Schadensmeldung erstellen | Status Offen, Beschreibung und meldende Person korrekt | Bestanden |
| ST-36-02 | Status auf In Bearbeitung ändern und Notiz erfassen | Erster Historieneintrag vorhanden | Bestanden |
| ST-36-03 | Status auf Erledigt ändern | Zweiter Eintrag, erster bleibt erhalten | Bestanden |
| ST-36-04 | Nur Bearbeitungsnotiz ändern | Zusätzlicher Historieneintrag | Bestanden |
| ST-36-05 | Seite neu laden | Vollständige Historie bleibt erhalten | Bestanden |
| ST-36-06 | Statusfilter prüfen | Nur passende Meldungen erscheinen | Bestanden |
| ST-36-07 | Als Mitglied eigene Meldung öffnen | Historie sichtbar, Bearbeitung nicht möglich | Bestanden |
| ST-36-08 | Ältere Meldung ohne Historie bearbeiten | Neuer Historieneintrag wird korrekt angelegt | Bestanden |

**Manuelle Abnahme:** 8/8 bestanden. Unit- und Integrationstests für Schadensmeldungen gemäss dokumentierter Ergebnisbestätigung am 26.11.2026 ohne Fehler. TypeScript-Check und alle 13 Integrationstests der erweiterten Testdatei mit echter MongoDB gemäss dokumentierter Ergebnisbestätigung erfolgreich (Commit 1fad565). Die zwei zusätzlichen Tests prüfen Historienpersistenz, Vereinsisolation, Berechtigungen und parallele Änderungen ohne verlorene Einträge. Funktionale Abnahme abgeschlossen. Bereits überschriebene historische Schritte können nicht rekonstruiert werden.

### Issue #37 – Materialsuche mit Filtern und Lagerorten

Testdatum: 26.11.2026. Manuelle schriftliche Sammelbestätigung. Implementierungscommits: e72bc6f, 9f78592.

| ID | Testfall | Erwartung | Ergebnis |
|---|---|---|---|
| ST-37-01 | Artikelsuche | Name, Kategorie, Lagerort und Lieferant durchsuchbar | Bestanden |
| ST-37-02 | Kategorienfilter | Nur passende Kategorie | Bestanden |
| ST-37-03 | Lagerortfilter | Nur passender Lagerort | Bestanden |
| ST-37-04 | Kombinierte Filter | Suchtext, Kategorie und Lagerort gemeinsam wirksam | Bestanden |
| ST-37-05 | Keine Treffer | Verständliche Leermeldung | Bestanden |
| ST-37-06 | Artikeldetails | Details aufklappbar und korrekt | Bestanden |
| ST-37-07 | Kennzahlen | Anzahl, Bestand und Wert entsprechen Filterung | Bestanden |
| ST-37-08 | Navigation | Kein doppelter Materialsuche-Eintrag | Bestanden |
| ST-37-09 | Weiterleitung | /materialsuche führt zu /inventar | Bestanden |
| ST-37-10 | Berechtigungen | Mitglied kann suchen, nicht unberechtigt bearbeiten | Bestanden |
| ST-37-11 | Mobile Ansicht | Filter bleiben bedienbar | Bestanden |

**Manuelle Abnahme:** 11/11 bestanden. TypeScript-Check und Unit-Tests einschliesslich der fünf zusätzlichen Tests zur Weiterleitung und Authentifizierung gemäss dokumentierter Ergebnisbestätigung am 26.11.2026 ohne Fehler. Funktionale Abnahme abgeschlossen.

### Issue #44 – Materialausleihe und Rückgabe

Testdatum: 26.11.2026. Manuelle schriftliche Sammelbestätigung.

| ID | Testfall | Ergebnis |
|---|---|---|
| ST-44-01 | Material ausleihen | Bestanden |
| ST-44-02 | Bestandsänderung 10 auf 7 | Bestanden |
| ST-44-03 | Ausleihübersicht | Bestanden |
| ST-44-04 | Ungültige Ausleihmenge | Bestanden |
| ST-44-05 | Ungültiges Rückgabedatum | Bestanden |
| ST-44-06 | Teilrückgabe | Bestanden |
| ST-44-07 | Zu hohe Rückgabemenge | Bestanden nach Korrektur |
| ST-44-08 | Vollständige Rückgabe | Bestanden |
| ST-44-09 | Ausleihstatus | Bestanden |
| ST-44-10 | Doppelte Rückgabe | Bestanden |
| ST-44-11 | Artikel mit Grössen | Bestanden |
| ST-44-12 | Berechtigungen | Bestanden |
| ST-44-13 | Vereinsisolation | Bestanden |
| ST-44-14 | Datenpersistenz | Bestanden |

Erstprüfung: 13/14 bestanden. ST-44-07: Validierung wirksam, Fehlermeldung jedoch hinter dem Rückgabedialog. Korrektur in `src/lib/AusleihenUebersicht.svelte`, Commit ffbed03.

| ID | Nachprüfung | Ergebnis |
|---|---|---|
| ST-44-07a | Fehlermeldung im Dialog sichtbar | Bestanden |
| ST-44-07b | Meldung verschwindet bei Mengenkorrektur | Bestanden |
| ST-44-07c | Gültige Rückgabe weiterhin möglich | Bestanden |
| ST-44-07d | Dialog erneut öffnen ohne alte Meldung | Bestanden |

**Manuelle Abnahme:** 18/18 nach Korrektur bestanden. Unit- und Integrationstests nach der UI-Korrektur gemäss dokumentierter Ergebnisbestätigung ohne Fehler. TypeScript-Check nicht separat bestätigt. Übergreifende UX-Beobachtungen werden in Issue #39 weiterverfolgt.

### Issue #39 – Fehlerbehandlung und Benutzerfeedback

Testdatum: 26.11.2026. Manuelle schriftliche Sammelbestätigung nach Korrektur: alle OK. Ursprüngliche Löschtests wurden durch Archivierung und Reaktivierung ersetzt, da Löschen im getesteten Ablauf nicht möglich ist. Screenshot zeigte doppelte Erfolgsmeldung; redundante Seitenmeldungen wurden in zehn Dateien entfernt (u.a. ed41620). Die übrigen Seiten wurden nicht vollständig auf doppelte Meldungen geprüft; die Sammelbestätigung ist kein unabhängiger Nachweis für jede Seite. Automatisierte Prüfungen vor der letzten Korrektur gemäss Rückmeldung ohne Fehler; erneuter Check nach Korrektur nicht separat belegt.

| ID | Testfall | Ergebnis |
|---|---|---|
| ST-39-01 | Artikel erstellen | Bestanden gemäss Sammelbestätigung |
| ST-39-02 | Artikel bearbeiten | Bestanden gemäss Sammelbestätigung |
| ST-39-03 | Archivierung abbrechen | Bestanden gemäss Sammelbestätigung |
| ST-39-04 | Archivierung bestätigen | Bestanden gemäss Sammelbestätigung |
| ST-39-05 | Artikel reaktivieren | Bestanden gemäss Sammelbestätigung |
| ST-39-06 | Stammdaten bearbeiten | Bestanden gemäss Sammelbestätigung |
| ST-39-07 | Material ausleihen | Bestanden gemäss Sammelbestätigung |
| ST-39-08 | Material zurückgeben | Bestanden gemäss Sammelbestätigung |
| ST-39-09 | Ungültige Rückgabemenge | Bestanden gemäss Sammelbestätigung |
| ST-39-10 | Vereinskleider verkaufen | Bestanden gemäss Sammelbestätigung |
| ST-39-11 | Bestellung bearbeiten | Bestanden gemäss Sammelbestätigung |
| ST-39-12 | Zahlung erfassen | Bestanden gemäss Sammelbestätigung |
| ST-39-13 | Retoure erfassen | Bestanden gemäss Sammelbestätigung |
| ST-39-14 | Verkaufspreis ändern | Bestanden gemäss Sammelbestätigung |
| ST-39-15 | Ungültiger Preis | Bestanden gemäss Sammelbestätigung |
| ST-39-16 | Inventurposition speichern | Bestanden gemäss Sammelbestätigung |
| ST-39-17 | Bewertungsaufnahme erstellen | Bestanden gemäss Sammelbestätigung |
| ST-39-18 | Schadensmeldung bearbeiten | Bestanden gemäss Sammelbestätigung |
| ST-39-19 | Benutzerverwaltung | Bestanden gemäss Sammelbestätigung |
| ST-39-20 | Mail-Einstellungen | Bestanden gemäss Sammelbestätigung |
| ST-39-21 | Doppelklick beim Speichern | Bestanden gemäss Sammelbestätigung |
| ST-39-22 | Meldung schliessen | Bestanden gemäss Sammelbestätigung |
| ST-39-23 | Mobile Ansicht | Bestanden gemäss Sammelbestätigung |
| ST-39-24 | Lange Seite mit Filtern | Bestanden gemäss Sammelbestätigung |
| ST-39-25 | Erfolgsmeldung nur einmal | Bestanden gemäss Sammelbestätigung |
| ST-39-26 | Fehlermeldung nur einmal | Bestanden gemäss Sammelbestätigung |

**Abnahme:** 26/26 gemäss Sammelbestätigung; ursprüngliche Löschfälle nicht als bestanden gezählt. Nach der Abnahme wurden die restlichen identifizierten redundanten allgemeinen Meldungsboxen bereinigt (u.a. 8184e23, 837f219). Abschliessender npm run check gemäss dokumentierter Ergebnisbestätigung ohne Fehler. Keine erneute vollständige Browser- oder Coverage-Prüfung nach der letzten Bereinigung belegt.

### Issue #46 – Lieferantenverwaltung und Sammelbestellungen

Testdatum: 26.11.2026. Manuelle Browser-Abnahme, alle 16 Fälle einzeln schriftlich bestätigt. Testdaten und getesteter Commit nicht separat angegeben.

| ID | Testfall | Ergebnis |
|---|---|---|
| ST-46-01 | Lieferant erstellen | Bestanden |
| ST-46-02 | Lieferant bearbeiten | Bestanden |
| ST-46-03 | Unbenutzten Lieferanten löschen | Bestanden |
| ST-46-04 | Verwendeten Lieferanten löschen | Bestanden |
| ST-46-05 | Standardlieferant zuordnen | Bestanden |
| ST-46-06 | Artikel ohne Lieferant | Bestanden |
| ST-46-07 | Nachbestellbedarf | Bestanden |
| ST-46-08 | Sammelbestellung erstellen | Bestanden |
| ST-46-09 | Bestellung auslösen | Bestanden |
| ST-46-10 | Erneuter Nachbestellbedarf | Bestanden |
| ST-46-11 | Teilwareneingang | Bestanden |
| ST-46-12 | Offene Liefermenge | Bestanden |
| ST-46-13 | Vollständiger Wareneingang | Bestanden |
| ST-46-14 | Doppelter Wareneingang | Bestanden |
| ST-46-15 | Wareneingangshistorie | Bestanden |
| ST-46-16 | Bestehende Verkaufsprozesse | Bestanden |

**Abnahme:** 16/16 bestanden. Keine Fehler gemeldet. Bestehende automatisierte Nachweise siehe Issue #46; kein neuer isolierter Testlauf bestätigt. Letzter allgemeiner technischer Check gemäss Rückmeldung zu #39 ohne Fehler; Warnungszahl nicht separat angegeben.

### Issue #47 – Bestell-PDF für Sammelbestellungen

26.11.2026, manuelle Ergebnisbestätigung. ST-47-08 zunächst fehlerhaft (überlagernde Linien), nach Korrektur bestanden. Bugs #116 und #117 nachträglich erfasst.

| ID | Testfall | Ergebnis |
|---|---|---|
| ST-47-01 | Einzel-PDF herunterladen | Bestanden |
| ST-47-02 | Bestellinformationen | Bestanden |
| ST-47-03 | Artikelpositionen | Bestanden |
| ST-47-04 | Kundenbedarf und Lagerreserve | Bestanden |
| ST-47-05 | Gesamt-PDF | Bestanden |
| ST-47-06 | Unterschiedliche Lieferanten | Bestanden |
| ST-47-07 | Datenschutz | Bestanden |
| ST-47-08 | PDF-Layout (nach Korrektur) | Bestanden |
| ST-47-09 | Mehrseitige Bestellung | Bestanden |
| ST-47-10 | Vereinsisolation | Bestanden |
| ST-47-11 | E-Mail-Anhang | Bestanden |
| ST-47-12 | Gelieferte Bestellung gesperrt | Bestanden |
| ST-47-13 | Gruppenauswahl überspringt gelieferte | Bestanden |
| ST-47-14 | Gelieferte Gruppe gesperrt | Bestanden |
| ST-47-15 | Historisches Einzel-PDF | Bestanden |
| ST-47-16 | Gesamt-PDF offene Bestellungen | Bestanden |
| ST-47-08a | Einzel-PDF Linien | Bestanden |
| ST-47-08b | Gesamt-PDF Linien | Bestanden |
| ST-47-08c | Total Abstand | Bestanden |
| ST-47-08d | Umlaute | Bestanden |

**Ergebnis:** 20/20 nach Korrektur. Drei zusätzliche Unit-Regressionstests (#117, 63bedd3) und npm run check gemäss Rückmeldung ohne Fehler. Keine neue Gesamtsuite oder Coverage-Messung belegt. Teilgelieferte Bestellungen enthalten weiterhin ursprüngliche Mengen.

### Issue #48 – Stornierungen und Gutschriften

26.11.2026: ST-48-01 zunächst fehlerhaft, Bug #118 erfasst und mit 162d361 korrigiert. Alle übrigen Fälle und fünf Nachprüfungen gemäss dokumentierter Ergebnisbestätigung bestanden.

| ID | Testfall | Ergebnis |
|---|---|---|
| ST-48-01 | Unverrechnete Teilstornierung (nach Korrektur) | Bestanden |
| ST-48-02 | Vollständige Stornierung | Bestanden |
| ST-48-03 | Stornierungsbegründung | Bestanden |
| ST-48-04 | Verrechnete Teilstornierung | Bestanden |
| ST-48-05 | Offene Rechnung | Bestanden |
| ST-48-06 | Teilweise bezahlte Rechnung | Bestanden |
| ST-48-07 | Vollständig bezahlte Rechnung | Bestanden |
| ST-48-08 | Mehrere Teilrechnungen | Bestanden |
| ST-48-09 | Mehrfache Stornierungen | Bestanden |
| ST-48-10 | Ungültige Stornierungsmenge | Bestanden |
| ST-48-11 | Bereits übergebene Artikel | Bestanden |
| ST-48-12 | Lagerbestand und Reservierungen | Bestanden |
| ST-48-13 | Stornierungshistorie | Bestanden |
| ST-48-14 | Gutschriftenübersicht | Bestanden |
| ST-48-15 | Gutschrift-PDF | Bestanden |
| ST-48-01a | Vollstornierung nicht in Verrechnung | Bestanden |
| ST-48-01b | Rechnung nach Teilstornierung | Bestanden |
| ST-48-01c | Rechnungsbetrag und PDF | Bestanden |
| ST-48-01d | Gutschrift nach weiterer Stornierung | Bestanden |
| ST-48-01e | Historie erhalten | Bestanden |

20/20 nach Korrektur. Fünf Unit-Regressionstests (c54f8cf) und npm run check gemäss Rückmeldung ohne Fehler. Keine neue Gesamtcoverage oder vollständiger Integrationslauf bestätigt.

### Issue #49 – Verkaufshistorie inkl. #119

26.11.2026: 18/20 initial bestanden; ST-49-14 und ST-49-15 (Rechnungs- und Gutschriften-PDF) nach Korrektur bestanden. ST-49-21 bis 25 (Belegverknüpfungen, Teilrechnungen, Zuordnung und fehlende Belege) gemäss Sammelbestätigung bestanden. Originaldetails der übrigen initialen Fälle hier nicht einzeln rekonstruiert.

| ID | Nachprüfung | Ergebnis |
|---|---|---|
| ST-49-26 | Einzelrechnung | Bestanden |
| ST-49-27 | Mehrere Teilrechnungen | Bestanden |
| ST-49-28 | Gutschriften auf verschiedenen Teilrechnungen | Bestanden |
| ST-49-29 | Offene Forderungen und Rückerstattungen getrennt | Bestanden |
| ST-49-30 | Verkauf ohne Rechnung | Bestanden |
| ST-49-31 | PDF-Verknüpfungen | Bestanden |
| ST-49-32 | Bezahlt-Filter bei offener Teilrechnung | Bestanden |
| ST-49-33 | Offen-Filter | Bestanden |
| ST-49-34 | Gutschrift auf zweiter Teilrechnung | Bestanden |
| ST-49-35 | Excel: Rechnungsnummern | Bestanden |
| ST-49-36 | Excel: Finanzbeträge | Bestanden |
| ST-49-37 | Excel: Forderungen und Rückerstattungen | Bestanden |
| ST-49-38 | Excel: Filterübernahme | Bestanden |

38/38 nach Korrekturen. Belegverknüpfungen: c4bc3a8, 81d2cc7, 5d103c2; Finanzberechnung: be5e287; Filter: 2c8d536; Export: 69095d6. Drei Beleg-Regressionstests (17f465d) bestanden. Vollständiger Integrationslauf: 2594/2599 bestanden; fünf veraltete Abfrageerwartungen korrigiert (9c7b4b8, 96fbde9, 20badc0), anschliessender gezielter Nachtest und npm run check gemäss Rückmeldung ohne Fehler. Vollständiger erneuter [CI-Lauf 45816880404](https://github.com/JenSusann/ClubMatiq/actions/runs/45816880404) erfolgreich (eec4def): 2437 Unit- und 2599 Integrationstests, 5036/5036, 159 Dateien. Kombinierte Coverage: Statements 98,17 %, Branches 95,01 %, Functions 96,18 %, Lines 98,88 %. Quality Gate bestanden.

Ergänzung #49: Mobile Darstellung und Benutzerberechtigungen ebenfalls erfolgreich geprüft (Sammelbestätigung, ohne zusätzliche nummerierte Fälle).

### Issue #32 – Admin-Dashboard

26.11.2026: Alle zehn manuellen Tests gemäss Sammelbestätigung bestanden.

| ID | Testfall | Ergebnis |
|---|---|---|
| ST-32-01 | Administratoransicht | Bestanden |
| ST-32-02 | Thematische Gruppierung | Bestanden |
| ST-32-03 | Materialverantwortliche | Bestanden |
| ST-32-04 | Leiter/in | Bestanden |
| ST-32-05 | Mitglied | Bestanden |
| ST-32-06 | Rollenvorschau | Bestanden |
| ST-32-07 | Vorschau beenden | Bestanden |
| ST-32-08 | Direkter Seitenaufruf mit Nicht-Admin-Konto | Bestanden |
| ST-32-09 | Administrative API: HTTP 403 | Bestanden |
| ST-32-10 | Mobile Darstellung | Bestanden |

Keine Codeänderung erforderlich. Automatisierter Nachweis: bestehender erfolgreicher CI-Lauf 45816880404; keine neue isolierte Ausführung.

### Issue #62 – Manuelle Benutzeranlage

26.11.2026: 15/15 gemäss Sammelbestätigung bestanden.

| ID | Testfall | Ergebnis |
|---|---|---|
| ST-62-01 | Manuelle Anlage | Bestanden |
| ST-62-02 | Pflichtfelder | Bestanden |
| ST-62-03 | Startpasswort | Bestanden |
| ST-62-04 | Doppelte E-Mail | Bestanden |
| ST-62-05 | Vereinsübergreifendes Duplikat | Bestanden |
| ST-62-06 | Erster Login | Bestanden |
| ST-62-07 | Geschützte Seiten | Bestanden |
| ST-62-08 | Falsches bisheriges Passwort | Bestanden |
| ST-62-09 | Identisches Passwort | Bestanden |
| ST-62-10 | Passwortbestätigung | Bestanden |
| ST-62-11 | Erfolgreicher Passwortwechsel | Bestanden |
| ST-62-12 | Erneuter Login | Bestanden |
| ST-62-13 | Altes Passwort | Bestanden |
| ST-62-14 | Deaktivierung und Reaktivierung | Bestanden |
| ST-62-15 | Berechtigungsschutz | Bestanden |

Automatisierte Tests für manuelle Anlage, Duplicate Key und Passwortwechsel-Sperren in Hooks vorhanden. Vollständiger CI-Lauf 45816880404 erfolgreich; spezifische Coverage und Sitzungswiderruf nach Passwortwechsel noch zu prüfen.

#### Nachprüfung Sitzungswiderruf (#62)

Commit 4bdb41f, Nachprüfung gemäss Sammelbestätigung bestanden.

| ID | Testfall | Ergebnis |
|---|---|---|
| ST-62-16 | Zwei aktive Sitzungen | Bestanden |
| ST-62-17 | Aktuelle Sitzung bleibt erhalten | Bestanden |
| ST-62-18 | Andere Sitzung widerrufen | Bestanden |
| ST-62-19 | Fehlgeschlagener Wechsel erhält Sitzungen | Bestanden |
| ST-62-20 | Fremde Benutzersitzung unverändert | Bestanden |

Gezielter Integrationstest (5c7cef3) und npm run check gemäss Rückmeldung erfolgreich. CI-Lauf 45821258149 (3fe6cbc) erfolgreich: 2441 Unit- und 2600 Integrationstests, 5041/5041; kombinierte Coverage 98,18 % Statements, 95,01 % Branches, 96,19 % Functions, 98,88 % Lines. Quality Gate bestanden. 19 veraltete Unit-Test-Fixtures korrigiert, vier zusätzliche Unit-Tests.

### Issue #64 – Benutzer löschen und Einladungen widerrufen

26.11.2026: Alle 15 manuellen Fälle gemäss Einzelbestätigung bestanden; vor technischer Nachabsicherung.

| ID | Testfall | Ergebnis |
|---|---|---|
| ST-64-01 | Einladung widerrufen | Bestanden |
| ST-64-02 | Widerrufener Link ungültig | Bestanden |
| ST-64-03 | Anzeige widerrufener Einladung | Bestanden |
| ST-64-04 | Erneute Einladung | Bestanden |
| ST-64-05 | Angenommene Einladung geschützt | Bestanden |
| ST-64-06 | Widerruf abbrechen | Bestanden |
| ST-64-07 | Unreferenzierten Benutzer löschen | Bestanden |
| ST-64-08 | Anmeldung nach Löschung verweigert | Bestanden |
| ST-64-09 | Selbstlöschung geschützt | Bestanden |
| ST-64-10 | Löschung abbrechen | Bestanden |
| ST-64-11 | Referenzierte Ausleihe schützt Benutzer | Bestanden |
| ST-64-12 | Deaktivierung erhält Historie | Bestanden |
| ST-64-13 | Sitzung nach Löschung ungültig | Bestanden |
| ST-64-14 | Nicht-Admin verweigert | Bestanden |
| ST-64-15 | Dialoge und Meldungen | Bestanden |

Technische Nachabsicherung: Benutzer- und Session-Löschung in gemeinsamer Transaktion (2aef97bf), sieben zusätzliche Unit-Tests (f6c54ac), drei MongoDB-Integrationstests (2fed46d), zwei bestehende Unit-Mocks korrigiert (305d4e8). Gezielte Tests und vollständiger Unit-Lauf gemäss dokumentierter Ergebnisbestätigung erfolgreich. [CI-Lauf 45824480865](https://github.com/JenSusann/ClubMatiq/actions/runs/45824480865) erfolgreich; kombinierte Coverage 98,19 % Statements, 95,04 % Branches, 96,20 % Functions, 98,90 % Lines. Quality Gate bestanden. Manuelle Abnahme vor Transaktionsänderung; parallele neu entstehende Referenzen und erzwungener Rollback nicht vollständig abgesichert.

### Issue #68 – Offene Preise und gemischte Teilzahlungen

26.11.2026: Alle 25 Fälle gemäss schriftlicher Einzelbestätigung bestanden.

| ID | Testfall | Ergebnis |
|---|---|---|
| ST-68-01 | Preis-offen-Checkbox speichern | Bestanden |
| ST-68-02 | Offener Preis nicht CHF 0 | Bestanden |
| ST-68-03 | Gemischter Warenkorb | Bestanden |
| ST-68-04 | Bekannter Teilbetrag CHF 55 | Bestanden |
| ST-68-05 | TWINT nur CHF 55 | Bestanden |
| ST-68-06 | Gemeinsame Bestell-ID | Bestanden |
| ST-68-07 | Preisfestlegung CHF 48 | Bestanden |
| ST-68-08 | Bezahlte Positionen unverändert | Bestanden |
| ST-68-09 | Restforderung CHF 48 | Bestanden |
| ST-68-10 | Rechnung und PDF CHF 48 | Bestanden |
| ST-68-11 | Teilzahlung CHF 20 | Bestanden |
| ST-68-12 | Restzahlung CHF 28 | Bestanden |
| ST-68-13 | Doppelverrechnung und Überzahlung blockiert | Bestanden |
| ST-68-14 | Verrechneten Preis schützen | Bestanden |
| ST-68-15 | Gemischter Barverkauf | Bestanden |
| ST-68-16 | Nur offene Preise ohne Zahlung | Bestanden |
| ST-68-17 | Storno offener Preis ohne Gutschrift | Bestanden |
| ST-68-18 | Storno bezahlter Position mit Gutschrift | Bestanden |
| ST-68-19 | Rabattkombination | Bestanden |
| ST-68-20 | Sammelbestellung | Bestanden |
| ST-68-21 | Wareneingang und Übergabe | Bestanden |
| ST-68-22 | Historie und Belege | Bestanden |
| ST-68-23 | Excel und PDF | Bestanden |
| ST-68-24 | Bestehende Verkäufe | Bestanden |
| ST-68-25 | Berechtigungen | Bestanden |

Keine Fehler gemeldet; keine Codeänderung für diese Abnahme erforderlich. Abschliessender CI-Lauf 45825936609 erfolgreich; siehe technischer Abschluss #68.

## 3. Geplanter Regressionstestkatalog

Alle nachstehenden Fälle sind offen, sofern kein separater Durchführungsnachweis vorliegt. Sie werden nicht zu den bestätigten 382 Tests addiert.

| Bereich | Geplante Testfälle |
|---|---|
| Inventar (5) | Artikel erstellen; bearbeiten; negativen Bestand verhindern; referenzierten Artikel löschen; Mindestbestandswarnung |
| Ausleihen (5) | Ausleihe; zu hohe Menge; Teilrückgabe; vollständige Rückgabe; Rückgabe über offene Menge |
| Vereinskleider (5) | Verkauf; Grössenbestand; Rabatt; TWINT; unzureichender Bestand |
| Bestellungen (8) | Fehlbestand; Sammelbestellung; Teilwareneingang; vollständiger Wareneingang; Teilübergabe; Stornierung; Übergabehistorie; Stornierungshistorie |
| Rechnungen (8) | Rechnung; doppelte Verrechnung; Teilrechnung; Teilzahlung; vollständige Zahlung; Überzahlung; Gutschrift zur richtigen Teilrechnung; CSV-Export |
| Retouren (10) | Vollretoure; Teilretoure; wiederverkaufbar; nicht wiederverkaufbar; ungültige Menge; Gutschrift; Teilrückerstattung; vollständige Rückerstattung; doppelte Rückerstattung; Historie |
| Lagerjournal (7) | Ausleihe; Rückgabe; Verkauf; Inventur; Retoure; Filter; Export |
| Berechtigungen (8) | Admin; Materialverantwortliche; Leitende; Mitglieder; unangemeldet; Vereinsisolation; letzter Admin; Sitzungsinvalidierung |
| Gesamt | 56 geplante Fälle |

## 4. Vorlage für weitere Issue-Abnahmen

### Issue #XX – Titel

- Testdatum:
- Testperson:
- Commit:
- Umgebung:
- Automatisierte Prüfungen:

| ID | Testfall | Voraussetzung / Aufgabe | Erwartung | Tatsächliches Ergebnis | Status |
|---|---|---|---|---|---|
| ST-XX-01 | | | | | Offen |

**Fehler und Korrekturen:**

**Abnahmeentscheidung:** Offen

## 5. Pflegeprozess

1. Anforderungen und Akzeptanzkriterien prüfen.
2. Automatisierte Prüfungen ausführen (npm run check, npx vitest run).
3. Manuelle Testfälle definieren und durchführen.
4. Tatsächliche Ergebnisse und Fehlerkorrekturen dokumentieren.
5. Dieses Protokoll beim Issue-Abschluss aktualisieren und versionieren.
6. Vor Abgabe aus Markdown ein Word-Dokument erstellen und als PDF exportieren.

Historische Ergebnisse nicht ohne Nachweis ergänzen. Bei Regressionen frühere Ergebnisse erhalten und neue Durchläufe separat erfassen. Die eigene funktionale Abnahme ersetzt keine unabhängige Usability-Evaluation.


### Technischer Abschluss #68 – 26.11.2026
25/25 manuelle Tests bestanden. 31 bestehende mockbasierte Integrationstests geprüft; drei zusätzliche echte MongoDB-Parallelitätstests (Preisfestlegung, Restzahlung vor Verrechnung, Vollrechnung) in `preisfestlegung.integration.test.ts`, Commit 9d80fd5. Gezielter Lauf und TypeScript-Check gemäss dokumentierter Ergebnisbestätigung erfolgreich. [CI 45825936609](https://github.com/JenSusann/ClubMatiq/actions/runs/45825936609) erfolgreich; kombinierte Coverage 98,19 % Statements, 95,04 % Branches, 96,20 % Functions, 98,90 % Lines. Quality Gate bestanden. Nicht sämtliche möglichen parallelen Teilrechnungskombinationen mit echter MongoDB geprüft.

### Issue #70 – Gutschriften und Rückerstattungen

26.11.2026: 25/25 manuelle Tests gemäss Einzelbestätigung bestanden.

| ID | Testfall | Ergebnis |
|---|---|---|
| ST-70-01 | Gutschrift offen | Bestanden |
| ST-70-02 | Als erledigt markieren | Bestanden |
| ST-70-03 | Keine offene Forderung oder Rückerstattung | Bestanden |
| ST-70-04 | Doppelabschluss verhindert | Bestanden |
| ST-70-05 | Anspruch CHF 48 | Bestanden |
| ST-70-06 | Erledigung bei Auszahlung blockiert | Bestanden |
| ST-70-07 | Pflichtangaben | Bestanden |
| ST-70-08 | Teilrückerstattung CHF 20 TWINT | Bestanden |
| ST-70-09 | Rest CHF 28 | Bestanden |
| ST-70-10 | Überzahlung CHF 29 blockiert | Bestanden |
| ST-70-11 | Rest CHF 28 Bank | Bestanden |
| ST-70-12 | Rückerstattet, Rest null | Bestanden |
| ST-70-13 | Doppelrückerstattung blockiert | Bestanden |
| ST-70-14 | Historie und Bearbeiter | Bestanden |
| ST-70-15 | Teilbezahlte Rechnung: Anspruch CHF 20 | Bestanden |
| ST-70-16 | Barerstattung CHF 20 | Bestanden |
| ST-70-17 | Originalrechnung und Zahlungen unverändert | Bestanden |
| ST-70-18 | Gutschriften- und Rechnungs-PDF | Bestanden |
| ST-70-19 | Gutschriftenexport und Rechnungsabgleich-CSV | Bestanden |
| ST-70-20 | Teilrechnungszuordnung | Bestanden |
| ST-70-21 | Retoure und Rückerstattung | Bestanden |
| ST-70-22 | Altdaten | Bestanden |
| ST-70-23 | Berechtigungen | Bestanden |
| ST-70-24 | Persistenz nach Neuladen | Bestanden |
| ST-70-25 | Mobile Darstellung und Dialoge | Bestanden |

Technische Abschlussprüfung (Export-Coverage, Vereinsisolation, Parallelität) noch offen.

### Nachprüfung #121 / #70 – 26.11.2026

| ID | Prüfung | Ergebnis |
|---|---|---|
| ST-70-19a | Unbezahlt: CSV Rest CHF 0 | Bestanden |
| ST-70-19b | Teilbezahlt: CSV Rest CHF 20 | Bestanden |
| ST-70-19c | Nach Erstattung CHF 20: Rest CHF 0 | Bestanden |
| ST-70-19d | Teilrückerstattung: korrekter Rest | Bestanden |
| ST-70-19e | Mehrere Gutschriften: keine Doppelzählung | Bestanden |

5/5 Nachprüfungen, TypeScript-Check und gezielte Integrationstests gemäss dokumentierter Ergebnisbestätigung erfolgreich. Korrektur e02dd3c, Tests 32f0a81. Vollständiger CI-Nachweis und echte MongoDB-Parallelitätsprüfung für #70 noch offen.


### Technischer Abschluss #70 / #121 – 26.11.2026

CI [45829003597](https://github.com/JenSusann/ClubMatiq/actions/runs/45829003597), Commit ced5c68: erfolgreich. Kombinierte Coverage: Statements 98.18 %, Branches 95.00 % (5190/5463), Functions 96.22 %, Lines 98.88 %. Quality Gate bestanden. 12 Status-Integrationstests inklusive drei echter MongoDB-Tests (parallele vollständige Rückerstattung derselben bzw. zweier Gutschriften und fremder Verein); 20 Export-Integrationstests inklusive 16 neuer Regressionstests. Manuelle Abnahme 30/30 inklusive #121. Rollenprüfung in den neuen MongoDB-Tests gemockt; identische Teilrückerstattungen bei ausreichend verbleibendem Anspruch nicht als idempotent nachgewiesen. Keine automatische Auszahlung.


## Manuelle Abnahme #50 – 26.11.2026

| ID | Prüfung | Ergebnis |
|---|---|---|
| ST-50-01 | Aktive Artikel | Bestanden |
| ST-50-02 | Archivierung | Bestanden |
| ST-50-03 | Reaktivierung | Bestanden |
| ST-50-04 | Gesamtbestand | Bestanden |
| ST-50-05 | Inaktive Varianten | Bestanden |
| ST-50-06 | Mindestbestand | Bestanden |
| ST-50-07 | Ausleihen | Bestanden |
| ST-50-08 | Schadensmeldungen | Bestanden |
| ST-50-09 | Kleiderbestellungen | Bestanden |
| ST-50-10 | Vollständige Stornierung | Bestanden |
| ST-50-11 | Teilstornierung | Bestanden |
| ST-50-12 | Filterlinks | Bestanden |
| ST-50-13 | Aktualisierung | Bestanden |
| ST-50-14 | Rollen | Bestanden |
| ST-50-15 | Vereinstrennung | Bestanden |
| ST-50-16 | Mobile Ansicht | Bestanden |
| ST-50-17 | Leerzustand | Bestanden |

17/17 gemäss dokumentierter Ergebnisbestätigung bestanden. Kumuliert 399/399. Commits a4b9d81, 61159fa, c404cd0. Automatisierter Abschlussnachweis folgt.


## Technischer Abschluss – 26.11.2026
17/17 manuelle Tests gemäss dokumentierter Ergebnisbestätigung bestanden. Neun zusätzliche Dashboard-Unit-Tests in tests/unit/artikel/inventar-export-api.test.ts (a762908, Typkorrektur 95804d5). CI [45864599244](https://github.com/JenSusann/ClubMatiq/actions/runs/45864599244) erfolgreich; Combined Coverage 98.18 / 95.00 / 96.22 / 98.88 %. Dashboard-Page-Server liegt ausserhalb des bisherigen Coverage-Include; die Tests laufen dennoch. Bestellmenge enthält bereits den Stornoabzug. Fehlerzustand automatisiert mit Mock geprüft, Aktualisierungszustand im UI vorhanden. Abschluss bereit.


## Manuelle Abnahme #51 – 26.11.2026

| ID | Prüfung | Ergebnis |
|---|---|---|
| ST-51-01 | Artikel mit Anfangsbestand | Bestanden |
| ST-51-02 | Kleidungsartikel mit mehreren Grössen | Bestanden |
| ST-51-03 | Bestand erhöhen | Bestanden |
| ST-51-04 | Bestand reduzieren | Bestanden |
| ST-51-05 | Speichern ohne Bestandsänderung | Bestanden |
| ST-51-06 | Material ausleihen | Bestanden |
| ST-51-07 | Material zurückgeben | Bestanden |
| ST-51-08 | Inventur mit Differenz | Bestanden |
| ST-51-09 | Direktverkauf | Bestanden |
| ST-51-10 | Kundenbestellung ohne Lagerabgang | Bestanden |
| ST-51-11 | Wareneingang | Bestanden |
| ST-51-12 | Bestellung übergeben | Bestanden |
| ST-51-13 | Offene Bestellung stornieren | Bestanden |
| ST-51-14 | Retoure | Bestanden |
| ST-51-15 | Journalfilter | Bestanden |
| ST-51-16 | Benutzer, Datum und Grösse | Bestanden |
| ST-51-17 | Chronologische Reihenfolge | Bestanden |

17/17 gemäss schriftlicher Sammelbestätigung. CI [45869328662](https://github.com/JenSusann/ClubMatiq/actions/runs/45869328662) erfolgreich. Zuletzt gemeldete kombinierte Coverage: 98.48 / 95.53 / 96.39 / 99.09 %. Vollständiger Rollback- und Indexnachweis noch offen.

### Nachprüfung #51 – 26.11.2026

| ID | Prüfung | Ergebnis |
|---|---|---|
| ST-51-18 | Nachträgliche Inventurkorrektur | Bestanden |
| ST-51-19 | Abgeschlossene Inventur stornieren | Bestanden |
| ST-51-20 | Offene Inventur ohne Journalbewegung stornieren | Bestanden |
| ST-51-21 | Grössenvarianten ohne doppelte Rückbuchungsprotokollierung | Bestanden |

21/21 gemäss Sammelbestätigung. CI [45904070874](https://github.com/JenSusann/ClubMatiq/actions/runs/45904070874) erfolgreich. Echter MongoDB-Rollback-Test d67b3e6 erfolgreich (CI 45898570106). Die regulären Schreibpfade wurden geprüft und die produktiven Journalindizes erfolgreich verifiziert.

### Ergänzender technischer Nachweis #51

Historische Artikel-, Grössen- und Benutzernamen werden bei neuen Journalbewegungen gespeichert. Anzeige und Excel-Export wurden angepasst; bestehende Einträge nutzen weiterhin die bisherige Namensauflösung. MongoDB-Integrationstest für Umbenennung und Löschung ergänzt. CI nach Fixture-Korrekturen (letzter Commit b45cf75) gemäss dokumentierter Rückmeldung erfolgreich. Inventurkorrektur und Inventurstornierung verwenden den Journalhelper innerhalb derselben Transaktion. Die produktiven Journalindizes wurden gemäss Konsolenausgabe erfolgreich verifiziert.

### Schlussprüfung der Bestandsänderungen #51

Quellcodeabgleich der regulären Bestandsänderungen inklusive Retouren und Bestellungsübergabe durchgeführt. Artikellöschung als zusätzlicher Schreibpfad transaktional angebunden (b788ea2). Vier Unit-Regressionstests (184eacb) und ein echter MongoDB-Integrationstest (2c71b44) ergänzt; CI gemäss dokumentierter Rückmeldung erfolgreich. Indexskript scripts/lagerjournal-indizes.mjs (21991f5) vorhanden; produktive Ausführung und Verifikation erfolgreich: journal_verein_zeit: OK (journal_verein_zeit); journal_verein_artikel_zeit: OK (journal_verein_artikel_zeit). Keine zusätzliche manuelle Browser-Abnahme behauptet.

## Manuelle Abnahme #65

| ID | Prüfung | Ergebnis |
|---|---|---|
| ST-65-01 | Bestand 0 | Bestanden |
| ST-65-02 | Wareneingang 1 Stück | Bestanden |
| ST-65-03 | Letztes Stück übergeben | Bestanden |
| ST-65-04 | Bestand 0 nach Übergabe | Bestanden |
| ST-65-05 | Übergabehistorie | Bestanden |
| ST-65-06 | Lagerjournal +1/-1 | Bestanden |
| ST-65-07 | Fremdreservierung geschützt | Bestanden |
| ST-65-08 | Teilübergabe | Bestanden |
| ST-65-09 | Grössenvariante | Bestanden |
| ST-65-10 | Erneute Übergabe gesperrt | Bestanden |

10/10 gemäss Sammelbestätigung. CI [45905839420](https://github.com/JenSusann/ClubMatiq/actions/runs/45905839420) erfolgreich; drei echte MongoDB-Regressionstests (85e4e4d). Wareneingang bis Übergabe manuell geprüft, automatisiert mit vorbereitetem Bestand. Separater Rollback- und Vereinsisolationsnachweis für diesen Ablauf nicht ergänzt.

### Technischer Abschluss #65

CI [45906588822](https://github.com/JenSusann/ClubMatiq/actions/runs/45906588822) erfolgreich. Vollständige Wareneingang-Übergabe-Kette, Vereinsisolation und echter MongoDB-Rollback bei simuliertem Journalfehler nachgewiesen (c785a50). Unit-Grenzfälle Bestand 0 und 1 ergänzt (43a7dff); Teilübergabe und Fremdreservierungen bereits in bestehender Suite. 10/10 manuelle Tests, kumuliert 430/430. Abschluss bereit.


### Issue #63 – Vereinsbezogene E-Mail-Einstellungen

Manuelle Abnahme am 27.11.2026 gemäss dokumentierter Rückmeldung.

| Test-ID | Testfall | Ergebnis |
|---|---|---|
| ST-63-01 | Admin-Zugriff | Bestanden |
| ST-63-02 | Zugriffsschutz | Bestanden |
| ST-63-03 | Konfiguration laden | Bestanden |
| ST-63-04 | Konfiguration speichern | Bestanden |
| ST-63-05 | Microsoft-365-Testversand | Bestanden |
| ST-63-06 | Einladung | Bestanden |
| ST-63-07 | Erneuter Versand | Bestanden |
| ST-63-08 | Einladungslink | Bestanden |
| ST-63-09 | SMTP-Validierung | Bestanden |
| ST-63-10 | Persistenz | Bestanden |

**Ergebnis:** 10/10 bestanden. CI nach Sicherheitskorrektur und Regressionstest (14e48dd) gemäss Rückmeldung erfolgreich. Microsoft-365-Testversand, Einladung und erneuter Versand manuell bestätigt. SMTP-Validierung bestanden; realer SMTP-Versand und produktiver Testversand auf Netlify gemäss abschliessender schriftlicher Rückmeldung erfolgreich. Keine unabhängigen Versandlogs vorgelegt. Entra-/Exchange-Konfiguration und Postfachbeschränkung wurden bereits früher gemäss dokumentierter Ergebnisbestätigung erfolgreich geprüft. Keine unabhängige Wiederholung dieser externen Prüfungen.


## Issue #130 – Kombinierbare Erstbezugsrabatte (27.11.2026)

Manuelle Einzelbestätigung auf dem Hotfix-Branch, Zielversion 0.9.2.

| Test-ID | Testfall | Status |
|---|---|---|
| ST-130-01 | Mehrere kombinierbare Erstbezugsrabatte auswählen | Bestanden |
| ST-130-02 | Nicht kombinierbare Rabattregeln werden gesperrt | Bestanden |
| ST-130-03 | Erstbezug mit normaler Rabattregel kombinieren | Bestanden |
| ST-130-04 | Zwei Gwändli und eine Jacke ergeben CHF 75 | Bestanden |
| ST-130-05 | Verkaufsübersicht zeigt die effektiven Einzelpreise | Bestanden |
| ST-130-06 | Verkauf speichern und erneut öffnen | Bestanden |
| ST-130-07 | Bereits beanspruchte Erstbezüge nicht erneut anbieten | Bestanden |
| ST-130-08 | Zweites Gwändli stornieren – CHF 5 | Bestanden |
| ST-130-09 | Erstes Gwändli stornieren – CHF 50 und Anspruch freigeben | Bestanden |
| ST-130-10 | Rechnungs-PDF mit korrekten Rabatten und Total | Bestanden |
| ST-130-11 | Gutschriften-PDF mit korrektem Nettobetrag | Bestanden |
| ST-130-12 | Gemischte Rabattregeln bei TWINT-Verkauf | Bestanden |
| ST-130-13 | Gemischter Warenkorb mit Direktverkauf und Bestellung | Bestanden |

Ergebnis: 13/13 bestanden. Vollständiger lokaler Svelte-Check sowie Unit- und Integrationstests laut Rückmeldung fehlerfrei; genaue Gesamtzahlen nicht übermittelt. Stornierungen bezahlter Verkäufe ohne Beleg, gemischte Rabatte bei Teilrechnungen und zusätzliche manuelle Rabatte bei Rabattstornierungen bleiben gesperrt. Die manuelle TWINT-Abnahme bestätigt den Verkauf, nicht die Aufhebung dieser Sperren. #127 und #128 wurden zuvor zusammenfassend positiv bestätigt, ohne Einzeltestnachweise.


## Abschlussabnahme Issue #125 – 27.11.2026

ClubDesk-Gruppenimport korrigiert in PR #124, produktiv seit v0.9.1. ST-125-01 bis ST-125-08: Versionsanzeige, erneuter Import, keine Duplikate, Gruppenauswahl, Zuordnung, automatische Mitgliederzuordnung, Mehrfachmitgliedschaften und Funktionen bestanden. ST-125-09 Erstbezugsrabatt und ST-125-10 Riegenrabatte schriftlich bestätigt. Gesamt: 10/10 bestanden. Hotfix in beide Entwicklungsbranches übernommen (PR #132 und #133).


## Separate Demo-Abnahme – 27.11.2026

Umgebung: https://clubmatiq-demo.netlify.app, Datenbank `clubmatiq_demo`. Lokale Sichtprüfung: 10/10 gemäss dokumentierter Ergebnisbestätigung. Online-Abnahme separat von Issue-Abnahmequote.

| Test-ID | Prüfung | Ergebnis |
|---|---|---|
| DEMO-01 | Startseite und Demo-Banner | Bestanden |
| DEMO-02 | Administrator-Anmeldung | Bestanden |
| DEMO-03 | Materialverantwortliche-Anmeldung | Bestanden |
| DEMO-04 | Leiter-Anmeldung | Bestanden |
| DEMO-05 | Mitglied-Anmeldung | Bestanden |
| DEMO-06 | Rollenberechtigungen | Bestanden |
| DEMO-07 | Inventar und Demo-Daten | Bestanden |
| DEMO-08 | Artikel erstellen und bearbeiten | Bestanden |
| DEMO-09 | Ausleihe und Rückgabe | Bestanden |
| DEMO-10 | Rechnungs-PDF | Bestanden |
| DEMO-11 | Excel-Export | Bestanden |
| DEMO-12 | QR-Code verweist auf Demo | Bestanden |
| DEMO-13 | E-Mail-Einstellungen nicht zugänglich | Bestanden |
| DEMO-14 | Foto-Upload verweigert | Bestanden |
| DEMO-15 | Demo-Änderungen erscheinen nicht in Production | Bestanden |

15/15 gemäss dokumentierter Ergebnisbestätigung und QR-Testauswahl; Foto-Upload zunächst offen, anschliessend Fehlermeldung bestätigt. HTTP-Status nicht separat belegt. Keine vollständige Sicherheitsprüfung; genaue Deployment-Commit-ID noch zu ergänzen. Nachträgliche UI-Anpassung des Foto-Uploads separat nachprüfen.


### Finale Demo-Nachprüfung – 27.11.2026

Veröffentlichter Stand: d2c2d1e, Netlify, 16:45 Uhr. Automatische Builds gestoppt.

| Test-ID | Prüfung | Ergebnis |
|---|---|---|
| DEMO-NP-01 | Demo-Banner sichtbar | Bestanden |
| DEMO-NP-02 | Foto-Auswahl durch Demo-Hinweis ersetzt | Bestanden |
| DEMO-NP-03 | Schadensmeldung ohne Foto erfolgreich | Bestanden |
| DEMO-NP-04 | E-Mail-Einstellungen gesperrt | Bestanden |
| DEMO-NP-05 | Demo-Datenbankbenutzer ohne Production-Zugriff | Bestanden |
| DEMO-NP-06 | Keine produktiven Zugangsdaten in Demo-Umgebungsvariablen | Bestanden |
| DEMO-NP-07 | Keine Verbindung zu produktiven externen Diensten | Bestanden |

7/7 gemäss schriftlicher Einzelbestätigung. Zusammen mit lokaler Prüfung (10/10) und Online-Abnahme (15/15): 32/32 Prüfergebnisse, teilweise überlappende Prüfgegenstände. Kein unabhängiger Penetrationstest. Finaler Reset und erwarteter Datenbestand am 27.11.2026 schriftlich bestätigt; siehe [Demo-Betrieb](../betrieb/Demo-Betrieb.md).

## Historischer Übernahmehinweis – Coverage-Paket 7

Zusätzliche Integrationstests für Sammelbestellungen, Gesamt-PDF und Excel-Export wurden auf den Quellcode vom 20.11.2026 abgestimmt. Bei Erstellung des Übernahmepakets war keine lokale Vitest-Ausführung möglich; dies ist kein aktueller Testnachweis. Der damalige Übernahmehinweis verwies auf `tests/integration/coverage-p7/` und `npm run test:integration`. Die Export-API erzeugt XLSX (ExcelJS), nicht CSV.

## Issue #76 – Vereinsbezogene Einstellungen und Vereinslogo (28.11.2026)

Manuelle Abnahme auf `feature/76-vereinseinstellungen`, Zielversion 2.0.0, gemäss schriftlicher Einzelbestätigung.

| Test-ID | Prüfung | Ergebnis |
|---|---|---|
| ST-76-01 | Administration | Bestanden |
| ST-76-02 | Navigation | Bestanden |
| ST-76-03 | Vereinsdaten | Bestanden |
| ST-76-04 | Validierung | Bestanden |
| ST-76-05 | Kontaktdaten | Bestanden |
| ST-76-06 | Logo-Upload | Bestanden |
| ST-76-07 | Logo-Validierung | Bestanden |
| ST-76-08 | Logo ersetzen | Bestanden |
| ST-76-09 | Logo entfernen | Bestanden |
| ST-76-10 | Kopfzeile | Bestanden |
| ST-76-11 | Rechnungs-PDF | Bestanden |
| ST-76-12 | Quittungs-PDF | Bestanden |
| ST-76-13 | Gutschriften-PDF | Bestanden |
| ST-76-14 | Sammelbestellungen | Bestanden |
| ST-76-15 | Inventurbericht | Bestanden |
| ST-76-16 | Historische Belege | Bestanden |
| ST-76-17 | Referenzintegrität | Bestanden |
| ST-76-18 | Abwärtskompatibilität | Bestanden |
| ST-76-19 | E-Mail-Einstellungen | Bestanden |
| ST-76-20 | Zugriffsschutz | Bestanden |
| ST-76-21 | Hilfedokumentation | Bestanden |
| ST-76-22 | Demo-Version | Bestanden |

**Ergebnis:** 22/22 manuelle Tests bestanden. Zusätzlich 73 neue Unit-Tests und 6 MongoDB-Integrationstests gemäss lokaler Rückmeldung erfolgreich (101/101 neue Testnachweise insgesamt). Vollständiger lokaler Testlauf mit kombinierter Coverage:

| Kennzahl | Total | Abgedeckt | Coverage |
|---|---:|---:|---:|
| Statements | 5952 | 5837 | 98.06 % |
| Branches | 5893 | 5592 | 94.89 % |
| Functions | 723 | 690 | 95.43 % |
| Lines | 5153 | 5097 | 98.91 % |

Der reale Logo-Upload scheiterte zunächst lokal mit `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`. Nach Aktivierung des Windows-Systemzertifikatsspeichers für Node.js (`NODE_USE_SYSTEM_CA=1`) war der Upload gemäss dokumentierter Ergebnisbestätigung erfolgreich. Die TLS-Prüfung blieb aktiviert; keine Codeänderung erforderlich.

**Abgrenzung zum ursprünglichen Abnahmestand:** Historische Rechnungen und Gutschriften wurden manuell bestätigt. Anschliessend wurde die historische Darstellung abgeschlossener Inventuren ergänzt.

### Technische Schlussprüfung und Coverage-Referenz

Beim Inventurabschluss werden Ausstellerdaten in Inventur und Abschlussprotokoll gespeichert. Abgeschlossene Inventuren verwenden diese historischen Daten; offene Inventuren und Sammelbestellungen verwenden das aktuelle Profil. Bei älteren abgeschlossenen Inventuren ohne Snapshot gilt der gesicherte Stand vor der ersten Profiländerung, soweit vorhanden, sonst das aktuelle Profil. Eine exakte Rekonstruktion nicht gespeicherter historischer Daten ist nicht möglich. Automatisierte PDF-Regressionstests wurden ergänzt; eine erneute manuelle Abnahme der nachträglichen Inventuränderung ist nicht separat dokumentiert.

Letzter übermittelter kombinierter Coverage-Bericht vom 28.11.2026:

| Kennzahl | Total | Abgedeckt | Coverage |
|---|---:|---:|---:|
| Statements | 5954 | 5877 | 98.70 % |
| Branches | 5906 | 5720 | 96.85 % |
| Functions | 723 | 699 | 96.68 % |
| Lines | 5155 | 5124 | 99.39 % |

Alle vier Kennzahlen überschreiten das unveränderte Quality Gate von 95 %. Weitere reine Coverage-Optimierungen werden vorerst zurückgestellt. CI-Nachweis und Merge in `develop/v2.0.0` stehen noch aus. Keine produktive Freigabe behauptet.

## Issue #146 – Inventurabschluss (30.11.2026)

Automatisierte Abnahme auf dem Hotfix-Branch: 30 gezielte Unit-Tests, 49 unterschiedliche gezielte Integrationstests bestanden. Lasttests mit 100, 500 und 1000 Positionen sowie 1000 Grössenpositionen inklusive reaktivierter Nullbestände bestanden. Doppelabschluss und Rollback bei Protokollfehler geprüft. API-Laufzeit bei 1000 normalen Positionen 10,416 s (Ziel unter 10 s knapp verfehlt). Nach Korrektur älterer Test-Mocks und TypeScript-Fehler vollständiger lokaler Svelte-Check, Unit-/Integrationstests und Build gemäss dokumentierter Ergebnisbestätigung erfolgreich; finale Gesamtzahlen nicht übermittelt. PR-, Main- und Tag-CI erfolgreich; Main-CI nach Wiederholung des fehlgeschlagenen MongoDB-Containerstarts. Produktive Abnahme am 30.11.2026: ST-146-01 Inventurabschluss mit 172 Positionen bestanden; Status abgeschlossen im Screenshot ersichtlich. Bestandskorrekturen, Lagerjournal und PDF-Export zusammenfassend schriftlich bestätigt. Doppelabschluss automatisiert geprüft, produktiv nicht separat bestätigt. Backup nach Hotfix zusammenfassend bestätigt, ohne separaten Archiv- oder Integritätsnachweis. Produktive Laufzeit nicht gemessen.

Technischer Nachweis des PROD-Backups vor Hotfix: [Backup-Nachweis im Pilotprotokoll](Pilotbetrieb.md#backup-nachweis--inventur-hotfix-146). Der früher separat verlinkte bereinigte Konsolenverlauf ist im aktuellen Repository nicht vorhanden.

## Issue #145 – Reproduzierbare DEV-Testdaten (30.11.2026)

Feature-Branch `feature/145-dev-seed`. 18 automatisierte Sicherheitstestfälle nach Korrektur der Parametrisierung gemäss dokumentierter lokaler Ergebnisbestätigung erfolgreich (Commit `05e9f88`). Keine separate Konsolenausgabe übermittelt. Transaktionale Konsistenzprüfung und MongoDB-Integrationstests implementiert; tatsächliche Erstbefüllung, Idempotenz, Rollback, Reset und manuelle UI-Abnahme noch offen. Die separate authentifizierte CI-Instanz ist noch nicht eingerichtet. Keine Erhöhung der bisherigen manuellen Abnahmequote. Details und ST-145-01 bis ST-145-12: [DEV-Testdaten](DEV-Seed.md).

### Lokaler Coverage- und Dry-Run-Nachweis (30.11.2026)

Version 0.9.3, Feature-Branch #145. Übermittelte kombinierte Coverage:

| Kennzahl | Total | Abgedeckt | Coverage |
|---|---:|---:|---:|
| Statements | 6003 | 5923 | 98.66 % |
| Branches | 5941 | 5751 | 96.80 % |
| Functions | 733 | 709 | 96.72 % |
| Lines | 5193 | 5162 | 99.40 % |

Quality Gate bestanden. Dry-Run meldet Zieldatenbank clubmatiq_dev und keine Änderungen. Vorschau: zwei Vereine, acht Benutzer, 80 Artikel, 200 Varianten, 80 Mitglieder, acht Ausleihen, 22 Verkäufe, 18 Rechnungen, acht Gutschriften, acht Sammelbestellungen, acht Inventuren und 274 Lagerbewegungen. Dies sind Sollwerte, keine gemessenen Datenbankbestände. Separater authentifizierter Integrationstestlauf und unabhängiger Nachweis unveränderter Datenbankinhalte weiterhin offen. Svelte-Check und Build-Ausgabe nicht separat übermittelt.

### DEV-Reset (30.11.2026)

Verschlüsseltes DEV-Backup erstellt: `clubmatiq_dev_2026-11-30T11-37-14-102Z.archive.gz.enc`. Integrität und Wiederherstellung nicht separat geprüft. Reset-Vorschau für 28 Collections erfolgreich, keine unbekannten Collections gemeldet. Erster Apply-Versuch wegen fehlender oder ungültiger individueller DEV-Passwörter vor der Löschphase abgebrochen. Nach Korrektur der lokalen Konfiguration meldet das Script erfolgreiche Konsistenzprüfungen für beide Vereine und atomaren Abschluss des DEV-Resets. Keine Zugangsdaten dokumentiert. Unabhängige Bestandszählung, Wiederholung ohne Änderungen, UI-Abnahme und automatisierter Fehlerfall-Rollback bleiben offen. Die Konsistenzprüfung meldete einen Verein zweimal; Ursache noch nicht verifiziert.

### Manuelle DEV-Abnahme – Testblock 1 (30.11.2026)

Idempotenz und Dokumentanzahlen gemäss schriftlicher Sammelbestätigung erfolgreich; kein unabhängiger Dokumentvergleich übermittelt.

| Test-ID | Prüfung | Ergebnis |
|---|---|---|
| ST-145-12a | Anmeldung Administrator Musterhausen | Bestanden |
| ST-145-12b | Benutzerverwaltung | Bestanden |
| ST-145-12c | Inventar | Bestanden |
| ST-145-12d | Mitgliederverwaltung | Bestanden |
| ST-145-12e | Stammdaten | Bestanden |
| ST-145-12f | Vereinsprofil Musterhausen | Bestanden |
| ST-145-12g | Anmeldung Administrator Beispieldorf | Bestanden |
| ST-145-12h | Vereinsprofil Beispieldorf | Bestanden |

8/8 Einzelbestätigungen. Weitere Geschäftsvorfälle und automatisierte Fehlerfalltests offen. UI-Prüfung ersetzt keine serverseitigen Mandantentrennungstests.

### Manuelle DEV-Abnahme – Testblock 2 (30.11.2026)

| Test-ID | Prüfung | Ergebnis |
|---|---|---|
| ST-145-12i | Ausleihen | Bestanden |
| ST-145-12j | Teilrückgabe | Bestanden |
| ST-145-12k | Überfällige Ausleihe | Bestanden |
| ST-145-12l | Offene Inventur | Bestanden |
| ST-145-12m | Abgeschlossene Inventur ohne Differenz | Bestanden |
| ST-145-12n | Abgeschlossene Inventur mit Differenz | Bestanden |
| ST-145-12o | Stornierte Inventur | Bestanden |
| ST-145-12p | Inventur-PDF | Bestanden |
| ST-145-12q | Lagerbewegungsjournal | Bestanden |
| ST-145-12r | Inventarbewertung | Bestanden |
| ST-145-12s | Schadensmeldungen | Bestanden |

11/11 gemäss ausdrücklicher Sammelbestätigung. Zusammen mit Testblock 1: 19/19. Automatisierte Fehlerfalltests weiterhin offen.

### Manuelle DEV-Abnahme – Testblock 3 (30.11.2026)

| Test-ID | Prüfung | Ergebnis |
|---|---|---|
| ST-145-12t | Vereinskleiderübersicht | Bestanden |
| ST-145-12u | Verkaufshistorie | Bestanden |
| ST-145-12v | Erstbezugsrabatt | Bestanden |
| ST-145-12w | Riegenrabatt | Bestanden |
| ST-145-12x | Regulärer Verkauf | Bestanden |
| ST-145-12y | TWINT-Verkauf | Bestanden |
| ST-145-12z | Gemischter Verkauf | Bestanden |
| ST-145-12aa | Bestellung ohne Lagerbestand | Bestanden |
| ST-145-12ab | Offener Verkaufspreis | Bestanden |
| ST-145-12ac | Vollständige Stornierung | Bestanden |
| ST-145-12ad | Teilstornierung | Bestanden |
| ST-145-12ae | Erstbezugsansprüche | Bestanden |

12/12 Einzelbestätigungen. Kumuliert Testblöcke 1–3: 31/31. Finanz-, Sammelbestellungs- und Rollenabnahme sowie automatisierte Fehlerfalltests noch offen.

### Manuelle DEV-Abnahme – Testblock 4 (30.11.2026)

| Test-ID | Prüfung | Ergebnis |
|---|---|---|
| ST-145-12af | Rechnungsübersicht | Bestanden |
| ST-145-12ag | Rechnungsnummern | Bestanden |
| ST-145-12ah | Bezahlte Rechnung | Bestanden |
| ST-145-12ai | Teilweise bezahlte Rechnung | Bestanden |
| ST-145-12aj | Offene Rechnung | Bestanden |
| ST-145-12ak | Gutschriftenübersicht | Bestanden |
| ST-145-12al | Vollständige Retoure | Bestanden |
| ST-145-12am | Teilretoure | Bestanden |
| ST-145-12an | Vollständige Bestellstornierung | Bestanden |
| ST-145-12ao | Teilstornierung einer Bestellung | Bestanden |
| ST-145-12ap | Rechnungs-PDF | Bestanden |
| ST-145-12aq | Gutschriften-PDF | Bestanden |

12/12 Einzelbestätigungen. Kumuliert Testblöcke 1–4: 43/43. Sammelbestellungs- und Rollenabnahme sowie automatisierte Fehlerfalltests noch offen.

### Manuelle DEV-Abnahme – Testblock 5 (30.11.2026)

| Test-ID | Prüfung | Ergebnis |
|---|---|---|
| ST-145-12ar | Sammelbestellungsübersicht | Bestanden |
| ST-145-12as | Entwurf für Lagerreserve | Bestanden |
| ST-145-12at | Offene Lieferantenbestellung | Bestanden |
| ST-145-12au | Teilweise gelieferte Bestellung | Bestanden |
| ST-145-12av | Vollständig gelieferte Bestellung | Bestanden |
| ST-145-12aw | Teilweise Reservierung | Bestanden |
| ST-145-12ax | Vollständige Reservierung | Bestanden |
| ST-145-12ay | Anprobierreserve | Bestanden |
| ST-145-12az | Wareneingang im Lagerjournal | Bestanden |
| ST-145-12ba | Sammelbestellungs-PDF | Bestanden |

10/10 Einzelbestätigungen. Kumuliert Testblöcke 1–5: 53/53. Rollenabnahme und automatisierte Fehlerfalltests noch offen.

### Manuelle DEV-Abnahme – Testblock 6 (30.11.2026)

| Test-ID | Prüfung | Ergebnis |
|---|---|---|
| ST-145-12bb | Materialverantwortliche Musterhausen | Bestanden |
| ST-145-12bc | Leiter/in Musterhausen | Bestanden |
| ST-145-12bd | Mitglied Musterhausen | Bestanden |
| ST-145-12be | Materialverantwortliche Beispieldorf | Bestanden |
| ST-145-12bf | Leiter/in Beispieldorf | Bestanden |
| ST-145-12bg | Mitglied Beispieldorf | Bestanden |
| ST-145-12bh | Administration und E-Mail-Einstellungen | Bestanden |
| ST-145-12bi | Abmeldung und Benutzerwechsel | Bestanden |
| ST-145-12bj | ClubDesk-Integration | Bestanden |

9/9 gemäss ausgewählten Testergebnissen und anschliessender Fortsetzungsbestätigung. Insgesamt 62/62 manuelle UI-Prüfungen bestanden. Automatisierte authentifizierte Fehlerfalltests und CI-Einrichtung weiterhin offen; keine vollständige technische Freigabe.

### Technische Abschlussprüfung – Issue #145 (30.11.2026)

- Lokale kombinierte Coverage: Statements 98,66 %, Branches 96,80 %, Functions 96,72 %, Lines 99,40 %; Netlify-Build erfolgreich.
- PR #154, Commit `4def8005ffb4b154dc01389caf08df588fe170ba`: Code Quality & Tests, Integration Tests & Coverage, DEV Seed Security Tests und Combined Coverage via GitHub-Checks erfolgreich verifiziert; Release-Job erwartungsgemäss übersprungen.
- Authentifizierter DEV-Seed-Job auf isoliertem Runner; Rollback-Test verlangt explizit `Document failed validation` und unveränderten Datenbestand. Einzelne Testlogs nicht separat eingesehen.
- Vorherige CI-Fehler: gestoppter MongoDB-Container (Wiederholung erfolgreich) und falsche Vitest-Konfiguration (korrigiert).
- Manuelle UI-Abnahme: 62/62. Keine produktive Freigabe; Merge erst nach erfolgreichen Checks des abschliessenden Dokumentationscommits.

## Issue #149 – Erweiterte Bestellfilter

Manuelle Abnahme am 30.11.2026, lokale DEV-Umgebung gemäss Rückmeldung der Testerin.

| Test-ID | Prüffall | Ergebnis |
|---|---|---|
| ST-149-01 | Standardansicht | Bestanden |
| ST-149-02 | Artikelfilter | Bestanden |
| ST-149-03 | Grössenfilter | Bestanden |
| ST-149-04 | Artikel und Grösse | Bestanden |
| ST-149-05 | Artikelwechsel | Bestanden |
| ST-149-06 | Mitgliederfilter | Bestanden |
| ST-149-07 | Riegenfilter | Bestanden |
| ST-149-08 | Bestellstatus | Bestanden |
| ST-149-09 | Zahlungsstatus | Bestanden |
| ST-149-10 | Verfügbarkeit | Bestanden |
| ST-149-11 | Bestelldatum | Bestanden |
| ST-149-12 | Ungültiger Zeitraum | Bestanden |
| ST-149-13 | Kombinierte Filter | Bestanden |
| ST-149-14 | Freitextsuche | Bestanden |
| ST-149-15 | Kennzahlen | Bestanden |
| ST-149-16 | Leere Ergebnismenge | Bestanden |
| ST-149-17 | Filter zurücksetzen | Bestanden |
| ST-149-18 | Responsive Darstellung | Bestanden |
| ST-149-19 | Bestellaktionen | Bestanden |
| ST-149-20 | Mandantentrennung | Bestanden |

**Ergebnis: 20/20 bestanden.** Svelte-Check und gezielte Unit-/Integrationstests gemäss Rückmeldung fehlerfrei; vollständige Regression, kombinierte Coverage und Build noch ausstehend. Gleichnamige Käufer werden anhand des gespeicherten Namens gemeinsam gefiltert; Performance grosser Ergebnismengen noch nicht gemessen.

### Abschliessende Regression und Coverage (#149)

30.11.2026: Bestehende Unit- und Integrationstests an die aufgehobene 1000er-Begrenzung angepasst (75bdb67, a24cee5). Anschliessender kombinierter Coverage-Bericht gemäss lokalem Konsolennachweis:

| Kennzahl | Abgedeckt | Total | Coverage |
|---|---:|---:|---:|
| Statements | 5748 | 5866 | 97.98 % |
| Branches | 5509 | 5795 | 95.06 % |
| Functions | 690 | 722 | 95.56 % |
| Lines | 5020 | 5075 | 98.91 % |

Quality Gate bestanden (alle vier Kennzahlen mindestens 95 %). Produktionsbuild lokal erfolgreich (Netlify-Adapter, Assets, Konfiguration und Serverless Functions generiert), gemäss Konsolennachweis. PR-CI noch ausstehend.


## Issue #159 – Rabatt bei Vereinskleiderbestellungen (01.12.2026)

Manuelle Abnahme in der lokalen DEV-Umgebung, Ergebnis schriftlich bestätigt.

| Test-ID | Prüffall | Ergebnis |
|---|---|---|
| ST-159-01 | Gemischte Bestellung mit bekannten und offenen Preisen | Bestanden |
| ST-159-02 | Bestellung mit bekannten Preisen | Bestanden |
| ST-159-03 | Bestellung mit ausschliesslich offenen Preisen | Bestanden |
| ST-159-04 | Ungültige Rabattbeträge | Bestanden |
| ST-159-05 | Vollständiger Rabatt | Bestanden |
| ST-159-06 | Rabattregeln und Erstbezugsansprüche | Bestanden |
| ST-159-07 | Nachträgliche Preisfestlegung und Teilrechnungen | Bestanden |
| ST-159-08 | Stornierungen, Retouren und Gutschriften (Nachprüfungen unten) | Bestanden |
| ST-159-09 | Mehrfachstornierung, keine zusätzlichen Buchungen | Bestanden |
| ST-159-10 | Kostenloser Erstbezug: Retoure, Wiedereinlagerung und Anspruchsfreigabe | Bestanden |

### Nachprüfungen ST-159-08

| Test-ID | Prüffall | Ergebnis |
|---|---|---|
| ST-159-08a | Zwei von drei rabattierten T-Shirts stornieren, Gutschrift CHF 38.13 | Bestanden |
| ST-159-08b | Reststück stornieren, Gutschrift CHF 19.07, kumuliert CHF 57.20 | Bestanden |
| ST-159-08c | Übergebenes rabattiertes T-Shirt retournieren, Gutschrift CHF 19.07 | Bestanden |
| ST-159-08d | Offenen Preis festlegen, separat CHF 75 verrechnen und bezahlen; kein offener Verkauf ohne Beleg | Bestanden |
| ST-159-08e | Separat verrechnete Jacke stornieren, Gutschrift CHF 75, ursprünglicher Beleg unverändert | Bestanden |
| ST-159-08f | Vollständig manuell rabattierten Artikel retournieren, ohne Gutschrift | Bestanden |
| ST-159-08g | Historische vollständig manuell rabattierte Einzelbestellung stornieren, ohne Gutschrift oder Bestandsänderung | Bestanden |

**Ergebnis: 10/10 Haupttests bestanden**, einschliesslich aller sieben Nachprüfungen zu ST-159-08. ST-159-09: vier manuelle Kriterien bestätigt; Konkurrenzschutz und Transaktions-Rollback zusätzlich automatisiert geprüft. ST-159-10: acht Kriterien bestätigt, einschliesslich erneuter Nutzbarkeit des freigegebenen Erstbezugsanspruchs.

CI gemäss dokumentierter Ergebnisbestätigung nach den Regressionstests (6dbf25c) und aktualisierten Stornierungshinweisen (f584fdb) grün. Coverage-Grenzen unverändert. Exakte finale Coverage-Werte nicht übermittelt. PR #167 noch nicht gemergt; keine produktive Abnahme behauptet.


## Issue #168 – Lieferantenbestellungen Excel (01.12.2026)

Manuelle Abnahme in der lokalen DEV-Umgebung, Ergebnis schriftlich bestätigt.

| Test-ID | Prüffall | Ergebnis |
|---|---|---|
| ST-168-01 | Lieferantenfilter | Bestanden |
| ST-168-02 | Statusfilter | Bestanden |
| ST-168-03 | Zeitraumfilter | Bestanden |
| ST-168-04 | Kombinierte Filter und Zurücksetzen | Bestanden |
| ST-168-05 | Einzel-Excel | Bestanden |
| ST-168-06 | Auswahl-Excel | Bestanden |
| ST-168-07 | Gefilterter Excel-Export | Bestanden |
| ST-168-08 | Numerische Zellen, CHF und offene Preise | Bestanden |
| ST-168-09 | PDF-Regression | Bestanden |
| ST-168-10 | Unveränderter Bestellstatus und Lagerbestand | Bestanden |
| ST-168-11 | Berechtigungen | Bestanden |

**Ergebnis: 11/11 bestanden.** Visuelle Nachprüfung nach Layout-Anpassung (cf67b97) gemäss dokumentierter Ergebnisbestätigung bestanden. CI nach API-Korrektur gemäss dokumentierter Ergebnisbestätigung grün; erneute CI nach Layout-Anpassung noch ausstehend. PR #171 offen. Keine produktive Abnahme.


## Issue #169 – Vereinskleiderbestellungen Excel (01.12.2026)

Manuelle Abnahme, Ergebnis schriftlich bestätigt.

| Test-ID | Prüffall | Ergebnis |
|---|---|---|
| ST-169-01 | Einzelbestellung exportieren | Bestanden |
| ST-169-02 | Gefilterte Bestellungen | Bestanden |
| ST-169-03 | Keine Treffer | Bestanden |
| ST-169-04 | Regelrabatt und manueller Rabatt | Bestanden |
| ST-169-05 | Kostenloser Erstbezug | Bestanden |
| ST-169-06 | Offener Preis | Bestanden |
| ST-169-07 | Teilrechnungen und Zahlungen | Bestanden |
| ST-169-08 | Teilstornierung | Bestanden |
| ST-169-09 | Retoure und Gutschrift | Bestanden |
| ST-169-10 | Berechtigungen | Bestanden |
| ST-169-11 | Unveränderte Verkaufs- und Lagerdaten | Bestanden |
| ST-169-12 | Responsive Darstellung | Bestanden |
| ST-169-13 | Programmhilfe | Bestanden |
| ST-169-14 | Einzel- und gefilterter Gesamtexport der Verkaufshistorie | Bestanden |

**Ergebnis: 13/13 bisherige Prüffälle bestanden.** Visuelle Nachprüfung der kompakten Bestellaktionen (dbbe1f4) bestätigt. ST-169-14 nach Korrekturen 958014a und 83961ea: alle neun Nachprüfungen bestanden (sechs Tabellenblätter, Mitglied, Verkaufsart, Zahlungsstand, Riege, Zeitraum, kombinierte Filter, Export ohne vorherige Filteranwendung, Einzelexport). Gesamtergebnis 14/14 Haupttests bestanden. CI #1175 (5cbfe6d) erfolgreich, einschliesslich Svelte-Check, Unit-/Integrationstests, Coverage und Build. Abschliessende Dokumentations-CI ausstehend. Keine produktive Abnahme.


## Issue #170 – Bestellbedarfsübersicht (01.12.2026)

Manuelle Abnahme gemäss Sammelbestätigung.

| Test-ID | Prüffall | Ergebnis |
|---|---|---|
| ST-170-01 | Navigation | Bestanden |
| ST-170-02 | Vollständige Lagerdeckung | Bestanden |
| ST-170-03 | Teilweise Lagerdeckung | Bestanden |
| ST-170-04 | Fehlender Lagerbestand | Bestanden |
| ST-170-05 | Getrennte Berechnung je Grösse | Bestanden |
| ST-170-06 | Reservierungen ohne Doppelabzug | Bestanden |
| ST-170-07 | Teilübergaben | Bestanden |
| ST-170-08 | Stornierungen | Bestanden |
| ST-170-09 | Retouren | Bestanden |
| ST-170-10 | Ausstehende Lieferantenbestellungen | Bestanden |
| ST-170-11 | Teillieferungen | Bestanden |
| ST-170-12 | Bestehende Bestellentwürfe | Bestanden |
| ST-170-13 | Filter nach Artikel, Kategorie, Grösse und Lieferant | Bestanden |
| ST-170-14 | Filter nur Nachbestellbedarf | Bestanden |
| ST-170-15 | Bestellentwurf aus ausgewählten Positionen | Bestanden |
| ST-170-16 | Bestellmenge und Lieferant anpassen | Bestanden |
| ST-170-17 | Doppelbestellungen in zwei Browserfenstern verhindern | Bestanden |
| ST-170-18 | Excel-Export und gefilterte Übersicht | Bestanden |
| ST-170-19 | Berechtigungen und Vereinstrennung | Bestanden |
| ST-170-20 | Programmhilfe | Bestanden |

**Ergebnis: 20/20 gemäss dokumentierter Ergebnisbestätigung.** Navigation und Positionsauswahl nach UI-Korrektur de548af erneut erfolgreich geprüft. CI #1187 (b186b01) erfolgreich, alle vier kombinierten Coverage-Kennzahlen mindestens 95 %. Abschliessende CI nach UI- und Dokumentationsänderungen ausstehend. Ein separater automatisierter Parallelitätstest gegen eine echte MongoDB-Instanz ist nicht nachgewiesen. Keine produktive Abnahme.


## Issues #158 und #160 – Einheitliche Darstellung und Tabellensteuerung

| Test-ID | Prüffall | Ergebnis |
|---|---|---|
| ST-158-01 | Schriftgrössen und Lesbarkeit | Schriftliche Ergebnisbestätigung |
| ST-158-02 | Navigation, Aktionsbuttons und Dialoge | Visuelle Rückmeldungen eingearbeitet |
| ST-160-01 | Horizontales und vertikales Scrollen | Schriftliche Ergebnisbestätigung |
| ST-160-02 | Kleinere Fenster und erhöhter Browserzoom | Schriftliche Ergebnisbestätigung |

Lokaler Svelte-Check ohne Fehler gemäss dokumentierter Ergebnisbestätigung; CI #1237 auf d9ef4a8 erfolgreich. Keine unabhängige vollständige Browserprüfung aller Seiten oder automatisierte visuelle Regression nachgewiesen. Finale CI nach Dokumentationscommit ausstehend.


## Issues #161 und #162 – Formularnavigation und Lieferantenbestellungen (02.12.2026)

Manuelle Abnahme gemäss expliziter schriftlicher Ergebnisbestätigung; Nummerierung der erweiterten Abnahmecheckliste, nicht identisch mit den ursprünglichen Issue-Kriterien.

### #161

| Test-ID (Abnahmecheckliste) | Prüffall | Ergebnis |
|---|---|---|
| ST-161-01 | Zahlung erfassen | Bestanden |
| ST-161-02 | Gutschrift / Rückerstattung erfassen | Bestanden |
| ST-161-03 | Benutzer bearbeiten | Bestanden |
| ST-161-04 | Wareneingang erfassen | Bestanden |
| ST-161-05 | Vereinskleiderretoure erfassen | Bestanden |
| ST-161-06 | Neue Inventur erstellen | Bestanden |
| ST-161-07 | Inventurposition korrigieren | Bestanden |
| ST-161-08 | Erneutes Öffnen und Wechseln des Datensatzes | Bestanden |
| ST-161-09 | Mobile Ansicht und Tastaturbedienung | Bestanden |
| ST-161-10 | Kein unbeabsichtigtes Scrollen bei Filtern, Dialogen oder Seitenaufrufen | Bestanden |

### #162

| Test-ID (Abnahmecheckliste) | Prüffall | Ergebnis |
|---|---|---|
| ST-162-01 | Navigation und Kacheln | Bestanden |
| ST-162-02 | Überschriften, Aktionen und Meldungen | Bestanden |
| ST-162-03 | Einzel-PDF und Gesamt-PDF | Bestanden |
| ST-162-04 | Integrierte Hilfedokumentation | Bestanden |
| ST-162-05 | Bestehende Bestellungen und Links funktionieren | Bestanden |

**Ergebnis: 15/15 bestätigt.** CI [#1254](https://github.com/JenSusann/ClubMatiq/actions/runs/46859092416) auf ddc167f erfolgreich. Vier neue Unit-Tests zur Formularnavigation. Separater Nachweis aller Seiten, aller Dokumentationsstellen sowie der einzelnen Abbruch-/Validierungsfälle und der visuellen Prüfung reduzierter Bewegung fehlt; reduzierte Bewegung automatisiert geprüft. Keine produktive Abnahme. PR #182 offen.


## Issues #163 und #148 – Inventurvariantensperre und Löschen unbegonnener Inventuren (02.12.2026)

Manuelle Abnahme gemäss expliziter schriftlicher Ergebnisbestätigung. Nummerierung gemäss Abnahmecheckliste, nicht identisch mit allen ursprünglichen Issue-Kriterien.

### #163 – Artikelgrössen sperren

| Test-ID (Abnahmecheckliste) | Prüffall | Ergebnis |
|---|---|---|
| ST-163-01 | Grösse bei unbegonnener Inventur gesperrt | Bestanden |
| ST-163-02 | Grösse bei begonnener Inventur gesperrt | Bestanden |
| ST-163-03 | Verständlicher Hinweis beim Bearbeiten | Bestanden |
| ST-163-04 | Entfernen nach Inventurabschluss möglich | Bestanden |
| ST-163-05 | Entfernen nach Stornierung möglich | Bestanden |
| ST-163-06 | Nicht betroffene Artikelgrössen weiterhin bearbeitbar | Bestanden |
| ST-163-07 | Sperre bleibt bei mehreren offenen Inventuren bestehen | Bestanden |

### #148 – Inventur löschen

| Test-ID (Abnahmecheckliste) | Prüffall | Ergebnis |
|---|---|---|
| ST-148-01 | Unbegonnene Inventur löschen | Bestanden |
| ST-148-02 | Löschbestätigung abbrechen | Bestanden |
| ST-148-03 | Begonnene Inventur nicht löschbar (auch Zählwert 0) | Bestanden |
| ST-148-04 | Abgeschlossene und stornierte Inventuren nicht löschbar | Bestanden |
| ST-148-05 | Berechtigungen werden berücksichtigt | Bestanden |
| ST-148-06 | Zurückgesetzte Zählung verhindert Löschung | Bestanden |
| ST-148-07 | Lagerbestand und Lagerjournal bleiben unverändert | Bestanden |

**Ergebnis: 14/14 bestätigt.** Lokaler Svelte-Check ohne Fehler und Warnungen sowie 2’812/2’812 Unit-Tests gemäss dokumentierter Ergebnisbestätigung; darunter neun neue Tests zu #148 und vier zu #163. CI [#1263](https://github.com/JenSusann/ClubMatiq/actions/runs/46869432225) auf 6c13f4c erfolgreich. Separater Nachweis tatsächlicher konkurrierender MongoDB-Operationen und transaktionaler Rollbacks gegen eine echte Datenbank sowie vollständiger Abdeckung aller Mutationspfade steht noch aus. Keine produktive Abnahme. PR #187 offen.

**Automatisierter Datenbanknachweis (02.12.2026):** CI [#1265](https://github.com/JenSusann/ClubMatiq/actions/runs/46871283594), Commit 4192de9: 3/3 neue Tests in `inventur-parallelitaet.integration.test.ts` gegen das echte MongoDB Replica Set bestanden; 105/105 Integrationstestdateien erfolgreich. Gleichzeitiges Zählen/Löschen (fünf Durchläufe), Rollback der Kopflöschung bei gezählter Altposition und parallele Inventurerstellung/Variantenentfernung geprüft. Damit ist der zuvor offene gezielte Parallelitäts- und Rollback-Nachweis für diese Szenarien erbracht. Keine exhaustive Prüfung sämtlicher möglicher Ablaufreihenfolgen oder Mutationspfade; keine produktive Abnahme.


## Manuelle Abnahme #165 und #166 – 02.12.2026

Nachweis: neun einzeln bestätigte Prüfungen gemäss dokumentierter Rückmeldung zu PR #191. Separater Nachweis, nicht in der historischen Summe 463/463 enthalten.

| Test-ID | Prüfung | Ergebnis |
|---|---|---|
| ST-165-01 | Rechnung | Bestanden |
| ST-165-02 | TWINT-Zahlung | Bestanden |
| ST-165-03 | Rabattkorrektur | Bestanden |
| ST-165-04 | PDF-Korrekturbeleg | Bestanden |
| ST-166-01 | Zahlungskorrektur | Bestanden |
| ST-166-02 | Historie | Bestanden |
| ST-166-03 | Saldo | Bestanden |
| ST-166-04 | Doppelkorrektur | Bestanden |
| ST-165/166-05 | Lagerbestand und Export | Bestanden |

Referenz: [PR #191](https://github.com/JenSusann/ClubMatiq/pull/191), [CI #1292](https://github.com/JenSusann/ClubMatiq/actions/runs/46909838708). Betriebsabnahme siehe nachfolgenden Release-Nachweis; finale Coverage-Zahlen hier nicht verifiziert.


## Release-Abnahme v1.0.0 – 02.12.2026

Release-Commit `0250cc6`, Tag `v1.0.0`. Manuelle Netlify-Veröffentlichungen und alle folgenden Prüfungen schriftlich bestätigt. Main- und Tag-CI, Backups, Schemaprüfungen und finale Audits ebenfalls gemäss dokumentierter Ergebnisbestätigung erfolgreich. [Security-PR #197](https://github.com/JenSusann/ClubMatiq/pull/197), [PR-CI #1301](https://github.com/JenSusann/ClubMatiq/actions/runs/46918338426) unabhängig bestätigt. Zum Zeitpunkt der manuellen Abnahme waren Release-Artefakte und finale Coverage-Zahlen noch nicht unabhängig verifiziert. Nachträglicher Log-Abgleich: [Qualitätsnachweise V1.0.0](Qualitaetsnachweise.md), CI 46919394202 mit 6'071 bestandenen Tests. Produktivprüfungen primär lesend; keine destruktiven Tests dokumentiert.

| Test-ID | Prüfung | Ergebnis |
|---|---|---|
| REL-DEMO-01 | Versionsanzeige | Bestanden |
| REL-DEMO-02 | Vier Demo-Rollen | Bestanden |
| REL-DEMO-03 | Dashboard und Navigation | Bestanden |
| REL-DEMO-04 | Inventar und Materialsuche | Bestanden |
| REL-DEMO-05 | Ausleihe und Rückgabe | Bestanden |
| REL-DEMO-06 | Inventur | Bestanden |
| REL-DEMO-07 | Vereinskleiderverkauf | Bestanden |
| REL-DEMO-08 | Rabattkorrektur | Bestanden |
| REL-DEMO-09 | Zahlungskorrektur | Bestanden |
| REL-DEMO-10 | PDF-Belege | Bestanden |
| REL-DEMO-11 | Lieferantenbestellungen und Excel-Export | Bestanden |
| REL-DEMO-12 | Berechtigungen und Mandantentrennung | Bestanden |
| REL-DEMO-13 | Keine Verbindung zur Produktion | Bestanden |
| REL-PROD-01 | Deployment und Erreichbarkeit | Bestanden |
| REL-PROD-02 | Versionsanzeige | Bestanden |
| REL-PROD-03 | Administrator-Anmeldung | Bestanden |
| REL-PROD-04 | Dashboard und Navigation | Bestanden |
| REL-PROD-05 | Inventarbestände | Bestanden |
| REL-PROD-06 | Mitglieder und Riegen | Bestanden |
| REL-PROD-07 | Ausleihen und Rückgaben | Bestanden |
| REL-PROD-08 | Verkäufe, Rechnungen und Zahlungen | Bestanden |
| REL-PROD-09 | Korrekturfunktionen verfügbar | Bestanden |
| REL-PROD-10 | Bestehende PDF-Belege | Bestanden |
| REL-PROD-11 | Inventuren und Lagerjournal | Bestanden |
| REL-PROD-12 | Benutzer und Berechtigungen | Bestanden |
| REL-PROD-13 | E-Mail-Einstellungen | Bestanden |
| REL-PROD-14 | Keine Demo-Daten | Bestanden |
| REL-PROD-15 | Keine erkennbaren Anwendungsfehler | Bestanden |

Ergebnis: Demo 13/13, Produktion 15/15. Separate Release-Prüfungen, nicht zur historischen Issue-Abnahmequote addiert.


## V2 – Issue #79 Kassier/in

06.12.2026: ST-79-01 bis ST-79-10 vollständig als bestanden bestätigt (10/10). Einzelprüfungen siehe [DEV-Seed und Kassier-Abnahme](DEV-Seed.md). CI #1338 erfolgreich. DEMO-Abnahme und Veröffentlichung nicht bestätigt.


## V2 – Issue #208 Kleiderbestellformulare

09.12.2026: Automatisierte Prüfungen und Quality Gate erfolgreich ([CI 48413683216](https://github.com/JenSusann/ClubMatiq/actions/runs/48413683216)). Technische Umsetzung und 13 manuelle Prüfungen siehe [ST-208 – Kleiderbestellformulare](#st-208--kleiderbestellformulare). DEV 13/13 gemäss späterer schriftlicher Ergebnisbestätigung; DEMO-Abnahme noch offen; keine Aufnahme in die historische Abnahmequote. PR #214 noch offen.

## V2 – Issue #99 Benutzerdefinierte Rollen

Status: DEV-Abnahme bestanden (15.12.2026, schriftliche Ergebnisbestätigung). Keine produktive Freigabe. DEV/DEMO enthalten unzugewiesene Beispielprofile; bestehende Standardkonten bleiben unverändert.

| ID | Prüfung | Erwartung | Ergebnis |
|---|---|---|---|
| ST-99-01 | Neuer Verein | Eigene Rollen standardmässig deaktiviert | DEV bestanden |
| ST-99-02 | Standardadmin aktiviert Rollenverwaltung | Profile verwaltbar, technische Session-Freigabe separat | DEV bestanden |
| ST-99-03 | Profil erstellen, bearbeiten, duplizieren | Name eindeutig, Revision und Rechte korrekt | DEV bestanden |
| ST-99-04 | Reservierte Namen und Adminrechte | Server verweigert | DEV bestanden |
| ST-99-05 | Profilkonto manuell erstellen | Nur zugewiesene Rechte nach technischer Freigabe | DEV bestanden |
| ST-99-06 | Profil per Einladung zuweisen | Annahme prüft Referenz und Freigabe erneut | DEV bestanden |
| ST-99-07 | Bestehendes Konto umstellen | Alte Sessions ungültig | DEV bestanden |
| ST-99-08 | Inventar Leseteam | Nur erlaubte Ansichten, keine Schreibaktionen oder Preise | DEV bestanden |
| ST-99-09 | Ausleih Leseteam | Übersicht ohne Erfassung und Rückgabe | DEV bestanden |
| ST-99-10 | Ohne Fachrechte | Keine fachlichen Daten oder Aktionen | DEV bestanden |
| ST-99-11 | Rechte während Session entziehen | Nächster Request verweigert | DEV bestanden |
| ST-99-12 | Fremde Rollen-ID und direkte API-Aufrufe | Kein mandantenfremder Zugriff | DEV bestanden |
| ST-99-13 | Zugewiesenes Profil löschen oder Funktion deaktivieren | Konflikt, keine verwaiste Referenz | DEV bestanden |
| ST-99-14 | Rückwechsel Standardrolle | Profilreferenz entfernt, Sessions widerrufen | DEV bestanden |
| ST-99-15 | Selbstzuweisung und letzter Admin | Geschützt | DEV bestanden |
| ST-99-16 | Zwei parallele Änderungen | Veraltete Revision abgewiesen | DEV bestanden |
| ST-99-17 | Alle fünf Standardrollen | Funktionen gemäss aktuellem Berechtigungskonzept; beabsichtigte Einschränkungen berücksichtigen | DEV bestanden |
| ST-99-18 | Audit-Historie | Akteur, Verein, Zeitpunkt, vorher/nachher korrekt | DEV bestanden |
| ST-99-19 | Standardrolle Materialverantwortlich: Navigation, direkte URL und API der Inventarbewertung prüfen | Kein Zugriff auf Inventarbewertung; Admin und Kassier behalten Zugriff | DEV bestanden |
| ST-99-20 | Profil mit ausschliesslich Leserechten für Vereinskleiderbestand bzw. Inventar; Bestands- und Preis-API direkt abrufen; danach mit Kostenlese- bzw. Preisbearbeitungsrecht vergleichen | Einkaufspreise und Druckkosten fehlen ohne entsprechendes Recht in den jeweiligen API-Antworten; Preisbearbeitung behält Druckkosten; Verkaufspreise bleiben bei zulässigem Preiszugriff verfügbar | DEV bestanden |
| ST-99-21 | Verkauf erfassen ohne Zahlungsrecht; sofortige Zahlung versuchen | Zahlung verweigert, keine unberechtigte Zahlungsbuchung | DEV bestanden |
| ST-99-22 | Mail-Leserecht, Testrecht und Verwaltungsrecht getrennt prüfen | Nur freigegebene Aktionen; keine Geheimnisse in Antworten | DEV bestanden |
| ST-99-23 | Mailtest mehrfach auslösen, zweiten Testverein verwenden | HTTP 429 innerhalb einer Minute; zweiter Verein unabhängig | DEV bestanden |
| ST-99-24 | Offene Einladung mit Profilreferenz; Profil löschen | Löschung blockiert, nach Entfernung der Referenz möglich | DEV bestanden |
| ST-99-25 | Unbekannte Profil-ID, Mehrfachreferenz und fehlende technische Freigabe | Keine Profil-Session und kein Rückfall auf Standardrechte | DEV bestanden |
| ST-99-26 | Neue Rolle aus Standardvorlage erstellen; gesperrte Altberechtigung neu hinzufügen | Explizite Einzelrechte; neue gesperrte Altberechtigung abgewiesen | DEV bestanden |
| ST-99-27 | Lieferantenbestellungsentwurf mit getrennten Lese-, Bearbeitungs- und Löschrechten prüfen; direkte PUT-/DELETE-Aufrufe ohne Recht versuchen | Nur erlaubte Aktionen; HTTP 403 ohne Recht; bestellte und gelieferte Vorgänge nicht änderbar | DEV bestanden |
| ST-99-28 | Zwei Profile mit Inventurlesen und jeweils ausschliesslich Erstellungs- bzw. Löschrecht prüfen; offene ungezählte Inventur anzeigen und DELETE ohne Löschrecht versuchen | Löschaktion nur mit Löschrecht verfügbar; DELETE ohne Löschrecht HTTP 403; begonnene Inventuren bleiben geschützt | DEV bestanden |

### Automatisierte Nachweise (12.12.2026)

| CI | Commit | Nachweis |
|---|---|---|
| [#1907](https://github.com/JenSusann/ClubMatiq/actions/runs/48984316312) | 06122873 | Mailtest-Limit und blockierte Versuche |
| [#1908](https://github.com/JenSusann/ClubMatiq/actions/runs/49000177905) | 78fed275 | MongoDB: parallele Mailtests, Vereinsisolation und Ablauf |
| [#1909](https://github.com/JenSusann/ClubMatiq/actions/runs/49000479366) | 44255502 | MongoDB: parallele Rollenrevisionen und offene Einladungen |
| [#1910](https://github.com/JenSusann/ClubMatiq/actions/runs/49000837168) | 3af36469 | Transaktionsrollback, Adminschutz und ungültige Profil-Sessions |
| [#1911](https://github.com/JenSusann/ClubMatiq/actions/runs/49001485494) | 383a6082 | Aktualisiertes Berechtigungskonzept |

| [#1914](https://github.com/JenSusann/ClubMatiq/actions/runs/49003240157) | aa80e871 | Cache-Schutz Rollen-API |
| [#1915](https://github.com/JenSusann/ClubMatiq/actions/runs/49003764934) | f0978b99 | Cache-Schutz Zuweisungen |
| [#1916](https://github.com/JenSusann/ClubMatiq/actions/runs/49004288729) | c59adb26 | Aktivierungs-API und Schutz der technischen Freigabe |
| [#1918](https://github.com/JenSusann/ClubMatiq/actions/runs/49005245909) | 74bd61aa | 14 negative Freigabeskript-Tests |
| [#1919](https://github.com/JenSusann/ClubMatiq/actions/runs/49005773760) | a787410c | Authentifizierte DEV-Freigabe, Isolation und Historie |

Alle aufgeführten Workflows melden Erfolg. Einzelne Job- und Coverage-Werte wurden hier nicht separat ausgewertet. Die automatisierten Nachweise ersetzen weder die manuelle DEV-Abnahme noch den vollständigen Sicherheits-Audit vor V2.0.0.

**Abnahmestand:** DEV 28/28 bestanden gemäss dokumentierter Ergebnisbestätigung vom 15.12.2026; DEMO 0/28 bestätigt. Rücknahme der technischen DEV-Freigabe gemäss dokumentierter Ergebnisbestätigung vom 15.12.2026 erfolgt. Keine produktive Freigabe. Die 28 Prüfungen sind getrennt von historischen Abnahmequoten zu führen.

Vor ST-99-05 bis ST-99-12 technische Freigabe ausschliesslich in isolierter Testumgebung nach Sicherheitsprüfung. Keine echten Mitgliederdaten verwenden. Ergebnisse und Abweichungen dokumentieren.

### Reihenfolge der manuellen Abnahme

1. ST-99-01 bis 04: Standardadmin und Profilverwaltung, vor technischer Freigabe.
2. Technische DEV-Freigabe gemäss DEV-Seed; kein Reset erforderlich.
3. ST-99-05 bis 18: Zuweisung, Einladungen, Rechte, Isolation und Lebenszyklus.
4. ST-99-19 bis 28: Fachrechte, Datenschutz, Altberechtigungen und Negativfälle.
5. Testkonten auf Standardrollen zurückstellen, offene Profileinladungen bereinigen, technische Freigabe widerrufen.

DEV-Vorbereitung und Rücknahme: siehe [DEV-Seed – Eigene Rollen](DEV-Seed.md#eigene-rollen--dev-abnahme-und-bedienung).



## V2 – Konsolidierte Issue-Abnahmen (11.12.2026)

Aus den bisherigen Einzelprotokollen übernommen. Historische Gesamtquoten bleiben unverändert; offene DEMO-Prüfungen und Einschränkungen der Nachweise bleiben bestehen.

### Abnahmetestprotokoll – Issue #72

Version: V2.0.0 · Umgebung: DEV, später DEMO · Status: DEV-Abnahme bestanden

Voraussetzungen: Indexmigration erfolgreich, Seed ausgeführt, Administrator angemeldet. Ausschliesslich Testdaten verwenden.

| ID | Durchführung | Erwartetes Ergebnis | Ergebnis |
|---|---|---|---|
| ST-72-01 | Mitglied mit Vor- und Nachnamen ohne ClubDesk-ID erstellen | Mitglied erscheint als Manuell mit stabiler ID | Bestanden |
| ST-72-02 | Pflichtfelder leer lassen | Keine Speicherung | Bestanden |
| ST-72-03 | Identischen Namen erneut erfassen, Warnung abbrechen | Keine Dublette gespeichert | Bestanden |
| ST-72-04 | Identischen Namen erneut erfassen und bestätigen | Separates Mitglied mit eigener ID | Bestanden |
| ST-72-05 | Adresse und aktive Riege ändern | Änderungen bleiben nach Neuladen erhalten | Bestanden |
| ST-72-06 | Mitglied deaktivieren und reaktivieren | Aktivfilter und Verkaufsauswahl berücksichtigen Status | Bestanden |
| ST-72-07 | ClubDesk-CSV erneut importieren | Manuelle Mitglieder und Erstbezugsdaten bleiben erhalten | Bestanden |
| ST-72-08 | Seed-Mitglieder nach Erstbezugsstatus filtern | Verfügbare, beanspruchte und nicht berechtigte Ansprüche korrekt angezeigt | Bestanden |
| ST-72-09 | Verfügbaren Erstbezug manuell beanspruchen | Status und Datum aktualisiert; kein Verkauf oder Lagerabgang | Bestanden |
| ST-72-10 | Manuell beanspruchten Erstbezug freigeben | Anspruch erneut verfügbar | Bestanden |
| ST-72-11 | Beanspruchten Erstbezug im Verkauf erneut anwenden | Server verweigert doppelten Erstbezug; keine Bestandsänderung | Bestanden |
| ST-72-12 | Freigegebenen Erstbezug im Verkauf anwenden | Berechtigter Erstbezug erfolgreich; Status und Verkaufsreferenz sichtbar | Bestanden |
| ST-72-13 | Erstbezug mit aktivem Verkauf freigeben | Freigabe blockiert; Verkaufsdaten unverändert | Bestanden |
| ST-72-14 | Erstbezugsstatus eines ClubDesk-Mitglieds ohne Verkauf ändern | Änderung und Rücknahme möglich | Bestanden |
| ST-72-15 | Nicht berechtigtes oder inaktives Mitglied prüfen | Kein neuer Erstbezug möglich | Bestanden |
| ST-72-16 | Als Benutzer ohne Mitgliederverwaltungsrecht zugreifen | Zugriff und Mutation verweigert | Bestanden |
| ST-72-17 | Fremde Mitglieder-ID über API ändern | Zugriff verweigert; fremder Datensatz unverändert | Bestanden |
| ST-72-18 | Zwei parallele Beanspruchungen desselben Anspruchs auslösen | Höchstens eine erfolgreich; keine doppelte Beanspruchung | Bestanden |
| ST-72-19 | Änderungshistorie in DEV-Datenbank kontrollieren | Anspruch, Aktion, Datum und Benutzer nachvollziehbar | Bestanden |
| ST-72-20 | Zwei manuelle Mitglieder ohne ClubDesk-ID speichern | Beide erfolgreich; ClubDesk-ID bleibt pro Verein eindeutig | Bestanden |

DEV-Abnahme: 06.12.2026, ST-72-01 bis ST-72-20 bestanden (schriftlich bestätigt). UI-Nachprüfung: programminterne Dialoge, Pflichtfelder und automatisches Scrollen bestanden.

Zusätzliche Nachprüfung ST-72-21: Herkunftsfilter Alle / Manuell / ClubDesk, kombinierbar mit bestehenden Filtern; bestanden (schriftlich bestätigt am 06.12.2026).  DEMO-Abnahme: ausstehend, vor Release V2.0.0.

Bei Fehlern: Test-ID, tatsächliches Ergebnis und Nachprüfung dokumentieren. Keine Freigabe vor bestandener CI und DEV-Abnahme.


### ST-126 – ClubDesk-Gruppenzuordnung

DEV-Abnahme: 06.12.2026, 9/9 bestanden gemäss dokumentierter Ergebnisbestätigung. Keine Bemerkungen. DEMO-Abnahme vor Release V2.0.0.

| Test | Erwartung | Status |
| --- | --- | --- |
| ST-126-01 | Riege wählen; bestehende Zuordnung derselben Gruppe und Funktion zu dieser Riege fehlt in der Auswahl. | Bestanden |
| ST-126-02 | Andere Funktion derselben Gruppe bleibt separat auswählbar. | Bestanden |
| ST-126-03 | Dieselbe Gruppe und Funktion einer anderen aktiven Riege zuordnen. | Bestanden |
| ST-126-04 | Nach Speichern verschwindet die Kombination ohne Neuladen der Seite. | Bestanden |
| ST-126-05 | Nach Entfernen erscheint die Kombination wieder. | Bestanden |
| ST-126-06 | Suche nach Gruppe und Funktion, Gross-/Kleinschreibung und leere Trefferliste prüfen. | Bestanden |
| ST-126-07 | Riegenwechsel und Suchänderung setzen alte Gruppenauswahl zurück. | Bestanden |
| ST-126-08 | Hinweis zur automatischen Mitgliederzuordnung stimmt mit Mitgliederübersicht überein. | Bestanden |
| ST-126-09 | Bestehende Zuordnungen und Riegenverwaltung bleiben unverändert funktionsfähig. | Bestanden |

Keine Datenbankmigration erforderlich. Bestehende API und Eindeutigkeitsregel (Verein, Gruppe, Funktion, Riege) bleiben unverändert.


### ST-206 – Artikelbezogene Massenpreiskorrektur

Version V2.0.0. DEV-Abnahme gemäss manueller Rückmeldung abgeschlossen; DEMO-Abnahme ausstehend. Ausschliesslich Testvereine verwenden. Vor Buchung Rechnungs-PDF, Zahlungsstände und Lagerbestand dokumentieren.

#### Testaufbau

DEV-/DEMO-Seed enthält Hoodie, Grösse M, CHF 55, vier Verkäufe ST-206 Test 1–4 mit sieben Stück (2, 1, 3, 1). Die ersten zwei sind verrechnet, der erste bezahlt. Zielpreis CHF 45. Erwartet: CHF 30 Gutschriften (CHF 20 bezahlt, CHF 10 offen), CHF 40 offene Preiskorrekturen, total CHF 70. Separate Verkäufe für Rabatt, Retoure und Teilrechnung vorbereiten. Seed nur in der jeweiligen Testumgebung anwenden; bestehende Buchungen nicht ohne ausdrückliche Reset-Freigabe löschen.

| Test | Erwartung | Status |
| --- | --- | --- |
| ST-206-01 | Artikel, Grösse, Zeitraum und Preis filtern; sieben Stück ergeben CHF 70 Nettodifferenz ohne Rabatt. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-02 | Vorschau verändert keine Daten; offene und verrechnete Beträge getrennt sichtbar. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-03 | Verkauf ausschliessen; alle zugehörigen Positionen und Summen werden ausgeschlossen. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-04 | Ohne Bestätigung keine Buchung; ungültige Preise und fehlender Grund werden abgelehnt. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-05 | Offene Verkäufe werden preislich angepasst, ohne Gutschrift. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-06 | Verrechnete Verkäufe erhalten Gutschriften mit Originalrechnungsreferenz und eigenem PDF; Originalrechnung unverändert. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-07 | Bezahlte Rechnung zeigt Rückerstattungsanspruch; keine automatische Auszahlung. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-08 | Historischer Prozentrabatt, Fixbetrag und Erstbezug werden berücksichtigt; unklare Fälle bleiben gesperrt. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-09 | Retouren und Stornos werden nicht doppelt gutgeschrieben. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-10 | Teilrechnung: offene und verrechnete Mengen korrekt aufteilen; nächste Tranche übernimmt offene Korrektur. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-11 | Folgekorrektur CHF 45 auf CHF 40 berücksichtigt bereits gebuchte Gutschriften; bei unveränderten Originalrechnungen nach historischem Preis CHF 55 suchen. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-12 | Änderung eines Verkaufs nach Vorschau verhindert veraltete Buchung. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-13 | Wiederaufnahme mit Auftrags-ID und erneuter Ausführungsversuch erzeugen keine doppelten Gutschriften. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-14 | Zukünftige Preise bleiben ohne separate Bestätigung unverändert; bestätigte Auswahl wird angepasst. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-15 | Kassier darf historische Korrektur buchen, aber keine zukünftigen Preise ändern; Mitglied und Leiter erhalten keinen Zugriff. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-16 | Fremder Verein kann weder Auftrag noch Gutschrift lesen oder buchen. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-17 | Lagerbestand und Lagerjournal vor/nach Korrektur identisch. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-18 | Gutschriftenabgleich CSV enthält Preiskorrektur, Betrag und Auftragsreferenz. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-19 | Preiserhöhung wird nicht automatisch gebucht. | DEV bestanden (09.12.2026); DEMO offen |
| ST-206-20 | Mehrere Grössen und mobile Darstellung prüfen; PDF-Links und Rechnungsnummern stimmen. | DEV bestanden (09.12.2026); DEMO offen |

#### DEV-Zwischenstand 09.12.2026

Manuelle Rückmeldung: CHF 70 Erstkorrektur (CHF 40 offen, CHF 30 Gutschriften), CHF 15 Folgekorrektur, zukünftiger Preis CHF 45 gespeichert. Vorschau, Ausschluss und Bestätigung bestätigt. Einzelne Negativvarianten (ungültige Preise/fehlender Grund) und explizite Zeitraumgrenzen nicht separat protokolliert.

Zusätzliche manuelle Abnahme: separate Historienseite, Systembuttons, Wiederaufnahme, Löschen vorbereiteter Aufträge, Sicherheitsabfrage und Erfolgsmeldung bestätigt. CSV und Sperre für Preiserhöhungen bestätigt. Direkter erneuter API-Ausführungsversuch und automatisierte Historien-/Löschtests nicht separat geprüft.

Abschliessende Rückmeldung der Testerin: sämtliche verbleibenden manuellen DEV-Tests bestanden (ST-206-08/09/10/17/20). Einzelne Testdaten und Beträge dieser Szenarien wurden nicht separat übermittelt.

#### Abnahme

DEV: 20/20 gemäss manueller Rückmeldung bestanden. DEMO: offen. Automatisierte CI ersetzt keine manuelle Abnahme. Abweichungen mit Auftrags-ID, erwarteten und tatsächlichen Beträgen dokumentieren.


### ST-208 – Kleiderbestellformulare

Zielrelease V2.0.0, PR #214. DEV und DEMO getrennt abnehmen; ausschliesslich Testdaten verwenden.

#### Vorbereitung

Feature-Branch lokal aktualisieren, npm ci und npm run dev ausführen. Mit Admin oder Materialverantwortlichen anmelden. Vorhandene Beispielvorlage verwenden, sofern der Seed bereits eingespielt wurde; sonst eine Testvorlage anlegen. Kein Datenbankreset erforderlich. Für TWINT nur einen ausdrücklich freigegebenen Test-QR verwenden; keine Zahlung auslösen.

#### Abnahme

| Test | Handlung und erwartetes Ergebnis | DEV | DEMO |
| --- | --- | --- | --- |
| ST-208-01 | Vorlage erstellen, speichern, erneut öffnen, bearbeiten, duplizieren, archivieren und reaktivieren. Löschen ohne gespeicherte Formularstände möglich; Original und Kopie unabhängig; archivierte Vorlage nicht neu ausgeben. | Bestanden | Offen |
| ST-208-02 | Abschnitte und Artikel umsortieren, Varianten auswählen, leere Variantenauswahl und grössenlosen Artikel prüfen. PDF übernimmt Reihenfolge und Grössen-Checkboxen. | Bestanden | Offen |
| ST-208-03 | Kinder/Damen/Herren/Unisex und keine Angabe auswählen; PDF zeigt gewählte Kennzeichnung. | Bestanden | Offen |
| ST-208-04 | Allgemeines Formular und riegenbezogenes Formular ausgeben. Allgemeine und passende Riegenabschnitte sowie handschriftliches Namensfeld prüfen. | Bestanden | Offen |
| ST-208-05 | Allgemeine Erstbezugshinweise und frei konfigurierbare Auswahloptionen prüfen; kein individueller Anspruch im Riegenformular. | Bestanden | Offen |
| ST-208-06 | Aktuellen Preis, Fixpreis, Richtpreis, offenen Preis und Druckkosten prüfen. Druckkosten nicht separat im PDF anzeigen, keine automatische Addition. | Bestanden | Offen |
| ST-208-07 | Pflichtartikel, Sonderaktion, Hinweise, Frist, Datum, Unterschrift, Bemerkungen und Gesamtbetrag konfigurieren; optionale Felder ein-/ausblenden. | Bestanden | Offen |
| ST-208-08 | Empfänger, IBAN, Zweck, Frist und Test-PNG hinterlegen; Vorschau, Download, QR-Lesbarkeit und Entfernen prüfen. Ungültige Datei ablehnen. | Bestanden | Offen |
| ST-208-09 | Umfangreiches Sortiment mit Logo und langen Hinweisen als A4-PDF ausgeben. Seitenumbrüche, Überschriften, Lesbarkeit und abgeschnittene Inhalte visuell prüfen. | Bestanden | Offen |
| ST-208-10 | Formularstand speichern, Stammdatenpreis ändern, neue Vorschau öffnen und alten Stand herunterladen. Alter Stand bleibt unverändert, auch nach Archivierung. | Bestanden | Offen |
| ST-208-11 | Vor und nach PDF-Ausgabe und Stand-Speicherung Lager, Bestellungen, Rechnungen, Zahlungen und Erstbezugsstatus vergleichen. Keine fachlichen Buchungen. | Bestanden | Offen |
| ST-208-12 | Mit Mitglied, Leiter und Kassier direkte URL/API prüfen; mit zweitem DEV-Verein fremde Vorlagen und Stände abrufen. Zugriff verweigert. | Bestanden | Offen |
| ST-208-13 | Hilfe-Center, Beispielvorlage, mobile Bedienung, Fehleranzeige bei veralteten Referenzen und paralleler Vorlagenänderung prüfen. | Bestanden | Offen |

#### Technische Umsetzung

- Vorlagenmodell und Validierung: src/lib/server/kleiderbestellformular.ts; Referenzprüfung: kleiderbestellformular-referenzen.ts.
- Druckdaten: kleiderbestellformular-druckdaten.ts; PDF mit pdf-lib: kleiderbestellformular-pdf.ts.
- UI: src/routes/vereinskleider/bestellformulare; API: src/routes/api/vereinskleider/bestellformulare.
- MongoDB: vereinskleider_bestellformulare (Revision und Archivstatus), vereinskleider_bestellformular_staende (unveränderliche PDF-Bytes, Revision und Metadaten). Historienliste auf 100 neueste Stände begrenzt.
- Autorisierung verkauf:verwalten, Mandantenfilter vereinId, optimistische Revision bei Änderungen. Keine neue Rolle oder Migration erforderlich.
- Grössenkategorie optional pro Formularposition, keine automatische Grössenfilterung. Druckkosten werden im PDF nicht separat ausgewiesen. QR-PNG wird auf Format und Abmessungen geprüft; keine Prüfung des Zahlungsempfängers oder der tatsächlichen QR-Funktion.
- DEV-/DEMO-Seeds und Hilfeartikel ergänzt. Bestehende Seed-Vereine erhalten die Vorlage nicht zwingend durch erneuten Seed ohne Reset.

#### Automatisierte Nachweise

CI [48413090750](https://github.com/JenSusann/ClubMatiq/actions/runs/48413090750), Commit b9082be: erfolgreich, einschliesslich Quality Gate. Unit-Tests, MongoDB-Integration, PDF-Erzeugung, Mandantentrennung, Revision, Preisarten, Grössenkategorien, Druckkosten, Erstbezugsansprüche und unveränderliche Stände. Keine visuelle oder manuelle Abnahme daraus ableiten. Exakte Coverage-Werte dieses Laufs hier nicht ausgewertet.

DEV: 13/13 am 09.12.2026 schriftlich bestätigt (Sammelbestätigung; keine einzelnen Testprotokolle übermittelt). DEMO: 0/13 bestätigt. Keine produktive Abnahme.


### ST-212 – Rollenbasiertes Dashboard

Zielrelease V2.0.0. DEV und DEMO getrennt abnehmen. Keine produktiven Daten verändern.

#### Abnahme

| Test | Erwartung | DEV | DEMO |
| --- | --- | --- | --- |
| ST-212-01 | Mitglied: nur eigene aktive Meldungen, Materialsuche und Meldungen; keine QR-Code-Erstellung; keine Bestandszahlen. | Bestanden | Offen |
| ST-212-02 | Leiter: Bestand, offene Ausleihen, eigene Meldungen; keine Mindestbestands- oder Finanzzahlen. | Bestanden | Offen |
| ST-212-03 | Materialverantwortlich: Artikel, Bestand, Ausleihen, Meldungen, Mindestbestand, Bestellungen und Inventuren. | Bestanden | Offen |
| ST-212-04 | Kassier: offene und bezahlte Rechnungen, Gutschriften, direkter Verrechnungslink; keine operativen Kennzahlen. | Bestanden | Offen |
| ST-212-05 | Admin: kombinierte Übersicht; alle fünf Vorschaurollen wechseln; eigene Meldungen entsprechen dem Admin-Konto. | Bestanden | Offen |
| ST-212-06 | Echte Konten beider DEV-Vereine: keine fremden Daten; direkte geschützte API-Aufrufe bleiben gesperrt. | Bestanden | Offen |
| ST-212-07 | Aktualisieren, Nullwerte, Fehlerzustand, mobile Ansicht und Links prüfen. | Bestanden | Offen |

#### Technik

- src/routes/dashboard/+page.server.ts: Abfragen nach tatsächlicher Sitzungsrolle oder validierter Admin-Vorschau, alle Filter mit vereinId, eigene Meldungen mit gemeldetVonId.
- src/routes/dashboard/+page.svelte: Darstellung nach tatsächlicher Rolle bzw. Admin-Vorschau. Vorschau ist keine Autorisierungsquelle. Nur Administratoren dürfen den Parameter rolle für die Kennzahlenabfrage verwenden; während des Wechsels werden alte Kennzahlen ausgeblendet.
- Finanzkennzahlen zählen Belege, keine CHF-Summen. Bestehende Rechte bleiben unverändert.
- tests/unit/dashboard-rollen.test.ts: 16 Fälle mit simulierten Datenbankzugriffen.
- Separate echte MongoDB-Integration der Dashboard-Abfragen ausstehend; manuelle DEV-Abnahme bestätigt.
- CI nach QR-Korrektur gemäss dokumentierter Ergebnisbestätigung grün. DEMO-Abnahme ausstehend.

DEV: Alle sieben Tests schriftlich bestätigt. QR-Code-Erstellung anschliessend auf Admin und Materialverantwortliche eingeschränkt; gezielte Nachprüfung schriftlich als bestanden bestätigt.

Nachprüfung ST-212-05 nach serverseitiger Vorschaukorrektur: offen. CI der Korrektur gemäss dokumentierter Ergebnisbestätigung grün; neue Vorschautests noch nicht ausgewertet.


### ST-215 – Bestellbemerkungen

Issue #215 | V2.0.0 | DEV / DEMO

Voraussetzung: Admin, mindestens eine Vereinskleiderbestellung mit mehrzeiliger Bemerkung und eine ältere Bestellung ohne Bemerkung.

| ID | Durchführung | Erwartung | DEV | DEMO |
|---|---|---|---|---|
| ST-215-01 | Bestellung mit Bemerkung erfassen, Übersicht neu laden | Originaltext sichtbar | Bestanden | Offen |
| ST-215-02 | Nach einem Wort der Bemerkung suchen | Passende Bestellung erscheint | Bestanden | Offen |
| ST-215-03 | Teilmenge und Rest übergeben | Bemerkung in Übersicht und Übergabehistorie erhalten | Bestanden | Offen |
| ST-215-04 | Andere Bestellung mit Grund stornieren | Ursprüngliche Bemerkung und Stornierungsgrund getrennt sichtbar | Bestanden | Offen |
| ST-215-05 | Alte Bestellung ohne Bemerkung öffnen | Keine leere Bemerkungsanzeige, kein Fehler | Bestanden | Offen |
| ST-215-06 | Gefilterte Bestellungen als Excel exportieren | Bemerkung in Bestellpositionen und Verkaufsvorgängen, bisherige Beträge unverändert | Bestanden | Offen |
| ST-215-07 | Lange und mehrzeilige Bemerkung prüfen | Lesbarer Umbruch ohne Überlagerung | Bestanden | Offen |
| ST-215-08 | Mit zweitem Verein und Mitglied prüfen | Keine fremden Bemerkungen, bestehende Rechte unverändert | Bestanden | Offen |
| ST-215-09 | Lieferantenbestellung mit Bemerkung öffnen und Einzel-PDF erzeugen | Bestehende Bemerkungsanzeige bleibt erhalten | Bestanden | Offen |

Keine Änderung an Lager-, Zahlungs- oder Buchungslogik. Gesamt-PDF für Lieferanten fasst Artikel zusammen; individuelle Verkaufsbemerkungen werden nicht automatisch an Lieferanten weitergegeben.

DEV: 9/9 am 10.12.2026 schriftlich bestätigt (Sammelbestätigung). DEMO beim Release ausstehend.


## V2 – Passwort-Reset ST-88

### Manuelle Abnahme (07.12.2026)
| ID | Prüfung | Erwartung |
|---|---|---|
| ST-88-01 | Anmeldung und Reset-Link | Formular erreichbar |
| ST-88-02 | Aktives Konto mit Mailprovider | Reset-Mail erhalten |
| ST-88-03 | Unbekanntes/deaktiviertes Konto | Gleiche neutrale Rückmeldung, keine Mail |
| ST-88-04 | Neuer Link angefordert | Alter Link ungültig |
| ST-88-05 | Link nach 30 Minuten | Abgelehnt |
| ST-88-06 | Ungültiges oder bisheriges Passwort | Keine Änderung |
| ST-88-07 | Gültiges neues Passwort | Anmeldung nur mit neuem Passwort möglich |
| ST-88-08 | Zweite Nutzung desselben Links | Abgelehnt |
| ST-88-09 | Zweiter Browser mit bestehender Sitzung | Sitzung invalidiert |
| ST-88-10 | Vereins-Mailprovider nicht verfügbar | Neutrale Rückmeldung |
| ST-88-11 | Demo | Kein Reset-Versand |
| ST-88-12 | Rate-Limits | Weitere Anfragen begrenzt |
| ST-88-13 | Browser-Netzwerk und URL | Token nicht in Query, keine Weitergabe per Referrer |
| ST-88-14 | Erfolgreicher Reset | Sicherheitsbenachrichtigung erhalten |
| ST-88-15 | Vergleich Antwortzeiten | Keine belastbare Kontounterscheidung; separat messen |
| ST-88-16 | Vereins-ID passend oder unpassend; Mehrdeutigkeit nur im isolierten Test | Nur eindeutig zugeordnetes Konto erhält einen Reset-Link |
| ST-88-17 | Explizit ausgewähltes Resend und fehlende Mailkonfiguration | Versand nur bei expliziter Auswahl und gültigen Zugangsdaten |
| ST-88-18 | Geplanter Worker im Zieldeployment | Anfrage wird ohne manuellen Eingriff verarbeitet |
| ST-88-19 | Abgelaufene Warteschlangen-Anfrage | Kein Versand; TTL bereinigt Dokument |
| ST-88-20 | Langsamer Mailprovider | HTTP-Antwort wartet nicht auf Versand |

Automatisierte Prüfung: npm run check, npm test, npm run test:integration. Integration ausschliesslich gegen clubmatiq_test. CI #1364 (Commit ff18db2): Code Quality & Tests, Integration Tests & Coverage, DEV Seed Security Tests und Combined Coverage bestanden. https://github.com/JenSusann/ClubMatiq/actions/runs/47656861672. CI #1376 (Commit d4be675): alle vier Prüfjobs bestanden, inklusive MongoDB-Warteschlangentests. https://github.com/JenSusann/ClubMatiq/actions/runs/47791534379. Manuelle Abnahme: 19 von 20 Prüfungen gemäss dokumentierter Ergebnisbestätigung bestanden. ST-88-18 bleibt bis zum produktiven V2.0.0-Deployment offen.

### Abnahmeergebnis 07.12.2026

Manuelle Abnahme: ST-88-01 bis ST-88-17 sowie ST-88-19 und ST-88-20 bestanden (19/20). ST-88-18 ist nicht fehlgeschlagen, sondern bis zur produktiven Veröffentlichung V2.0.0 zurückgestellt. Nach Veröffentlichung im Netlify-Dashboard die geplante Ausführung und einen vollständigen Reset mit einem autorisierten Testkonto prüfen und Ergebnis dokumentieren. Keine produktive Änderung im Rahmen dieser Abnahme.


## V2.0.0 – Konsolidierter Abnahmeindex (15.12.2026)

Alle elf Issues im GitHub-Meilenstein geschlossen. Historische Einzelprotokolle bleiben führend; keine Addition unterschiedlicher Testumgebungen oder Nachprüfungen. Finale DEMO-/Release-Regression offen.

| Issue | Funktion | Bestehende Testfälle | Nachweisstand |
|---|---|---|---|
| [#76](https://github.com/JenSusann/ClubMatiq/issues/76) | Vereinseinstellungen | ST-76-01–22 | 22/22 historische Feature-Abnahme |
| [#145](https://github.com/JenSusann/ClubMatiq/issues/145) | DEV-Seed | ST-145-01–12 inkl. Unterfälle | Teilnachweise im DEV-Seed und Protokoll; keine neue Gesamtquote |
| [#79](https://github.com/JenSusann/ClubMatiq/issues/79) | Kassierrolle | ST-79-01–10 | 10/10 DEV |
| [#72](https://github.com/JenSusann/ClubMatiq/issues/72) | Mitgliederverwaltung | ST-72-01–21 | 21/21 DEV inkl. Nachprüfung |
| [#126](https://github.com/JenSusann/ClubMatiq/issues/126) | Gruppenzuordnung | ST-126-01–09 | 9/9 DEV |
| [#88](https://github.com/JenSusann/ClubMatiq/issues/88) | Passwort-Reset | ST-88-01–20 | 19/20 DEV; ST-88-18 PROD offen |
| [#99](https://github.com/JenSusann/ClubMatiq/issues/99) | Eigene Rollen | ST-99-01–28 | 28/28 DEV |
| [#206](https://github.com/JenSusann/ClubMatiq/issues/206) | Massenpreiskorrektur | ST-206-01–20 | 20/20 DEV; Einzelvarianten nicht separat belegt |
| [#208](https://github.com/JenSusann/ClubMatiq/issues/208) | Bestellformulare | ST-208-01–13 | 13/13 DEV |
| [#212](https://github.com/JenSusann/ClubMatiq/issues/212) | Dashboard | ST-212-01–07 | 7/7 DEV; Nachprüfung ST-212-05 offen |
| [#215](https://github.com/JenSusann/ClubMatiq/issues/215) | Bestellbemerkungen | ST-215-01–09 | 9/9 DEV |

Details stehen in den bestehenden Issue-Abschnitten und im [DEV-Seed](DEV-Seed.md). Keine neue Testausführung. Die Nachprüfung ST-212-05 und ST-88-18 bleiben explizit offen.

## V2.0.0 – Hilfe-Center: Bilddarstellung und Bereichsnavigation (15.12.2026)

PR [#279](https://github.com/JenSusann/ClubMatiq/pull/279), Branch `feature/v2-hilfe-center`. Manuelle DEV-Abnahme der Bild- und Hilfeartikel-Erweiterung auf dem Stand `20787f5`; alle acht zuvor vereinbarten Fälle wurden als bestanden bestätigt. Automatischer [CI-Lauf 49657951235](https://github.com/JenSusann/ClubMatiq/actions/runs/49657951235) erfolgreich. Bildnachweise: [Screenshot-Katalog](Hilfe-Screenshot-Katalog.md).

| Testfall | Prüfschritt | Ergebnis |
|---|---|---|
| HC-01 | Hilfe über die Navigation öffnen | Bestanden |
| HC-02 | Eingebettete Bilder in Artikeln prüfen | Bestanden |
| HC-03 | Bilder in Originalgrösse öffnen | Bestanden |
| HC-04 | Rollenspezifische Dashboard-Abbildungen prüfen | Bestanden |
| HC-05 | Bestellbedarf, Lieferantenbestellungen und Verkaufshistorie prüfen | Bestanden |
| HC-06 | Bestellformulare, Preiskorrekturen und Verrechnung prüfen | Bestanden |
| HC-07 | Darstellung bei schmalem Viewport prüfen | Bestanden |
| HC-08 | Textbasierte Artikel ohne Abbildungen prüfen | Bestanden |
| HC-09 | Unter der Suche alle fünf Bereiche aufrufen; Administration direkt erreichen, ohne manuell bis zum Seitenende zu scrollen | Bestanden |
| HC-10 | Suchbegriff eingeben: nur Bereiche mit Treffern anzeigen; Suche ohne Treffer und anschliessendes Leeren prüfen | Bestanden |
| HC-11 | Beim Scrollen sichtbare Bereichsnavigation, unverdeckte Zielüberschriften, Tastaturbedienung und schmale Ansicht prüfen; bei sehr geringer Fensterhöhe bleibt die Navigation statisch | Bestanden |

Ergebnis: 11/11 manuelle Abnahmetests bestanden. Die Navigationstests HC-09–11 wurden am 15.12.2026 zusätzlich auf Stand `8d0a6d5` als bestanden bestätigt. Der [CI-Lauf 49660261438](https://github.com/JenSusann/ClubMatiq/actions/runs/49660261438) für diesen Stand wurde am 15.12.2026 als erfolgreich verifiziert. Damit ist die DEV-Funktionsabnahme des Hilfe-Centers abgeschlossen. Keine produktive Veröffentlichung.

Arbeitsnachweis: projektinterne Anleitung `docs/agent-skills/dokumentation-pflegen/SKILL.md` angewendet (bestehende Quellen geprüft, bestätigte Nachweise und CI-Referenzen übernommen, DEV-Abnahme von der Release-Freigabe abgegrenzt).

## V2.0.0 – Abschliessende Sicherheitsabnahme Issue #41 (20.12.2026)

**Lokale DEV-Abnahme bestätigt (21.12.2026).** Nach erfolgreichem CI erfolgt die Abnahme des tatsächlich abzunehmenden Audit-Stands in DEV/DEMO. Keine Produktivdaten oder produktive Zugangsdaten verwenden. Der automatisierte Nachweis #2132 und die Abschlussmatrix im [Sicherheitsaudit](../entwicklung/Sicherheitsaudit.md) sind nicht Teil der manuellen Abnahmequote. Zu erfassen: Datum, Umgebung, Commit/Version und prüfende Person; nur Status/erwartetes Ergebnis, niemals Tokens, Fotos oder Zugangsdaten in das Protokoll übernehmen.

| Test-ID | Prüfschritt im DEV/DEMO | Erwartetes Ergebnis | Status |
|---|---|---|---|
| ST-41-01 | `npm run audit:http -- --environment=demo --url=https://clubmatiq-demo.netlify.app` bzw. mit DEV-URL; veröffentlichten Commit abgleichen, HSTS-/CSP-Hinweise kontrollieren. | 7/7 anonyme HTTP-Prüfungen OK; Hosting-Hinweise gemäss tatsächlicher Konfiguration bewertet. | Bestanden (DEV- und DEMO-HTTP, je 7/7); separate Hosting-Härtung offen |
| ST-41-02 | Standardmitglied, Kassier und benutzerdefiniertes Profil mit bewusst eingeschränkten Rechten anmelden; passende Inventar-, Rollen-, Finanz- und Exportansichten sowie direkte API-Zugriffe prüfen. | Nur erlaubte Aktionen; direkte unzulässige Lese-/Schreib-/Exportversuche 403; keine Mutation. | Bestanden (DEV; Sammelbestätigung) |
| ST-41-03 | Zwei synthetische DEV-Vereine: mit Konto A bekannte Testartikel-, Mitglieder-, Rechnungs- und Schadensfoto-ID aus Verein B über entsprechende API abrufen; in DEV nur gezielte harmlose Teständerung versuchen. | 403/404, kein Dateninhalt oder Binärbild und keine Änderung im fremden Verein. Erlaubte eigene Zugriffe funktionieren weiterhin. | Bestanden (DEV; Sammelbestätigung) |
| ST-41-04 | Anmeldung/Abmeldung, Cookie-Attribute (Secure, HttpOnly, SameSite=Lax, Path=/), privater Cache; abgelaufene Sitzung, andere Browser-Sitzung und Passwortänderung bzw. Widerruf prüfen. | Unerlaubte/abgelaufene/entzogene Sitzung erhält 401 bzw. erforderlichenfalls 403; gültige andere Sitzung verhält sich gemäss dokumentierter Regel; kein Cookie-Wert protokolliert. | Bestanden (DEV; Sammelbestätigung) |
| ST-41-05 | DEV: Passwort-Reset und Einladung an synthetisches Testpostfach, kontrollierte ungültige/abgelaufene Links; Herkunftsschutz für fremden Origin und Rate-Limit/vertrauenswürdige Proxy-IP in bereitgestellter Konfiguration kontrollieren. Keine Lasttests in PROD. | Keine Konto-Offenlegung; ungültige Links abgewiesen; fremde Schreib-Origin 403 vor Mutation; Limits greifen; keine fremde Header-Manipulation des Client-IP-Vertrauens. | Bestanden (DEV; Sammelbestätigung) |
| ST-41-06 | DEV: synthetisches Schadensfoto hochladen, in eigenem Verein abrufen; nicht angemeldet und als fremdes Konto abrufen; direkte unsignierte Cloudinary-Referenz ohne Authentifizierung kontrollieren. | Erlaubter eigener Zugriff; keine fremde Auslieferung; geschütztes CDN-Asset ohne Signatur nicht abrufbar. Keine signierten URLs protokollieren. | Bestanden (DEV; Sammelbestätigung) |
| ST-41-07 | Kontrollierten Fehlerfall im DEV erzeugen; App-Antwort und Hosting-Logs überprüfen. Git-Historien-Scan sowie Secret Scanning/Provider-Konfiguration prüfen, nur Aktivität/Status von Kandidaten dokumentieren. | Kein vertraulicher Inhalt oder Stacktrace in Antwort/Logs; sämtliche bestätigten Geheimnisfunde rotiert/widerrufen oder nachvollziehbar als synthetisch klassifiziert. | Bestanden (DEV; Sammelbestätigung) |

**Ergebnis:** 7/7 lokale DEV-Testfälle bestätigt (ST-41-01 einzeln mit Konsolenausgabe, ST-41-02–07 durch Sammelbestätigung). Kein vollständiger Nachweis der erweiterten Teilprüfungen in der veröffentlichten HTTPS-/Provider-Umgebung. DEV-Codeintegration vorgesehen; Hosting- und Release-Freigabe weiterhin offen. Issue #41 bleibt bis zur Bewertung der tatsächlichen Hosting-Konfiguration offen.

### Nachweis ST-41-01 – 21.12.2026

- Umgebung: lokale DEV-Instanz, `http://localhost:5173`, Paketversion 1.0.0 gemäss Konsolenausgabe. Der vorbereitete Audit-Befehl wurde lokal ausgeführt und die vollständige Ergebnisliste dokumentiert; exakter lokaler Git-SHA wurde nicht übermittelt. Letzter verifizierter Remote-Code-Stand vor der Dokumentation: `6bcaa3a`, [CI #2133](https://github.com/JenSusann/ClubMatiq/actions/runs/50648019449) vollständig grün.
- Sieben OK: Anmeldung, Session, Artikel, Verein, Lagerbewegungsexport, Schadensfoto mit synthetischer ID, Session mit fremder Origin. Kein Fehler gemeldet.
- Hinweis des Skripts: CSP-Header auf der Anmeldeseite nicht beobachtet (Meta-/Hostingprüfung separat). Lokal HTTP: HTTPS-HSTS und die HTTPS-Cookie-Attribute sind durch diesen Lauf nicht nachgewiesen. Kein Live-DEMO-/PROD-Test, keine vollständige Browser-CSP- oder Hosting-Freigabe.
- Zum Zeitpunkt dieses Einzeltests waren ST-41-02–07 noch offen; nachfolgende Sammelbestätigung siehe unten.

### Sammelbestätigung ST-41-02–07 – 21.12.2026

- Die manuelle Sammelbestätigung nach dem gebündelten DEV-Testplan lautet „passt alles“; auf Rückfrage konkretisiert: „auf die ST s“. Die sechs lokalen Testfälle zu Rollenrechten, Mandantentrennung, Session/Abmeldung, Passwort-Reset/Einladung, Schadensbildern und Fehlerausgaben gelten damit im DEV als bestanden. Keine Einzelmesswerte oder detaillierten Unterprüfschritte separat übermittelt; keine Bestätigung der Live-HTTPS-/Provider-Konfiguration.
- [CI #2134](https://github.com/JenSusann/ClubMatiq/actions/runs/50772034288) auf `ae65b5f` vollständig grün. Seit dem bereits vollständig geprüften Code-Stand `6bcaa3a` wurden nur die beiden bestehenden Audit-/Abnahmedokumente aktualisiert. Der exakte lokale Git-SHA bleibt nicht übermittelt.
- **Separater Release-Freigabepunkt:** Nach Bereitstellung des integrierten Builds in DEMO/DEV-HTTPS die beobachteten CSP-/HSTS-Header, HTTPS-Cookie-Attribute, Netlify-Proxy-IP/Rate-Limit-Konfiguration sowie Cloudinary- und externe Secret-Konfiguration gezielt bestätigen. Kein automatischer PROD-Deploy, keine pauschale Sicherheitsgarantie.

### DEMO-HTTPS-Nachweis ST-41-01 – 21.12.2026

- Netlify-DEMO `clubmatiq-demo` wurde aus `develop/v2.0.0 @098d5ee` um 10:49 Uhr veröffentlicht. Screenshot zeigt `Published` und danach gestoppte Builds. [Post-Merge-CI #2136](https://github.com/JenSusann/ClubMatiq/actions/runs/50773006958) auf `098d5ee` vollständig erfolgreich.
- `npm run audit:http -- --environment=demo --url=https://clubmatiq-demo.netlify.app`: **7/7 HTTP-Prüfungen OK**, durch übermittelte Konsolenausgabe nachgewiesen (Anmeldung, Session, Artikel, Verein, Lagerbewegungsexport, Schadensfoto mit synthetischer ID, Session mit fremder Origin). Kein Fehler. Kein HSTS-Hinweis im HTTPS-Lauf, d. h. Header vom Skript beobachtet; vollständige HSTS-Konfiguration nicht geprüft.
- CSP-Hinweis auf Anmeldeseite: kein CSP-HTTP-Header beobachtet. Zusätzlich lesende Browser-DOM-Prüfung der öffentlichen DEMO-Anmeldeseite: kein CSP-Meta-Tag beobachtet. CSP ist zusätzliche XSS-Abwehr; der fehlende Header beweist allein keine XSS-Schwachstelle. Die Sicherheitsentscheidung dazu bleibt separat nachzuweisen.
- Der anonyme HTTP-Test prüft keine angemeldeten HTTPS-Cookie-Attribute, tatsächliche Proxy-IP/Rate-Limit-Konfiguration und externe Cloudinary-/Secret-Einstellungen. DEMO-Banner bestätigt deaktivierte externe Integrationen. Diese Prüfungen sind ausdrücklich nicht durch 7/7 DEV-ST oder 7/7 DEMO-HTTP bestätigt.
- Keine Produktivveröffentlichung und keine PROD-Datenänderung.

### Ergänzende Abnahme 21.12.2026 – CSP (#41) und Rollenverwaltung (#295)

| ID | Test | Erwartetes Ergebnis | Status |
|---|---|---|---|
| ST-41-08 | DEV und nach Veröffentlichung DEMO: `npm run audit:http -- --environment=dev --url=http://localhost:5173 --require-csp` bzw. mit `--environment=demo --url=https://clubmatiq-demo.netlify.app --require-csp`. Jeweils in Browser anmelden, Navigation, QR-Code, Export und Formulare prüfen. | 7/7 HTTP-Prüfungen inkl. erwarteter CSP; keine CSP-bedingten Funktionsfehler. | Bestanden (HTTP 14/14; Browserfunktionen Sammelbestätigung) |
| ST-295-01 | Geschützter Admin öffnet Administration → Rollenverwaltung und erstellt Profil mit Rollen-Leserecht. | Vier Einzelrechte sichtbar; Lesen allein speicherbar; kein Schreibrecht ohne Lesen speicherbar. | Bestanden (schriftliche Sammelbestätigung; Einzelprotokolle nicht übermittelt) |
| ST-295-02 | Testkonto mit ausschliesslichem Rollen-Leserecht anmelden (echte DEV-Profil-Session). | Administration/Rollenliste sichtbar; keine Anlege-, Bearbeitungs-, Duplizier-, Lösch- oder Migrationsaktion; Benutzerverwaltung nicht verfügbar. | Bestanden (schriftliche Sammelbestätigung; Einzelprotokolle nicht übermittelt) |
| ST-295-03 | Testkonto mit Lesen + Erstellen und Inventar-Lesen. | Kann leeres/untergeordnetes Fachprofil erstellen; andere Schreibaktionen nicht vorhanden. Nicht eigene Fachrechte und Rollenrechte nicht vergebbar. | Bestanden (schriftliche Sammelbestätigung; Einzelprotokolle nicht übermittelt) |
| ST-295-04 | Testkonto mit Lesen + Bearbeiten und Inventar-Lesen. | Kann niedriger berechtigtes Profil bearbeiten; eigene Rolle, höher berechtigte Profile und Rollen mit Rollenverwaltungsrechten nicht änderbar. | Bestanden (schriftliche Sammelbestätigung; Einzelprotokolle nicht übermittelt) |
| ST-295-05 | Testkonto mit Lesen + Löschen und Inventar-Lesen. | Kann nicht referenziertes, untergeordnetes Profil löschen; referenzierte und geschützte Profile nicht löschbar. | Bestanden (schriftliche Sammelbestätigung; Einzelprotokolle nicht übermittelt) |
| ST-295-06 | Kein Rollenrecht bzw. nur Benutzer-Leserecht, Administrator-Regressionskontrolle. | Rollenverwaltung nicht erreichbar; Admin kann weiterhin verwalten, aktivieren und zuweisen. Vereinsgrenzen bleiben erhalten. | Bestanden (schriftliche Sammelbestätigung; Einzelprotokolle nicht übermittelt) |

Automatisierte lokale Teilprüfung: 27 Tests erfolgreich. Vollständige [CI #2141](https://github.com/JenSusann/ClubMatiq/actions/runs/50777597124) für PR #296 erfolgreich, Merge `7005398` nach `develop/v2.0.0`. Am 21.12.2026 wurden zwei erfolgreiche strikte HTTP-Audits dokumentiert mit `--require-csp`: DEV (`http://localhost:5173`) und DEMO (`https://clubmatiq-demo.netlify.app`) je 7/7 OK ohne CSP-Hinweis. Die neuen Rollenverwaltungsrechte und normale Browserfunktionen wurden danach gebündelt bestätigt („yees“); keine individuellen Teilschritte, Umgebungszuordnungen oder exakten lokalen bzw. veröffentlichten Commit-SHAs übermittelt. Damit ST-41-08 sowie ST-295-01–06 als Sammelbestätigung dokumentiert; kein Nachweis einer vollständigen produktiven Sicherheitsfreigabe. Die zuvor separat offenen Punkte (angemeldete HTTPS-Cookie-Attribute, HSTS, Proxy-IP/Rate-Limits und Cloudinary-/externe Secrets) wurden danach auf ausdrückliche Rückfrage separat manuell kontrolliert und als bestanden bestätigt. Keine individuellen Messwerte, Provider-Details oder exakten Umgebungszuordnungen übermittelt. Kein PROD-Deployment.


### Hilfe-Center-Nachprüfung V2 – 21.12.2026

| ID | Test | Erwartetes Ergebnis | Status |
|---|---|---|---|
| HC-12 | In DEV oder DEMO die aktualisierten Artikel Rollen und Berechtigungen, Benutzerverwaltung, Passwort vergessen, Kleiderbestellformulare, Preiskorrekturen, Lieferantenbestellungen und Artikelarchiv öffnen; neue Bilder in Originalgrösse ansehen. | Bilder sichtbar und zutreffend zugeordnet, keine personenbezogenen Produktivdaten oder Geheimnisse; Schritte und aktuelle Oberfläche stimmen überein. | Offen |

Der Bildumfang (95 Aufnahmen) wurde am 21.12.2026 abschliessend festgelegt; die beiden zusätzlichen Detailaufnahmen sind optional. HC-12 bleibt bis zur visuellen Release-Regression offen. Vorhandene HC-01–11-Abnahme vom 15.12.2026 bleibt erhalten. Die neuen DEV-/DEMO-Screenshots dienen als Hilfeabbildungen, nicht als zusätzliche Berechtigungs- oder Sicherheitsabnahme.

### Abschluss M4 – ergänzende Freigabeprüfung (21.12.2026)

| ID | Test | Erwartetes Ergebnis | Status |
|---|---|---|---|
| ST-41-09 | Tatsächliche HTTPS-/Provider-Konfiguration separat kontrollieren: angemeldete Cookies (Secure, HttpOnly, SameSite), HSTS, vertrauenswürdige Proxy-IP/Rate-Limits, Cloudinary und externe Secrets. | Sichere, erwartete Konfiguration; keine Geheimniswerte protokollieren. | Bestanden (ausdrückliche schriftliche Sammelbestätigung, 21.12.2026) |
| ST-40-01 | In DEV/DEMO auf Smartphone (ca. 390 px Breite) und Tablet (ca. 768 px) Dashboard, Navigation, Materialsuche, Artikelerfassung und Inventur öffnen. | Bedienbare Ansichten, keine unbeabsichtigten horizontalen Seitenüberläufe; notwendige Tabellen dürfen gezielt scrollen. | Offen |
| ST-40-02 | Auf beiden Bildschirmgrössen zentrale Formulare und Aktionen bedienen (Testdaten, keine PROD-Änderungen). | Eingaben, Aktionen und Dialoge per Touch erreichbar, keine abgeschnittenen Inhalte. | Offen |
| ST-54-01 | Ohne Maus Anmeldung, Inventarsuche, Ausleihe und Verkauf mit Tab, Shift+Tab, Enter, Leertaste sowie Escape durchlaufen. | Logische Fokusreihenfolge, sichtbarer Fokus, erreichbare Aktionen und steuerbare Dialoge. | Offen |
| ST-54-02 | Formularfehler, dynamische Dialoge, Überschriften und Bedienelemente mit Screenreader sowie Kontraste prüfen. | Verständliche Beschriftungen, zugängliche Meldungen, korrektes Fokusmanagement; keine WCAG-Konformität aus Teilprüfung ableiten. | Offen |

ST-41-09 bezieht sich auf die separate ausdrückliche manuelle Ergebnisbestätigung; keine einzelnen Headerwerte, Secrets oder exakte Umgebung/Commit übermittelt. ST-40 und ST-54 sind neue geplante manuelle Nachprüfungen, nicht durch Screenshots oder CI ersetzt.

### Sichtprüfung DEV-/DEMO-Umgebungskennzeichnung (22.12.2026)

Die neue DEV-Kennzeichnung soll Verwechslungen mit der Produktivumgebung vermeiden. Die bestehenden Zugriffskontrollen und die DEMO-Integrationssperren ändern sich dadurch nicht. Automatisierte Unit-Prüfungen: [umgebungsbanner.test.ts](../../tests/unit/infrastruktur/umgebungsbanner.test.ts). Die folgenden manuellen Prüfungen sind geplant; die bereitgestellte öffentliche Startseitenaufnahme belegt einen Teil der DEV-Sichtprüfung, nicht die vollständige Abnahme.

| ID | Umgebung und Handlung | Erwartetes Ergebnis | Status |
| --- | --- | --- | --- |
| ST-ENV-01 | DEV mit `clubmatiq_dev`: Anmeldung und Dashboard öffnen | Roter DEV-Hinweis oberhalb des Headers auf beiden Seiten; Inhalte unverändert | Teilnachweis: öffentlicher DEV-Startseiten-Screenshot; Anmeldung und Dashboard weiter offen |
| ST-ENV-02 | DEMO öffnen (nach regulärer Veröffentlichung des V2-Stands) | Gelber DEMO-Hinweis mit bestehendem Text; kein DEV-Banner | Offen |
| ST-ENV-03 | PROD nach ausdrücklich freigegebenem V2-Publish lesend prüfen | Weder DEV- noch DEMO-Hinweis; normale Navigation | Offen |

TEST und nicht passende Namen werden automatisiert auf fehlenden Banner geprüft. Keine Produktionskonfiguration für die Prüfung lokal nachstellen oder PROD-Daten verändern.

Am 22.12.2026 wurde ein [Screenshot der öffentlichen DEV-Startseite](../images/dev_banner.webp) mit sichtbarem rotem DEV-Banner bereitgestellt. [CI #2156](https://github.com/JenSusann/ClubMatiq/actions/runs/51039714847) nach Merge #302 erfolgreich. Die Aufnahme bestätigt weder die vollständige ST-ENV-01-Abnahme noch ST-ENV-02/03.


### V2 – Freigabe und GitHub Release (23.12.2026)

Am 23.12.2026 wurden persönliche Dokumentationsfreigabe, finale DEV-/DEMO-Nachprüfungen (HC-12, ST-212-05, ST-ENV-01/02, Footer 2.0.0) sowie Backup-/Rollback-, Index- und Mail-/Reset-Vorbereitung auf die gebündelte Rückfrage mit «ja» bestätigt. Die Bestätigung ist im Release-PR als Sammelnachweis dokumentiert; keine einzelnen Messwerte, Backup-Artefakte oder Deployment-IDs wurden vorgelegt.

| Prüfumfang | Nachweisstatus am 23.12.2026 |
|---|---|
| HC-12 (visuelle Hilfe-Nachprüfung) | Sammelbestätigung im Release-PR; keine einzelnen Bildprüfprotokolle |
| ST-212-05 (Dashboard-Vorschau) | Sammelbestätigung im Release-PR; keine neu erhobene Einzelbeobachtung |
| ST-ENV-01/02 (DEV-/DEMO-Kennzeichnung) und Footer 2.0.0 | Sammelbestätigung; vorhandener DEV-Startseiten-Screenshot; aktueller DEMO-Commit siehe Publish-Nachweis unten; genaue Deployment-ID nicht belegt |
| PROD-Backup, Indexmigrationen, Mail- und Rollback-Vorbereitung | Gemäss Sammelbestätigung vorbereitet; kein Backup-Archiv oder einzelne Prüflogs vorgelegt |
| ST-ENV-03, ST-88-18 und produktive Smoke-Tests | Bestanden gemäss schriftlicher Bestätigung 23.12.2026; Reset-Mail/Formular zusätzlich per Screenshot |

[PR #304](https://github.com/JenSusann/ClubMatiq/pull/304), [Main-CI #2160](https://github.com/JenSusann/ClubMatiq/actions/runs/51309792049) und [Release-CI #2161](https://github.com/JenSusann/ClubMatiq/actions/runs/51310904635) erfolgreich; [GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0) veröffentlicht am 23.12.2026, 11:37 MEZ auf Commit `01bae1d`. Die historischen Tabellen oben bleiben unverändert; dieses Nachtragsprotokoll dokumentiert den späteren Bestätigungsstand. Keine neue unabhängige Feldprüfung und kein neuer gemessener Testwert behauptet.

#### Netlify-Publish am 23.12.2026

| Umgebung | URL | Publiziert (MEZ) | Commit | Nachweis |
|---|---|---|---|---|
| PROD | [clubmatiq.netlify.app](https://clubmatiq.netlify.app) | 11:43 | `main@01bae1d` | Netlify-Screenshot: Published; Builds gestoppt |
| DEMO | [clubmatiq-demo.netlify.app](https://clubmatiq-demo.netlify.app) | 11:45 | `main@01bae1d` | Netlify-Screenshot: Published; Builds gestoppt |

Beide Screenshots zeigen den Release-Commit, jedoch keine vollständige Deployment-ID. Keine Abnahme der Funktionen, Datenbank oder Worker-Ausführung allein aus dem Publish-Status ableiten.

#### Produktive Funktionsabnahme am 23.12.2026

Nach dem ersten Publish wurde die produktive Variable `PASSWORD_RESET_BASE_URL` auf die öffentliche HTTPS-Origin korrigiert. Der Netlify-Scanner beanstandete deren Auftreten in Dokumentation und Quellcode; die URL ist kein Zugangsschlüssel. Nach der gezielten Ergänzung von `PASSWORD_RESET_BASE_URL` in `SECRETS_SCAN_OMIT_KEYS` meldete die Verfasserin einen erfolgreichen erneuten Build. Der globale Secrets-Scanner blieb im vorgesehenen Verfahren aktiv; keine Ausnahme für tatsächliche Zugangsdaten empfohlen. Keine Codeänderung und kein neuer Release-Tag erforderlich.

| Prüfgegenstand | Ergebnis | Nachweis |
|---|---|---|
| ST-88-18: automatischer Passwort-Reset im PROD-Zieldeployment | Bestanden | Schriftliche Sammelbestätigung nach dem Test; [Reset-Mail (12:12 MEZ)](../images/v2-passwort-reset-mail-anonymisiert.webp), [Formular](../images/v2-passwort-reset-formular.webp) und [Sicherheitsbenachrichtigung (12:13 MEZ)](../images/v2-passwort-geaendert-mail-anonymisiert.webp) |
| Passwort speichern, erneute Anmeldung mit neuem Passwort | Bestanden | Schriftliche Bestätigung |
| Login und Footer 2.0.0, ST-ENV-03 ohne DEV-/DEMO-Banner, zentrale Funktionen | Bestanden | Schriftliche Sammelbestätigung auf konkrete Rückfrage |

ST-88: 19/20 DEV am 07.12. und der zuvor zurückgestellte ST-88-18 am 23.12. in PROD bestanden; alle 20 Prüffälle sind damit über die beiden Testumgebungen abgedeckt. Dies ist keine 20/20-PROD-Neuausführung. Die Original-Screenshots bleiben privat. Die drei öffentlichen Bildnachweise sind im [README-Kapitel 4.2.12](../../README.md#4212-pilotplanung-und-gestufte-betriebsabnahme) eingebettet. Die sichtbaren Empfänger wurden dauerhaft geschwärzt, Metadaten entfernt; kein Token, keine Ziel-URL und kein Passwort erscheinen in den Aufnahmen. Keine unabhängige Online-Testausführung, genaue Deployment-ID nach dem erneuten Build oder separate Scheduled-Function-Logs vorgelegt. Die übrigen M4-/M5-Abgabepunkte bleiben getrennt.
