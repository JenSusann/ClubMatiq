# Akzeptanzkriterien – Given / When / Then

Stand 02.12.2026. Nachträgliche Konkretisierung ausgewählter Kernworkflows anhand der bestehenden Issue-Anforderungen. Zahlen sind illustrative Testdaten, keine historischen Messwerte. Die Szenarien sind Soll-Kriterien; bestehende Abnahmen werden nicht automatisch auf diese neuen Formulierungen übertragen. Originalkriterien und Checkboxen bleiben unverändert.

| ID / Issue | Given – Vorbedingung | When – Aktion | Then – erwartetes Ergebnis |
|---|---|---|---|
| AC-12-01 / [#12](https://github.com/JenSusann/ClubMatiq/issues/12) | Offene Inventur, Sollbestand 10, gezählter Bestand 8; berechtigte Person | Inventur abschliessen | Bestand 8; abgeschlossene Inventur bleibt abrufbar; Abschluss protokolliert |
| AC-12-02 / #12 | Inventur bereits abgeschlossen | Erneuten Abschluss versuchen | Keine zweite Bestandsbuchung |
| AC-44-01 / [#44](https://github.com/JenSusann/ClubMatiq/issues/44) | Ausleihbarer Artikel und berechtigte Person im Verein | Ausleihe erfassen | Ausleihe wird gespeichert und in der Vereinsübersicht angezeigt |
| AC-44-02 / #44 | Offene Ausleihe | Vollständige Rückgabe erfassen | Ausleihstatus wird automatisch aktualisiert |
| AC-44-03 / #44 | Ausleihe gehört Verein A | Person aus Verein B ruft ihre Ausleihübersicht ab | Ausleihe aus Verein A erscheint nicht |
| AC-34-01 / [#34](https://github.com/JenSusann/ClubMatiq/issues/34) | Mitglied mit gültigem Erstbezugsanspruch auf ein T-Shirt; verfügbare Grösse | Erstbezug mit Direktabgabe erfassen | CHF 0.00 verrechnet, Anspruch dokumentiert, Bestand um eins reduziert |
| AC-34-02 / #34 | Erstbezugsanspruch für diese Artikelart bereits genutzt | Weiteren Bezug erfassen | Keine erneute Erstbezugsvergünstigung; regulärer Preis angewendet |
| AC-170-01 / [#170](https://github.com/JenSusann/ClubMatiq/issues/170) | Offener Bedarf 5, verfügbarer Bestand 2, keine zuordenbare Lieferantenbestellung; gleiche Variante | Bestellbedarf anzeigen | Verbleibender Nachbestellbedarf 3 |
| AC-170-02 / #170 | Bedarf für Grösse S; Überschuss nur in Grösse M | Bedarf berechnen | Überschuss in M deckt Bedarf in S nicht |
| AC-170-03 / #170 | Gefilterte Bedarfsübersicht | Excel exportieren | Export entspricht gefilterter Übersicht |
| AC-170-04 / #170 | Ausgewählte Fehlmengen und berechtigte Person | Lieferantenbestellungsentwurf erstellen | Lieferant und Mengen vor Bestätigung prüfbar und anpassbar; keine automatische Bestellung |

## Nachweisführung

Bestehende Testreferenzen siehe [Requirements Traceability Matrix](Requirements-Traceability-Matrix.md) und [Systemabnahmeprotokoll](../testing/System-Abnahmetestprotokoll.md). Eine genaue Zuordnung jedes neuen AC-Szenarios zu einem bestehenden Testfall bleibt offen, bis Eingaben und erwartete Ergebnisse einzeln abgeglichen wurden. Insbesondere #34 enthält noch nicht abgehakte Originalkriterien; der geschlossene Issue-Status ersetzt diese Prüfung nicht.
