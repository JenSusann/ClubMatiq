# Release-Management

## Versionierung

Semantic Versioning: MAJOR für inkompatible Änderungen, MINOR für kompatible Funktionen, PATCH für kompatible Fehlerkorrekturen. Vorabversionen mit -beta.1 oder -rc.1. Roadmap-Zielnummern sind vorläufig.

`package.json` ist die zentrale Versionsquelle; Vite übernimmt die Version beim Build in die globale Footer-Anzeige. Versionsänderungen vor Freigabe mit `npm version <version> --no-git-tag-version` durchführen und Lockfile mitführen. Ein Versionswechsel allein ist keine Freigabe.

## Branch- und Statusstrategie

### Branches

- `main`: stabiler, produktiv einsetzbarer Stand.
- `develop/vX.Y.Z`: getrennte Entwicklungsstände der Zielversionen; bestehende Branches `develop/v2.0.0` und `develop/v3.0.0` weiterverwenden, weitere bei Bedarf erstellen.
- `feature/issue-XX-beschreibung`: einzelne Funktionen, ausgehend vom jeweiligen Versionsbranch.
- `docs/...`: Dokumentationspakete vom jeweiligen Zielversionsbranch.
- `hotfix/issue-XX-beschreibung`: dringende Korrekturen ausgehend von main.

### Ablauf

1. Issue gemäss priorisierter Roadmap auswählen; Abhängigkeiten prüfen und Zielmeilenstein gemäss bestätigter Planung synchronisieren.
2. Feature Branch vom geeigneten Entwicklungsstand erstellen; Commits mit Issue-Referenz versehen.
3. Implementieren, Unit- und Integrationstests sowie CI ausführen.
4. Manuelle Abnahme durchführen und im Abnahmetestprotokoll dokumentieren.
5. Feature per Pull Request in den Zielversionsbranch übernehmen; Nach bestätigter Abnahme und Dokumentation Issue schliessen und mit `Ready for Release` kennzeichnen.
6. Vor Release frühere Versionen und Hotfixes integrieren, Konflikte lösen und Regressionstests ausführen.
7. Zielversion nach erfolgreicher Abnahme in main übernehmen, Version taggen und GitHub Release erstellen. Tatsächlich veröffentlichte Issues von `Ready for Release` auf `Released` umkennzeichnen.

### Statuslabels

- `In Development`: Umsetzung läuft.
- `Ready for Testing`: bereit zur Abnahme.
- `Ready for Release`: geschlossen, abgenommen, dokumentiert und in den Zielbranch gemergt, noch nicht veröffentlicht.
- `Released`: geschlossen und veröffentlicht.

Je Issue nur einen dieser Status verwenden. Bestehende fachliche Labels bleiben erhalten. Issues erst nach bestätigter Abnahme und Merge schliessen; Zielmeilenstein beibehalten. Der Release-Status bleibt vom Issue-Abschluss getrennt.

### Produktionsschutz

Produktionsdeployment ausschliesslich aus dem freigegebenen Stand von main bzw. Release-Tags. Entwicklungsbranches nur mit separater Testumgebung und Testdaten betreiben. Datenbankmigrationen auf Kompatibilität und Rückrollbarkeit prüfen. Hotfixes aus main in alle aktiven Versionsbranches übernehmen. Spätere Versionsbranches regelmässig mit freigegebenen Vorgängerversionen synchronisieren; keine späteren Funktionen in frühere Releases übernehmen.

## Release-Freigabe

Für den Ablauf oben gilt ergänzend: Versionsnummer und Lockfile konsistent setzen, Changelog aktualisieren, [Freigabecheckliste](Release-Checkliste.md) erfüllen und einen unveränderlichen Tag auf den geprüften Commit setzen. Deployment anschliessend prüfen; Commit, Tag, URL und Testnachweis dokumentieren.

## Umgebungen

Lokale Entwicklung, Preview, separat eingefrorene Evaluation mit getrennten Testdaten und stabile Produktion. Keine produktiven Daten in Evaluation kopieren. Die separate Demo ist eingerichtet; siehe [Demo-Betrieb](../betrieb/Demo-Betrieb.md). Bei Fehlern Rollback auf geprüften Stand unter Beachtung der Datenbankmigrationen.

## Planung

[Roadmap](ROADMAP.md), [Changelog](CHANGELOG.md), [Freigabecheckliste](Release-Checkliste.md). Projektmeilensteine M1–M5 und Release-Meilensteine getrennt nutzen. v1.0.0 verweist organisatorisch auf M1–M5. Stand 15.12.2026: V1.0.1 veröffentlicht und in V2/V3 integriert; alle 11 V2-Entwicklungsissues geschlossen. Aktuelle Zielversionen und Issue-Zuordnungen stehen in der Roadmap; GitHub ist führend. Zielversionen bleiben Planungswerte; tatsächliche Versionsnummern folgen der SemVer-Prüfung vor Freigabe.

## Automatisierung

GitHub Actions automatisiert Qualitätsprüfungen; erfolgreiche CI-Läufe sind im Pilotbetrieb und Systemabnahmetestprotokoll dokumentiert. MongoDB-Integrationstests benötigen eine getrennte Testdatenbank und geeignete Geheimnisverwaltung. Release-Erstellung erst nach erfolgreicher Prüfung und ausdrücklicher Freigabe; keine automatische Freigabe allein aufgrund eines Pushs. Die Freigabe bleibt eine separate Entscheidung.

## Branch-Schutz und GitHub Rulesets

Seit dem 27.11.2026 werden der stabile Hauptbranch und die
Versionsbranches durch aktive GitHub Rulesets geschützt.

