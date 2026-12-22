# DEV-Testdaten (Issue #145)

## Umgebung und Sicherheit

DEV verwendet ausschliesslich die Datenbank `clubmatiq_dev` und den Benutzer `clubmatiq_dev_user` mit genau einer Rolle: `readWrite` auf dieser Datenbank. DEMO, TEST und PROD bleiben getrennt. Das Script prüft sowohl die lokale Konfiguration als auch die tatsächlich authentifizierten Rollen.

In der lokalen, nicht versionierten .env müssen MONGODB_DB_NAME und MONGODB_URI passend eingerichtet sein. Für jeden der beiden Vereine werden fünf unterschiedliche Passwörter mit mindestens 16 Zeichen benötigt:

- DEV_PASSWORD_MUSTERHAUSEN_ADMIN
- DEV_PASSWORD_MUSTERHAUSEN_MATERIALVERANTWORTLICH
- DEV_PASSWORD_MUSTERHAUSEN_LEITER
- DEV_PASSWORD_MUSTERHAUSEN_MITGLIED
- DEV_PASSWORD_MUSTERHAUSEN_KASSIER
- DEV_PASSWORD_BEISPIELDORF_ADMIN
- DEV_PASSWORD_BEISPIELDORF_MATERIALVERANTWORTLICH
- DEV_PASSWORD_BEISPIELDORF_LEITER
- DEV_PASSWORD_BEISPIELDORF_MITGLIED
- DEV_PASSWORD_BEISPIELDORF_KASSIER

Keine echten Zugangsdaten versionieren. Die Benutzeradressen folgen dem Muster rolle@vereinskennung.dev.clubmatiq.example. Die ClubDesk-Integration ist deaktiviert.

