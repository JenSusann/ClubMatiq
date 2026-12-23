# ClubMatiq – Benutzer- und Berechtigungskonzept

ZHAW · Prototyping HS2026 · Stand 23.12.2026

Fortschreibung des ursprünglichen Word-Konzepts (Version 1.1, 18.11.2026). Technische Grundlage: [V2-Integrationscommit 70efb0f](https://github.com/JenSusann/ClubMatiq/commit/70efb0f640f82d3a5635c54e8fa2b2c286a6b357); [CI #2156](https://github.com/JenSusann/ClubMatiq/actions/runs/51039714847) erfolgreich. [GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0) einschliesslich #99 und #295 ist seit 23.12.2026 veröffentlicht; produktive Sicherheits- und Profilfreigabe bleiben ausdrücklich separat. Die V1-Nachweise bleiben separat erhalten.

## 1. Ziel und Ausgangslage

ClubMatiq verwaltet Vereinsinventar, Ausleihen, Inventuren und Vereinskleider. Das rollenbasierte Zugriffskonzept (RBAC) verfolgt Datenschutz durch Vereinsisolation, Datensicherheit durch serverseitige Autorisierung und Benutzerfreundlichkeit durch rollenbezogene Navigation. Es gilt das Prinzip minimal notwendiger Rechte. Sichtbarkeit im Client ist keine Autorisierungsquelle.

## 2. Benutzerrollen

| Standardrolle | Aufgabe und Grenzen |
|---|---|
| Administrator (`admin`) | Vereins- und Benutzeradministration, alle zentralen Standardrechte; erster Benutzer eines neu registrierten Vereins. |
| Materialverantwortliche (`materialverantwortlich`) | Operative Inventar-, Ausleih-, Inventur-, Stammdaten- und Verkaufsverwaltung sowie zentrale Finanzrechte; keine Inventarbewertung, keine geschützte Rollen-/Benutzer-/Vereinsverwaltung und kein zentrales Mitgliederverwaltungsrecht. |
| Kassier/in (`kassier`) | V2 #79: Inventar und Inventur lesen, Finanzen und Buchhaltungsabgleich verwalten; keine operativen Lagerbuchungen oder geschützte Administration. |
| Leitende (`leiter`) | Inventar lesen, Ausleihen verwalten, Inventuren lesen und zählen; keine Inventurabschlüsse oder zentrale Verkaufsverwaltung. |
| Mitglieder (`mitglied`) | Inventar lesen; eigene Schadensmeldungen über die dafür vorgesehenen Regeln; keine allgemeinen Schreib- oder Adminrechte. |

V1 besitzt vier Standardrollen; Kassier/in ist eine V2-Erweiterung. Eigene Rollen sind vereinsbezogene Profile und keine zusätzlichen globalen Standardrollen.

## 3. Berechtigungsmatrix

Die folgende Matrix wurde direkt aus `rollenBerechtigungen` in [berechtigungen.ts](../../src/lib/server/berechtigungen.ts) am genannten Entwicklungscommit abgeleitet. Sie enthält die 21 explizit zugewiesenen Standardrechte, nicht jede effektive API-Sonderregel oder abgeleitete Einzelberechtigung.

| Recht | Admin | Material | Kassier | Leiter | Mitglied |
|---|---|---|---|---|---|
| `inventar:lesen` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `inventar:bearbeiten` | ✓ | ✓ | – | – | – |
| `ausleihen:lesen` | ✓ | ✓ | – | ✓ | – |
| `ausleihen:verwalten` | ✓ | ✓ | – | ✓ | – |
| `stammdaten:verwalten` | ✓ | ✓ | – | – | – |
| `benutzer:verwalten` | ✓ | – | – | – | – |
| `rollen:lesen` | ✓ | – | – | – | – |
| `rollen:erstellen` | ✓ | – | – | – | – |
| `rollen:bearbeiten` | ✓ | – | – | – | – |
| `rollen:loeschen` | ✓ | – | – | – | – |
| `verein:verwalten` | ✓ | – | – | – | – |
| `inventur:lesen` | ✓ | ✓ | ✓ | ✓ | – |
| `inventur:erstellen` | ✓ | ✓ | – | – | – |
| `inventur:zaehlen` | ✓ | ✓ | – | ✓ | – |
| `inventur:abschliessen` | ✓ | ✓ | – | – | – |
| `rabatte:verwalten` | ✓ | ✓ | – | – | – |
| `mitglieder:verwalten` | ✓ | – | – | – | – |
| `verkauf:verwalten` | ✓ | ✓ | – | – | – |
| `finanzen:lesen` | ✓ | ✓ | ✓ | – | – |
| `finanzen:verwalten` | ✓ | ✓ | ✓ | – | – |
| `buchhaltungsabgleich:verwalten` | ✓ | ✓ | ✓ | – | – |

Legende: ✓ explizit zugewiesen; – nicht explizit zugewiesen. Die tatsächliche Prüfung erfolgt über `rechteEnthalten`, `hatBerechtigung` und `pruefeBerechtigung`. Beispielsweise werden bei Standardrollen feinere Inventarrechte aus Inventarbearbeitung, Stammdatenrechte aus Stammdatenverwaltung und Kleiderrechte aus Verkaufs- bzw. Finanzrechten abgeleitet. Einzelne fachliche Endpunkte besitzen zusätzliche Regeln. Inventarbewertung (Lesen, Speichern, Exportieren) ist bei Standardrollen ausschliesslich Admin und Kassier vorbehalten; Materialverantwortliche erhalten diese Rechte nicht über ihre Finanzrechte. Die Matrix ist kein vollständiger Endpunkt-Sicherheitsnachweis.

### Feingranularer Rechtekatalog (#99)

Der Typ `Berechtigung` enthält 120 Schlüssel im Stand 70efb0f. Die folgende vollständige technische Liste wurde aus dem Typ generiert; die 120 Schlüssel sind nicht mit der Zahl der in der Oberfläche einzeln auswählbaren Rechte gleichzusetzen. Geschützte und historische Sammelrechte werden gesondert behandelt.

| Namensraum | Aktionen |
|---|---|
| `inventar` | `lesen`, `bearbeiten`, `loeschen`, `exportieren`, `erstellen`, `archivieren` |
| `qr` | `erstellen` |
| `ausleihen` | `lesen`, `verwalten`, `erfassen`, `rueckgabe` |
| `stammdaten` | `verwalten` |
| `lagerorte` | `lesen`, `erstellen`, `bearbeiten`, `loeschen` |
| `groessen` | `lesen`, `erstellen`, `bearbeiten`, `loeschen` |
| `lieferanten` | `lesen`, `erstellen`, `bearbeiten`, `loeschen` |
| `riegen` | `lesen`, `erstellen`, `bearbeiten`, `zuordnen`, `zuordnung_entfernen` |
| `mitglieder` | `lesen`, `erstellen`, `bearbeiten`, `status`, `importieren`, `erstbezug`, `verwalten` |
| `rabatte` | `lesen`, `erstellen`, `bearbeiten`, `verwalten` |
| `kategorien` | `lesen`, `erstellen`, `bearbeiten`, `loeschen` |
| `rollen` | `lesen`, `erstellen`, `bearbeiten`, `loeschen` |
| `benutzer` | `verwalten`, `lesen`, `bearbeiten`, `einladen` |
| `verein` | `verwalten`, `bearbeiten` |
| `mail` | `verwalten`, `lesen`, `testen` |
| `inventur` | `lesen`, `erstellen`, `loeschen`, `korrigieren`, `stornieren`, `zaehlen`, `abschliessen` |
| `meldungen` | `lesen`, `erfassen`, `alle_lesen`, `bearbeiten` |
| `inventarbewertung` | `lesen`, `speichern`, `exportieren` |
| `verkauf` | `verwalten` |
| `kleiderformulare` | `verwalten`, `lesen`, `erstellen`, `bearbeiten`, `loeschen`, `pdf`, `stand_speichern` |
| `preiskorrekturen` | `verwalten`, `lesen`, `vorbereiten`, `buchen`, `loeschen`, `zukunftspreise` |
| `kleiderverkauf` | `erfassen`, `rabatt` |
| `kleiderbestellungen` | `verwalten`, `lesen`, `uebergabe`, `preisfestlegung`, `stornieren`, `exportieren` |
| `kleiderretouren` | `verwalten`, `lesen`, `erfassen` |
| `kleiderbestand` | `lesen`, `einkaufspreise_lesen`, `preise_bearbeiten` |
| `kleiderbestellbedarf` | `exportieren`, `lesen` |
| `kleiderhistorie` | `exportieren`, `pdf`, `lesen` |
| `kleiderlieferantenbestellungen` | `verwalten`, `lesen`, `erstellen`, `bearbeiten`, `loeschen`, `bestellen`, `wareneingang`, `exportieren` |
| `finanzen` | `lesen`, `rechnung_erstellen`, `zahlung_erfassen`, `zahlung_korrigieren`, `gutschrift_bearbeiten`, `rabatt_korrigieren`, `verwalten` |
| `buchhaltungsabgleich` | `verwalten` |

Die delegierbare Liste und Voraussetzungen stehen in [rollenprofile.ts](../../src/lib/server/rollenprofile.ts). Geschützte Rechte `benutzer:verwalten` und `verein:verwalten` sind nicht delegierbar. Eingeschränkte Benutzer-, Vereins- und Mailrechte sind davon zu unterscheiden. Schreibrechte verlangen je nach Funktion passende Leserechte; Ausleiherfassung und Meldungserfassung benötigen zusätzlich Inventarlesen. Bestehende breite Altberechtigungen können definierte feinere Rechte einschliessen. Neue Zuweisungen gesperrter Altberechtigungen werden serverseitig abgewiesen; neue Standardrollenkopien verwenden die expliziten Einzelrechte. Massgebend sind die Validierung und Vorlagen in rollenprofile.ts. Für Profile gelten nicht automatisch alle Standardrollen-Ableitungen.

## 4. Benutzerverwaltung und Lebenszyklus

- Registrierung: Vereinsname, persönliche Angaben, E-Mail und Passwort validieren; mindestens zwölf Zeichen bei Registrierung, Argon2id-Hash, global eindeutiger E-Mail-Index. Verein, erster Admin und Session werden transaktional erstellt.
- Benutzerübersicht: vereinsbezogene Stammdaten, Rolle und Aktivstatus; keine Passwort-Hashes ausgeben. Die geschützte Vollverwaltung bleibt Standardadmins vorbehalten. Lesen, Bearbeiten und Einladen sind separat delegierbar und unterliegen den jeweiligen serverseitigen Grenzen. Rollenprofil-Zuweisung und geschützte Administratoroperationen sind hiervon getrennt.
- Einladungen: vereinsbezogene, zeitlich begrenzte gehashte Tokens, Status und vorgesehene Rolle. Versand über konfigurierte Vereins-Mailprovider (SMTP, Resend, Microsoft 365); Konflikte und Berechtigungen bei Anlage und Annahme prüfen.
- Manuelle Anlage, Startpasswortwechsel, Deaktivierung, Rollenwechsel und Passwortzurücksetzung sind getrennte Lebenszyklusvorgänge. [Betrieb und Passwort-Reset](Installation.md#v2--passwort-zurücksetzen-issue-88); produktiver Worker-Test ST-88-18 am 23.12.2026 bestanden.
- V3 #219 plant die Verknüpfung von Mitgliedern und Benutzerkonten, E-Mail-Pflicht und gruppenweise Einladungen. Vereinsmitgliedschaft allein soll keinen Login erteilen. Noch keine umgesetzte Anforderung.

## 5. Authentifizierung und Session-Verwaltung

Anmeldung über normalisierte E-Mail und Passwort; Argon2-Verifikation. Zufälliger 32-Byte-Session-Token, ausschliesslich SHA-256-Hash in MongoDB. Cookie: httpOnly, sameSite lax, secure in Produktion. Maximale Sitzungsdauer zwei Stunden, Inaktivitätsgrenze 30 Minuten. Der Hook prüft Ablauf, Aktivität, aktive Benutzer und Vereinsbindung bei jedem Request; ungültige Sessions werden verworfen. Session-Erstellung prüft den aktuellen Passwort- und Rollenstand transaktional. Erzwungener Startpasswortwechsel beschränkt den Zugriff bis zur Änderung.

## 6. Öffentliche und geschützte Bereiche

Öffentliche Seiten laut Hook: `/`, `/funktionen`, `/anmelden`, `/registrieren`, `/einladung`, `/passwort-vergessen`, `/passwort-zuruecksetzen`, `/docs` und Unterseiten. Öffentliche APIs: `/api/anmelden`, `/api/registrieren`, `/api/einladung`, `/api/passwort-vergessen`, `/api/passwort-zuruecksetzen`. Öffentlich erreichbar bedeutet nicht ohne Eingabevalidierung oder Tokenprüfung nutzbar.

Geschützte Seiten leiten nicht angemeldete Personen zur Anmeldung weiter; geschützte APIs antworten mit HTTP 401. Fehlende Fachberechtigung ergibt HTTP 403 über die zentrale Prüfung. Profil-Seiten werden zusätzlich durch eine serverseitige Allowlist eingeschränkt; unbekannte Seiten sind nicht automatisch freigegeben.

## 7. Rollenabhängige Oberfläche und Rollenvorschau

Navigation, Kacheln, Aktionen und Dashboard-Kennzahlen sind rollen- und berechtigungsabhängig (#212). Standardrollen und Admin-Vorschau bleiben getrennt von Profilrechten. Die Vorschau ändert nicht die tatsächliche Autorisierung; ein Admin bleibt Admin. Tests mit echten Konten sind deshalb unverzichtbar. Eine statische Navigationsmatrix aus dem Word-Konzept wird nicht erneut gepflegt, da sich Kacheln und Rechte in V2 ändern. Massgebend sind [Layout](../../src/routes/+layout.svelte), [Sichtbarkeitslogik](../../src/lib/rollenSichtbarkeit.ts), [Seitenschutz](../../src/lib/server/rollenseiten.ts) und ST-212/ST-99 im Testprotokoll.

## 8. Eigene Rollen und Mandantentrennung (#99)

### Granulare Rollenverwaltung (#295, 21.12.2026)

Unter Administration → Rollenverwaltung stehen `rollen:lesen`, `rollen:erstellen`, `rollen:bearbeiten` und `rollen:loeschen` zur expliziten Vergabe bereit. Jedes Schreibrecht setzt Lesen voraus. Die Schutzvorgabe aus #99 wird gezielt für diese vier Rechte erweitert; Benutzerverwaltung, Rollenzuweisung, Modulaktivierung und Berechtigungsmigration bleiben getrennt. Bestehende Profile werden nicht automatisch erweitert; Standardrollen-Vorlagen enthalten keine neuen Rollenverwaltungsrechte. Nur geschützte Administratoren dürfen Rollenverwaltungsrechte vergeben oder Profile mit solchen Rechten ändern. Delegierte verwalten nur Profile, deren bisherige und neue Fachrechte explizite Teilmengen der eigenen Rechte sind; ihre eigene Rolle bleibt unveränderbar. Die Prüfung erfolgt pro API-Aktion und mit aktuellen Akteurrechten innerhalb der gemeinsamen Vereins-Transaktion. Referenzierte Rollen bleiben nicht löschbar. Die Rollenvorschau ermöglicht eine lesende Ansicht; Schreibaktionen bleiben in der simulierten Rolle gesperrt. Nachweis: Issue #295, [CI #2141](https://github.com/JenSusann/ClubMatiq/actions/runs/50777597124) erfolgreich und ST-295-01 bis ST-295-06 am 21.12.2026 in der manuellen Sammelbestätigung als bestanden dokumentiert. Keine separaten Einzelprotokolle oder exakten Umgebungszuordnungen übermittelt; produktive Freigabe bleibt separat.


### Profil-Lebenszyklus und Freigabe

Eigene Rollen sind standardmässig deaktiviert. Die Vereinsoption `eigeneRollenAktiv` und die separate technische Freigabe `rollenSessionsFreigegeben` müssen für Profil-Sessions explizit aktiv sein. Ein Profil ersetzt die Standardrechte vollständig; die technische Basisrolle ist Mitglied, ohne automatischen Rückfall auf deren Rechte. Leere Profile sind gültig, ungültige oder fremde Referenzen werden abgewiesen. Mehrfachreferenzen sind noch nicht zulässig (#101).

Profile besitzen stabile ID, Vereins-ID, normalisierten Namen, Beschreibung, Revision und Änderungsmetadaten. Reservierte Namen, unbekannte oder doppelte Rechte und fehlende Voraussetzungen werden abgewiesen. Rollenanlage, Zuweisung, Einladung, Änderung und Löschung sind gegen Rechteeskalation, parallele Änderungen und verwaiste Referenzen abzusichern. Adminschutz, Sessionwiderruf und Audit-Historie sind Teil des Konzepts; der vollständige Nachweis erfolgt in den zugehörigen Tests.

Jede fachliche Datenoperation muss den Sitzungsverein und gegebenenfalls Eigentümer oder Referenz prüfen. Eine vom Client übergebene ID ersetzt niemals die Vereinsprüfung. Sessions sind an Benutzer und Verein gebunden. Datenprojektionen müssen auf notwendige Felder beschränkt sein. Das Fach-API-Audit #41 ist am 21.12.2026 gemäss dokumentierten Nachweisen abgeschlossen; die Freigabe für den tatsächlich veröffentlichten V2-Stand bleibt separat.

### Bedienung und Delegationsgrenzen

1. Geschützter Admin aktiviert eigene Rollen in den Vereinseinstellungen und öffnet die Rollenverwaltung.
2. Profil manuell anlegen oder Standardrollenvorlage auswählen; Rechte nach Modulen und einzelnen Aktionen prüfen. Vorlagen enthalten keine Rollenverwaltungsrechte; bestehende Profile erhalten neue Rechte nicht automatisch.
3. Profil speichern, bei Bedarf duplizieren oder bearbeiten. Geschützte Admins weisen es im Benutzerbereich bzw. beim Einladungsprozess zu; Profil-Sessions setzen die separate technische Freigabe voraus.
4. Rechteänderungen und Referenzen werden serverseitig validiert; referenzierte Profile können nicht gelöscht und eigene Rollen nicht deaktiviert werden, solange Zuweisungen bzw. offene Einladungen bestehen. Eine Migrationsvorschau ist lesend und bewirkt keine automatische Erweiterung.

![Einzelrechte der Rollenverwaltung](../../static/hilfe/administration/rollenverwaltung-05.webp)

Die [Hilfe-Screenshots](../testing/Hilfe-Screenshot-Katalog.md) erläutern die Oberfläche; echte Profil-Sessions und autorisierte bzw. abgewiesene API-Aufrufe sind für die Sicherheitsabnahme massgebend.

## 9. Technische Architektur

| Komponente | Aufgabe |
|---|---|
| [berechtigungen.ts](../../src/lib/server/berechtigungen.ts) | Standardrechte und zentrale Prüfung |
| [rollenprofile.ts](../../src/lib/server/rollenprofile.ts), [rollenmodell.ts](../../src/lib/server/rollenmodell.ts) | Delegierbarkeit, Abhängigkeiten und Profilvalidierung |
| [rollenaufloesung.ts](../../src/lib/server/rollenaufloesung.ts), [rollenzuweisung.ts](../../src/lib/server/rollenzuweisung.ts) | Effektive Rechte und Zuweisungslebenszyklus |
| [hooks.server.ts](../../src/hooks.server.ts) | Session- und Seitenschutz |
| [Anmeldung](../../src/routes/api/anmelden/+server.ts), [Registrierung](../../src/routes/api/registrieren/+server.ts) | Authentifizierung und Session-Erstellung |
| [Benutzer-API](../../src/routes/api/benutzer/+server.ts), [Einladungs-API](../../src/routes/api/benutzer/einladen/+server.ts) | Benutzerverwaltung und Einladungen |
| [Rollenvorschau](../../src/lib/rollenVorschau.svelte.ts), [Layout](../../src/routes/+layout.svelte) | Darstellung und Vorschau |

## 10. Sicherheitsprüfung und Validierung

Die ursprünglichen Word-Testfälle (anonyme Seite/API, unberechtigte Artikel- und Verkaufsänderung, Adminzugriff, fremder Verein, abgelaufene Session, deaktiviertes Konto und Vorschau) bleiben fachliche Anforderungen. Nachweise werden nicht dupliziert:

- [V1-Qualitätsnachweise und Rollenmatrix](../testing/Qualitaetsnachweise.md#rollenmatrix).
- [System- und Abnahmetestprotokoll](../testing/System-Abnahmetestprotokoll.md), insbesondere ST-14, ST-16, ST-79, ST-88, ST-99 und ST-212.
- [Architekturentscheidungen und Rollen-Audit](Architekturentscheidungen.md#rollen-audit-99--101--entwicklungsnachweis).
- [DEV-Testdaten und kontrollierte Rollenfreigabe](../testing/DEV-Seed.md).

Die CI [#1946](https://github.com/JenSusann/ClubMatiq/actions/runs/49557755521) bestätigt die automatisierten Prüfungen nach Integration von V1.0.1, einschliesslich Entwurfsrechten, Seitenschutz und Rollenvorlagen. Die 28 manuellen ST-99-Fälle sind in DEV gemäss dokumentierter Ergebnisbestätigung vom 15.12.2026 bestanden; DEMO bleibt offen; die technische Profilfreigabe bleibt auf isolierte DEV-Tests beschränkt und setzt die Sicherheitsprüfung voraus.

Die Dokumentation ist eine Quellcode-basierte Fortschreibung, keine neue Testausführung. Die folgenden historischen Nachweise sind vom aktuellen Audit- und Freigabestand getrennt. #100 (2FA), #101 (Mehrfachrollen) und #219 (Mitglieder-/Benutzerverknüpfung) sind gesonderte Weiterentwicklungen.

### Ergänzende Sicherheitsnachweise (15.12.2026)

| Prüfbereich | Quellcodebefund und Nachweis |
|---|---|
| Rollenlebenszyklus | Profilvalidierung, Adminschutz, Vereinsbindung, Revisionen, Referenzschutz und Sessionwiderruf; automatisierte Rollenlebenszyklus- und Profiltests. |
| Lieferantenbestellungen | Separate Entwurfsrechte für Bearbeiten und Löschen, Status- und Vereinsfilter; ST-99-27. |
| Inventur | Löschbarkeit in der Übersicht verwendet das separate Löschrecht; zwei Regressionstests, ST-99-28. |
| Kostendatenschutz | Druckkosten ohne Kostenlese- oder Preisbearbeitungsrecht ausgeblendet; Regressionstests in `tests/unit/vereinskleider/preise-api.test.ts`; ST-99-20 erweitert. |
| Fach-APIs | Stichprobenartige Prüfung von Rechteprüfungen und Vereinsfiltern in Inventar, Stammdaten, Vereinskleidern, Verrechnung und Preiskorrekturen. Kein vollständiger Nachweis aller Datenflüsse. |
| Passwort-Reset | Token-Hash, Ablauf- und Zweckprüfung, atomare Einlösung mit Passwortänderung und Sessionlöschung; Rate-Limits und asynchrone Kontosuche. Token-Erzeugung (32 Zufallsbytes, 30 Minuten Gültigkeit) und Login-Session-Erstellung zusätzlich im Quellcode geprüft; Login-Rate-Limitierung bleibt Prüfpunkt des V2-Audits. |

[CI #1949](https://github.com/JenSusann/ClubMatiq/actions/runs/49560463918) war für Commit `ed3f98b` erfolgreich. DEV 28/28 bestanden gemäss dokumentierter Ergebnisbestätigung vom 15.12.2026; DEMO 0/28. Rücknahme der technischen DEV-Freigabe noch nicht separat bestätigt. CI [#1953](https://github.com/JenSusann/ClubMatiq/actions/runs) bestätigt den erweiterten Abnahmekatalog. Technische Freigabe ausschliesslich für isolierte DEV-Seed-Konten nach Prüfung der Umgebung; keine produktive Freigabe. Das vollständige V2-Sicherheitsaudit bleibt ein eigener Release-Schritt.

### Freigabe- und Sicherheitsstand (historisch 22.12.2026)

- Rollenrechte: #99 28/28 DEV gemäss dokumentierter Abnahme; technische DEV-Testfreigabe wurde zurückgenommen. #295: ST-295-01–06 gemäss schriftlicher Sammelbestätigung vom 21.12. bestanden; keine Einzelprotokolle oder exakte Umgebungszuordnung. [Systemabnahme](../testing/System-Abnahmetestprotokoll.md).
- #41: HTTP-Audit DEV und DEMO jeweils 7/7 mit verpflichtender CSP; HTTPS-Cookies, HSTS, vertrauenswürdige Proxy-IP/Rate-Limits, Cloudinary und externe Secrets separat manuell kontrolliert und als bestanden bestätigt. [Sicherheitsaudit](Sicherheitsaudit.md) bleibt die führende Quelle; keine allgemeine Sicherheitsgarantie.
- #212: 7/7 DEV, Nachprüfung ST-212-05 separat offen. Der sichtbare DEV-Banner ergänzt die Verwechslungsprävention, ist aber keine Berechtigungsprüfung.
- [CI #2156](https://github.com/JenSusann/ClubMatiq/actions/runs/51039714847) am V2-Integrationscommit erfolgreich; finale DEV-/DEMO-Regression, HC-12, PROD-Abnahme inkl. ST-88-18 und die ausdrückliche Freigabe des Produktivstands bleiben offen. Keine produktive Profilfreigabe aus dem Audit ableiten.

Die vorstehenden Hinweise zum offenen Audit bzw. zur DEV-Testfreigabe in den Nachweisen vom 15.12.2026 sind historische Zwischenstände.

### Release-Nachtrag (23.12.2026)

[GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0) auf Commit `01bae1d`; [Release-CI #2161](https://github.com/JenSusann/ClubMatiq/actions/runs/51310904635) erfolgreich. Nachprüfung ST-212-05, DEV-/DEMO-Regression und HC-12 sind gemäss Sammelbestätigung im [Release-PR #304](https://github.com/JenSusann/ClubMatiq/pull/304) bestätigt, ohne übermittelte Einzelfallprotokolle. Das Rollenmodell und die 120 Schlüssel bleiben unverändert. Keine produktive Profilfreigabe aus dem Release ableiten; PROD-Deployment und ST-88-18 am 23.12.2026 bestätigt; keine eigenständige Profil-Einzelfreigabe aus diesem Smoke-Test ableiten.

## 11. Fazit und methodische Einordnung

Das Konzept verbindet Authentifizierung, Session-Verwaltung, serverseitige Rechte, Vereinsisolation und rollenbezogene Oberfläche. Es wurde ursprünglich im Rahmen der technischen Entwicklung erstellt; eine direkte Ableitung aus einer dokumentierten Nutzerevaluation ist im ursprünglichen Word-Dokument nicht belegt. Die Fortschreibung basiert auf dem genannten Entwicklungscommit und vorhandenen Projektnachweisen, nicht auf einer neuen empirischen Evaluation.
