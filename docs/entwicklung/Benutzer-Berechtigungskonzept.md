# ClubMatiq – Benutzer- und Berechtigungskonzept

ZHAW · Prototyping HS2026 · Stand 15.12.2026

Fortschreibung des ursprünglichen Word-Konzepts (Version 1.1, 18.11.2026). Technische Grundlage: [Entwicklungscommit ef40dff](https://github.com/JenSusann/ClubMatiq/commit/ef40dff0d77311f54429e66037c6be2b817c7711). V1.0.1 ist veröffentlicht; V2.0.0 und insbesondere #99 sind Entwicklungsstand, keine produktive Sicherheitsfreigabe. Die V1-Nachweise bleiben separat erhalten.

## 1. Ziel und Ausgangslage

ClubMatiq verwaltet Vereinsinventar, Ausleihen, Inventuren und Vereinskleider. Das rollenbasierte Zugriffskonzept (RBAC) verfolgt Datenschutz durch Vereinsisolation, Datensicherheit durch serverseitige Autorisierung und Benutzerfreundlichkeit durch rollenbezogene Navigation. Es gilt das Prinzip minimal notwendiger Rechte. Sichtbarkeit im Client ist keine Autorisierungsquelle.

## 2. Benutzerrollen

| Standardrolle | Aufgabe und Grenzen |
|---|---|
| Administrator (`admin`) | Vereins- und Benutzeradministration, alle zentralen Standardrechte; erster Benutzer eines neu registrierten Vereins. |
| Materialverantwortliche (`materialverantwortlich`) | Operative Inventar-, Ausleih-, Inventur-, Stammdaten- und Verkaufsverwaltung sowie zentrale Finanzrechte; keine geschützte Benutzer-/Vereinsverwaltung und kein zentrales Mitgliederverwaltungsrecht. |
| Kassier/in (`kassier`) | V2 #79: Inventar und Inventur lesen, Finanzen und Buchhaltungsabgleich verwalten; keine operativen Lagerbuchungen oder geschützte Administration. |
| Leitende (`leiter`) | Inventar lesen, Ausleihen verwalten, Inventuren lesen und zählen; keine Inventurabschlüsse oder zentrale Verkaufsverwaltung. |
| Mitglieder (`mitglied`) | Inventar lesen; eigene Schadensmeldungen über die dafür vorgesehenen Regeln; keine allgemeinen Schreib- oder Adminrechte. |

V1 besitzt vier Standardrollen; Kassier/in ist eine V2-Erweiterung. Eigene Rollen sind vereinsbezogene Profile und keine zusätzlichen globalen Standardrollen.

## 3. Berechtigungsmatrix

Die folgende Matrix wurde direkt aus `rollenBerechtigungen` in [berechtigungen.ts](../../src/lib/server/berechtigungen.ts) am genannten Entwicklungscommit abgeleitet. Sie enthält die 17 explizit zugewiesenen Standardrechte, nicht jede effektive API-Sonderregel oder abgeleitete Einzelberechtigung.

| Recht | Admin | Material | Kassier | Leiter | Mitglied |
|---|---|---|---|---|---|
| `inventar:lesen` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `inventar:bearbeiten` | ✓ | ✓ | – | – | – |
| `ausleihen:lesen` | ✓ | ✓ | – | ✓ | – |
| `ausleihen:verwalten` | ✓ | ✓ | – | ✓ | – |
| `stammdaten:verwalten` | ✓ | ✓ | – | – | – |
| `benutzer:verwalten` | ✓ | – | – | – | – |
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

Der Typ `Berechtigung` enthält am Stand 2adf695 116 Schlüssel. Nachstehend sind diese nach Namensraum gruppiert; die Einträge sind keine Aussage, dass jede UI und API bereits vollständig geprüft ist.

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
- Benutzerübersicht: vereinsbezogene Stammdaten, Rolle und Aktivstatus; keine Passwort-Hashes ausgeben. Geschützte Verwaltung bleibt Standardadmins vorbehalten; delegierte Teilfunktionen nach #99 separat prüfen.
- Einladungen: vereinsbezogene, zeitlich begrenzte gehashte Tokens, Status und vorgesehene Rolle. Versand über konfigurierte Vereins-Mailprovider (SMTP, Resend, Microsoft 365); Konflikte und Berechtigungen bei Anlage und Annahme prüfen.
- Manuelle Anlage, Startpasswortwechsel, Deaktivierung, Rollenwechsel und Passwortzurücksetzung sind getrennte Lebenszyklusvorgänge. [Betrieb und Passwort-Reset](Installation.md#v2--passwort-zurücksetzen-issue-88); produktiver Worker-Test ST-88-18 bleibt offen.
- V3 #219 plant die Verknüpfung von Mitgliedern und Benutzerkonten, E-Mail-Pflicht und gruppenweise Einladungen. Vereinsmitgliedschaft allein soll keinen Login erteilen. Noch keine umgesetzte Anforderung.

## 5. Authentifizierung und Session-Verwaltung

Anmeldung über normalisierte E-Mail und Passwort; Argon2-Verifikation. Zufälliger 32-Byte-Session-Token, ausschliesslich SHA-256-Hash in MongoDB. Cookie: httpOnly, sameSite lax, secure in Produktion. Maximale Sitzungsdauer zwei Stunden, Inaktivitätsgrenze 30 Minuten. Der Hook prüft Ablauf, Aktivität, aktive Benutzer und Vereinsbindung bei jedem Request; ungültige Sessions werden verworfen. Session-Erstellung prüft den aktuellen Passwort- und Rollenstand transaktional. Erzwungener Startpasswortwechsel beschränkt den Zugriff bis zur Änderung.

## 6. Öffentliche und geschützte Bereiche

Öffentliche Seiten laut Hook: `/`, `/funktionen`, `/anmelden`, `/registrieren`, `/einladung`, `/passwort-vergessen`, `/passwort-zuruecksetzen`, `/docs` und Unterseiten. Öffentliche APIs: `/api/anmelden`, `/api/registrieren`, `/api/einladung`, `/api/passwort-vergessen`, `/api/passwort-zuruecksetzen`. Öffentlich erreichbar bedeutet nicht ohne Eingabevalidierung oder Tokenprüfung nutzbar.

Geschützte Seiten leiten nicht angemeldete Personen zur Anmeldung weiter; geschützte APIs antworten mit HTTP 401. Fehlende Fachberechtigung ergibt HTTP 403 über die zentrale Prüfung. Profil-Seiten werden zusätzlich durch eine serverseitige Allowlist eingeschränkt; unbekannte Seiten sind nicht automatisch freigegeben.

## 7. Rollenabhängige Oberfläche und Rollenvorschau

Navigation, Kacheln, Aktionen und Dashboard-Kennzahlen sollen den tatsächlichen Rechten entsprechen. Standardrollen und Admin-Vorschau bleiben getrennt von Profilrechten. Die Vorschau ändert nicht die tatsächliche Autorisierung; ein Admin bleibt Admin. Tests mit echten Konten sind deshalb unverzichtbar. Eine statische Navigationsmatrix aus dem Word-Konzept wird nicht erneut gepflegt, da sich Kacheln und Rechte in V2 ändern. Massgebend sind [Layout](../../src/routes/+layout.svelte), [Sichtbarkeitslogik](../../src/lib/rollenSichtbarkeit.ts), [Seitenschutz](../../src/lib/server/rollenseiten.ts) und ST-212/ST-99 im Testprotokoll.

## 8. Eigene Rollen und Mandantentrennung (#99)

### Ergänzung 21.12.2026 – granulare Rollenverwaltung (#295)

Unter Administration → Rollenverwaltung stehen `rollen:lesen`, `rollen:erstellen`, `rollen:bearbeiten` und `rollen:loeschen` zur expliziten Vergabe bereit. Jedes Schreibrecht setzt Lesen voraus. Die Schutzvorgabe aus #99 wird gezielt für diese vier Rechte erweitert; Benutzerverwaltung, Rollenzuweisung, Modulaktivierung und Berechtigungsmigration bleiben getrennt. Bestehende Profile werden nicht automatisch erweitert; Standardrollen-Vorlagen enthalten keine neuen Rollenverwaltungsrechte. Nur geschützte Administratoren dürfen Rollenverwaltungsrechte vergeben oder Profile mit solchen Rechten ändern. Delegierte verwalten nur Profile, deren bisherige und neue Fachrechte explizite Teilmengen der eigenen Rechte sind; ihre eigene Rolle bleibt unveränderbar. Die Prüfung erfolgt pro API-Aktion und mit aktuellen Akteurrechten innerhalb der gemeinsamen Vereins-Transaktion. Referenzierte Rollen bleiben nicht löschbar. Die Rollenvorschau ermöglicht eine lesende Ansicht; Schreibaktionen bleiben in der simulierten Rolle gesperrt. Nachweis: Issue #295, [CI #2141](https://github.com/JenSusann/ClubMatiq/actions/runs/50777597124) erfolgreich und ST-295-01 bis ST-295-06 am 21.12.2026 in der manuellen Sammelbestätigung als bestanden dokumentiert. Keine separaten Einzelprotokolle oder exakten Umgebungszuordnungen übermittelt; produktive Freigabe bleibt separat.


Eigene Rollen sind standardmässig deaktiviert. Die Vereinsoption `eigeneRollenAktiv` und die separate technische Freigabe `rollenSessionsFreigegeben` müssen für Profil-Sessions explizit aktiv sein. Ein Profil ersetzt die Standardrechte vollständig; die technische Basisrolle ist Mitglied, ohne automatischen Rückfall auf deren Rechte. Leere Profile sind gültig, ungültige oder fremde Referenzen werden abgewiesen. Mehrfachreferenzen sind noch nicht zulässig (#101).

Profile besitzen stabile ID, Vereins-ID, normalisierten Namen, Beschreibung, Revision und Änderungsmetadaten. Reservierte Namen, unbekannte oder doppelte Rechte und fehlende Voraussetzungen werden abgewiesen. Rollenanlage, Zuweisung, Einladung, Änderung und Löschung sind gegen Rechteeskalation, parallele Änderungen und verwaiste Referenzen abzusichern. Adminschutz, Sessionwiderruf und Audit-Historie sind Teil des Konzepts; der vollständige Nachweis erfolgt in den zugehörigen Tests.

Jede fachliche Datenoperation muss den Sitzungsverein und gegebenenfalls Eigentümer oder Referenz prüfen. Eine vom Client übergebene ID ersetzt niemals die Vereinsprüfung. Sessions sind an Benutzer und Verein gebunden. Datenprojektionen müssen auf notwendige Felder beschränkt sein. Der vollständige Fach-API-Audit und die produktive Freigabe sind separate Schritte.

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

Die Dokumentation ist eine Quellcode-basierte Fortschreibung, keine neue Testausführung. Keine vollständige Sicherheitsvalidierung oder produktive Freigabe aus diesem Dokument ableiten. #100 (2FA), #101 (Mehrfachrollen) und #219 (Mitglieder-/Benutzerverknüpfung) sind gesonderte Weiterentwicklungen.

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

## 11. Fazit und methodische Einordnung

Das Konzept verbindet Authentifizierung, Session-Verwaltung, serverseitige Rechte, Vereinsisolation und rollenbezogene Oberfläche. Es wurde ursprünglich im Rahmen der technischen Entwicklung erstellt; eine direkte Ableitung aus einer dokumentierten Nutzerevaluation ist im ursprünglichen Word-Dokument nicht belegt. Die Fortschreibung basiert auf dem genannten Entwicklungscommit und vorhandenen Projektnachweisen, nicht auf einer neuen empirischen Evaluation.
