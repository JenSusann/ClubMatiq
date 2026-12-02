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

| AC-9-01 / [#9](https://github.com/JenSusann/ClubMatiq/issues/9) | Berechtigte Person, gültige Artikeldaten | Artikel speichern und erneut öffnen | Gespeicherte Daten stimmen überein |
| AC-9-02 / [#9](https://github.com/JenSusann/ClubMatiq/issues/9) | Pflichtfeld fehlt | Artikel speichern | Validierungsfehler; kein ungültiger Artikel gespeichert |
| AC-15-01 / [#15](https://github.com/JenSusann/ClubMatiq/issues/15) | Admin im Verein A; Benutzer in Verein B | Benutzer aus Verein B bearbeiten | Zugriff abgewiesen; keine Änderung |
| AC-15-02 / [#15](https://github.com/JenSusann/ClubMatiq/issues/15) | Letzter aktiver Admin | Eigenes Konto deaktivieren | Deaktivierung verhindert |
| AC-15-03 / [#15](https://github.com/JenSusann/ClubMatiq/issues/15) | Aktive Sitzung eines Benutzers | Admin deaktiviert dessen Konto | Konto bleibt erhalten; Sitzung invalidiert |
| AC-69-01 / [#69](https://github.com/JenSusann/ClubMatiq/issues/69) | Zwei übergebene Stücke; eines wiederverkaufsfähig retourniert | Teilretoure erfassen | Verfügbarer Bestand steigt um eins; zuordenbare Gutschrift |
| AC-69-02 / [#69](https://github.com/JenSusann/ClubMatiq/issues/69) | Ein nicht wiederverkaufsfähiges Stück | Retoure erfassen | Kein Anstieg des verfügbaren Bestands |
| AC-69-03 / [#69](https://github.com/JenSusann/ClubMatiq/issues/69) | Finanzzuordnung mehrdeutig | Retoure bestätigen | Vorgang blockiert |
| AC-71-01 / [#71](https://github.com/JenSusann/ClubMatiq/issues/71) | Mitglied mit zwei zugeordneten Turnriegen | CSV erneut importieren | Beide Riegen berücksichtigt; bestehende Erstbezugsansprüche erhalten |
| AC-71-02 / [#71](https://github.com/JenSusann/ClubMatiq/issues/71) | Gruppe ist reine Funktionsgruppe ohne Riegenzuordnung | CSV importieren | Keine automatische Interpretation als Turnriege |
| AC-165-01 / [#165](https://github.com/JenSusann/ClubMatiq/issues/165) | Offene Rechnung CHF 100; zulässiger Rabatt CHF 10 | Rabatt mit Begründung erfassen | Restforderung CHF 90; eigener Korrekturbeleg; Original unverändert; keine Lagerbewegung |
| AC-165-02 / [#165](https://github.com/JenSusann/ClubMatiq/issues/165) | Rabattkorrektur ohne Begründung | Speichern versuchen | Korrektur abgewiesen |
| AC-166-01 / [#166](https://github.com/JenSusann/ClubMatiq/issues/166) | Falsch erfasste Zahlung CHF 50; tatsächlich CHF 40 eingegangen | Gegenbuchung und Ersatzbuchung mit Begründung erfassen | Nettozahlung CHF 40; Original und Historie erhalten; keine automatische Auszahlung |
| AC-166-02 / [#166](https://github.com/JenSusann/ClubMatiq/issues/166) | Zahlung bereits korrigiert | Dieselbe Korrektur erneut ausführen | Doppelkorrektur verhindert |

## Nachweisführung

Bestehende Testreferenzen siehe [Requirements Traceability Matrix](Requirements-Traceability-Matrix.md) und [Systemabnahmeprotokoll](../testing/System-Abnahmetestprotokoll.md). Eine genaue Zuordnung jedes neuen AC-Szenarios zu einem bestehenden Testfall bleibt offen, bis Eingaben und erwartete Ergebnisse einzeln abgeglichen wurden. Insbesondere #34 enthält noch nicht abgehakte Originalkriterien; der geschlossene Issue-Status ersetzt diese Prüfung nicht.