| Ruleset | Zielbranches | ID |
| --- | --- | --- |
| Main Branch Protection | main | 28268526 |
| Development Branch Protection | develop/**/* | 28268682 |

### Verpflichtende Schutzregeln

- Schutz vor Löschung.
- Schutz vor Force Pushes.
- Änderungen ausschliesslich über Pull Requests.
- Erfolgreiche Status Checks vor dem Merge.
- Aktueller Stand des Zielbranches vor dem Merge.
- Auflösung aller Review-Konversationen.
- Keine regulären Bypass-Ausnahmen.
- Keine zusätzliche verpflichtende Personenfreigabe
  während der Einzelentwicklung.

### Verpflichtende CI-Prüfungen

- Code Quality & Tests
- Integration Tests & Coverage
- Combined Coverage

Die Prüfungen werden auch bei reinen Dokumentationsänderungen
in Pull Requests ausgeführt. Netlify-Prüfungen und der
tagbasierte Release-Job sind keine verpflichtenden Status Checks.

Neue Versionsbranches dürfen ohne vorgängige Status Checks
erstellt werden. Feature Branches bleiben ungeschützt.

### Verifikation

Am 27.11.2026 wurden beide Rulesets mittels GitHub API
als aktiv bestätigt. Die effektiven Schutzregeln wurden
für main, develop/v2.0.0 und develop/v3.0.0 nachgewiesen.

## V2.0.0 – vereinbarte Abschlussreihenfolge (15.12.2026)

1. Entwicklung abschliessen (11/11 Issues geschlossen).
2. Hilfe-Center vervollständigen (Bildunterstützung, Artikel, Screenshots).
3. Dokumentation und Evaluation vorbereiten (Testpläne, Roadmap, Nachweise, Links).
4. Sicherheit und Qualität prüfen (API-Audit, Vereinsisolation, Rechte, Abhängigkeiten, DEV-Abnahme, CI und Regression).
5. Release: DEMO veröffentlichen und abnehmen, Produktionsbackup und Migration vorbereiten, PROD nach Freigabe veröffentlichen und abnehmen, Release und Meilenstein abschliessen.
6. ZHAW-Projektabschluss: Usability-Evaluation, Reflexion, M3/M4 und Abgabedokumentation.

Dokumentationsarbeiten dürfen bei fehlenden Screenshots vorgezogen werden; offene Hilfe-Center-Arbeiten bleiben Freigabevoraussetzung. Kein produktives Deployment ohne ausdrückliche Freigabe. Details in der [Release-Checkliste](Release-Checkliste.md).

### Stand 21.12.2026 – Release-Kandidat und Dokumentationsfreigabe

12/12 V2-Entwicklungsissues geschlossen. Hilfe-Bildumfang ausdrücklich abgeschlossen (95 Bilder), Security-Audit #41 fachlich abgeschlossen. Der in PR #276 integrierte V1.0.1-Hotfix wurde mit dem Main-Stand abgeglichen; bei der Angleichung der Commit-Historien bleibt der neuere V2-Inhalt erhalten. Versionsdateien werden für den Kandidaten auf 2.0.0 gesetzt. Vor einem Merge nach main erfolgt die persönliche redaktionelle Prüfung und Überarbeitung der gesamten Dokumentation. Finale CI, Regression und DEMO-Abnahme bleiben offen; Tag, Release und PROD-Veröffentlichung erst nach Freigabe. V3 bleibt ein separater Entwicklungsstand.


### Stand 22.12.2026 – voraussichtlicher Abgabestand

V2.0.0 ist der voraussichtliche ZHAW-Abgabestand. Die persönliche Dokumentationsprüfung und ausdrückliche Freigabe vor dem Merge nach main bleiben verbindlich. CI #2156 am Entwicklungs-Integrationscommit `70efb0f` ist erfolgreich; die endgültige Release-Regression, Veröffentlichung und Nachweise bleiben gemäss [Release-Checkliste](Release-Checkliste.md) offen. V2.1.0 und spätere Produktversionen folgen erst nach der Abgabe.


### Stand 23.12.2026 – GitHub Release V2.0.0

[PR #304](https://github.com/JenSusann/ClubMatiq/pull/304) freigegeben und gemergt. Main und Release-Tag zeigen auf Commit `01bae1dddc5d6e43f1f268a156df6e45d33c2486`; [Main-CI #2160](https://github.com/JenSusann/ClubMatiq/actions/runs/51309792049) und [Release-CI #2161](https://github.com/JenSusann/ClubMatiq/actions/runs/51310904635) erfolgreich. [GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0) veröffentlicht, alle drei Coverage-Berichte verfügbar. Zwölf V2-Issues sind Released. Die Netlify-Veröffentlichungen auf `main@01bae1d` sind durch die am 23.12.2026 bereitgestellten Screenshots belegt: [PROD](https://clubmatiq.netlify.app) 11:43 MEZ, [DEMO](https://clubmatiq-demo.netlify.app) 11:45 MEZ; automatische Builds in beiden Projekten gestoppt. Nach Korrektur der produktiven Reset-URL und einem erfolgreichen erneuten Build bestätigte die Verfasserin am 23.12.2026 die produktiven Smoke-Tests einschliesslich ST-ENV-03 und ST-88-18 als bestanden. Die Reset-E-Mail um 12:12 MEZ, das Reset-Formular und die Sicherheitsbenachrichtigung um 12:13 MEZ vom 23.12. wurden mit anonymisierten Bildnachweisen belegt; die weitere Funktionsprüfung wurde schriftlich bestätigt. Exakte Deployment-ID des erneuten Deployments und separate Worker-Logs wurden nicht übermittelt. Nicht benötigte Branches erst nach nachgewiesener Integration bereinigen; V3 bleibt separat.
