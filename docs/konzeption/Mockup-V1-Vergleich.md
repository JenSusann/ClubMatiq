# Referenz-Mockup, Funktionsvergleich und Aktivitätsdiagramme

Stand 02.12.2026. Basis: README 3.3–3.4 und Abschlussnachweis [#6](https://github.com/JenSusann/ClubMatiq/issues/6). Das PowerPoint-Mockup wurde in diesem Schritt nicht erneut geöffnet oder visuell verglichen; die dokumentierten 21 Bildschirmansichten und drei simulierten Workflows dienen als Referenz. Kein pixelgenauer Vergleich, keine neue Usability-Abnahme.

| Workflow | Dokumentierter Mockup-Stand | V1-Funktion laut Projektnachweisen | Designreflexion |
|---|---|---|---|
| Artikelerfassung | Statische Simulation | Persistente Artikelverwaltung mit Eingabevalidierung (#9) | Datenqualität und Wiederauffindbarkeit ergänzen die reine Navigation |
| QR-Code | Statische Simulation | Artikelbezogener Zugriff (#33) | QR erleichtert Einstieg; keine Aussage über gemessene Zeitersparnis |
| Vereinskleiderbestellung | Statische Simulation | Verkauf, offene Preise, Teilzahlungen, Beschaffung, Bedarf (#34, #46, #68, #170) | Trennung der Folgeprozesse unterstützt komplexe reale Fälle, erhöht aber Navigationsbedarf |

## Nachweise

- [PowerPoint-Referenz](ClubMatiq_Mockup.pptx) und [Aufgabe 10](ui-prototyping.pdf)
- [Artikelübersicht](../images/artikeluebersicht.png), [QR-Code](../images/qr-code.png), [Kleiderverkauf](../images/kleiderverkauf.png), [Verrechnung](../images/verrechnung.png)
- [Pilotfeedback](../requirements/Requirements-Traceability-Matrix.md), [Systemabnahme](../testing/System-Abnahmetestprotokoll.md)

## Ausstehender visueller Vergleich

Mockup im Präsentationsmodus und V1-Demo mit identischen Aufgaben öffnen. Je Workflow Einstiegsseite, Eingabefelder, Rückmeldungen, Navigation und Abweichungen anhand datierter Screenshots prüfen. Erst danach konkrete visuelle Änderungen als beobachtet dokumentieren. Die bestehenden Screenshots sind nicht automatisch als V1-Stand verifiziert.


---

## Aktivitätsdiagramme der Kernprozesse

Stand 02.12.2026. Fachliche Soll-Modelle aus Issue-Anforderungen; keine aus Quellcode generierten Ausführungstraces. GitHub rendert Mermaid. Fehlerpfade sind vereinfacht; Details in den verlinkten Issues.

### Inventurabschluss – [#12](https://github.com/JenSusann/ClubMatiq/issues/12), [#22](https://github.com/JenSusann/ClubMatiq/issues/22)

```mermaid
flowchart TD
 A([Start]) --> B[Offene Inventur auswählen]
 B --> C[Ist-Mengen erfassen]
 C --> D{Abschluss zulässig?}
 D -- Nein --> E[Fehler anzeigen und prüfen]
 E --> C
 D -- Ja --> F[Bestände aktualisieren und Abschluss protokollieren]
 F --> G[Abgeschlossene Inventur anzeigen]
 G --> H([Ende])
```

Doppelabschluss darf keine weitere Buchung erzeugen.

### Ausleihe und Rückgabe – [#44](https://github.com/JenSusann/ClubMatiq/issues/44)

```mermaid
flowchart TD
 A([Start]) --> B[Artikel und Menge auswählen]
 B --> C{Ausleihe zulässig?}
 C -- Nein --> B
 C -- Ja --> D[Ausleihe erfassen]
 D --> E[Offene Ausleihe anzeigen]
 E --> F[Rückgabemenge erfassen]
 F --> G{Menge gültig?}
 G -- Nein --> F
 G -- Ja --> H[Rückgabe buchen und Status aktualisieren]
 H --> I{Restmenge offen?}
 I -- Ja --> E
 I -- Nein --> J([Ende])
```

### Kleiderbedarf und Beschaffung – [#170](https://github.com/JenSusann/ClubMatiq/issues/170)

```mermaid
flowchart TD
 A([Start]) --> B[Offene Bestellmengen je Variante ermitteln]
 B --> C[Verfügbaren Bestand und zuordenbare Liefermengen berücksichtigen]
 C --> D{Fehlmenge vorhanden?}
 D -- Nein --> E[Kein weiterer Bestellbedarf]
 D -- Ja --> F[Fehlmengen auswählen]
 F --> G[Lieferantenbestellungsentwurf erstellen]
 G --> H[Lieferant und Mengen prüfen]
 H --> I{Bestätigung?}
 I -- Nein --> H
 I -- Ja --> J[Entwurf im vorgesehenen Bestellprozess weiterbearbeiten]
 E --> K([Ende])
 J --> K
```

Keine automatische Bestellung aus der Bedarfsberechnung.

### Zweck und Grenzen

Die Diagramme machen Entscheidungen und Rücksprünge sichtbar und unterstützen die Ableitung neutraler Testaufgaben. Sie ersetzen weder Berechtigungsprüfungen noch Transaktions- und Konkurrenztests. Abgleich mit realer UI und Code bleibt Teil der fachlichen Review.
