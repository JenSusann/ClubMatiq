# #99 – Feingranulare Berechtigungen

Anforderung 11.12.2026: einzelne Funktionskacheln separat delegierbar machen. Keine Freigabe neuer Rechte ohne API- und Seitenschutz.

## Vereinskleider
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

## Administration
Benutzer lesen, eingeschränkt einladen und Stammdaten bearbeiten separat. Keine Rollenvergabe, Adminänderung, Passwortübernahme oder Sessionübernahme durch delegierte Benutzerverwaltung. Vereinsprofil und E-Mail-Konfiguration separat; keine Ausgabe gespeicherter Geheimnisse. Rollenverwaltung und technische Freigabe bleiben geschützten Standardadmins vorbehalten.

## Umsetzung und Abnahme
- Bestehende Standardrollen unverändert erhalten; bestehende Profilrechte explizit migrieren, keine stillschweigende Erweiterung.
- Pro Kachel Seitenzugriff, Navigation, Vorschau, API-Methoden und Datenprojektionen gemeinsam prüfen.
- Gemeinsam verwendete APIs nur mit erforderlicher Minimalprojektion freigeben.
- Positive und negative Tests pro Recht, direkte API-Aufrufe, Mandantentrennung und Eskalationsschutz.
- Bis zur vollständigen Umsetzung keine neuen Rechte in delegierbare Liste aufnehmen.
