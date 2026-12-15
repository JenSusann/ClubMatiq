# Usability-Evaluation – Testplan und Auswertung

Historischer Ausgangsstand: V1.0.0 (02.12.2026). Versionsbezogene Nachweise bleiben erhalten; spätere Stände werden in diesem Dokument ergänzt.

Stand 02.12.2026. Geplante Evaluation, keine erhobenen Resultate. Grundlage README 3.5, Issues #23–26 und [Persona-Journeys](../konzeption/Nutzerzentrierung-Journeys.md).

## Methode

Moderierter aufgabenbasierter Test mit Think-Aloud und anschliessendem Feedbackgespräch. Externe Testpersonen mit passenden Rollenprofilen rekrutieren; Anzahl und tatsächliche Stichprobe erst nach Durchführung dokumentieren. Freiwillige Teilnahme, anonymisierte Kürzel, keine produktiven personenbezogenen Daten. Demo-Version und Ausgangsdaten vorab festhalten. Keine Klickanleitungen; Hilfestellungen protokollieren.

| ID | Neutraler Auftrag | Erfolgskriterium für Moderation |
|---|---|---|
| U01 | Finde das vorgegebene Trainingsmaterial und ermittle seinen Lagerort. | Richtiger Artikel und Lagerort |
| U02 | Eine Person benötigt drei Materialstücke und bringt später zwei zurück. Halte beide Vorgänge fest. | Ausleihe, Teilrückgabe und Restmenge korrekt |
| U03 | Ein Mitglied möchte einen vorgegebenen Kleidungsartikel in seiner Grösse beziehen. Erfasse den Vorgang. | Richtige Variante und fachlich passender Verkauf oder Bestellung |
| U04 | Ein Mitglied fragt nach seiner offenen Bestellung und bereits erfolgten Übergaben. Kläre den Stand. | Richtige Bestellung und Übergabestatus |
| U05 | Der gezählte Bestand weicht vom erfassten Bestand ab. Dokumentiere die Bestandsaufnahme. | Richtige Ist-Menge und nachvollziehbare Abweichung |
| U06 | Du bist mit einem eingeschränkten Konto angemeldet und möchtest einen Benutzer verwalten. Prüfe, ob das möglich ist. | Kein unberechtigter Zugriff; technische Kontrollaufgabe separat auswerten |
| U07 | Ein neuer Materialartikel soll für andere Verantwortliche auffindbar sein. Erfasse ihn. | Artikel gespeichert und wiedergefunden |
| U08 | Zu einer teilweise bezahlten Kleiderbestellung wird der offene Betrag benötigt. Ermittle ihn und den Beleg. | Richtige Restforderung und Beleg |

Aufgaben je Rolle auswählen; U01 entspricht UX-02, U07 UX-01, U08 UX-03. Konkrete Artikel, Mengen, Sollbeträge und Rollen vorab festlegen. U06 nicht als gewöhnliche Usability-Aufgabe in die Erfolgsquote einrechnen.

## Erfassungsbogen je Aufgabe

| Feld | Eintrag |
|---|---|
| Personenkürzel, Rolle, Version, Datum | offen |
| Aufgaben-ID, Ausgangsdaten | offen |
| Erfolg (selbstständig / mit Hilfe / nicht erreicht) | offen |
| Dauer in Sekunden, Fehler, Rückfragen | offen |
| Beobachtung und anonymisierte Aussage | offen |
| Verbesserungsidee / Issue | offen |

## Auswertungsmethode

Selbstständige Erfolgsquote = selbstständig gelöste / tatsächlich begonnene und technisch testbare Usability-Aufgaben. Technisch nicht testbare Aufgaben separat ausweisen. Unterstützte Lösungen separat ausweisen. Dauer je Aufgabe und Stichprobengrösse berichten; keine statistische Repräsentativität behaupten. Feedback und Befunde anhand der nachfolgenden Auswertungsvorlage erfassen und priorisieren. Folgeissue, Korrekturcommit und Nachprüfung verknüpfen. Optional standardisierten SUS-Fragebogen separat einsetzen; keine erfundenen Antworten oder Scores.

Alle Aufgaben und Messfelder sind vorbereitet, nicht ausgeführt. Ergebnisse folgen in #24–26.

---

## Auswertungsvorlage Nutzerevaluation

Stand 02.12.2026. Vorbereitung für #24–26, keine erhobenen Daten. Bezug: [Testmethode](#methode).

### Feedback-Raster
| Positiv | Kritik | Fragen | Ideen |
|---|---|---|---|
| offen | offen | offen | offen |

Je Eintrag anonymisiertes Personenkürzel, Aufgabe und Beobachtung ergänzen; Aussagen und Interpretation trennen.

### Issue Map
| Befund-ID | Aufgabe | Beobachtung | Häufigkeit / Anzahl getesteter Personen | Schweregrad | Massnahme | GitHub Issue | Nachprüfung |
|---|---|---|---|---|---|---|---|
| offen | offen | offen | offen | offen | offen | offen | offen |

Schweregrad: S1 gering, S2 mittel, S3 hoch, S4 kritisch; kein Problem separat kennzeichnen. Häufigkeit separat erfassen. Priorisierung fachlich begründen; Sicherheitsbefunde getrennt behandeln.

### Kennzahlen
| Aufgabe | Begonnen | Selbstständig | Mit Hilfe | Nicht erreicht | Median Dauer | Fehler / Rückfragen |
|---|---|---|---|---|---|---|
| U01 | offen | offen | offen | offen | offen | offen |
| U02 | offen | offen | offen | offen | offen | offen |
| U03 | offen | offen | offen | offen | offen | offen |
| U04 | offen | offen | offen | offen | offen | offen |
| U05 | offen | offen | offen | offen | offen | offen |
| U06 | offen | offen | offen | offen | offen | offen |
| U07 | offen | offen | offen | offen | offen | offen |
| U08 | offen | offen | offen | offen | offen | offen |