**DEV-Kennzeichnung (Ergänzung 22.12.2026):** Das globale Layout zeigt bei exakt `clubmatiq_dev` einen roten DEV-Hinweis auch vor der Anmeldung. Der Hinweis ist rein visuell; Zugriffsrechte und Integrationskonfiguration werden dadurch nicht verändert. [Sichtprüfungen ST-ENV](System-Abnahmetestprotokoll.md#sichtprüfung-dev-demo-umgebungskennzeichnung-22122026).

## Kommandos

| Kommando | Wirkung |
| --- | --- |
| npm run db:seed:dev | Schreibfreie Vorschau |
| npm run db:seed:dev -- --apply | Erstbefüllung; bei vorhandenen Seed-Vereinen werden ausschliesslich fehlende Seed-Benutzer ergänzt |
| npm run db:reset:dev | Schreibfreie Reset-Vorschau |
| npm run db:reset:dev -- --apply --confirm=clubmatiq_dev | Löscht die Inhalte der erlaubten DEV-Collections und erstellt die Seed-Daten neu |

Vor einem Reset DEV-Backup erstellen und Zieldatenbank kontrollieren. Ein Reset löscht auch manuell erfasste DEV-Daten und Sessions. Unbekannte Collections verhindern den Reset. Löschungen, Befüllung und Konsistenzprüfung erfolgen in einer Transaktion. Eine wiederholte Befüllung ergänzt fehlende Seed-Benutzer, repariert aber keine teilweise gelöschten Geschäftsdaten. Bestehende Benutzer werden nicht geändert; ID- oder E-Mail-Konflikte führen zum Transaktionsabbruch.

## Vorgesehene Testdaten

Zwei fiktive Vereine (Musterhausen und Beispieldorf), zehn Benutzer, 80 Artikel, 200 Artikelvarianten, 80 Mitglieder, Stammdaten, Ausleihen, Verkäufe mit Erstbezug und Rabatten, Teilzahlungen, Retouren, Stornierungen, Gutschriften, Sammelbestellungen, Schadensmeldungen, Lagerjournal, acht Inventuren und Inventarbewertungen. Die Mengen sind Sollwerte, keine bestätigten Ergebnisse eines Datenbanklaufs.

## Abnahme

| ID | Prüfung | Status |
| --- | --- | --- |
| ST-145-01 | Falsche Datenbank und Benutzer ablehnen | Sicherheitstests lokal gemäss Rückmeldung bestanden |
| ST-145-02 | Ungültige Reset-Parameter ablehnen | Sicherheitstests lokal gemäss Rückmeldung bestanden |
| ST-145-03 | Dry-Run ohne Änderungen | Offen |
| ST-145-04 | Beide Vereine vollständig befüllt | Offen |
| ST-145-05 | Wiederholung ohne Dokumentänderungen | Offen |
| ST-145-06 | Mandantentrennung und Bestandsabgleich | Offen |
| ST-145-07 | Rechnungen, Gutschriften und Reservierungen | Offen |
| ST-145-08 | Inventuren und Protokolle | Offen |
| ST-145-09 | Zusätzliche DB-Rechte ablehnen | Offen |
| ST-145-10 | Unbekannte Collection verhindert Reset | Offen |
| ST-145-11 | Vollständiger Rollback bei Schreibfehler | Offen |
| ST-145-12 | Bestätigter Reset und manuelle UI-Abnahme | Offen |

Die authentifizierten MongoDB-Sicherheitstests wurden in CI #1333 erfolgreich ausgeführt. Die manuelle DEV-Abnahme bleibt separat offen. Kein produktiver Einsatz und keine Freigabe allein aufgrund dieser Dokumentation.

## V2 – Kassier/in (#79)

Die zusätzlichen DEV-Konten sind `kassier@musterhausen.dev.clubmatiq.example` und `kassier@beispieldorf.dev.clubmatiq.example`. Für den V2-DEMO-Seed ist `kassier@clubmatiq.example` vorgesehen; das zusätzliche Passwort wird als `DEMO_PASSWORD_KASSIER` in `.env.demo.local` hinterlegt. Alle Seed-Passwörter müssen je Umgebung unterschiedlich und mindestens 16 Zeichen lang sein. Bestehende V1-Umgebungen nicht zurücksetzen; die neuen Konten erst in einer freigegebenen V2-Umgebung anlegen.

### Manuelle Abnahme #79 – 06.12.2026

| ID | Prüfung | Soll | Ergebnis |
|---|---|---|---|
| ST-79-01 | Anmeldung und Rollenvorschau | Kassier-Menü sichtbar | Bestanden |
| ST-79-02 | Inventar, Bewertung und Journal | Lesen und Export möglich, keine Lageränderung | Bestanden |
| ST-79-03 | Bestellungen und Verkaufshistorie | Lesen und Export möglich | Bestanden |
| ST-79-04 | Rechnung und Teilrechnung | Erstellung möglich | Bestanden |
| ST-79-05 | Zahlung und Zahlungskorrektur | Finanzbuchung ohne Lageränderung | Bestanden |
| ST-79-06 | Gutschrift und ClubDesk-Abgleich | Finanzstatus und Export möglich | Bestanden |
| ST-79-07 | Verkauf, Übergabe, Storno, Preis- und Rabattkorrektur | Keine operative Schreibberechtigung | Bestanden |
| ST-79-08 | Benutzer- und Vereinsverwaltung | Zugriff auf Verwaltungsaktionen verweigert | Bestanden |
| ST-79-09 | Fremde Vereinsdaten | Kein Zugriff | Bestanden |
| ST-79-10 | Rollenwechsel | Alte Sitzung ungültig | Bestanden |

Alle zehn Prüfungen wurden am 06.12.2026 in der manuellen Abnahme als bestanden bestätigt. CI #1338 erfolgreich. Keine Veröffentlichung erfolgt.

## Eigene Rollen – DEV-Abnahme und Bedienung

Standardrollen bleiben geschützt; die Inventarbewertung ist bei Standardrollen Admin und Kassier vorbehalten. Eigene Rollen ersetzen die Standardrechte vollständig, sie erweitern diese nicht. Benutzer- und Vereinsverwaltung bleiben Standardadministratoren vorbehalten.

### DEV vorbereiten

Nur mit der isolierten DEV-Konfiguration in .env:

```powershell
npm run db:seed:dev -- --dry-run
npm run db:seed:dev -- --apply
node scripts/rollen-testfreigabe.mjs --enable --dry-run
node scripts/rollen-testfreigabe.mjs --enable --apply
```

Das Freigabeskript akzeptiert ausschliesslich clubmatiq_dev mit DEV-Datenbankbenutzer und dem deterministischen Musterverein. Zusätzlich prüft es über MongoDB connectionStatus die tatsächlich authentifizierte Identität und genau eine readWrite-Rolle auf clubmatiq_dev, auch im Dry-Run. Bei zusätzlichen Rechten bricht es vor Änderungen ab. Es aktiviert keine Rollenverwaltung und ändert keine Standardkonten. Im zweiten DEV-Verein bleibt die technische Freigabe unverändert.

### Bedienung

1. Als Standardadmin die eigene Rollenverwaltung aktivieren.
2. Profil erstellen oder Beispielprofil wählen. Nur benötigte Rechte auswählen.
3. In der Benutzerverwaltung ein separates Testkonto erstellen oder ein bestehendes Nicht-Admin-Testkonto umstellen.
4. Mit dem Testkonto neu anmelden und Navigation, Aktionen und direkte API-Zugriffe gemäss [ST-99 im System- und Abnahmetestprotokoll](System-Abnahmetestprotokoll.md#v2--issue-99-benutzerdefinierte-rollen) prüfen.
5. Vor Löschen oder Deaktivieren alle Profilkonten auf Standardrollen zurückstellen und offene Profileinladungen bereinigen.

### Rücknahme

```powershell
node scripts/rollen-testfreigabe.mjs --disable --apply
```

Profil-Sessions werden widerrufen. Profilkonten erhalten keinen Standardrollen-Fallback. Die produktive Freigabe ist nicht Bestandteil dieses Skripts und bleibt bis zum vollständigen Audit gesperrt.

