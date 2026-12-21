# Architecture Decision Records (ADR)

Retrospektive Rekonstruktion, 02.12.2026. Entscheidungen sind im Projekt umgesetzt bzw. dokumentiert; Alternativen und Trade-offs sind nachträgliche analytische Einordnung, keine historischen Entscheidungsprotokolle.

| ADR | Entscheidung und Kontext | Alternative / Trade-off | Nachweis |
|---|---|---|---|
| 001 | SvelteKit mit TypeScript für UI und API in einem Projekt | Separate Frontend-/Backend-Projekte: unabhängige Deployments, mehr Integrationsaufwand | [package.json](../../package.json), [README](../../README.md) |
| 002 | MongoDB für Artikel, Varianten und Vereinsdaten | Relationale Datenbank: explizite Relationen und Constraints; Dokumentmodell erfordert sorgfältige Validierung | [package.json](../../package.json), README Datenmodell |
| 003 | Serverseitige Berechtigungen und Vereinsfilter | Nur UI-Schutz ist unzureichend; zentrale Prüfungen erfordern konsequente Anwendung | [#17](https://github.com/JenSusann/ClubMatiq/issues/17), 17 dokumentierte Teilnachweise |
| 004 | Transaktionen und Versionskontrolle bei Bestandsänderungen | Einzelbuchungen ohne atomaren Abschluss riskieren Teilbuchungen; Transaktionen erhöhen Aufwand und Laufzeit | [#22](https://github.com/JenSusann/ClubMatiq/issues/22), ST-22-01–10; [#146](https://github.com/JenSusann/ClubMatiq/issues/146) |
| 005 | Vereinsbezogene Mailprovider mit SMTP, Resend und Microsoft 365 | Ein Provider wäre einfacher, aber weniger flexibel; mehrere Provider erhöhen Konfigurations- und Sicherheitsaufwand | [#63](https://github.com/JenSusann/ClubMatiq/issues/63), ST-63-01–10 |
| 006 | Vitest Unit- und Integrationstests mit kombinierter Coverage | Nur manuelle Tests sind schwer reproduzierbar; automatisierte Tests ersetzen keine Nutzerevaluation | [package.json](../../package.json), [AGENTS.md](../../AGENTS.md) |

Fachliche Bestätigung der rekonstruierten Entscheidungsgründe offen. Keine neue Architekturänderung.


---

## Risikomatrix

Stand 02.12.2026. Qualitative retrospektive Einschätzung, keine gemessenen Eintrittswahrscheinlichkeiten. Eintritt E und Auswirkung A jeweils 1 (gering) bis 3 (hoch); Score E × A. Ab 6 hoch, 3–4 mittel, 1–2 gering. Bewertungen sind Vorschläge zur fachlichen Bestätigung.

| Risiko | E | A | Score | Massnahme / vorhandener Nachweis | Restprüfung |
|---|---:|---:|---:|---|---|
| Fremde Vereinsdaten sichtbar | 2 | 3 | 6 | Serverfilter und Negativtests [#17](https://github.com/JenSusann/ClubMatiq/issues/17) | Security-Review #41 |
| Teil- oder Doppelbuchung | 2 | 3 | 6 | Transaktionen und Versionen [#22](https://github.com/JenSusann/ClubMatiq/issues/22) | Parallelitätsfälle |
| Inventur-Timeout | 2 | 3 | 6 | Hotfix-Anforderungen [#146](https://github.com/JenSusann/ClubMatiq/issues/146) | Lastnachweis und Produktionsabnahme abgleichen |
| Falsche Rabattzuordnung | 2 | 3 | 6 | Regression und fachliche Kriterien [#159](https://github.com/JenSusann/ClubMatiq/issues/159) | Offene Checkboxen prüfen |
| Mailgeheimnisse offengelegt | 2 | 3 | 6 | Verschlüsselung und Admin-Zugriff [#63](https://github.com/JenSusann/ClubMatiq/issues/63) | Security-Review |
| Datenverlust | 2 | 3 | 6 | Backup-/Restore-Skripte in package.json | Aktuellen Restore-Nachweis prüfen |
| Bedienprobleme im Ehrenamt | 3 | 2 | 6 | Journeys und geplante Nutzertests | #23–26 durchführen |
| KI erzeugt falsche Nachweise | 2 | 3 | 6 | AGENTS, Quellenprüfung, menschliche Freigabe | Stichproben und finale Review |

Risiken sind nicht als eingetreten oder vollständig behoben zu interpretieren. Verantwortlichkeit für Freigabe liegt bei der Projektleitung.

## Rollen-Audit #99 / #101 – Entwicklungsnachweis

Führendes fachliches Konzept und aktuelle Standardrollenmatrix: [Benutzer- und Berechtigungskonzept](Benutzer-Berechtigungskonzept.md). Dieser Abschnitt bleibt technischer Entwicklungsnachweis.

Konsolidiert am 11.12.2026 aus den bisherigen Rollen-Zwischendokumenten. Die folgenden Abschnitte dokumentieren historische Entwicklungsstände; frühere Übergangshinweise sind nicht als aktueller Funktionsstand zu lesen. Keine Sicherheitsfreigabe. Aktuelle Abnahme: [ST-99](../testing/System-Abnahmetestprotokoll.md#v2--issue-99-benutzerdefinierte-rollen).

### Erste geprüfte Stellen

- `hooks.server.ts`: lädt Benutzer pro Request frisch, übernimmt bisher nur `rolle`; Kassier-Seitenschutz ist rollenbasiert.
- `app.d.ts`: fünf feste Rollen; keine effektiven Rechte.
- `api/benutzer/[id]`: feste Rollenliste, Selbstschutz und Adminzählung; Zählung und Änderung nicht atomar. Sessionlöschung bei Rollenwechsel. DELETE nutzt Transaktion, Adminzählung jedoch davor.
- `api/benutzer/manuell`: feste Rollenliste.
- `lib/server/einladungen.ts`: Einladung speichert Einzelrolle.
- `+layout.server.ts`: gibt Benutzer an Client weiter.
- `dashboard/+page.server.ts`: direkte Rollenvergleiche für Kennzahlen und Adminvorschau.
- `lib/rollenVorschau.svelte.ts`: feste Rollen im Client.

### Entwurf

Eigene Profile mit ObjectId, vereinId, normalisiertem Namensschlüssel, Revision und Änderungsmetadaten. Eindeutiger zusammengesetzter Index auf vereinId und namensschluessel vor Schreibfreigabe. Option eigeneRollenAktiv nur bei explizitem true. Bestehende Standardrollen bleiben unverändert. Referenzmodell und gemeinsame Transaktionssperre pro Verein vor Zuweisungsfreigabe implementieren. Keine Aktivierung bis alle direkten Rollenprüfungen, Sessionauflösung, Einladungsannahme und Adminschutz geprüft sind. #101 erweitert später die Einzelreferenz auf eine validierte Liste; keine zweite unabhängige Autorisierungsquelle.

### Offen

Vollständiger Audit aller Seiten/API-Routen, Navigation, Einladungsannahme, Login, Session-API, Seeds, Indizes, Historie und transaktionale Schutzregeln. Diese Datei ist ein Zwischenstand, keine Sicherheitsfreigabe.


### Server-Seitenprüfung (10.12.2026)

- Administration, Mail-Einstellungen und Vereinseinstellungen: direkte Admin-Prüfung bleibt als geschützte Systemfunktion bestehen.
- QR-Code: zentrale Berechtigung `inventar:bearbeiten`.
- Bestellformulare: zentrale Berechtigung `verkauf:verwalten`.
- Dashboard: direkte Rollenabfragen für Bestands-, Ausleih-, Finanz- und Schadenskennzahlen sowie Admin-Vorschau. Vor Freigabe eigener Rollen müssen die Kennzahlen einzeln auf effektive Rechte und fachliche Datensicht geprüft werden; die Vorschau darf keine echten Rechte verändern.
- Session-Hook: individuelle Einzel- und Mehrfachzuweisungen werden bis zur vollständigen Integration abgewiesen (Regressionstests vorhanden).
- Offene Freigabebedingung: sämtliche API- und Layout-Prüfungen sowie Benutzeranlage und Einladungen auditieren. Keine Aktivierung über öffentliche Endpunkte vor Abschluss.


### API-Sichtung: 94 Endpunktdateien (10.12.2026)

Alle 94 +server.ts-Dateien unter src/routes/api wurden auf erkennbare Rollenvergleiche und zentrale Berechtigungsaufrufe gesichtet. Dies ist eine statische Bestandsaufnahme, kein vollständiger Sicherheitsnachweis.

| Bereich | Anpassungsbedarf |
| --- | --- |
| export/inventar, inventarbewertung/stichtage und [id] | Direkte Rollenlisten; fachliche Rechte definieren, Standardrollen unverändert lassen |
| inventar-uebersicht | Nur Anmeldung; Inventarleserecht erforderlich, Preisdaten gesondert prüfen |
| lieferanten | Kassier-Sonderregelung erhalten, eigene Profile explizit behandeln |
| meldungen und meldungen/[id] | Eigene Meldungen von vereinsweiter Verwaltung trennen |
| vereinskleider/mitglieder | Kassier-Datenprojektion auf fachliche Rechte abbilden |
| upload | Anmeldung allein; erlaubte Upload-Zwecke und Fachrechte prüfen |
| test-db | Nur globaler Session-Schutz; administrativen Bedarf prüfen |
| benutzer, einladungen, anmelden | Geschützte Admin-Identität und stabile Rollenreferenzen integrieren |
| rollen | Geschützte Admin-Identität, Aktivierung und Transaktionsschutz |
| übrige Fach-APIs | Vorhandene zentrale Berechtigungsaufrufe an effektive Rechte anbinden |

Vor Aktivierung: vollständige Prüfung der Handler, Datenprojektionen, Mandantenfilter und indirekten Helfer; Regression aller Standardrollen; direkte API-Tests mit leeren, eingeschränkten und fremden Profilen. Öffentliche Authentifizierungsendpunkte bleiben Gegenstand des separaten Release-Sicherheitsaudits. Eigene Rollen bleiben bis zur Integration gesperrt.

### Schadensmeldungen und Uploads

GET/POST von Schadensmeldungen und Foto-Upload verlangen Inventarleserecht; vereinsweite Sicht und Statusbearbeitung verlangen Inventarbearbeitungsrecht. Die bisherigen fünf Standardrollen behalten damit ihre bisherige Funktion. Eigene Profile bleiben weiterhin im Session-Hook gesperrt. Die fachliche Zuordnung ist vor Freigabe mit der UI abzugleichen.

### Lieferanten und Mitgliedersuche

Explizite Profilrechte ersetzen die Standardrollenprüfung in diesen Endpunkten. Lieferanten: Inventarleserecht erlaubt nur ID/Name, Stammdatenrecht erlaubt vollständige Daten und Änderungen. Standardrollen behalten ihre bisherigen Zugriffsregeln. Mitgliedersuche: Finanzleserecht erforderlich; bei eigenen Profilen werden Erstbezugsrabatte und Riegen nur mit Verkaufs- oder Mitgliederverwaltungsrecht ausgegeben. Eigene Profile bleiben bis zur vollständigen Integration gesperrt.

### Standardrollen und UI-Kontext

Der Session-Hook kennzeichnet Standardrollen ausdrücklich. Dadurch werden deren berechnete Rechte nicht mit expliziten Profilrechten verwechselt (insbesondere Kassier-Projektionen und Lieferantenzugriff). Das Layout liefert serverseitig ermittelte Rechte und die Profilkennzeichnung an die UI; diese Daten sind keine Autorisierungsquelle. Eigene Profile bleiben gesperrt.

### Dashboard und Navigation

Eigene Profile erhalten Kacheln, Navigation und Kennzahlen anhand expliziter Rechte. Unbekannte Seiten und Administration sind in der Profilnavigation standardmässig verborgen. Standardrollen und deren Vorschau bleiben unverändert. Kennzahlenabfragen werden serverseitig getrennt nach Inventar, Ausleihen, Meldungen, Verkauf, Inventur und Finanzen gesteuert. Die Profilanmeldung bleibt bis zum vollständigen API- und Seitenaudit gesperrt.

### Zentrale API-Berechtigungen

Die bestehenden zentralen Prüfungen `hatBerechtigung` und `pruefeBerechtigung` berücksichtigen explizite serverseitige Profilrechte am Session-Benutzer. Leere Profilrechte verweigern alle Aktionen, geschützte Administrationsrechte bleiben nicht delegierbar. Ohne Profilrechte gelten unverändert die Standardrollen. Der Hook setzt noch keine Profilrechte und verweigert weiterhin Profilanmeldungen. Direkte Rollenprüfungen und Seitenzugriffe müssen vor Freigabe separat geprüft werden.

### Direkte Seitenaufrufe

Explizite Profilrechte werden im Hook gegen eine geschlossene Seiten-Allowlist geprüft. Unbekannte und administrative Seiten bleiben gesperrt; Standardrollen bleiben unverändert. Preisänderungen erfordern vorläufig Finanzverwaltung, Stammdaten-Mitglieder und Rabatte ihre jeweiligen Fachrechte. Die Zuordnung muss vor Aktivierung mit den jeweiligen APIs abgeglichen werden. Profilanmeldungen bleiben gesperrt.

### Aktionssichtbarkeit

Inventar, Ausleihen und Schadensmeldungen verwenden für eigene Profile explizite Fachrechte statt Standardrollen. Die Navigation bietet Finanzprofilen einen direkten Verrechnungslink; Standardnavigation bleibt unverändert. Weitere Aktionsseiten und die serverseitigen Prüfungen bleiben vor Profilaktivierung zu auditieren.

### Inventur und Verrechnung – Aktionsrechte

Eigene Profile erhalten Inventurerstellung, Zählung und Abschluss getrennt nach den vorhandenen API-Fachrechten. Finanzänderungen und Buchhaltungsabgleich werden separat in der Verrechnung eingeschränkt. Standardrollen behalten ihre bisherige UI. Weitere manuelle Prüfung der Dialoge und API-Zuordnungen vor Aktivierung erforderlich.

### Rollenverwaltung UI

Administrationsseite mit geschütztem Server-Load, Profilübersicht, CRUD, Vorlagen und gruppierten delegierbaren Rechten. Deaktivierte Vereine erhalten den API-Hinweis; keine Aktivierung oder Zuweisung durch diese UI. Abhängigkeiten werden serverseitig validiert. Manuelle Abnahme ausstehend.

### Zuweisung – Übergangsschutz

Manuelle Benutzeranlage und Einladung lehnen Profilfelder ausdrücklich ab, bis die Zuweisung transaktional und die Session-Auflösung vollständig integriert sind. Profilbezogene Einladungen dürfen nicht als Standardrolle angenommen werden. Rollen-API schliesst explizite Profilrechte auch bei einer Admin-Basisrolle aus. Diese Schutzmassnahmen sind keine Freigabe der Zuweisungsfunktion.

### Zuweisungsgrundlage

Gemeinsame transaktionsgebundene Referenzprüfung mit Vereinsfilter und erneuter Validierung gespeicherter Rechte, sichere Basisrolle Mitglied und Audit der alten/neuen Zuweisung. Noch nicht an öffentliche Schreibendpunkte angeschlossen; Übergangsschutz bleibt aktiv.

#### Nachprüfung: Inventarwerte
Eigene reine Inventar-Leseprofile erhalten keine Einzelwerte, Inventarwerte oder Preisfehlt-Indikatoren in den drei Inventar-Leseendpunkten. Inventarbearbeitung benötigt Einzelwerte für bestehende Formulare; Finanzleserechte erlauben ebenfalls die Anzeige. Standardrollen bleiben unverändert. Weitere finanzielle Datenpfade und UI-Darstellung sind vor Freigabe zu prüfen.

#### Datenbankdiagnose
`/api/test-db` erfordert neu einen angemeldeten Standardadministrator. Anonyme Anfragen und Profilkonten erhalten keinen Datenbankstatus; die Diagnose wird bei fehlender Berechtigung nicht ausgeführt. Diese Einschränkung betrifft bewusst auch bisherige Standardrollen ohne Administratorrechte.

#### Fehlerzustände der Rollenoberfläche
Bei unbekanntem Aktivierungsstatus wird keine Aktivierung oder Deaktivierung angeboten. Ein erneuter Abruf ist möglich; nach fehlgeschlagenen Änderungen wird der Status erneut abgefragt. Die Benutzerverwaltung setzt die technische Zuweisungsfreigabe bei jedem Abruf zunächst auf false. Manuelle Browser-Abnahme steht aus.

#### Mandantenbindung der Session
Der Hook verlangt eine nichtleere Vereins-ID der Session und lädt den aktiven Benutzer ausschliesslich innerhalb dieses Vereins. Abweichende oder fehlende Vereinszuordnungen führen zur Verwerfung des Cookies ohne Rechteauflösung oder Aktivitätsverlängerung. Bestehende Sessions ohne Vereins-ID müssen neu angemeldet werden.

#### Artikelbezogenes Lagerjournal
Die Antwort verwendet eine explizite Freigabeliste statt Dokument-Spread. Technische Vereins-ID und unbekannte Zusatzfelder werden nicht ausgegeben. Die bestehenden Journal- und Suchfelder einschliesslich Benutzer- und Vorgangsreferenzen bleiben erhalten. Ein Regressionstest prüft auch künstlich ergänzte vertrauliche Felder.

#### Inventaroberfläche ohne Wertberechtigung
Eigene Rollen ohne Finanzlese- oder Inventarbearbeitungsrecht sehen keine Wertkennzahlen oder Preisspalten in Übersicht und Detail. Fehlende API-Werte werden defensiv behandelt. Standardrollen behalten die bisherige Darstellung. Browser-Abnahme ausstehend.


#### Getrennte Inventur- und Exportrechte

Offener Inventurstatus und Zählberechtigung werden getrennt ausgewertet. Profile mit Abschlussrecht können ohne Zählrecht abschliessen und zurücksetzen; Zählfelder bleiben gesperrt. Offene Inventuren ohne Abschlussrecht werden nicht als storniert bezeichnet. Der Inventar-CSV-Export verlangt bei eigenen Profilen wie die API `finanzen:lesen`; Standardrollen bleiben unverändert. Manuelle UI-Abnahme ausstehend.


#### Ausleihen: Lesen und Verwalten

Eigene Profile mit `ausleihen:lesen` erhalten die Übersicht ohne Erfassungs- und Rückgabeaktionen. Ohne `inventar:lesen` wird die Inventar-API nicht abgefragt; Artikel- und Grössenreferenzen werden ersatzweise als IDs angezeigt. Neue Ausleihen benötigen in der UI zusätzlich Inventar-Leserecht für die Artikelauswahl; Rückgaben bleiben mit Verwaltungsrecht möglich. Die API-Rechte werden nicht erweitert. Manuelle Abnahme und Verbesserung der Namensanzeige ohne Inventarrecht ausstehend.


#### Ausleihreferenzen

GET /api/ausleihen löst ausschliesslich referenzierte Artikel und Grössen des eigenen Vereins mit Namensprojektion auf. Die Antwort verwendet eine Feld-Allowlist. Die Übersicht benötigt keine Inventar-API mehr. Fehlende Referenzen bleiben unbekannt. Regressionstest prüft Vereinsfilter und interne Felder.

### Integrationsstand 11.12.2026 (ersetzt frühere Übergangshinweise)

- Einzelprofile sind an Benutzeranlage, dedizierten Rollenwechsel, Einladungsanlage und Einladungsannahme angebunden. Profilrechte werden bei Anmeldung und pro Request serverseitig aufgelöst. Die technische Freigabe bleibt vereinsbezogen und standardmässig aus.
- Zuweisungen erfordern aktive Rollenfunktion, technische Freigabe, gültige Einzelreferenz und Mitglied als Basisrolle. Rückwechsel auf Standardrollen ist auch ohne aktive Rollenfunktion möglich; Sessions werden widerrufen.
- Einladungsanlage prüft Konflikte erneut innerhalb der Rollentransaktion; Annahme prüft Profil und Freigabe erneut. Unbekannte Standardrollen werden bei Anmeldung und Einladungsannahme abgewiesen.
- Offen: echte MongoDB-Tests der Profil-Lebenszyklen, vollständige Prüfung der Fach-APIs und UI, Seeds, kontrollierte Freigabe und manuelle Abnahme. Keine Sicherheitsfreigabe.


## #99 – Feingranulare Berechtigungen (Anforderung)

Anforderung 11.12.2026: einzelne Funktionskacheln separat delegierbar machen. Keine Freigabe neuer Rechte ohne API- und Seitenschutz.

### Vereinskleider
| Kachel | Vorgesehenes Recht |
|---|---|
| Bestellformulare | kleiderformulare:verwalten |
| Preiskorrekturen | preiskorrekturen:verwalten |
| Verkauf erfassen | kleiderverkauf:erfassen |
| Bestellungen | kleiderbestellungen:verwalten |
| Retouren | kleiderretouren:verwalten |
| Verrechnung | finanzen:lesen / finanzen:verwalten |
| Kleiderbestand | kleiderbestand:lesen |
| Bestellbedarf | kleiderbestellbedarf:lesen |
| Lieferantenbestellungen | kleiderlieferantenbestellungen:verwalten |
| Verkaufshistorie | kleiderhistorie:lesen |

### Administration
Benutzer lesen, eingeschränkt einladen und Stammdaten bearbeiten separat. Keine Rollenvergabe, Adminänderung, Passwortübernahme oder Sessionübernahme durch delegierte Benutzerverwaltung. Vereinsprofil und E-Mail-Konfiguration separat; keine Ausgabe gespeicherter Geheimnisse. Rollenverwaltung und technische Freigabe bleiben geschützten Standardadmins vorbehalten.

### Umsetzung und Abnahme
- Bestehende Standardrollen unverändert erhalten; bestehende Profilrechte explizit migrieren, keine stillschweigende Erweiterung.
- Pro Kachel Seitenzugriff, Navigation, Vorschau, API-Methoden und Datenprojektionen gemeinsam prüfen.
- Gemeinsam verwendete APIs nur mit erforderlicher Minimalprojektion freigeben.
- Positive und negative Tests pro Recht, direkte API-Aufrufe, Mandantentrennung und Eskalationsschutz.
- Bis zur vollständigen Umsetzung keine neuen Rechte in delegierbare Liste aufnehmen.



## Artikelbezogene Massenpreiskorrektur (#206)

### Architektur

Die Oberfläche /vereinskleider/preiskorrekturen verwendet die API /api/vereinskleider/preiskorrekturen mit den Endpunkten vorschau, vorbereiten, ausfuehren, status und zukunftspreise. Die serverseitigen Module vereinskleider-preiskorrektur* trennen historische Preisermittlung, Belegzuordnung, Buchungsplan, offene Verkäufe, Teilrechnungssaldi und Gutschriften.

### Ablauf und Datenintegrität

1. Vorschau: historische Verkäufe anhand Artikel, Grösse, Preis und Zeitraum auswählen; Nettodifferenz aus historischen Rabattinformationen berechnen. Unklare Zuordnungen nicht buchen.
2. Vorbereitung: Fingerabdruck und Ausschlüsse prüfen; Auftrag und Buchungsplan mandantengebunden speichern.
3. Ausführung: ausdrückliche Bestätigung, erneute Prüfung der Datenbasis und transaktionale Buchung. Dieselbe Auftrags-ID darf keine zweite Gutschrift erzeugen.
4. Status: Auftrag anhand ID im Sitzungsverein abrufen. Gutschrift-PDF über ursprüngliche Rechnungs-ID und Gutschrift-ID öffnen.
5. Zukunftspreise: separate Bestätigung und Prüfung der bisherigen Preise; nur mit Finanz- und Inventarbearbeitungsrecht.

Collection vereinskleider_preiskorrekturauftraege speichert Auftragsstatus, Plan und Referenzen. Gutschriften vom Typ preiskorrektur enthalten Positionskorrekturen und Auftragsreferenz. Offene und teilweise verrechnete Verkäufe führen Korrekturhistorien. Originalrechnungen bleiben erhalten. Keine Lagerbewegung und keine automatische Auszahlung.

### Grenzen

Automatische Nachbelastungen bei Preiserhöhungen sind nicht Bestandteil der Buchung. Nicht eindeutig rekonstruierbare historische Rabatte, Belegzuordnungen und Korrekturketten müssen vor Buchung geklärt werden. Bei veralteter Vorschau neuen Auftrag vorbereiten. Bei unklarem Netzwerkresultat zuerst Auftragsstatus prüfen.

### Release und Betrieb

- CI inklusive kombinierter Coverage unverändert bestehen.
- DEV-Seed zunächst ohne Apply prüfen; erst danach gezielt anwenden. Kein Reset ohne ausdrückliche Freigabe.
- ST-206 in DEV durchführen und tatsächliche Ergebnisse dokumentieren.
- PR #211 erst nach erfolgreicher Abnahme integrieren.
- DEMO-Seed und DEMO-Abnahme vor Veröffentlichung V2.0.0 durchführen.
- Vor produktiver Veröffentlichung Backup und bestehende Release-Checkliste beachten.

Historischer Planungsstand: Abnahme damals offen. Aktueller Nachweis: [ST-206](../testing/System-Abnahmetestprotokoll.md#st-206--artikelbezogene-massenpreiskorrektur), DEV 20/20 gemäss dokumentierter Ergebnisbestätigung, DEMO offen. Keine produktiven Datenänderungen durch diese Dokumentation.

