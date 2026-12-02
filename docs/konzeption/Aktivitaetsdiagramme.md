# Aktivitätsdiagramme der Kernprozesse

Stand 02.12.2026. Fachliche Soll-Modelle aus Issue-Anforderungen; keine aus Quellcode generierten Ausführungstraces. GitHub rendert Mermaid. Fehlerpfade sind vereinfacht; Details in den verlinkten Issues.

## Inventurabschluss – [#12](https://github.com/JenSusann/ClubMatiq/issues/12), [#22](https://github.com/JenSusann/ClubMatiq/issues/22)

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

## Ausleihe und Rückgabe – [#44](https://github.com/JenSusann/ClubMatiq/issues/44)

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

## Kleiderbedarf und Beschaffung – [#170](https://github.com/JenSusann/ClubMatiq/issues/170)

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

## Zweck und Grenzen

Die Diagramme machen Entscheidungen und Rücksprünge sichtbar und unterstützen die Ableitung neutraler Testaufgaben. Sie ersetzen weder Berechtigungsprüfungen noch Transaktions- und Konkurrenztests. Abgleich mit realer UI und Code bleibt Teil der fachlichen Review.