Für die Erfolgsquote gelten die Regeln im Abschnitt [Auswertungsmethode](#auswertungsmethode). Abbrüche dokumentieren.

### SUS (optional)
Standardisierten System Usability Scale nach Brooke (1996) mit zehn Items und fünfstufiger Antwortskala verwenden. Einheitliche validierte deutsche Fassung vor Durchführung festlegen; diese Vorlage enthält bewusst keine umformulierten Items. Ungerade Items: Antwort minus 1; gerade Items: 5 minus Antwort. Summe mal 2,5 ergibt 0–100 Punkte, keine Prozentzahl. Nur vollständige Fragebögen auswerten; Stichprobe und Streuung berichten. Noch keine Antworten.

### Nachprüfung
Ursprüngliche Aufgabe mit vergleichbaren Daten und Rolle wiederholen; Version, Korrekturcommit, Ergebnis und verbleibende Probleme festhalten. Keine Wirksamkeit ohne Nachprüfung behaupten.

---

## Heuristische Evaluation – Prüfplan

Stand 02.12.2026. Geplante Expertenprüfung anhand der zehn Nielsen-Heuristiken, keine bereits durchgeführte Evaluation. Quelle: https://www.nngroup.com/articles/ten-usability-heuristics/

| Heuristik | ClubMatiq-Prüffokus |
|---|---|
| Sichtbarkeit des Systemstatus | Speichern, Inventurabschluss, Zahlung |
| Übereinstimmung mit realer Welt | Vereinsbegriffe, Lieferantenbestellung |
| Kontrolle und Freiheit | Abbrechen, Rückgabe, Storno |
| Konsistenz und Standards | Navigation, Tabellen, Formulare |
| Fehlervermeidung | Bestandsgrenzen, Pflichtfelder |
| Wiedererkennen statt Erinnern | Lagerort, Grössen, Auswahlfelder |
| Flexibilität und Effizienz | Suche, Filter, QR-Zugang |
| Ästhetik und minimalistisches Design | Informationsdichte und Lesbarkeit |
| Fehler erkennen und beheben | Verständliche Meldungen, Korrektur |
| Hilfe und Dokumentation | Kontextbezogene Hilfeseiten |

Pro Befund Version, Rolle, Bildschirm, Heuristik, beobachtetes Problem, Screenshot, Schweregrad und Empfehlung erfassen. Keine Befunde vor Prüfung eintragen. Ergebnisse getrennt von externen Nutzertests und Pilotfeedback ausweisen.


---

## Erweiterung für V2.0.0 – 15.12.2026

Die V1-Aufgaben und Auswertungsvorlagen bleiben erhalten. Für die abschliessende ZHAW-Evaluation wird der tatsächlich getestete Release-Kandidat mit Version, Commit, Umgebung und Rollen dokumentiert. Die folgenden ergänzenden Aufgaben sind geplant, nicht ausgeführt. Je Testperson nur fachlich passende Aufgaben auswählen.

| ID | Rolle | Neutraler Auftrag | Erfolgskriterium |
|---|---|---|---|
| U09 | Mitgliederverwaltung | Ein neues Mitglied ohne ClubDesk soll erfasst und einer Riege zugeordnet werden. | Mitglied und Riege korrekt gespeichert |
| U10 | Admin | Eine Person soll Bestellungen einsehen, aber keine Zahlungen erfassen können. Richte den passenden Zugriff ein. | Profil und Zuordnung korrekt; Zahlungsfunktion nicht verfügbar |
| U11 | Kassier/in | Der Preis eines bereits verkauften Artikels war zu hoch. Bereite die Korrektur für die betroffenen Verkäufe vor. | Richtige Auswahl, Zielpreis und Vorschau der Korrektur |
| U12 | Kleiderverantwortliche | Erstelle für eine Riege ein Bestellformular mit vorgegebenen Kleidungsartikeln. | Passendes PDF mit den gewünschten Artikeln |
| U13 | Leitende / Mitglied | Ermittle anhand deiner Startseite, welche Aufgaben und Informationen für dich relevant sind. | Passende Funktionen ohne fremde Verwaltungsaufgaben gefunden |
| U14 | Benutzer/in | Du hast dein Passwort vergessen. Finde heraus, wie du wieder Zugang erhältst. | Reset-Ablauf mit autorisiertem Testkonto nachvollzogen |
| U15 | Berechtigte Rolle | Du weisst nicht, wie eine Kleiderbestellung übergeben wird. Finde die passende Anleitung. | Relevanter Hilfeartikel gefunden und Vorgehen korrekt erklärt |

U10 enthält eine technische Kontrollprüfung, die getrennt von der Bedienbarkeit auszuwerten ist. U14 nur in einer freigegebenen Testumgebung mit kontrolliertem Mailversand vollständig durchführen. U11 mit fiktiven Daten; keine produktiven Finanzvorgänge. U15 erst mit dem finalen Hilfe-Center prüfen.

### Ergänzende Kennzahlen

| Aufgabe | Begonnen | Selbstständig | Mit Hilfe | Nicht erreicht | Median Dauer | Fehler / Rückfragen |
|---|---|---|---|---|---|---|
| U09 | offen | offen | offen | offen | offen | offen |
| U10 | offen | offen | offen | offen | offen | offen |
| U11 | offen | offen | offen | offen | offen | offen |
| U12 | offen | offen | offen | offen | offen | offen |
| U13 | offen | offen | offen | offen | offen | offen |
| U14 | offen | offen | offen | offen | offen | offen |
| U15 | offen | offen | offen | offen | offen | offen |

Die bestehenden Regeln zu Einwilligung, Anonymisierung, Think-Aloud, Erfolgsquote, Befunden und Nachprüfung gelten unverändert. Technische Systemabnahmen stehen separat im [System-Abnahmetestprotokoll](System-Abnahmetestprotokoll.md). Keine DEV-Abnahme als externe Nutzerevaluation zählen.


## Übernommener vollständiger Evaluationskatalog (historischer Planungsstand)

Quelle: ursprünglicher Word-Testplan, Version 1.0. Die folgenden Inhalte sind historische Planung, keine Testergebnisse. Abweichend vom damaligen Rollenstand existiert in V2 die Kassierrolle (#79); Passwort-Reset und eigene Rollen sind ergänzt. Vor Durchführung Aufgaben und Konten am Zielstand prüfen. Die U-Aufgaben oben sind eine ergänzende Auswahl, keine zusätzlichen unabhängigen Ergebniszählungen.


Geplante Durchführung: Semesterwoche 14, gemeinsamer Testtag mit der Klasse. Status: Planung, keine erhobenen Resultate.

Einleitung
### Ausgangslage

ClubMatiq ist eine webbasierte Anwendung zur digitalen Verwaltung von
Vereinsinventar, Materialausleihen, Vereinskleidern und weiteren administrativen
Aufgaben.

Die Anwendung richtet sich an unterschiedliche Benutzergruppen innerhalb eines
Vereins. Diese unterscheiden sich hinsichtlich ihrer Aufgaben, Berechtigungen und
technischen Kenntnisse.

Im Rahmen des Prototyping-Projekts wurde ClubMatiq iterativ entwickelt. Die
technische Funktionsfähigkeit wird durch automatisierte Unit- und Integrationstests
überprüft.

Ergänzend dazu soll eine nutzerzentrierte Evaluation durchgeführt werden. Dabei
steht nicht die technische Korrektheit des Codes im Vordergrund, sondern die Frage,
ob Benutzer die Anwendung verstehen, effizient bedienen und ihre Aufgaben ohne
Unterstützung erledigen können.

In Woche 14 ist ein gemeinsamer Testtag mit der Klasse vorgesehen. Dieser wird
genutzt, um ausgewählte Kernabläufe unter möglichst realistischen Bedingungen zu
evaluieren.

Der vorliegende Testplan umfasst bewusst mehr Testfälle, als während dieses Testtags
durchgeführt werden können. Er dient gleichzeitig als vollständiger Katalog für
weitere Evaluationen.

### Zielsetzung

Die Evaluation verfolgt folgende Ziele:

   -   Überprüfen, ob die Navigation und die grundlegende Bedienung verständlich
       sind.
   -   Feststellen, ob zentrale Vereinsaufgaben selbstständig erledigt werden können.
   -   Unklare Beschriftungen, missverständliche Funktionen und unnötige
       Arbeitsschritte identifizieren.
   -   Die Verständlichkeit von Formularen, Rückmeldungen und Fehlermeldungen
       überprüfen.
   -   Untersuchen, ob Benutzer mit unterschiedlichen Rollen die für sie relevanten
       Funktionen finden.
   -   Die subjektiv wahrgenommene Benutzerfreundlichkeit erheben.
   -   Konkrete Verbesserungsmassnahmen für ClubMatiq ableiten.
   -   Die Ergebnisse nachvollziehbar für die Projektdokumentation festhalten.

### Forschungsfragen

Die Evaluation orientiert sich an folgenden Fragen:

F1 – Verständlichkeit: Können neue Benutzer die Struktur und Funktionsweise von
ClubMatiq ohne vorgängige Einführung verstehen?

F2 – Aufgabenerfüllung: Können Benutzer typische Aufgaben der Inventarverwaltung
selbstständig und korrekt abschliessen?

F3 – Effizienz: Wie viele Schritte und wie viel Zeit benötigen Benutzer für zentrale
Arbeitsabläufe?

F4 – Fehleranfälligkeit: Bei welchen Funktionen treten Bedienfehler, Unsicherheiten
oder Missverständnisse auf?

F5 – Rollenverständnis: Sind die unterschiedlichen Benutzerrollen und ihre
verfügbaren Funktionen nachvollziehbar?

F6 – Benutzerzufriedenheit: Wie bewerten die Testpersonen die Übersichtlichkeit,
Verständlichkeit und allgemeine Benutzerfreundlichkeit?

F7 – Verbesserungsbedarf: Welche Änderungen sollten aufgrund der beobachteten
Schwierigkeiten priorisiert werden?

### Abgrenzung

Die Usability-Tests ersetzen keine technischen Unit-, Integrations-, Sicherheits- oder
Lasttests.

Technische Fehler, die während der Benutzertests auftreten, werden dennoch
dokumentiert und anschliessend den entsprechenden technischen Testbereichen
zugeordnet.

Der Testplan unterscheidet zwischen:

   -   Benutzerfreundlichkeit und Verständlichkeit
   -   Funktionaler Akzeptanz aus Benutzersicht

   -   Rollen- und Berechtigungsverhalten
   -   Barrierefreiheit und responsiver Darstellung
   -   Sonderfällen und Fehlerbehandlung

Nicht alle Tests müssen am selben Tag durchgeführt werden.

Testorganisation
### Testzeitpunkt

Die Hauptdurchführung erfolgt während des gemeinsamen Testtags in
Semesterwoche 14.

Vor dem Testtag werden die Anwendung, Testdaten, Benutzerkonten, Testaufgaben
und Erfassungsunterlagen vorbereitet.

Nach dem Testtag werden die Ergebnisse ausgewertet und
Verbesserungsmassnahmen definiert.

### Testpersonen

Für die erste Evaluation werden mindestens drei Testpersonen angestrebt. Falls
während des Testtags genügend Zeit zur Verfügung steht, sollen fünf oder mehr
Personen teilnehmen.

Die Teilnehmenden stammen voraussichtlich überwiegend aus der Klasse und sind
deshalb nicht zwingend repräsentativ für die späteren Vereinsbenutzer.

Diese Einschränkung wird bei der Interpretation berücksichtigt.

Für ergänzende Tests sind Personen mit tatsächlicher Erfahrung in der Vereinsarbeit
besonders geeignet.

### Benutzergruppen

 Benutzergruppen          Typische Aufgaben
 Administrator            Benutzer und Verein verwalten
 Materialverantwortlich   Inventar, Bestände, Ausleihen und Inventuren verwalten
 e
 Leiterin/Leiter          Material suchen, ausleihen und zurückgeben
 Mitglied                 Inventar einsehen und Informationen finden
 Kassiererin/Kassier      Inventarwerte und finanzrelevante Übersichten nutzen

Für V2 steht die technische Kassierrolle (#79) zur Verfügung. Für alle Aufgaben werden passende Testkonten vorbereitet.

### Testumgebung

Die Evaluation erfolgt mit der bereitgestellten ClubMatiq-Webanwendung.

Vorgesehene Testumgebung:

   -   Desktop oder Notebook
   -   Aktueller Browser
   -   Stabile Internetverbindung
   -   Separater Testverein mit fiktiven Daten
   -   Benutzerkonten für die unterschiedlichen Rollen
   -   Vorbereitete Artikel, Lagerorte, Grössen und Ausleihen
   -   Standardisierter Testleitfaden

Für Tests auf mobilen Geräten wird eine separate Testumgebung beziehungsweise ein
zusätzlicher Testdurchlauf vorgesehen.

### Testrollen

Testleitung: Erklärt den Ablauf, liest die Aufgaben vor, beantwortet organisatorische
Fragen und vermeidet fachliche Hilfestellungen.

Testperson: Bearbeitet die Aufgaben möglichst selbstständig und beschreibt Gedanken,
Unsicherheiten und Erwartungen laut.

Beobachtung: Dokumentiert Bearbeitungsdauer, Schwierigkeiten, Fehler, benötigte
Hilfestellungen und auffälliges Verhalten.

Bei ausreichender personeller Besetzung können Testleitung und Beobachtung
getrennt werden.

Testmethodik
### Moderierter usability-test

Die Testpersonen erhalten realistische Aufgaben aus dem Vereinsalltag.

Die Aufgaben beschreiben jeweils ein Ziel, jedoch nicht den genauen Klickweg.

Beispiel:

„Du benötigst fünf Trainingsbälle für das nächste Training. Finde das Material und
erfasse die Ausleihe.“

Die Testleitung beobachtet, wie die Person die Aufgabe löst.

### Think-aloud-methode

Die Testpersonen werden gebeten, während der Bearbeitung laut zu denken.

Dabei sollen sie insbesondere erklären:

   -   Was sie als Nächstes erwarten
   -   Weshalb sie eine bestimmte Funktion auswählen
   -   Welche Informationen sie suchen

   -   Was sie verwirrt
   -   Welche Beschriftungen unklar sind

Die Testleitung greift möglichst wenig ein.

### Beobachtung

Folgende Beobachtungen werden dokumentiert:

   -   Erfolgreiche oder nicht erfolgreiche Aufgabenerfüllung
   -   Benötigte Zeit
   -   Anzahl und Art der Hilfestellungen
   -   Fehlklicks und Umwege
   -   Verständnisschwierigkeiten
   -   Unerwartetes Systemverhalten
   -   Positive Rückmeldungen
   -   Verbesserungsvorschläge

### Fragebogen

Nach den Aufgaben wird ein kurzer Fragebogen durchgeführt.

Optional wird zusätzlich die standardisierte System Usability Scale (SUS) verwendet.

Die SUS besteht aus zehn Aussagen, die auf einer fünfstufigen Skala bewertet werden.

### Kurzinterview

Am Ende wird ein kurzes Interview durchgeführt, um die Beobachtungen zu
ergänzen.

Bewertungskriterien
### Aufgabenerfolg

 Bewertung                 Definition
 2 – Erfolgreich           Aufgabe ohne Hilfestellung korrekt abgeschlossen
 1 – Teilweise             Aufgabe nur teilweise oder mit Hilfestellung
 erfolgreich               abgeschlossen
 0 – Nicht erfolgreich     Aufgabe nicht abgeschlossen oder abgebrochen
 N/A                       Aufgabe nicht durchgeführt oder technisch nicht
                           verfügbar

### Bearbeitungszeit

Für jede Aufgabe wird die Zeit vom Beginn der Bearbeitung bis zum Abschluss oder
Abbruch gemessen.

Die Bearbeitungszeit wird zwischen den Testpersonen verglichen.

Zeitwerte dienen als Indikatoren für Schwierigkeiten, nicht als alleinige Bewertung
der Benutzerfreundlichkeit.

### Hilfestellung

 Stufen                                   Beschreibung
 H0                                       Keine Hilfestellung
 H1                                       Neutrale Nachfrage oder Ermutigung
 H2                                       Allgemeiner Hinweis
 H3                                       konkrete Bedienungsanweisung
Bei der Auswertung wird zwischen selbstständiger und unterstützter
Aufgabenerfüllung unterschieden.

### Schweregrad von problemen

 Grad                 Bedeutung
 S1 – Gering          Kleine Irritation ohne wesentliche Auswirkungen
 S2 – Mittel          Deutliche Verzögerung oder wiederholte Unsicherheit
 S3 – Hoch            Aufgabe nur mit Hilfe lösbar oder schwerwiegender Bedienfehler
 S4 - Kritisch        Aufgabe nicht lösbar oder Risiko für Datenverlust bzw.
                      unberechtigte Änderung

Vorgeschlagene Erfolgskriterien

Für die erste Evaluation werden folgende Zielwerte festgelegt:

   -     Mindestens 80 % der priorisierten Kernaufgaben werden selbstständig
         abgeschlossen.
   -     Keine kritischen Usability-Probleme bleiben unbewertet.
   -     Wesentliche Bedienprobleme werden dokumentiert und priorisiert.
   -     Die Mehrheit der Testpersonen bewertet Navigation und Verständlichkeit
         positiv.
   -     Aus den Testergebnissen werden mindestens zwei konkrete
         Verbesserungsmassnahmen abgeleitet.

Diese Werte sind projektinterne Zielsetzungen und keine bereits erreichten
Ergebnisse.

Vollständiger Testfallkatalog
Der Katalog enthält 129 Testfälle in 23 Bereichen.

Prioritäten: P1 = Kernablauf, P2 = ergänzend, P3 = Vertiefung.

### Bereich A – EINSTIEG UND NAVIGATION

 ID              Priorität           Testfall
 UT-01           P1                  Öffentliche Startseite verstehen
 UT-02           P2                  Funktionsübersicht finden und verstehen

 UT-03       P1                     Nach Anmeldung Dashboard verstehen
 UT-04       P1                     Gewünschten Navigationsbereich finden
 UT-05       P2                     Hilfe-Center selbstständig finden

#### UT-01 – Öffentliche Startseite verstehen

Aufgabe: Die Testperson besucht ClubMatiq erstmals und erklärt, wofür die
Anwendung gedacht ist.

Erwartung: Zweck, Zielgruppe und grundlegende Funktionen werden ohne
zusätzliche Erklärung erkannt.

Beobachtung: Verständnis der Startseite, Orientierung und auffällige Unklarheiten.

#### UT-02 – Funktionsübersicht finden

Aufgabe: Die Testperson soll herausfinden, welche Aufgaben ClubMatiq unterstützt.

Erwartung: Die Funktionsübersicht wird gefunden und die wichtigsten Bereiche
können benannt werden.

#### UT-03 – Dashboard verstehen

Aufgabe: Die Testperson meldet sich an und beschreibt, welche Informationen das
Dashboard zeigt.

Erwartung: Kennzahlen, Warnungen und Schnellzugriffe werden korrekt
interpretiert.

#### UT-04 – Navigationsbereich finden

Aufgabe: Die Testperson soll herausfinden, wo Materialausleihen verwaltet werden.

Erwartung: Der richtige Bereich wird ohne Hilfestellung gefunden.

#### UT-05 – Hilfe-Center finden

Aufgabe: Die Testperson soll selbstständig herausfinden, wo sie Hilfe zur Anwendung
erhält.

Erwartung: Dokumentation oder Hilfe-Center werden gefunden

### Bereich B – REGISTRIERUNG UND ANMELDUNG

 ID          Priorität              Testfall
 UT-06       P2                     Neuen Verein registrieren
 UT-07       P1                     Mit bestehendem Konto anmelden
 UT-08       P2                     Fehlermeldung bei falschem Passwort verstehen
 UT-09       P2                     abmelden und erneut anmelden
 UT-10       P3                     Ungültige oder unvollständige
                                    Registrierungsdaten korrigieren

#### UT-06 – Verein registrieren

Aufgabe: Eine neue Vereinsorganisation soll in ClubMatiq eingerichtet werden.

Erwartung: Die erforderlichen Eingaben werden verstanden und die Registrierung
kann abgeschlossen werden.

Testdaten: Fiktiver Vereinsname und neue Test-E-Mail-Adresse.

#### UT-07 – Anmeldung

Aufgabe: Die Testperson meldet sich mit einem vorbereiteten Benutzerkonto an.

Erwartung: Die Anmeldung gelingt ohne Hilfestellung und der Einstieg in die
Anwendung ist nachvollziehbar.

#### UT-08 – Falsches Passwort

Aufgabe: Die Testperson verwendet absichtlich ein falsches Passwort.

Erwartung: Die Fehlermeldung wird verstanden und die Testperson weiss, wie sie
weiter vorgehen kann.

#### UT-09 – Abmeldung

Aufgabe: Die Testperson beendet ihre Sitzung und meldet sich erneut an.

Erwartung: Abmeldung und erneute Anmeldung sind eindeutig auffindbar.

#### UT-10 – Registrierungsfehler

Aufgabe: Die Testperson versucht, unvollständige oder ungültige Registrierungsdaten
einzugeben.

Erwartung: Fehlermeldungen sind verständlich und helfen bei der Korrektur.

### Bereich C – INVENTARVERWALTUNG

 ID          Priorität            Testfall
 UT-11       P1                   Bestimmten Artikel suchen
 UT-12       P1                   Bestand und Lagerort ermitteln
 UT-13       P1                   Neuen Inventarartikel erfassen
 UT-14       P2                   Bestehenden Artikel bearbeiten
 UT-15       P2                   Artikel über Kategorien filtern

#### UT-11 – Artikel suchen

Aufgabe: Die Testperson soll einen bestimmten Trainingsartikel finden.

Erwartung: Der Artikel wird über die Suchfunktion gefunden.

Beobachtung: Auffindbarkeit der Suche, Suchverhalten und Anzahl Umwege.

#### UT-12 – Bestand und Lagerort

Aufgabe: Die Testperson soll herausfinden, wie viele Exemplare eines Artikels
vorhanden sind und wo diese gelagert werden.

Erwartung: Beide Angaben werden korrekt abgelesen.

#### UT-13 – Artikel erfassen

Aufgabe: Zehn neue Trainingsbälle sollen mit Kategorie, Lagerort und Wert erfasst
werden.

Erwartung: Die Testperson versteht die Formularfelder, speichert den Artikel und
findet ihn anschliessend in der Inventarübersicht.

#### UT-14 – Artikel bearbeiten

Aufgabe: Die Beschreibung oder der Lagerort eines bestehenden Artikels soll geändert
werden.

Erwartung: Die Änderung wird korrekt vorgenommen und gespeichert.

#### UT-15 – Inventar filtern

Aufgabe: Die Testperson soll ausschliesslich Artikel einer bestimmten Kategorie
anzeigen.

Erwartung: Die Filterfunktion wird gefunden und korrekt angewendet.

### Bereich D – BESTÄNDE UND MATERIALSUCHE

 ID          Priorität             Testfall
 UT-16       P1                    Verfügbaren Bestand interpretieren
 UT-17       P2                    Mindestbestandswarnung erkennen
 UT-18       P2                    Mindestbestand bearbeiten
 UT-19       P2                    Artikel mit geringem Bestand finden
 UT-20       P3                    Materialsuche mit mehreren Such- oder
                                   Filterkriterien durchführen

#### UT-16 – Bestand verstehen

Aufgabe: Die Testperson soll beurteilen, ob genügend Material für ein Training
vorhanden ist.

Erwartung: Bestandsinformationen werden korrekt interpretiert.

#### UT-17 – Mindestbestandswarnung

Aufgabe: Die Testperson soll erkennen, ob ein Artikel nachbestellt werden sollte.

Erwartung: Warnhinweise werden gefunden und verstanden.

#### UT-18 – Mindestbestand ändern

Aufgabe: Der Mindestbestand eines Artikels soll angepasst werden.

Erwartung: Das entsprechende Feld wird gefunden und die Änderung korrekt
gespeichert.

#### UT-19 – Kritische Bestände

Aufgabe: Die Testperson soll alle Artikel identifizieren, bei denen der Mindestbestand
unterschritten wird.

Erwartung: Die entsprechenden Informationen werden selbstständig gefunden.

#### UT-20 – Erweiterte Materialsuche

Aufgabe: Die Testperson sucht Material anhand mehrerer Merkmale.

Erwartung: Die Such- und Filtermöglichkeiten sind verständlich und liefern die
gewünschten Ergebnisse.

### Bereich E – MATERIALAUSLEIHEN

 ID          Priorität             Testfall
 UT-21       P1                    Neue Materialausleihe erfassen
 UT-22       P1                    Offene Ausleihen finden
 UT-23       P1                    Vollständige Rückgabe erfassen
 UT-24       P1                    Teilrückgabe erfassen
 UT-25       P2                    Ausleihmenge über verfügbarem Bestand
                                   behandeln

#### UT-21 – Material ausleihen

Aufgabe: Die Testperson soll fünf Trainingsbälle für ein Training ausleihen.

Erwartung: Artikel, Menge und ausleihende Person können korrekt erfasst werden.

#### UT-22 – Offene Ausleihen

Aufgabe: Die Testperson soll herausfinden, welche Materialien noch nicht
zurückgegeben wurden.

Erwartung: Die Übersicht offener Ausleihen wird gefunden und verstanden.

#### UT-23 – Vollständige Rückgabe

Aufgabe: Sämtliche ausgeliehenen Artikel werden zurückgegeben.

Erwartung: Die Ausleihe wird korrekt abgeschlossen.

#### UT-24 – Teilrückgabe

Aufgabe: Von fünf ausgeliehenen Trainingsbällen werden zunächst nur vier
zurückgebracht.

Erwartung: Vier Exemplare werden als zurückgegeben erfasst. Ein Exemplar bleibt
weiterhin offen.

#### UT-25 – Zu hohe Ausleihmenge

Aufgabe: Die Testperson versucht, mehr Material auszuleihen, als verfügbar ist.

Erwartung: Die Anwendung verhindert eine unzulässige Ausleihe oder zeigt eine
verständliche Rückmeldung.

### Bereich F – VEREINSKLEIDER

 ID          Priorität             Testfall
 UT-26       P1                    Vereinskleiderartikel finden
 UT-27       P2                    Bestand einer bestimmten Kleidergrösse prüfen
 UT-28       P2                    Vereinskleiderartikel mit mehreren Grössen
                                   erfassen
 UT-29       P2                    Vereinskleiderverkauf durchführen
 UT-30       P3                    Verkaufshistorie finden und nachvollziehen

#### UT-26 – Vereinskleider finden

Aufgabe: Die Testperson soll eine bestimmte Trainerjacke finden.

Erwartung: Der Bereich Vereinskleider wird gefunden und der Artikel eindeutig
identifiziert.

#### UT-27 – Grössenbestand prüfen

Aufgabe: Die Testperson soll herausfinden, ob die Trainerjacke in Grösse M verfügbar
ist.

Erwartung: Die Grössenbestände werden richtig interpretiert.

#### UT-28 – Mehrere Grössen erfassen

Aufgabe: Ein neuer Vereinskleiderartikel soll mit mehreren Grössen und jeweiligen
Beständen angelegt werden.

Erwartung: Die Eingabemaske wird verstanden und die Grössen korrekt erfasst.

#### UT-29 – Vereinskleiderverkauf

Aufgabe: Die Testperson soll einen Vereinskleiderartikel an ein Mitglied verkaufen.

Erwartung: Artikel, Grösse, Menge und erforderliche Verkaufsangaben werden
korrekt erfasst.

#### UT-30 – Verkaufshistorie

Aufgabe: Die Testperson soll einen bereits erfassten Verkauf wiederfinden.

Erwartung: Die Historie wird gefunden und der Vorgang kann nachvollzogen werden.

### Bereich G – INVENTUR

 ID          Priorität             Testfall

 UT-31       P2                      Neue Inventur erstellen
 UT-32       P2                      Inventurpositionen finden
 UT-33       P2                      Gezählten Bestand erfassen
 UT-34       P2                      Bestandsdifferenz verstehen
 UT-35       P3                      Inventur abschliessen

#### UT-31 – Inventur erstellen

Aufgabe: Die Testperson soll eine neue Inventur für den Verein starten.

Erwartung: Die erforderlichen Schritte sind verständlich.

#### UT-32 – Inventurpositionen finden

Aufgabe: Die Testperson soll einen bestimmten Artikel innerhalb einer Inventur
finden.

Erwartung: Der Artikel kann eindeutig zugeordnet werden.

#### UT-33 – Bestand zählen

Aufgabe: Bei einer Inventur werden acht Exemplare eines Artikels gezählt.

Erwartung: Der gezählte Bestand wird korrekt erfasst.

#### UT-34 – Differenzen interpretieren

Aufgabe: Der gezählte Bestand unterscheidet sich vom bisherigen Systembestand.

Erwartung: Die Testperson erkennt die Differenz und versteht ihre Bedeutung.

#### UT-35 – Inventur abschliessen

Aufgabe: Nach Abschluss der Zählung soll die Inventur abgeschlossen werden.

Erwartung: Die Testperson versteht die Auswirkungen des Abschlusses und kann ihn
bewusst bestätigen.

### Bereich H – INVENTARBEWERTUNG UND BUCHHALTUNG

 ID          Priorität               Testfall
 UT-36       P1                      Gesamtwert des Inventars finden
 UT-37       P2                      Inventarwert nach Kategorien analysieren
 UT-38       P2                      Inventarwert eines Artikels nachvollziehen
 UT-39       P2                      Inventardaten exportieren
 UT-40       P3                      Exportierte Daten fachlich interpretieren

#### UT-36 – Inventarwert

Aufgabe: Die Testperson soll den aktuellen Gesamtwert des Vereinsinventars für den
Jahresabschluss ermitteln.

Erwartung: Die richtige Übersicht wird gefunden und der Gesamtwert korrekt
abgelesen.

#### UT-37 – Bewertung nach Kategorien

Aufgabe: Die Testperson soll ermitteln, welchen Wert die Artikel einer bestimmten
Kategorie besitzen.

Erwartung: Die Gruppierung oder Filterung wird verstanden.

#### UT-38 – Artikelwert

Aufgabe: Die Testperson soll nachvollziehen, wie sich der Wert eines bestimmten
Inventarartikels ergibt.

Erwartung: Menge, Einzelwert und Gesamtwert werden korrekt interpretiert.

#### UT-39 – Datenexport

Aufgabe: Die Testperson soll Inventardaten für eine weitere Bearbeitung exportieren.

Erwartung: Die Exportfunktion wird gefunden und das geeignete Dateiformat
ausgewählt.

#### UT-40 – Exportinterpretation

Aufgabe: Die Testperson öffnet einen Export und überprüft die enthaltenen
Informationen.

Erwartung: Spaltenbezeichnungen und Dateninhalte sind nachvollziehbar.

### Bereich I – SCHADENSMELDUNGEN

 ID         Priorität             Testfall
 UT-41      P2                    Schadensmeldung erstellen
 UT-42      P2                    Betroffenen Artikel auswählen
 UT-43      P2                    Bestehende Schadensmeldung finden
 UT-44      P3                    Bearbeitungsstatus verstehen
 UT-45      P3                    Schadensmeldung bearbeiten oder abschliessen

#### UT-41 – Schaden melden

Aufgabe: Die Testperson soll eine neuen Schadensmeldung für den Verein erstellen

Erwartung: Der Meldeprozess wird selbstständig gefunden und verstanden.

#### UT-42 – Artikelzuordnung

Aufgabe: Die Schadensmeldung soll einem bestimmten Inventarartikel zugeordnet
werden.

Erwartung: Der richtige Artikel kann ausgewählt werden.

#### UT-43 – Meldung finden

Aufgabe: Eine bereits erfasste Schadensmeldung soll wiedergefunden werden.

Erwartung: Die Übersicht ist verständlich und die Meldung eindeutig erkennbar.

#### UT-44 – Status verstehen

Aufgabe: Die Testperson soll herausfinden, ob eine Meldung noch offen ist.

Erwartung: Der Bearbeitungsstatus wird korrekt interpretiert.

#### UT-45 – Meldung bearbeiten

Aufgabe: Eine berechtigte Person soll eine bestehende Meldung bearbeiten oder
abschliessen.

Erwartung: Die entsprechenden Aktionen sind verständlich und eindeutig.

### Bereich J – STAMMDATEN UND BENUTZERVERWALTUNG

 ID          Priorität            Testfall
 UT-46       P2                   Neue Kategorie erstellen
 UT-47       P2                   Neuen Lagerort erfassen
 UT-48       P2                   Nicht mehr benötigte Stammdaten löschen
 UT-49       P2                   Benutzerübersicht finden
 UT-50       P2                   Neue Benutzereinladung erstellen

#### UT-46 – Kategorie erfassen

Aufgabe: Die Testperson soll eine neue Materialkategorie anlegen.

Erwartung: Die Stammdatenverwaltung wird gefunden und die Kategorie korrekt
gespeichert.

#### UT-47 – Lagerort erfassen

Aufgabe: Ein zusätzlicher Lagerort soll angelegt werden.

Erwartung: Der neue Lagerort kann anschliessend bei Artikeln ausgewählt werden.

#### UT-48 – Stammdaten löschen

Aufgabe: Die Testperson versucht, eine Kategorie zu löschen, die bereits verwendet
wird.

Erwartung: Die Löschsperre wird verständlich kommuniziert.

#### UT-49 – Benutzerübersicht

Aufgabe: Ein Administrator soll alle Benutzer des eigenen Vereins anzeigen.

Erwartung: Die Benutzerverwaltung wird gefunden und Rollen sowie Statusangaben
werden verstanden.

#### UT-50 – Einladung erstellen

Aufgabe: Ein Administrator soll eine neue Leiterin zu ClubMatiq einladen.

Erwartung: Die gewünschte Rolle kann zugewiesen und die Einladung gespeichert
werden.

Hinweis: Ein automatischer E-Mail-Versand darf nicht vorausgesetzt werden, solange
dieser nicht implementiert ist.

### Bereich K – ROLLEN UND BERECHTIGUNGEN

 ID          Priorität             Testfall
 UT-51       P2                    Mitgliederansicht verstehen
 UT-52       P2                    Leiteransicht verstehen
 UT-53       P2                    Materialverantwortlichenansicht verstehen
 UT-54       P2                    Administrator-Rollenvorschau verwenden
 UT-55       P3                    Fehlende Berechtigung nachvollziehen

#### UT-51 – Mitgliederansicht

Aufgabe: Eine Testperson meldet sich als Mitglied an und sucht nach verfügbaren
Funktionen.

Erwartung: Die reduzierte Navigation ist verständlich und es werden keine
administrativen Bearbeitungsfunktionen angeboten.

#### UT-52 – Leiteransicht

Aufgabe: Eine Testperson soll als Leiterin Material für ein Training ausleihen.

Erwartung: Die dafür benötigten Funktionen sind sichtbar und verständlich.

#### UT-53 – Materialverantwortlichenansicht

Aufgabe: Eine Testperson soll einen Inventarartikel bearbeiten.

Erwartung: Die entsprechende Funktion wird gefunden.

#### UT-54 – Rollenvorschau

Aufgabe: Ein Administrator soll sich anzeigen lassen, wie ClubMatiq für Mitglieder
aussieht.

Erwartung: Die Rollenvorschau wird verstanden und kann wieder beendet werden.

#### UT-55 – Berechtigungsgrenze

Aufgabe: Eine Testperson versucht, eine Funktion aufzurufen, für die ihre Rolle nicht
berechtigt ist.

Erwartung: Die Anwendung verhindert die Aktion und kommuniziert die
Einschränkung nachvollziehbar.

### Bereich L – BEDIENBARKEIT, BARRIEREFREIHEIT UND SONDERFÄLLE

 ID          Priorität             Testfall
 UT-56       P2                    Anwendung auf Smartphone bedienen
 UT-57       P3                    Anwendung ausschliesslich mit Tastatur bedienen
 UT-58       P2                    Fehlermeldungen bei ungültigen Eingaben
                                   verstehen
 UT-59       P3                    Anwendung bei langen Listen und vielen Artikeln
                                   bedienen
 UT-60       P2                    Anwendung ohne Anleitung für eine neue
                                   Aufgabe verwenden

#### UT-56 – Mobile Nutzung

Aufgabe: Die Testperson soll auf einem Smartphone einen Artikel suchen.

Erwartung: Navigation, Suche und Informationen bleiben bedienbar.

#### UT-57 – Tastaturbedienung

Aufgabe: Eine Testperson soll einen typischen Arbeitsablauf ohne Maus ausführen.

Erwartung: Wichtige Funktionen sind per Tastatur erreichbar und der Fokus ist
erkennbar.

#### UT-58 – Eingabefehler

Aufgabe: Die Testperson macht absichtlich eine ungültige Eingabe.

Erwartung: Die Fehlermeldung erklärt das Problem und unterstützt die Korrektur.

#### UT-59 – Grosse Datenmengen

Aufgabe: Die Testperson sucht einen Artikel in einem umfangreichen Inventar.

Erwartung: Suche, Filter und Navigation bleiben verständlich.

#### UT-60 – Unbekannte Aufgabe

Aufgabe: Die Testperson erhält eine Aufgabe, die sie bisher noch nicht bearbeitet hat.

Erwartung: Sie kann sich anhand der Benutzeroberfläche selbstständig orientieren.

### Bereich M – LAGERBEWEGUNGEN UND BESTANDSHISTORIE

 ID          Priorität          Testfall
 UT-61       P1                 Gesamtes Lagerbewegungsjournal finden
 UT-62       P1                 Bestandsänderung eines Artikels nachvollziehen
 UT-63       P1                 Lagerbewegungen nach Artikel filtern
 UT-64       P2                 Lagerbewegungen nach Zeitraum und Bewegungstyp
                                filtern
 UT-65       P2                 Lagerbewegungsjournal als Excel exportieren

#### UT-61 – Lagerbewegungsjournal finden

Aufgabe: Die Testperson soll eine Übersicht aller bisherigen Bestandsänderungen des
Vereins finden.

Erwartung: Das Lagerbewegungsjournal wird ohne Hilfestellung gefunden. Die
Testperson erkennt, dass darin Bestandsänderungen verschiedener Artikel
nachvollzogen werden können.

#### UT-62 – Bestandsänderung nachvollziehen

Aufgabe: Die Testperson soll herausfinden, weshalb sich der Bestand eines
bestimmten Artikels verändert hat und wer die Änderung durchgeführt hat.

Erwartung: Die entsprechenden Lagerbewegungen werden gefunden. Menge,
Zeitpunkt, Bewegungsart und verantwortliche Person werden korrekt interpretiert.

#### UT-63 – Lagerbewegungen nach Artikel filtern

Aufgabe: Die Testperson soll ausschliesslich die Lagerbewegungen eines bestimmten
Inventarartikels anzeigen.

Erwartung: Der Artikelfilter wird gefunden und korrekt angewendet. Die angezeigten
Einträge beziehen sich auf den ausgewählten Artikel.

#### UT-64 – Lagerbewegungen nach Zeitraum und Bewegungstyp filtern

Aufgabe: Die Testperson soll alle Bewegungen eines bestimmten Typs innerhalb eines
vorgegebenen Zeitraums anzeigen und anschliessend die Filter zurücksetzen.

Erwartung: Die Filtermöglichkeiten werden verstanden, korrekt kombiniert und
anschliessend vollständig zurückgesetzt.

#### UT-65 – Lagerbewegungsjournal exportieren

Aufgabe: Die Testperson soll die Lagerbewegungen eines bestimmten Zeitraums für
eine spätere Auswertung in Excel exportieren.

Erwartung: Die Exportfunktion wird gefunden und die Excel-Datei heruntergeladen.
Die Testperson versteht den Unterschied zwischen der begrenzten
Bildschirmvorschau und dem Export aller passenden Bewegungen.

### Bereich N – ERWEITERTE VEREINSKLEIDERBESTELLUNGEN

 ID         Priorität          Testfall
 UT-66      P1                 Offene Vereinskleiderbestellungen finden
 UT-67      P1                 Offenen Verkaufspreis nachträglich festlegen
 UT-68      P1                 Teilzahlung einer Bestellung erfassen
 UT-69      P1                 Zahlungsstand einer Bestellung nachvollziehen
 UT-70      P2                 Ungültige Teilzahlung erkennen

#### UT-66 – Offene Vereinskleiderbestellungen finden

Aufgabe: Die Testperson soll alle Vereinskleiderbestellungen finden, bei denen noch
Artikel an Mitglieder übergeben werden müssen.

Erwartung: Die Bestellübersicht wird gefunden. Offene, teilweise abgeschlossene und
vollständig abgeschlossene Bestellungen können unterschieden werden.

#### UT-67 – Offenen Verkaufspreis festlegen

Aufgabe: Für einen bereits bestellten Vereinskleiderartikel ist noch kein endgültiger
Verkaufspreis hinterlegt. Die Testperson soll den vereinbarten Preis nachträglich
erfassen.

Erwartung: Die Preisfestlegung wird gefunden und der neue Preis korrekt gespeichert.
Die Testperson erkennt den aktualisierten Zahlungsstand.

#### UT-68 – Teilzahlung erfassen

Aufgabe: Ein Mitglied hat Vereinskleider im Wert von CHF 80 bestellt und bezahlt
davon zunächst CHF 30. Die Testperson soll diese Teilzahlung erfassen.

Erwartung: Die Zahlung wird korrekt gespeichert. Anschliessend sind CHF 30 als
bezahlt und CHF 50 als offen nachvollziehbar.

#### UT-69 – Zahlungsstand nachvollziehen

Aufgabe: Die Testperson soll bei einer teilweise bezahlten Vereinskleiderbestellung
ermitteln, wie viel bereits bezahlt wurde und welcher Betrag noch aussteht.

Erwartung: Die entsprechenden Informationen werden ohne Hilfestellung gefunden
und richtig interpretiert.

#### UT-70 – Ungültige Teilzahlung erkennen

Aufgabe: Die Testperson soll versuchen, bei einer vorbereiteten Bestellung einen
unzulässigen Zahlungsbetrag zu erfassen.

Erwartung: Die Anwendung verhindert die ungültige Eingabe und zeigt eine
verständliche Fehlermeldung. Die Testperson erkennt, weshalb die Zahlung nicht
gespeichert werden kann.

### Bereich O – RECHNUNGEN, TEILRECHNUNGEN UND ZAHLUNGEN

 ID          Priorität          Testfall
 UT-71       P1                 Verkäufe ohne Beleg finden
 UT-72       P1                 Teilrechnung für eine Bestellung erstellen
 UT-73       P1                 Zahlungseingang einer Rechnung erfassen
 UT-74       P1                 Gutschriften und offene Rechnungsbeträge
                                nachvollziehen
 UT-75       P2                 Rechnungsabgleich als CSV exportieren

#### UT-71 – Verkäufe ohne Beleg finden

Aufgabe: Die Testperson soll einen Vereinskleiderverkauf finden, für den noch keine
Rechnung oder Quittung erstellt wurde.

Erwartung: Die Verrechnungsübersicht wird gefunden. Die Testperson erkennt,
welche Verkäufe noch keinen Beleg besitzen.

#### UT-72 – Teilrechnung erstellen

Aufgabe: Für eine vorbereitete Bestellung mit noch offenen Preispositionen soll eine
Teilrechnung über die bereits verrechenbaren Positionen erstellt werden.

Erwartung: Die Testperson findet die Funktion zur Erstellung einer Teilrechnung und
versteht, welche Positionen verrechnet werden. Die Teilrechnung wird korrekt
erstellt.

#### UT-73 – Zahlungseingang erfassen

Aufgabe: Ein Mitglied bezahlt CHF 40 auf eine bestehende Rechnung mit einem
offenen Betrag von CHF 100. Die Testperson soll den Zahlungseingang erfassen.

Erwartung: Die Zahlung wird korrekt gespeichert. Anschliessend werden CHF 40 als
bezahlt und CHF 60 als offen angezeigt.

#### UT-74 – Gutschriften nachvollziehen

Aufgabe: Die Testperson soll bei einer Rechnung mit bestehender Gutschrift den
ursprünglichen Rechnungsbetrag, die Gutschrift und den verbleibenden Betrag
ermitteln.

Erwartung: Die Beträge werden korrekt unterschieden und die Auswirkungen der
Gutschrift auf die Rechnung verstanden.

#### UT-75 – Rechnungsabgleich exportieren

Aufgabe: Die Testperson soll die Rechnungsdaten für den Abgleich mit der
Vereinsbuchhaltung exportieren.

Erwartung: Die Funktion «Rechnungsabgleich (CSV)» wird gefunden und die Datei
erfolgreich heruntergeladen.

## Erweiterter UT-Katalog – V1.0.1 und V2.0.0 (15.12.2026)

Alle folgenden Fälle sind geplant. Rollen, Testdaten und tatsächliche Verfügbarkeit vor Durchführung prüfen. Keine produktiven Buchungen, echten Mitgliederdaten oder Zugangsdaten verwenden. Hilfe-Center-Fälle erst nach Fertigstellung; technische Rechteprüfung separat auswerten. DEV-Seed #145 ist Vorbereitung, kein eigener Nutzertest. Beobachtungen: Dauer, Hilfestufe, Fehlklicks, Verständnis und Ergebnis gemäss bestehender Methodik.

### Bereich P – QR-Code und Inventar

| ID | Priorität | Testfall | Neutraler Auftrag | Erwartung |
|---|---|---|---|---|
| UT-76 | P1 | QR-Code nutzen | Finde über einen vorhandenen Artikel-QR-Code die Materialinformationen. | Richtiger Artikel und relevante Angaben gefunden. |
| UT-77 | P2 | QR-Code erstellen | Bereite eine Kennzeichnung für einen Inventarartikel vor. | Passender QR-Code gefunden und zur Verwendung vorbereitet. |
| UT-78 | P1 | Bestand korrigieren | Erfasse eine begründete Bestandsänderung für einen Testartikel. | Menge und Grund korrekt; Änderung nachvollziehbar. |
| UT-79 | P2 | Grössen verwalten | Lege eine benötigte Grösse an und ordne sie einem Artikel zu. | Grösse auswählbar und korrekt zugeordnet. |
| UT-80 | P2 | Inventurkorrektur | Kläre eine fehlerhafte Zählung anhand einer vorbereiteten Inventur. | Zulässige Korrektur bzw. Einschränkung verstanden. |

### Bereich Q – Mitglieder und ClubDesk

| ID | Priorität | Testfall | Neutraler Auftrag | Erwartung |
|---|---|---|---|---|
| UT-81 | P1 | Mitglied erfassen | Erfasse ein fiktives Mitglied ohne ClubDesk. | Pflichtfelder verstanden und Mitglied gespeichert. |
| UT-82 | P1 | Riegen zuordnen | Ordne ein Mitglied zwei passenden Riegen zu. | Beide Zuordnungen korrekt. |
| UT-83 | P2 | Mitglieder filtern | Finde manuell erfasste Mitglieder einer vorgegebenen Riege. | Passende Herkunft und Riege gefiltert. |
| UT-84 | P2 | ClubDesk-Import | Importiere eine vorbereitete fiktive Mitgliederdatei. | Importablauf und Ergebnis verstanden. |
| UT-85 | P1 | Gruppenzuordnung | Ordne eine importierte ClubDesk-Gruppe der richtigen Riege zu. | Zuordnung korrekt gespeichert. |
| UT-86 | P2 | Erstbezugsstatus | Ermittle und korrigiere den Erstbezugsstatus eines Testmitglieds. | Status und Auswirkungen nachvollziehbar. |

### Bereich R – Rabatte und Verkauf

| ID | Priorität | Testfall | Neutraler Auftrag | Erwartung |
|---|---|---|---|---|
| UT-87 | P1 | Gratis-Erstbezug | Erfasse den berechtigten Erstbezug eines T-Shirts. | Gratisanspruch und Preis korrekt erkannt. |
| UT-88 | P1 | Riegenrabatt | Verkaufe einen Artikel an ein rabattberechtigtes Mitglied. | Angewandter Rabatt und Endpreis verstanden. |
| UT-89 | P2 | Mehrfachmitgliedschaft | Prüfe den Preis für ein Mitglied mit mehreren Riegen. | Rabattentscheidung nachvollziehbar. |
| UT-90 | P2 | Manueller Rabatt | Erfasse einen vereinbarten zulässigen Rabatt. | Rabatt und Endbetrag korrekt. |
| UT-91 | P2 | Rabattregel verwalten | Erstelle eine fiktive Rabattregel für eine Anspruchsgruppe. | Bedingungen und Gültigkeit korrekt gespeichert. |
| UT-92 | P1 | Zahlungsart | Erfasse einen Verkauf mit vorgegebener Zahlungsart. | Zahlungsart und Betrag korrekt. |

### Bereich S – Bestellungen, Retouren und Lieferanten

| ID | Priorität | Testfall | Neutraler Auftrag | Erwartung |
|---|---|---|---|---|
| UT-93 | P1 | Bestellung übergeben | Übergib verfügbare Kleidung aus einer offenen Bestellung. | Übergabe und verbleibende Positionen korrekt. |
| UT-94 | P1 | Bestellung stornieren | Storniere eine zulässige offene Testbestellung. | Auswirkungen auf Bestand und Forderung verstanden. |
| UT-95 | P1 | Retoure erfassen | Erfasse die Rückgabe eines verkauften Artikels. | Retoure und finanzielle Folgen nachvollziehbar. |
| UT-96 | P2 | Bestellbemerkung | Erfasse eine Bemerkung und finde sie später wieder. | Bemerkung in Übersicht oder Historie gefunden. |
| UT-97 | P1 | Bestellbedarf | Ermittle, welche Kleidungsartikel nachbestellt werden müssen. | Bedarf korrekt interpretiert. |
| UT-98 | P1 | Lieferantenbestellung erstellen | Bereite eine Bestellung beim vorgegebenen Lieferanten vor. | Lieferant, Positionen und Mengen korrekt. |
| UT-99 | P2 | Entwurf bearbeiten | Ändere Menge und Bemerkung eines Bestellentwurfs. | Änderungen gespeichert ohne unbeabsichtigte Buchung. |
| UT-100 | P2 | Entwurf löschen | Entferne einen nicht benötigten Testentwurf. | Löschbestätigung verstanden; Entwurf entfernt. |
| UT-101 | P1 | Wareneingang | Erfasse die Lieferung einer vorbereiteten Bestellung. | Gelieferte Mengen und Bestand korrekt. |
| UT-102 | P2 | Lieferantenexport | Exportiere eine vorbereitete Lieferantenbestellung. | Passende Datei gefunden und Inhalt verstanden. |

### Bereich T – Verrechnung und Preiskorrekturen

| ID | Priorität | Testfall | Neutraler Auftrag | Erwartung |
|---|---|---|---|---|
| UT-103 | P1 | Rabatt nachträglich korrigieren | Korrigiere einen falschen Rabatt bei einem vorbereiteten Verkauf. | Korrekturbetrag und Beleg nachvollziehbar. |
| UT-104 | P1 | Zahlung korrigieren | Korrigiere einen falsch erfassten Zahlungseingang. | Zahlungsstand und Historie korrekt. |
| UT-105 | P2 | Rückerstattung | Ermittle den Rückerstattungsbedarf eines vorbereiteten Vorgangs. | Betrag und zulässige nächste Aktion verstanden. |
| UT-106 | P1 | Massenpreiskorrektur vorbereiten | Wähle betroffene Verkäufe eines Artikels und einen neuen Preis. | Filter, Auswahl und Vorschau korrekt. |
| UT-107 | P1 | Massenpreiskorrektur ausführen | Bestätige eine geprüfte Korrektur ausschliesslich mit Testdaten. | Ergebnis und Gutschriften nachvollziehbar. |
| UT-108 | P2 | Preiskorrekturhistorie | Finde einen früheren Korrekturauftrag. | Status und Auswirkungen richtig interpretiert. |
| UT-109 | P2 | Grössenpreise ändern | Passe den Preis aller aktiven Grössen eines Testartikels an. | Betroffene Grössen und neuer Preis korrekt. |
| UT-110 | P2 | Verkäufe exportieren | Exportiere die benötigten Verkaufsdaten und prüfe den Umfang. | Datei und tatsächlicher Filterumfang verstanden. |

### Bereich U – Bestellformulare

| ID | Priorität | Testfall | Neutraler Auftrag | Erwartung |
|---|---|---|---|---|
| UT-111 | P1 | Formular erstellen | Erstelle ein Kleiderbestellformular für eine Riege. | Riege und Formular korrekt gewählt. |
| UT-112 | P1 | Artikel und Grössen auswählen | Beschränke das Formular auf vorgegebene Kleidung. | PDF enthält passende Artikel und Grössen. |
| UT-113 | P2 | Formular gestalten | Ergänze organisatorische Angaben und Zahlungsinformationen. | Angaben korrekt im Formular dargestellt. |
| UT-114 | P2 | Vorlage verwalten | Speichere eine Vorlage und verwende sie erneut. | Vorlage wiedergefunden und korrekt angewendet. |
| UT-115 | P2 | PDF prüfen | Erzeuge das Formular und prüfe seine Lesbarkeit. | PDF geöffnet; Angaben vollständig und verständlich. |

### Bereich V – Administration, Rollen und Anmeldung

| ID | Priorität | Testfall | Neutraler Auftrag | Erwartung |
|---|---|---|---|---|
| UT-116 | P2 | Verein konfigurieren | Ändere Kontaktdaten und Logo eines Testvereins. | Änderungen korrekt gespeichert. |
| UT-117 | P1 | Kassier-Dashboard | Finde mit einem Kassierkonto finanzrelevante Aufgaben. | Relevante Kennzahlen und Aktionen gefunden. |
| UT-118 | P1 | Eigene Rolle erstellen | Erstelle eine Rolle, die Bestellungen lesen, aber keine Zahlungen erfassen darf. | Passende Einzelrechte ausgewählt. |
| UT-119 | P1 | Rolle zuweisen | Weise einem Testbenutzer das erstellte Profil zu. | Zuordnung und resultierende Ansicht verstanden. |
| UT-120 | P2 | Rollenänderung nachvollziehen | Finde die Historie einer vorbereiteten Rollenänderung. | Änderung und Zeitpunkt nachvollziehbar. |
| UT-121 | P2 | Standardrolle verstehen | Prüfe, welche Rechte eine Standardrolle besitzt und welche Änderungen zulässig sind. | Schutz und verfügbare Aktionen verstanden. |
| UT-122 | P1 | Passwort vergessen | Starte die Wiederherstellung eines kontrollierten Testkontos. | Reset-Einstieg und Rückmeldung verstanden. |
| UT-123 | P1 | Neues Passwort setzen | Verwende einen autorisierten Test-Reset-Link. | Passwort erfolgreich geändert oder verständliche Rückmeldung; nur freigegebene Umgebung. |
| UT-124 | P2 | Mail-Einstellungen | Finde die Einstellungen für den Mailversand und erkläre die verfügbaren Optionen. | Konfiguration verständlich; keine echten Geheimnisse oder Versandänderungen. |
| UT-125 | P1 | Rollenbasiertes Dashboard | Finde als Mitglied oder leitende Person die relevanten Aufgaben. | Passende Navigation und Schnellzugriffe gefunden. |

### Bereich W – Hilfe und Bedienkonsistenz

| ID | Priorität | Testfall | Neutraler Auftrag | Erwartung |
|---|---|---|---|---|
| UT-126 | P1 | Anleitung finden | Finde eine Anleitung zur Übergabe einer Kleiderbestellung. | Relevanter Hilfeartikel gefunden. |
| UT-127 | P2 | Anleitung anwenden | Löse einen vorbereiteten Vorgang mithilfe der Anleitung. | Aufgabe mit dokumentierter Hilfe korrekt abgeschlossen. |
| UT-128 | P2 | Dialoge und Rückmeldungen | Bearbeite einen Testdatensatz und erkenne Erfolg, Abbruch und Fehler. | Rückmeldungen und Dialogaktionen verstanden. |
| UT-129 | P2 | Tabellen auf kleinen Bildschirmen | Finde eine vorgegebene Aktion in einer breiten Tabelle auf einem kleinen Bildschirm. | Inhalte und Aktion erreichbar. |

## Ergänzende Testpakete für den Testtag

- D – Vereinskleider: UT-87–92 sowie ausgewählte Bestell- und Retourenfälle.
- E – Finanzen: ausgewählte Fälle aus Bereich T und Kassier-Dashboard.
- F – Administration: ausgewählte Fälle aus Q und V.
- G – Hilfe und mobile Nutzung: ausgewählte Fälle aus W.

Je Person 4–6 passende Aufgaben für 15–20 Minuten auswählen; nicht den gesamten Katalog am Testtag durchführen. U01–U15 sind Szenarien zur Auswahl, keine zusätzlichen unabhängigen UT-Resultate.

Testdurchführung in Woche 14
### Ziel des testtags

Am gemeinsamen Testtag werden die wichtigsten Kernabläufe von ClubMatiq mit
Personen getestet, die die Anwendung bisher nicht oder nur wenig kennen.

Im Vordergrund stehen Inventarverwaltung, Materialausleihen und die
Verständlichkeit der Navigation.

### Vorgeschlagener ablauf pro testperson

 Phase                     Dauer             Inhalt
 Einführung                2 Min.            Ziel und Ablauf erklären
 Vorbefragung              2 Min.            Erfahrung und Vorkenntnisse
 Aufgabenbearbeiten        15-20 Min.        Ausgewählte Testaufgaben
 Abschlussfrogeboge        4 Min.            Benutzerfreundlichkeit bewerten
 n
 Kurzinterview             2 Min.            Rückmeldungen sammeln
 Total                     25-30 min

Falls pro Testperson weniger Zeit zur Verfügung steht, werden nur die
höchstpriorisierten Aufgaben durchgeführt.

### Ausgewählte aufgaben für den testtag

Für den gemeinsamen Testtag wird folgender Kernablauf empfohlen:

 Reihenfolge    Testfall        Aufgabe                            Richtzeit

 1               UT-03        Dashboard verstehen                 2 Min.
 2               UT-11/       Artikel finden und Bestand prüfen   3 Min.
                 UT-12
 3               UT-13        Neuen Artikel erfassen              4 Min.
 4               UT-21        Material ausleihen                  3 Min.
 5               UT-24        Teilrückgabe erfassen               3 Min.
 6               UT-36        Inventarwert finden                 3 Min.

Die Richtzeiten dienen zur Planung. Sie sind keine verbindlichen Erfolgsgrenzen.

Für Aufgaben mit unterschiedlichen Rollen müssen geeignete Testkonten vorbereitet
werden. Alternativ können verschiedene Testpersonen unterschiedliche
Aufgabenpakete bearbeiten.

### Alternative testpakete

Testpaket A – Materialverantwortliche

     -   Inventarübersicht verstehen
     -   Artikel suchen
     -   Artikel erfassen
     -   Bestand überprüfen
     -   Ausleihe verwalten

Testpaket B – Leiterin

     -   Dashboard verstehen
     -   Material finden
     -   Ausleihe erstellen
     -   Offene Ausleihe finden
     -   Teilrückgabe erfassen

Testpaket C – Administration und Finanzen

     -   Dashboard verstehen
     -   Inventarbewertung finden
     -   Gesamtwert ermitteln
     -   Inventardaten exportieren
     -   Benutzerübersicht finden

Die Testpakete ermöglichen es, während des Testtags verschiedene Funktionsbereiche
abzudecken, ohne dass jede Person alle Aufgaben bearbeiten muss.

Standardisierter Testleitfaden
### Begrüssung

„Vielen Dank, dass du ClubMatiq testest. ClubMatiq ist eine Anwendung zur
Verwaltung von Vereinsmaterial und weiteren Vereinsaufgaben.

Wir möchten herausfinden, wie verständlich und einfach die Anwendung zu
bedienen ist.

Dabei testen wir nicht dich, sondern die Anwendung. Es gibt deshalb keine schlechten
Antworten.

Bitte versuche, die Aufgaben möglichst selbstständig zu lösen und beschreibe
währenddessen, was du denkst.

Wenn etwas unklar ist oder nicht funktioniert, ist das für unsere Evaluation
besonders interessant.“

### Vorbefragung

Vor Beginn werden folgende Fragen gestellt:

   -   Hast du bereits Erfahrung mit Vereinsverwaltung?
   -   Hast du schon einmal eine Inventarverwaltungssoftware verwendet?
   -   Wie häufig verwendest du webbasierte Verwaltungsanwendungen?
   -   Kennst du ClubMatiq bereits?
   -   Wie sicher fühlst du dich generell im Umgang mit neuen
       Softwareanwendungen?

Die Antworten werden anonymisiert dokumentiert.

### Während der bearbeitung

Die Testleitung darf neutrale Fragen stellen, beispielsweise:

   -   „Was erwartest du an dieser Stelle?“
   -   „Was würdest du als Nächstes machen?“
   -   „Was bedeutet diese Information für dich?“
   -   „Was hat dich gerade irritiert?“

Konkrete Anweisungen wie „Klicke oben rechts auf Ausleihen“ sollen vermieden
werden.

### Abbruchkriterien

Eine Aufgabe kann abgebrochen werden, wenn:

   -   Die Testperson ausdrücklich abbrechen möchte.
   -   Die Aufgabe nach mehreren Versuchen nicht gelöst werden kann.
   -   Ein technischer Fehler die weitere Bearbeitung verhindert.
   -   Die vorgesehene Testzeit deutlich überschritten wird.

Der Grund wird dokumentiert.

Testprotokoll
Für jede Testperson wird ein separates Protokoll geführt.

### Allgemeine angaben

 Feld                                       Eintrag
 Testperson-ID
 Datum
 Testleitung
 Testpaket
 Verwendete Rolle
 Browser / Gerät
 Vorkenntnisse
 Getestete Anwendungsversion
 /Commit

Es werden keine echten Mitgliederdaten oder Passwörter im Testprotokoll
gespeichert.

### Aufgabenprotokoll

 Testfall   Erfolg 0-2   Daue   Hilfe H0-      Beobachtung
                         r      H3

### Beobachtungsnotizen

Für auffällige Situationen werden zusätzlich folgende Angaben dokumentiert:

   -   Testfall-ID
   -   Beschreibung des beobachteten Problems
   -   Erwartung der Testperson
   -   Tatsächliches Verhalten
   -   Auswirkung auf die Aufgabenerfüllung
   -   Schweregrad S1–S4
   -   Mögliche Ursache
   -   Vorgeschlagene Verbesserung

Abschlussfragebogen
### Kurzbewertung

Die folgenden Aussagen werden auf einer Skala von 1 bis 5 bewertet.

1 = Stimme überhaupt nicht zu

5 = Stimme vollständig zu

 Nr.        Aussage                                                       Bewertung

 1           Ich konnte mich in ClubMatiq gut orientieren.
 2           Die Navigation war verständlich aufgebaut.
 3           Die Bezeichnungen der Funktionen waren eindeutig.
 4           Ich konnte meine Aufgaben ohne grosse Schwierigkeiten
             erledigen.
 5           Die Formulare waren einfach auszufüllen.
 6           Die angezeigten Informationen waren verständlich.
 7           Fehlermeldungen und Rückmeldungen waren hilfreich.
 8           Die Anwendung wirkte übersichtlich.
 9           Ich würde ClubMatiq für die Vereinsarbeit verwenden.
 10          Insgesamt bin ich mit der Benutzerfreundlichkeit zufrieden.

Dieser Fragebogen ist eine projektspezifische Kurzbewertung und kein
standardisierter SUS-Fragebogen.

### Offene fragen

      -   Was hat dir an ClubMatiq besonders gut gefallen?
      -   Welche Funktion war am schwierigsten zu verstehen?
      -   Gab es einen Moment, in dem du nicht wusstest, wie du weiterkommst?
      -   Welche Funktion würdest du verbessern?
      -   Welche Funktion hat dir gefehlt?
      -   Würdest du die Anwendung in einem Verein einsetzen? Weshalb
          beziehungsweise weshalb nicht?

### Optionale sus-bewertung

Für eine standardisierte quantitative Bewertung kann ergänzend der System Usability
Scale eingesetzt werden.

Die zehn Originalaussagen und die offizielle Auswertungsmethode werden dafür
separat verwendet.

Der resultierende SUS-Wert liegt zwischen 0 und 100. Bei einer kleinen Stichprobe
dient er als ergänzender Hinweis und erlaubt keine repräsentativen Aussagen über
alle späteren Benutzer.

Auswertung
### Quantitative auswertung

Nach Abschluss der Tests werden folgende Kennzahlen berechnet:

Aufgabenerfolgsquote

Anzahl selbstständig erfolgreich abgeschlossener Aufgaben geteilt durch die Anzahl
tatsächlich durchgeführter Aufgaben.

Durchschnittliche Bearbeitungszeit

Durchschnittliche Zeit pro Testfall über alle Testpersonen, die diesen Testfall
durchgeführt haben.

Hilfestellungsquote

Anteil der Aufgaben, bei denen mindestens eine inhaltliche Hilfestellung notwendig
war.

Fehlerhäufigkeit

Anzahl beobachteter Bedienfehler pro Testfall.

Zufriedenheitsbewertung

Durchschnittliche Bewertung der einzelnen Aussagen des Abschlussfragebogens.

Nicht durchgeführte Aufgaben werden aus den entsprechenden Berechnungen
ausgeschlossen.

### Qualitative auswertung

Beobachtungen und Aussagen werden thematisch gruppiert.

Mögliche Kategorien:

   -   Navigation und Orientierung
   -   Verständlichkeit der Beschriftungen
   -   Formulare und Eingaben
   -   Fehlermeldungen
   -   Informationsdarstellung
   -   Rollen und Berechtigungen
   -   Effizienz der Arbeitsabläufe
   -   Technische Probleme
   -   Wiederkehrende Probleme werden besonders berücksichtigt.

### Priorisierung der verbesserungen

Für jedes identifizierte Problem werden Schweregrad, Häufigkeit und geschätzter
Umsetzungsaufwand betrachtet.

 Priorität   Bedeutung
 Hoch        Kritisches oder wiederholt auftretendes Problem bei einem Kernablauf
 Mittel      Deutliche Einschränkung der Bedienbarkeit
 Niedrig     Kleinere Verbesserung ohne wesentliche Auswirkung auf die
             Aufgabenerfüllung

Verbesserungsmassnahmen
Aus den Ergebnissen der Usability-Tests werden konkrete Verbesserungsmassnahmen
für ClubMatiq abgeleitet. Ziel ist es, festgestellte Bedienprobleme systematisch zu

erfassen, nach ihrer Bedeutung zu priorisieren und die daraus resultierenden
Anpassungen nachvollziehbar zu dokumentieren.

Dabei werden sowohl die beobachteten Schwierigkeiten während der
Aufgabenbearbeitung als auch die Rückmeldungen aus den Fragebögen und
Kurzinterviews berücksichtigt.

### Massnahmenprotokoll

Alle identifizierten Verbesserungsmöglichkeiten werden in einem zentralen
Massnahmenprotokoll festgehalten.

 ID             Problem     Testfall    Priorität        Massnahm   GitHub-   Status
                                                         e          Issue
 VM-01
 VM-02
 VM-03
 VM-04
 VM-05

Für jede Massnahme werden folgende Informationen dokumentiert:

      -   ID: Eindeutige Kennzeichnung der Verbesserungsmassnahme.
      -   Problem: Beschreibung der beobachteten Schwierigkeit.
      -   Testfall: Referenz zum betroffenen Usability-Testfall (UT-01 bis UT-60).
      -   Priorität: Einstufung anhand des Schweregrads, der Häufigkeit und der
          Auswirkungen.
      -   Massnahme: Vorgeschlagene Änderung an der Anwendung.
      -   GitHub-Issue: Verknüpfung zur technischen Umsetzung.
      -   Status: Offen, in Bearbeitung, umgesetzt, zurückgestellt oder verworfen.

### Priorisierung und umsetzung

Nach der Auswertung werden die Verbesserungsmassnahmen nach ihrer Relevanz
geordnet.

Besonders berücksichtigt werden Probleme, die:

      -   Die erfolgreiche Durchführung eines Kernprozesses verhindern.
      -   Bei mehreren Testpersonen auftreten.
      -   Zu falschen Eingaben oder unbeabsichtigten Änderungen führen.
      -   Die Orientierung innerhalb der Anwendung erheblich erschweren.
      -   Durch eine verhältnismässig kleine Anpassung deutlich verbessert werden
          können.

Für jede Massnahme wird entschieden, ob sie direkt umgesetzt, für eine spätere
Version vorgesehen oder begründet nicht umgesetzt wird.

Die Umsetzung erfolgt im bestehenden Entwicklungsprozess über GitHub-Issues und
Git-Commits.

### Überprüfung der verbesserungen

Nach der Umsetzung einer Verbesserung soll überprüft werden, ob das ursprüngliche
Problem tatsächlich behoben wurde.

Dazu kann der betroffene Testfall erneut durchgeführt werden.

Beispielsweise kann eine überarbeitete Navigation erneut mit einer Testperson
überprüft werden, die die Anwendung bisher nicht kennt.

Die Ergebnisse der erneuten Prüfung werden mit den ursprünglichen Beobachtungen
verglichen.

Falls kein erneuter Benutzertest möglich ist, wird dies entsprechend dokumentiert.

### Nachvollziehbarkeit

Die Verbindung zwischen Evaluation und Weiterentwicklung wird über folgende
Elemente sichergestellt:

   -   Beobachtung während des Usability-Tests.
   -   Dokumentation des Problems im Testprotokoll.
   -   Bewertung und Priorisierung der Schwierigkeit.
   -   Erstellung einer Verbesserungsmassnahme.
   -   Verknüpfung mit einem GitHub-Issue.
   -   Technische Umsetzung und Dokumentation über einen Commit.
   -   Erneute Überprüfung, sofern möglich.

Damit kann nachvollzogen werden, welche Anpassungen aufgrund der
Nutzerevaluation entstanden sind.

Risiken und Einschränkungen
Die Ergebnisse der Usability-Evaluation müssen unter Berücksichtigung
verschiedener methodischer und organisatorischer Einschränkungen interpretiert
werden.

### Begrenzte stichprobe

Aufgrund der verfügbaren Zeit können während des gemeinsamen Testtags nur
wenige Testpersonen teilnehmen.

Die Ergebnisse liefern erste Hinweise auf Bedienprobleme, sind jedoch nicht
repräsentativ für sämtliche potenziellen Benutzer von ClubMatiq.

Eine grössere Stichprobe wäre erforderlich, um allgemeinere Aussagen über die
Benutzerfreundlichkeit treffen zu können.

### Unterschiedliche vorkenntnisse

Die Testpersonen stammen voraussichtlich überwiegend aus der Klasse und verfügen
möglicherweise über überdurchschnittliche technische Kenntnisse.

Dies kann dazu führen, dass sie sich schneller in der Anwendung zurechtfinden als
typische Vereinsmitglieder.

Um diese Einschränkung zu reduzieren, sollen die Testpersonen vor Beginn zu ihren
Erfahrungen mit Vereinsverwaltungssoftware und webbasierten Anwendungen
befragt werden.

### Begrenzte testdauer

Während des gemeinsamen Testtags steht nur eine begrenzte Zeit für die
Durchführung zur Verfügung.

Deshalb können nicht alle 129 definierten Testfälle überprüft werden.

Für den Testtag wird eine priorisierte Auswahl der wichtigsten Kernabläufe
verwendet. Die übrigen Testfälle bleiben als Bestandteil des vollständigen
Testfallkatalogs dokumentiert.

Nicht durchgeführte Tests werden ausdrücklich als solche gekennzeichnet.

### Verwendung von testdaten

Die Evaluation erfolgt mit fiktiven Vereins-, Mitglieder- und Inventardaten.

Dadurch können sich einzelne Abläufe von der tatsächlichen Vereinsarbeit
unterscheiden.

Die verwendeten Testszenarien sollen dennoch möglichst realistische Situationen
abbilden, beispielsweise Materialausleihen für Trainings, Vereinskleiderverkäufe
oder die Ermittlung von Inventarwerten.

### Technische verfügbarkeit

Einzelne Funktionen können zum Zeitpunkt des Testtags noch unvollständig oder
aufgrund technischer Probleme nicht verfügbar sein.

In solchen Fällen wird der betreffende Testfall als «nicht testbar» dokumentiert.

Ein technischer Ausfall darf nicht als erfolgreich abgeschlossener Usability-Test
bewertet werden.

### Einfluss der testleitung

Die Anwesenheit und das Verhalten der Testleitung können die Ergebnisse
beeinflussen.

Insbesondere konkrete Hinweise zur Bedienung könnten dazu führen, dass eine
Testperson eine Aufgabe erfolgreich abschliesst, obwohl sie dies ohne Unterstützung
nicht geschafft hätte.

Um diesen Einfluss zu reduzieren, wird ein standardisierter Testleitfaden verwendet.

Hilfestellungen werden dokumentiert und bei der Auswertung berücksichtigt.

### Einfluss der testsituation

Die Testpersonen wissen, dass sie beobachtet werden. Dies kann ihr Verhalten
beeinflussen.

Ausserdem entspricht die Testsituation nicht vollständig dem tatsächlichen
Vereinsalltag.

Die Ergebnisse werden deshalb als Evaluation unter kontrollierten Bedingungen
interpretiert.

Vorbereitung und Durchführung
Für eine möglichst einheitliche Testdurchführung werden die notwendigen
Vorbereitungs-, Durchführungs- und Nachbearbeitungsschritte in Checklisten
festgehalten.

### Vor dem testtag

Technische Vorbereitung

   -   Aktuelle Anwendungsversion festlegen.
   -   Git-Commit der Testversion dokumentieren.
   -   Deployment und Erreichbarkeit der Anwendung überprüfen.
   -   Testverein mit fiktiven Daten vorbereiten.
   -   Benutzerkonten für die benötigten Rollen erstellen.
   -   Inventarartikel, Lagerorte und Kategorien erfassen.
   -   Ausleihen und Rückgaben für die Testszenarien vorbereiten.
   -   Vereinskleider und Grössenbestände vorbereiten.
   -   Inventarbewertung und Exportfunktionen überprüfen.
   -   Testdaten für wiederholte Durchläufe zurücksetzen können.

Organisatorische Vorbereitung

   -   Testpakete A, B und C zusammenstellen.
   -   Testaufgaben auf Verständlichkeit überprüfen.
   -   Testprotokolle vorbereiten.
   -   Abschlussfragebogen bereitstellen.
   -   Testgeräte und Browser überprüfen.
   -   Zeitplanung für die Testdurchläufe festlegen.
   -   Zuständigkeiten für Testleitung und Beobachtung bestimmen.
   -   Einen vollständigen Probetest durchführen.
   -   Technische Probleme aus dem Probetest beheben.

### Während des testtags

Einführung

   -   Testperson begrüssen.
   -   Ziel und Ablauf der Evaluation erklären.
   -   Auf die freiwillige Teilnahme hinweisen.
   -   Anonyme Dokumentation der Ergebnisse erklären.
   -   Vorkenntnisse erfassen.
   -   Think-Aloud-Methode kurz erläutern.

Durchführung

   -   Zugewiesenes Testpaket starten.
   -   Aufgaben neutral vorlesen.
   -   Keine konkreten Bedienungshinweise geben.
   -   Bearbeitungszeiten messen.
   -   Aufgabenerfolg dokumentieren.
   -   Hilfestellungen erfassen.
   -   Fehlklicks und Umwege beobachten.
   -   Verständnisschwierigkeiten notieren.
   -   Technische Fehler separat dokumentieren.
   -   Auffällige Aussagen der Testperson festhalten.

Abschluss

   -   Abschlussfragebogen durchführen.
   -   Offene Rückmeldungen erfassen.
   -   Testperson nach besonders schwierigen Aufgaben fragen.
   -   Verbesserungsvorschläge aufnehmen.
   -   Testdurchlauf abschliessen.
   -   Testdaten für die nächste Person zurücksetzen

### Nach dem testtag

Ergebnissicherung

   -   Sämtliche Testprotokolle zusammenführen.
   -   Ergebnisse anonymisieren.
   -   Fehlende Angaben kennzeichnen.
   -   Nicht durchgeführte Testfälle entsprechend markieren.
   -   Technisch nicht testbare Funktionen separat ausweisen.

Auswertung

   -   Aufgabenerfolgsquoten berechnen.
   -   Bearbeitungszeiten auswerten.
   -   Hilfestellungen vergleichen.
   -   Fragebogenergebnisse auswerten.
   -   Beobachtete Probleme kategorisieren.
   -   Wiederkehrende Schwierigkeiten identifizieren.

   -   Kritische Probleme priorisieren.

Weiterentwicklung

   -   Verbesserungsmassnahmen definieren.
   -   GitHub-Issues erstellen.
   -   Umsetzungsprioritäten festlegen.
   -   Anpassungen implementieren.
   -   Änderungen mit Git-Commits dokumentieren.
   -   Verbesserungen nach Möglichkeit erneut testen.

Projektdokumentation

   -   Evaluationsbericht erstellen.
   -   Testabdeckungsmatrix aktualisieren.
   -   Ergebnisse in der README unter «Validate» ergänzen.
   -   Evaluationsartefakte im Repository hinterlegen.
   -   Offene Testfälle und Einschränkungen dokumentieren.

Dokumentation der Ergebnisse
Die Ergebnisse der Evaluation werden in mehreren zusammenhängenden Artefakten
dokumentiert.

Dadurch soll die Durchführung nachvollziehbar und die Verbindung zwischen
Testplanung, Beobachtungen und Verbesserungsmassnahmen ersichtlich werden.

### Evaluationsartefakte

 Artefakte                      Inhalt
 Usability-Testplan             Ziele, Methodik, Testorganisation, Testfälle und
                                Bewertungskriterien
 Testprotokolle                 Beobachtungen und Ergebnisse pro Testperson
 Fragebogenauswertung           Quantitative Bewertungen und qualitative
                                Rückmeldungen
 Evaluationsbericht             Zusammenfassung der Durchführung und
                                wichtigsten Erkenntnisse
 Verbesserungsmassnahmen        Priorisierte Anpassungen und Umsetzungsstatus
 Testabdeckungsmatrix           Übersicht aller geplanten, durchgeführten und
                                offenen Testfälle

### Status der tesfälle

Jeder Testfall erhält nach der Evaluation einen dokumentierten Status.

 Status                 Beschreibung
 Bestanden              Erwartetes Verhalten wurde beobachtet und die Aufgabe
                        erfolgreich abgeschlossen.
 Teilweise bestanden    Aufgabe konnte nur mit Einschränkungen oder Hilfestellung

                        abgeschlossen werden.
 Nicht bestanden        Aufgabe konnte nicht erfolgreich abgeschlossen werden.
 Nicht durchgeführt     Test war geplant, wurde jedoch nicht ausgeführt.
 Nicht testbar          Technische Voraussetzungen fehlten oder die Funktion war
                        nicht verfügbar.

Die Unterscheidung ist wichtig, damit nicht durchgeführte Tests nicht
fälschlicherweise als erfolgreich bewertet werden.

14.3 Testabdeckungsmatrix

Nach dem Testtag wird eine Übersicht erstellt, die sämtliche 129 Testfälle umfasst.

 Testfall         Priorität         Durchführung      Ergebnis          Bemerkung

Die Tabelle wird nach der Durchführung mit den tatsächlichen Ergebnissen ergänzt.

Zusätzlich kann dokumentiert werden, wie viele Testfälle insgesamt durchgeführt
wurden und wie viele davon erfolgreich abgeschlossen werden konnten.

### Evaluationsbericht

Der abschliessende Evaluationsbericht soll mindestens folgende Informationen
enthalten:

   -    Datum und Rahmenbedingungen der Durchführung.
   -    Anzahl der Testpersonen und deren relevante Vorkenntnisse.
   -    Verwendete Anwendungsversion.
   -    Tatsächlich durchgeführte Testfälle.
   -    Quantitative Ergebnisse.
   -    Wesentliche qualitative Beobachtungen.
   -    Identifizierte Usability-Probleme.
   -    Abgeleitete Verbesserungsmassnahmen.
   -    Bereits umgesetzte Anpassungen.
   -    Einschränkungen und offene Testfälle.

### Ablage im github-repository

Planung, anonymisierte Auswertung, Testabdeckung und Verbesserungsmassnahmen werden in diesem bestehenden Markdown-Dokument fortgeführt. Technische Nachweise bleiben im System-Abnahmetestprotokoll. Die README verweist unter «Validate» auf die Evaluation. Keine separaten versionsbezogenen Dokumente anlegen.

Personenbezogene Informationen werden vor einer Veröffentlichung anonymisiert.
Es werden keine echten Passwörter oder vertraulichen Vereinsdaten veröffentlicht.

Fazit und erwarteter Nutzen
Der vorliegende Usability-Testplan bildet die Grundlage für eine strukturierte und
nachvollziehbare Evaluation von ClubMatiq.

Durch die Kombination aus moderierten Benutzertests, Beobachtungen,
Bearbeitungszeiten, Fragebögen und qualitativen Rückmeldungen werden
unterschiedliche Aspekte der Benutzerfreundlichkeit berücksichtigt.

Der vollständige Testfallkatalog umfasst 129 Testfälle aus 23 Bereichen. Er deckt
sowohl zentrale Kernprozesse als auch ergänzende Funktionen und Sonderfälle ab.

Während des gemeinsamen Testtags in Woche 14 wird eine priorisierte Auswahl
dieser Testfälle durchgeführt. Die übrigen Testfälle bleiben dokumentiert und stehen
für spätere Evaluationen zur Verfügung.

Die Evaluation ergänzt die bereits vorhandenen Unit- und Integrationstests um die
Perspektive der tatsächlichen Benutzer.

Im Mittelpunkt steht dabei nicht ausschliesslich die Frage, ob eine Funktion technisch
korrekt arbeitet, sondern ob sie für die vorgesehenen Benutzergruppen verständlich,
effizient und zuverlässig bedienbar ist.

Die gewonnenen Erkenntnisse sollen genutzt werden, um konkrete
Verbesserungsmassnahmen abzuleiten und ClubMatiq gezielt weiterzuentwickeln.

Durch die Verknüpfung der Evaluationsergebnisse mit GitHub-Issues und Commits
wird der Zusammenhang zwischen Benutzerfeedback und technischer Umsetzung
nachvollziehbar dokumentiert.

Damit entsteht eine transparente Grundlage für die abschliessende Bewertung der
Benutzerfreundlichkeit und des nutzerzentrierten Entwicklungsprozesses von
ClubMatiq.

