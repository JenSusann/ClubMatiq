# Screenshot-Katalog – Hilfe-Center V2.0.0

Stand: 15.12.2026. Geplante Aufnahmen, keine vorhandenen Bilddateien behauptet.

## Aufnahme und Datenschutz

- Ausschliesslich isolierte DEV-Seed-Daten verwenden; keine echten Mitglieder, E-Mail-Adressen, Zugangsdaten, Zertifikate, Tokens oder Zahlungsinformationen abbilden.
- Browser auf einheitliche Breite und 100 % Zoom einstellen. Relevante Aktionen und Dialoge vollständig zeigen.
- WebP bevorzugen, alternativ PNG. Dateinamen klein und mit Bindestrichen; weitere Aufnahmen mit -02, -03 nummerieren.
- Für technische Anleitungen ohne sinnvolle sichere Aufnahme kann ein Bild bewusst entfallen. Keine geheimen Konfigurationsfelder fotografieren.
- Erst nach Sichtprüfung in `src/lib/hilfe.ts` beim passenden Abschnitt unter `bilder` mit `src`, `alt` und optional `beschreibung` referenzieren. URL beginnt mit `/hilfe/`, ohne `static`.
- Desktop und mobile Darstellung, Originalgrösse und CI prüfen.

## Geplante Erstaufnahmen

| Artikel-Slug | DEV-Seite | Dateipfad | Status |
|---|---|---|---|
| erste-schritte | `/registrieren` | `static/hilfe/grundlagen/erste-schritte-01.webp` | Offen |
| dashboard-rollen | `/dashboard` | `static/hilfe/grundlagen/dashboard-rollen-01.webp` | Offen |
| rollen-berechtigungen | `/administration/rollen` | `static/hilfe/grundlagen/rollen-berechtigungen-01.webp` | Offen |
| passwort-zuruecksetzen | `/passwort-vergessen` | `static/hilfe/grundlagen/passwort-zuruecksetzen-01.webp` | Offen |
| session-passwort | `/passwort-aendern` | `static/hilfe/grundlagen/session-passwort-01.webp` | Offen |
| inventar | `/inventar` | `static/hilfe/inventar/inventar-01.webp` | Offen |
| artikel-archiv | `/inventar` | `static/hilfe/inventar/artikel-archiv-01.webp` | Offen |
| qr-code | `/qr-code` | `static/hilfe/inventar/qr-code-01.webp` | Offen |
| lagerjournal | `/inventar/lagerbewegungen` | `static/hilfe/inventar/lagerjournal-01.webp` | Offen |
| inventarbewertung | `/inventarbewertung` | `static/hilfe/inventar/inventarbewertung-01.webp` | Offen |
| ausleihen | `/ausleihen` | `static/hilfe/ausleihen/ausleihen-01.webp` | Offen |
| inventur | `/inventur` | `static/hilfe/inventur/inventur-01.webp` | Offen |
| vereinskleider | `/vereinskleider` | `static/hilfe/vereinskleider/vereinskleider-01.webp` | Offen |
| bestellbedarf | `/vereinskleider/bestellbedarf` | `static/hilfe/vereinskleider/bestellbedarf-01.webp` | Offen |
| kleiderpreise | `/vereinskleider/bestand` | `static/hilfe/vereinskleider/kleiderpreise-01.webp` | Offen |
| kleiderverkauf | `/vereinskleider/verkauf` | `static/hilfe/vereinskleider/kleiderverkauf-01.webp` | Offen |
| rabatte-erstbezug | `/stammdaten/rabatte` | `static/hilfe/vereinskleider/rabatte-erstbezug-01.webp` | Offen |
| bestellungen | `/vereinskleider/bestellungen` | `static/hilfe/vereinskleider/bestellungen-01.webp` | Offen |
| bestellungen-stornieren | `/vereinskleider/bestellungen` | `static/hilfe/vereinskleider/bestellungen-stornieren-01.webp` | Offen |
| vereinskleider-excel | `/vereinskleider/historie` | `static/hilfe/vereinskleider/vereinskleider-excel-01.webp` | Offen |
| sammelbestellungen | `/vereinskleider/sammelbestellungen` | `static/hilfe/vereinskleider/sammelbestellungen-01.webp` | Offen |
| kleiderbestellformulare | `/vereinskleider/bestellformulare` | `static/hilfe/vereinskleider/kleiderbestellformulare-01.webp` | Offen |
| preiskorrekturen | `/vereinskleider/preiskorrekturen` | `static/hilfe/vereinskleider/preiskorrekturen-01.webp` | Offen |
| retouren | `/vereinskleider/retouren` | `static/hilfe/vereinskleider/retouren-01.webp` | Offen |
| stammdaten | `/stammdaten` | `static/hilfe/stammdaten/stammdaten-01.webp` | Offen |
| mitglieder-import | `/stammdaten/mitglieder` | `static/hilfe/stammdaten/mitglieder-import-01.webp` | Offen |
| mitglieder-verwalten | `/stammdaten/mitglieder` | `static/hilfe/stammdaten/mitglieder-verwalten-01.webp` | Offen |
| riegen | `/stammdaten/riegen` | `static/hilfe/stammdaten/riegen-01.webp` | Offen |
| benutzerverwaltung | `/benutzer` | `static/hilfe/benutzerverwaltung/benutzerverwaltung-01.webp` | Offen |
| verrechnung | `/vereinskleider/verrechnung` | `static/hilfe/finanzen/verrechnung-01.webp` | Offen |
| gutschriften | `/vereinskleider/verrechnung` | `static/hilfe/finanzen/gutschriften-01.webp` | Offen |
| clubdesk-abgleich | `/vereinskleider/verrechnung` | `static/hilfe/finanzen/clubdesk-abgleich-01.webp` | Offen |
| vereinseinstellungen | `/vereinseinstellungen` | `static/hilfe/einstellungen/vereinseinstellungen-01.webp` | Offen |
| e-mail-einstellungen | `/mail-einstellungen` | `static/hilfe/einstellungen/e-mail-einstellungen-01.webp` | Offen |
| m365-mehrere-vereine-netlify | `/mail-einstellungen` | `static/hilfe/einstellungen/m365-mehrere-vereine-netlify-01.webp` | Offen |
| schadensmeldungen | `/meldungen` | `static/hilfe/inventar/schadensmeldungen-01.webp` | Offen |

## Aufnahme-Reihenfolge

1. Standardadmin: Dashboard, Inventar, Stammdaten, Benutzer und Rollen.
2. Materialverantwortlich: Ausleihen, Inventur, Kleiderbestand, Verkauf, Bestellungen, Wareneingang und Retouren.
3. Kassier: Inventarbewertung, Verrechnung, Gutschriften und ClubDesk-Abgleich.
4. Öffentliche Seiten und Passwortfunktionen ohne eingegebene persönliche Daten.

Bei Rollenprofilen genügt für die Dokumentation die Standardadmin-Verwaltungsansicht; keine technische Profilfreigabe nur für Screenshots erforderlich.
