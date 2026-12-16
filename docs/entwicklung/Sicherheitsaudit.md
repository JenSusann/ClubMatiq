# Sicherheitsaudit v2.0.0 – laufende Prüfung

Stand: 16.12.2026 · Branch: `fix/v2-security-audit` · PR #283 · Issue #41

## Nachweise
- GitHub Actions: CI-Lauf #1979 erfolgreich auf Commit `c3013385a9452b77e0c6a4bba2fa471da1db25ba`.
- Repository-Baum: 110 API-`+server.ts`-Dateien auf dem Audit-Branch identifiziert. Dies ist **keine** vollständige inhaltliche Prüfung aller Endpunkte.
- Manuell eingesehene Endpunkte (Auswahl, keine Vollabdeckung): `api/test-db`, `api/upload`, `api/mitglieder`, `api/vereinskleider/verrechnung/[id]`, `api/benutzer/uebersicht/[id]`, `api/benutzer/[id]`, `api/benutzer/manuell`, `api/vereine`, `api/vereine/logo`, `api/lieferanten`, `api/export/inventar`, `api/export/lagerbewegungen`, `api/vereinskleider/export`, `api/vereinskleider/bestellungen/excel`, `api/vereinskleider/gutschriften/export`, `api/vereinskleider/verrechnung/export`.
- `src/lib/server/passwort-reset-limit.ts`: atomarer MongoDB-Zähler mit TTL-Index; keine Last- oder Deploymentprüfung durchgeführt.

## Erste Ergebnisse
- Die fünf eingesehenen Endpunkte prüfen Anmeldung bzw. Berechtigungen serverseitig.
- Die eingesehenen Mitglieder- und Rechnungsabfragen verwenden den Vereinskontext aus `locals.benutzer` und nicht eine frei übergebene Vereins-ID.
- Rechnungsänderungen prüfen zusätzlich die Rechnungs-ID, Beträge und konkurrierende Änderungen.
- Uploads beschränken Dateigrösse und erlaubte Signaturen; die Cloudinary-Konfiguration und Zugriffsregeln benötigen eine separate Prüfung.

## Behobene Befunde (Änderungen im Audit-Branch)
- Öffentliche Authentifizierungs-/Einladungs-Endpunkte: Rate-Limits ergänzt (Commit `c3013385`). Verteilte Lasttests und Proxy-Konfiguration noch offen.
- Delegierte Benutzerstammdaten: `rollenRevision` erst nach erfolgreicher und autorisierter Änderung erhöhen; Negativtests ergänzt (Commits `c21a549c`, `badf183c`).
- Direkte Benutzeränderung: `rollenRevision` nicht mehr vor Akteurs-/Zielprüfung erhöhen; Unit- und Integrationsfixtures ergänzt (Commits `e57082b`, `c3c10dc`, `a724946`).
- Delegierte Vereinsstammdaten: Rollen- und Profilrevision werden erst mit dem autorisierten Vereinsupdate gemeinsam erhöht; Konflikte und abgelehnte Änderungen getestet (Commits `df0f6a6`, `71f530e`).
- CSV-Exporte für Gutschriften und Rechnungsabgleich: formelartige Zellen neutralisiert; reguläre Kennungen bleiben unverändert (Commits `7775216`, `6abb287`, `f2965a5`, `a7edb1b`, `17af072`).

