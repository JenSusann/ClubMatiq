# Passwort zurücksetzen – V2.0.0 (Issue #88)

## Bedienung
Auf der Anmeldung «Passwort vergessen» wählen und die hinterlegte E-Mail-Adresse eingeben. Bei identischer E-Mail-Adresse in mehreren Vereinen zusätzlich die Vereins-ID eingeben (bei der Vereinsadministration erfragen). Die Rückmeldung ist unabhängig davon, ob ein Konto gefunden wurde. Bei einem berechtigten Konto und funktionierendem Vereins-Mailversand wird ein Link nach Verarbeitung der Warteschlange zugestellt. Dies kann einige Minuten dauern. Dieser gilt 30 Minuten. Nur der neueste Link ist gültig. Das neue Passwort muss 12 bis 1024 Zeichen umfassen, sich vom bisherigen unterscheiden und zweimal eingegeben werden. Nach erfolgreicher Änderung erneut anmelden. Bei fehlender E-Mail die Vereinsadministration kontaktieren.

## Betrieb und Deployment
- Serverseitige Umgebungsvariable `PASSWORD_RESET_BASE_URL` auf die vertrauenswürdige HTTPS-Origin der jeweiligen Umgebung setzen (ohne Pfad, Query oder Fragment). Lokal ist HTTP für localhost bzw. 127.0.0.1 ausserhalb der Produktion zulässig.
- Vereinsbezogenen Mailprovider konfigurieren und Testversand prüfen. Keine globale Ersatzkonfiguration. Passwort-Reset unterstützt SMTP, Microsoft 365 und ausdrücklich vom Verein ausgewähltes Resend. Resend verwendet die vorhandenen zentralen Umgebungsvariablen RESEND_API_KEY und RESEND_FROM_EMAIL; ohne explizite Auswahl erfolgt kein Versand.
- Datenbankschema inklusive Reset-Hash-Index, Ablaufdatum-Index und TTL-Index der Rate-Limits mit dem bestehenden Initialisierungsskript je Zielumgebung abgleichen.
- Demo: Reset deaktiviert. Keine echten Reset-Mails aus der Demo.
- Keine Tokens, Passwörter oder Mail-Zugangsdaten in Logs oder Testnachweisen speichern.
- Abgelaufene eingebettete Reset-Daten werden bei neuer Ausstellung bereinigt. Keinen TTL-Index auf Benutzerdokumente setzen.

## Asynchrone Verarbeitung und Netlify
- Die API speichert gültige, rate-limitierte Anfragen unabhängig vom Kontostatus in `passwort_reset_anfragen`. Keine Kontosuche und kein Mailversand im HTTP-Anfragepfad.
- TTL-Index auf `ablaufdatum` (10 Minuten), Verarbeitungsindex auf `status, erstelltAm`. Die TTL-Bereinigung erfolgt verzögert durch MongoDB; abgelaufene Anfragen werden unabhängig davon nicht übernommen.
- `netlify/functions/passwort-reset-worker.mts` ist für minütliche Ausführung konfiguriert. Pro Lauf maximal 20 Übernahmen, keine weitere Übernahme nach 15 Sekunden; laufende Provideraufrufe können länger dauern.
- Vor Freigabe im Netlify-Dashboard prüfen, ob die Funktion erkannt wird, tatsächlich geplant läuft und die richtige Datenbank sowie Mail- und URL-Umgebungsvariablen erhält. Scheduled Functions laufen nicht automatisch in allen Preview- oder Branch-Deployments. DEV-Abnahme benötigt eine Umgebung mit funktionierender Ausführung.
- Bei Providerfehler oder Prozessabbruch wird kein automatischer Wiederholungsversand garantiert. Betroffene Benutzer können nach Ablauf der Rate-Limits erneut anfragen. Keine personenbezogenen Daten oder Tokens protokollieren.

## Sicherheitsgrenzen
Die Mindestantwortdauer von 1,5 Sekunden bleibt bestehen. Kontosuche und Mailversand erfolgen ausschliesslich im separaten Worker; damit entfällt die direkte Abhängigkeit der HTTP-Antwortzeit vom Mailprovider und Kontostatus. Timing-Messungen und tatsächliche Worker-Ausführung bleiben Teil der Abnahme. Mehrdeutige E-Mail-Zuordnungen ohne Vereins-ID werden neutral abgelehnt. Eine optionale Vereins-ID grenzt die Suche ein. Die reguläre Registrierung erzwingt einen global eindeutigen E-Mail-Index; identische Adressen sind daher im regulären Betrieb nicht vorgesehen. Vor Freigabe den Index in der Zielumgebung verifizieren.

## Manuelle Abnahme (07.12.2026)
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

Automatisierte Prüfung: npm run check, npm test, npm run test:integration. Integration ausschliesslich gegen clubmatiq_test. CI #1364 (Commit ff18db2): Code Quality & Tests, Integration Tests & Coverage, DEV Seed Security Tests und Combined Coverage bestanden. https://github.com/JenSusann/ClubMatiq/actions/runs/47656861672. CI #1376 (Commit d4be675): alle vier Prüfjobs bestanden, inklusive MongoDB-Warteschlangentests. https://github.com/JenSusann/ClubMatiq/actions/runs/47791534379. Manuelle Abnahme: 19 von 20 Prüfungen gemäss Rückmeldung der Projektleitung bestanden. ST-88-18 bleibt bis zum produktiven V2.0.0-Deployment offen.

## Lokaler DEV-Betrieb

DEV läuft lokal, nicht auf Netlify. In der lokalen `.env` muss `MONGODB_DB_NAME=clubmatiq_dev` und `PASSWORD_RESET_BASE_URL=http://localhost:5173` gesetzt sein. Nach der Datenbankinitialisierung (`npm run db:init:dev -- --apply`) in getrennten Terminals `npm run dev` und `npm run dev:reset-worker` starten. Der Worker verarbeitet Anfragen im Minutenintervall. Für Resend muss der Verein Resend ausdrücklich auswählen; API-Key und Absender müssen lokal konfiguriert sein. Bei onboarding@resend.dev gelten die Empfängerbeschränkungen des Resend-Testbetriebs.

### Windows: HTTPS-Zertifikate

Bei `UNABLE_TO_GET_ISSUER_CERT_LOCALLY` unter Node.js 26 kann der vertrauenswürdige Windows-Zertifikatsspeicher eingebunden werden:

```powershell
$env:NODE_USE_SYSTEM_CA = "1"
node -e "fetch('https://api.resend.com').then(r => console.log('HTTP-Status:', r.status)).catch(e => console.error(e.message, e.cause?.code))"
npm run dev:reset-worker
```

Die TLS-Prüfung darf nicht deaktiviert werden. Die lokale Zertifikatslösung wurde am 07.12.2026 vom Anwender als erfolgreich bestätigt; die vollständige manuelle Reset-Abnahme ist separat zu protokollieren. DEMO bleibt ohne Reset-Versand. Der produktive Scheduled Worker muss bei der Freigabe separat verifiziert werden.

## Abnahmeergebnis 07.12.2026

Gemäss Bestätigung der Projektleitung: ST-88-01 bis ST-88-17 sowie ST-88-19 und ST-88-20 bestanden (19/20). ST-88-18 ist nicht fehlgeschlagen, sondern bis zur produktiven Veröffentlichung V2.0.0 zurückgestellt. Nach Veröffentlichung im Netlify-Dashboard die geplante Ausführung und einen vollständigen Reset mit einem autorisierten Testkonto prüfen und Ergebnis dokumentieren. Keine produktive Änderung im Rahmen dieser Abnahme.
