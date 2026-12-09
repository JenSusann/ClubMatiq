# Rollen-Audit #99 / #101

## Erste geprüfte Stellen

- `hooks.server.ts`: lädt Benutzer pro Request frisch, übernimmt bisher nur `rolle`; Kassier-Seitenschutz ist rollenbasiert.
- `app.d.ts`: fünf feste Rollen; keine effektiven Rechte.
- `api/benutzer/[id]`: feste Rollenliste, Selbstschutz und Adminzählung; Zählung und Änderung nicht atomar. Sessionlöschung bei Rollenwechsel. DELETE nutzt Transaktion, Adminzählung jedoch davor.
- `api/benutzer/manuell`: feste Rollenliste.
- `lib/server/einladungen.ts`: Einladung speichert Einzelrolle.
- `+layout.server.ts`: gibt Benutzer an Client weiter.
- `dashboard/+page.server.ts`: direkte Rollenvergleiche für Kennzahlen und Adminvorschau.
- `lib/rollenVorschau.svelte.ts`: feste Rollen im Client.

## Entwurf

Eigene Profile mit ObjectId, vereinId, normalisiertem Namensschlüssel, Revision und Änderungsmetadaten. Eindeutiger zusammengesetzter Index auf vereinId und namensschluessel vor Schreibfreigabe. Option eigeneRollenAktiv nur bei explizitem true. Bestehende Standardrollen bleiben unverändert. Referenzmodell und gemeinsame Transaktionssperre pro Verein vor Zuweisungsfreigabe implementieren. Keine Aktivierung bis alle direkten Rollenprüfungen, Sessionauflösung, Einladungsannahme und Adminschutz geprüft sind. #101 erweitert später die Einzelreferenz auf eine validierte Liste; keine zweite unabhängige Autorisierungsquelle.

## Offen

Vollständiger Audit aller Seiten/API-Routen, Navigation, Einladungsannahme, Login, Session-API, Seeds, Indizes, Historie und transaktionale Schutzregeln. Diese Datei ist ein Zwischenstand, keine Sicherheitsfreigabe.