- Rechnungsbeträge: sicherer Ganzzahlbereich in Rappen für Voll- und Teilrechnungen geprüft (Commits `b95fa3b4`, `6b8a2925`, `ce0da54a`; CI [#2016](https://github.com/JenSusann/ClubMatiq/actions/runs/49681095733) erfolgreich).
- Teilrechnungen: vollständig stornierte Verkäufe bei Lese- und Schreibprüfung ausgeschlossen; Negativtests für Storno, atomaren Filter und unsichere Rappenbeträge ergänzt.
- Gutschriftenstatus: Aktion und Zahlungsart werden ohne automatische Typumwandlung als Zeichenketten validiert; vier Negativfälle prüfen HTTP 400 ohne Finanzbuchung.
- Teilrechnungs- und Gutschriftpaket: CI [#2017](https://github.com/JenSusann/ClubMatiq/actions/runs/49765109227) auf Commit `a0fa461e` erfolgreich.
- Teilzahlungen: Stornostatus bei Abfrage und Update abgesichert, positive Zahlungen unter einem Rappen abgewiesen, bisherige Zahlungshistorie mit gespeichertem Zahlbetrag abgeglichen. Reguläre Rechnungseingänge weisen ebenfalls auf null Rappen gerundete Beträge ab. Neun Regressionstestfälle ergänzt. CI [#2018](https://github.com/JenSusann/ClubMatiq/actions/runs/49766225754): Integration und DEV-Seed-Sicherheit erfolgreich, drei Unit-Tests mit unvollständiger Zahlungshistorie fehlgeschlagen. Testfixture für die drei Zahlungsarten um `bezahltBetrag: 5` ergänzt; Konsistenzprüfung unverändert. Neuer CI-Lauf ausstehend.
- Preiskorrekturen: Vorbereitung, Buchung und Status/Löschen sowie die Auftragslogik stichprobenartig auf Rechte, Vereinsfilter, Auftragsstatus und Transaktionen geprüft. Keine Änderung im vorliegenden Paket; keine vollständige Prüfung aller Berechnungspfade.
- Zahlungspaket inklusive Fixture-Korrektur: CI [#2019](https://github.com/JenSusann/ClubMatiq/actions/runs/49766748050) auf Commit `d80fb784` erfolgreich.
- Retouren: Grund strikt als Zeichenkette validiert; Belegposition muss Artikel, Grösse und vorhandenen Positionsindex bestätigen; ungenaue, unsichere oder typfremde gespeicherte Geldbeträge werden abgelehnt. Vollständig stornierte Verkäufe werden bei Lesen und Schreiben gesperrt. Historienseite maximal 10000 (analog Verkaufsliste). Regressionstests erweitert. CI [#2020](https://github.com/JenSusann/ClubMatiq/actions/runs/49767387073): sieben Unit-Tests mit unvollständigen Rechnungspositionsdaten und ein Integrationstest durch nicht verbrauchte Mock-Rückgaben fehlgeschlagen. Testbelege um Artikel-/Grössenreferenzen ergänzt, Mock-Isolation und Konkurrenztests berichtigt; Sicherheitsprüfung unverändert. Neuer CI-Lauf ausstehend.
- Stornierungs- und Lagerjournalschnittstellen stichprobenartig auf Berechtigungen und Vereinsfilter geprüft; keine vollständige Prüfung aller Stornierungsvarianten oder Lagerbewegungspfade.
- Retourenpaket inklusive Testkorrektur: CI [#2021](https://github.com/JenSusann/ClubMatiq/actions/runs/49767904259) auf Commit `0950a415` erfolgreich.
- Ausleihen und Rückgaben: unerwartete Datenbankfehler werden mit generischem HTTP 500 statt interner Fehlermeldung beantwortet; fachliche Fehler bleiben HTTP 400. Unsichere Ganzzahlmengen und inkonsistente gespeicherte Rückgabemengen werden abgelehnt; Rückbuchungen begrenzen den Bestand auf den sicheren Ganzzahlbereich. Deaktivierte Grössenvarianten sind von Neuausleihen ausgeschlossen; fehlende historische Rückgabefelder werden beim Konkurrenzfilter korrekt behandelt. Negativtests ergänzt.
- Artikel- und Inventur-Endpunkte hinsichtlich Vereinsfilter und Mengenvalidierung stichprobenartig eingesehen; weitere Prüfung der Bestands- und Konfliktpfade offen.
- Ausleihpaket: CI [#2022](https://github.com/JenSusann/ClubMatiq/actions/runs/49768604715) auf Commit `9af411ea` erfolgreich.
- Inventurabschluss, Korrektur und Storno: ungültige gespeicherte Zählwerte und unsichere Bestandsdifferenzen werden abgewiesen; atomare Bestandsfilter verhindern Unter- und Überläufe. Unerwartete Fehler werden ohne interne Datenbankdetails beantwortet (bestehender HTTP-409-Vertrag bleibt erhalten). Unit- und Integrationsnegativtests ergänzt; CI und manuelle Abnahme ausstehend.
- Inventurpaket: CI [#2023](https://github.com/JenSusann/ClubMatiq/actions/runs/49769675352): Codequalität/Unit-Tests und DEV-Seed-Sicherheit erfolgreich; 3333 Integrationstests bestanden, einer fehlgeschlagen (Testfixture für ungültige Artikel-ID ohne Soll-Bestand). Fixture ergänzt, Sicherheitsvalidierung unverändert. Neuer CI-Lauf ausstehend.
- Inventurpaket inklusive Fixture-Korrektur: CI [#2024](https://github.com/JenSusann/ClubMatiq/actions/runs/49770247399) auf Commit `eed6e776` erfolgreich.
- Artikelanlage: Grössenvarianten werden aus erlaubten Feldern neu aufgebaut; zusätzliche Eingabefelder können insbesondere Vereins- und Artikelreferenzen nicht überschreiben (Mandantentrennung). Artikel-, Grössen-, Kategorie-, Lagerort- und Lieferantenreferenzen werden bei den geprüften Schreib- und Löschpfaden kanonisch verarbeitet; Journalfilter für Einzelartikel ebenfalls. Negativtests für manipulierte Varianten und unterschiedlich geschriebene IDs ergänzt. Bestehende gespeicherte nicht-kanonische Referenzen und eine mögliche Bereinigung bleiben separat zu prüfen. CI ausstehend.
- Artikel- und Referenzpaket: CI [#2025](https://github.com/JenSusann/ClubMatiq/actions/runs/49770885117) auf Commit `8a2f5e6` erfolgreich.
- Schadensmeldungen: Artikellöschsperre prüft die tatsächliche Sammlung `schadensmeldungen`; neue Artikelreferenzen werden kanonisiert. Fotoreservierung prüft zusätzlich den Upload-Verwendungszweck. Zugriff auf Fotos weiterhin über Vereins-/Benutzerregistrierung; Cloudinary-Konfiguration separat offen.
- Mitglieder: Verkaufsschutz bei Erstbezugsfreigabe nutzt kanonische Mitglieder-ID; manuelle Mitglieder ohne ClubDesk-ID lösen bei Verkaufsuche keinen Fehler aus. Suchlänge begrenzt und personenbezogene Listen mit No-Store versehen. Gruppenzuordnungen hinsichtlich Berechtigungen und Vereinsfilter eingesehen, keine Änderung.
- ClubDesk-Buchungsabgleich: Belegart strikt als zulässige Zeichenkette validiert, damit Typumwandlung nicht zu falscher Sammlung führt. Negativtests für die Befunde ergänzt; CI ausstehend.
- Schadensmeldungs-/Mitgliederpaket: CI [#2026](https://github.com/JenSusann/ClubMatiq/actions/runs/49771580057) auf Commit `cbd7ffe` erfolgreich.
- Upload: effektive Melderechte priorisiert, erlaubtes Bildformat auch beim Cloudinary-Upload vorgegeben und Streamfehler abgefangen; technische Fehlerdetails nicht mehr direkt geloggt. Die tatsächlichen Cloudinary-Zugriffsregeln, öffentliche Bild-URLs, Uploadkontingente und vorgelagerte Request-Grössenlimits sind separat zu prüfen.
- PDF: Cloudinary-Logo vor Dekodierung auf PNG-Signatur und maximal 480 × 480 Pixel prüfen. Einzel-/Gesamtbestell-PDF weist unsichere Gesamtmengen ab; doppelte IDs mit abweichender Schreibweise sind ausgeschlossen. Rechnungsdateinamen bereinigt, Inventur- und Formularstandreferenzen sowie Gutschriftzuordnung kanonisiert. Bestehende nicht-kanonische historische Referenzen separat prüfen. PDF-Routen stichprobenartig auf Rechte, Vereinsfilter und Cache-Control geprüft. Regressionstests ergänzt; CI ausstehend.
- Upload-/PDF-Paket: CI [#2027](https://github.com/JenSusann/ClubMatiq/actions/runs/49772436138) auf Commit `ad26284` erfolgreich.
- Session-/HTTP-Sicherheit: zentrale Prüfung von Origin und Sec-Fetch-Site für schreibende Anfragen vor Sessionzugriff, einschliesslich öffentlicher Login-API. Clients ohne Herkunftsheader bleiben kompatibel; gleichartige API-Anfragen bleiben möglich. Antworten aus dem Hook erhalten No-Store, No-Sniff, Same-Origin-Framing und No-Referrer. Secure-Cookie auch bei HTTPS ausserhalb Produktion, bisheriges Passwort beim Wechsel auf 1024 Zeichen begrenzt und Sessionwiderruf zusätzlich an Vereinskontext gebunden. Login-/Passwortwechsel-Logs ohne rohe Fehlerdetails. Negativtests ergänzt. CSP/HSTS, Reverse-Proxy-Origin, tatsächliche Response-Header (einschliesslich vom Framework erzeugter Fehler/Redirects) und Browserabnahme auf Deployment bleiben offen. CI ausstehend.
- HTTP-/Session-Paket: CI [#2028](https://github.com/JenSusann/ClubMatiq/actions/runs/49773104878): Integration und DEV-Seed-Sicherheit erfolgreich; Svelte-/TypeScript-Prüfung meldete einen Typfehler in der neuen Testsammlung (`RequestInit.headers`-Union). Testdaten auf `Headers`-Instanzen vereinheitlicht; Sicherheitslogik unverändert. Unit-Tests nicht gestartet, neuer Lauf ausstehend. npm-Installationslog meldet ausserdem 8 Schwachstellen (6 moderate, 2 hohe); genaue Abhängigkeitsanalyse und Behebung separat offen.
- HTTP-/Session-Korrektur: CI [#2029](https://github.com/JenSusann/ClubMatiq/actions/runs/49773599843) auf Commit `cd34f39` erfolgreich.
- Mail-/Geheimnispaket: AES-GCM-Umschläge strikt auf kanonische Kodierung, 12-Byte-IV und 16-Byte-Authentifizierungstag prüfen; bestehendes Standardformat bleibt kompatibel. Resend und Microsoft 365 folgen keinen HTTP-Weiterleitungen; leere OAuth-Tokens werden verworfen. SMTP-Transporte auch bei Versandfehlern schliessen. Regressionstests ergänzt. Geheimnisdateien in Git-Ignore erweitert und leere Konfigurationsvorlagen dokumentiert. Schlüsselrotation, bisherige Git-Historie, Bindung verschlüsselter Daten an den Mandanten und Live-Provider-Konfiguration bleiben separat offen.
- Abhängigkeiten: CI gibt vorläufig informative npm-Audit-Berichte für alle und für Produktionsabhängigkeiten aus. Noch kein blockierendes Security-Gate; konkrete Befunde müssen vor Freigabe bewertet und behoben werden. CI für dieses Paket ausstehend.
- Arbeitsnachweis: Projektanleitung `docs/agent-skills/security-review/SKILL.md` angewendet.

## Exportprüfung (Stichprobe)
- `api/vereinskleider/bestellungen/excel`: serverseitiges Exportrecht, höchstens 5000 Positionen, Dubletten- und Indexprüfung; Verkäufe, Rechnungen, Gutschriften und Grössen sind auf `locals.benutzer.vereinId` eingeschränkt.
- `api/vereinskleider/export`: Exportrecht und Filterweitergabe an die Historien-API, Vollständigkeits- und Dublettenprüfung; interne Excel-POST-Route prüft Rechte und Mandanten erneut.
- `src/lib/server/vereinskleider-excel.ts`: ExcelJS schreibt importierte Textfelder als Zeichenketten; keine aus Eingaben konstruierten Formelobjekte in der eingesehenen Implementierung. Eine separate Prüfung aller übrigen XLSX-Generatoren bleibt offen.
- `api/export/inventar`, `api/export/lagerbewegungen` und Finanz-CSV-Endpunkte wurden stichprobenartig auf Rechte und Vereinsfilter geprüft.

## Grenzen des Nachweises
Die genannten CI-/Testnachweise gelten jeweils nur für die tatsächlich ausgeführten Commits. Die neueren Audit-Änderungen sind nicht allein durch frühere grüne CI-Läufe freigegeben. Weder ein vollständiger Endpunkt-Audit noch ein Penetrationstest oder eine Cloudinary-/Deployment-Konfigurationsprüfung wurde durchgeführt.

## Offene Prüfungen vor Freigabe
1. Alle 110 API-Endpunkte systematisch auf Authentifizierung, rollenbasierte Rechte, Mandantentrennung und IDOR prüfen.
2. Besonders Export-, PDF-, Mitglieder-, Rollen-, Preis- und Finanz-Endpunkte sowie interne Serverhelfer kontrollieren.
3. Negativtests: nicht angemeldet (401), fehlende Berechtigung (403), fremder Verein (404/403), manipulierte IDs und konkurrierende Änderungen.
4. Rate-Limits unter mehreren Instanzen, Fehlerverhalten, Proxy-IP und Einladungsversand prüfen.
5. Geheimnisse, Logging, Cloudinary-Assets, CORS/CSRF und Session-Cookies prüfen.
6. Ergebnisse mit Test-IDs und Commit-Referenzen dokumentieren. **Keine Sicherheitsfreigabe**, bevor Blocker behoben und Tests bestätigt sind.
