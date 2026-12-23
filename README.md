# Projektdokumentation - ClubMatiq

[![ClubMatiq CI](https://github.com/JenSusann/ClubMatiq/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/JenSusann/ClubMatiq/actions/workflows/check.yml)

> **Release V2.0.0 (23.12.2026, 11:37 MEZ):** [GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0) auf Commit `01bae1d`; [Release-CI #2161](https://github.com/JenSusann/ClubMatiq/actions/runs/51310904635) erfolgreich: 8'984 bestandene Unit- und Integrationstests (5'512 Unit, 3'472 Integration; fünf Integrationstests übersprungen), separat fünf DEV-Seed-Sicherheitstests. Svelte-Check 0 Fehler und 0 Warnungen; kombinierte Coverage 97,31 % Statements, 95,32 % Branches, 96,18 % Functions und 98,73 % Lines. Details und historische Vergleichswerte in den [Qualitätsnachweisen](docs/testing/Qualitaetsnachweise.md). GitHub Release veröffentlicht, PROD und DEMO auf demselben Commit live (11:43 bzw. 11:45 MEZ); produktive Betriebsabnahme am 23.12.2026 bestätigt.

> **Historischer Release V1.0.0 (02.12.2026):** [CI-Lauf 46919394202](https://github.com/JenSusann/ClubMatiq/actions/runs/46919394202) erfolgreich: 6'071 Tests, 0 Fehler und Warnungen im Svelte-Check; kombinierte Coverage 97,80 % Statements, 95,09 % Branches, 95,22 % Functions, 98,78 % Lines. Details und historische Vergleichswerte in den [Qualitätsnachweisen](docs/testing/Qualitaetsnachweise.md). Demo 13/13 und Produktion 15/15 in der manuellen Abnahme bestanden; unabhängige erneute Online-Prüfung separat offen.

## Projektübersicht & Zugänge

| Angabe | Inhalt |
|---|---|
| Projekttitel | ClubMatiq – Digitale Material-, Inventar- und Vereinskleiderverwaltung |
| Verfasser/in | Jennifer Mentner, WIN-03-23HS-TZDSRH *(Angabe aus bisheriger README; vor Abgabe prüfen)* |
| GitHub-Repository | https://github.com/JenSusann/ClubMatiq |
| Aktuelle App | https://clubmatiq.netlify.app |
| Getestete Version | [DEMO](https://clubmatiq-demo.netlify.app) – Usability-Evaluation 16.12.2026 auf [`4c05d57`](https://github.com/JenSusann/ClubMatiq/commit/4c05d579754a20e8e55206bed9d3755b7c00818d), publiziert 12:28 MEZ, zwei externe Testpersonen; technische Abnahme 15/15 am 15.12. separat. Aktueller GitHub-Abgabekandidat: [v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0); DEMO am 23.12. um 11:45 MEZ auf `main@01bae1d` veröffentlicht; PROD-Smoke-Tests am 23.12. bestanden |
| Testzugänge | [12 DEV- und DEMO-Testkonten](docs/entwicklung/Installation.md#testzugänge-für-dev-und-demo); Passwörter separat über geschützte Umgebungskonfiguration bzw. Moodle |
| Figma / Referenz-Mockup | [Interaktives Mockup](docs/konzeption/ClubMatiq_Mockup.pptx) · [Design- und Workflow-Dokumentation](docs/konzeption/ui-prototyping.pdf) |
| Weitere Artefakte [Optional] | [Crazy 8s](docs/images/crazy8s.png) · [User Journey Map](docs/images/user-journey.png) · [GitHub Issues](https://github.com/JenSusann/ClubMatiq/issues) |

> **Zugriff:** Vor der Abgabe sicherstellen, dass die Dozierenden auf Repository, App und verlinkte Artefakte zugreifen können.

> **Testzugänge:** Keine persönlichen Passwörter, API-Schlüssel oder MongoDB-Zugangsdaten im Repository veröffentlichen. Testkonten gegebenenfalls separat bereitstellen.

> **V2.0.0 – GitHub Release veröffentlicht:** [Passwort zurücksetzen (Issue #88): Bedienung und Betrieb](docs/entwicklung/Installation.md#v2--passwort-zurücksetzen-issue-88). DEV-Abnahme 19/20 am 07.12.2026; ST-88-18 am 23.12.2026 in PROD bestanden. Damit alle 20 Testfälle über beide Umgebungen abgedeckt. [Abnahme](docs/testing/System-Abnahmetestprotokoll.md#v2--passwort-reset-st-88). Produktiver Publish und Funktionsabnahme bestätigt.

## Inhaltsverzeichnis

[Projektübersicht & Zugänge](#projektübersicht--zugänge) · [Dokumentenverzeichnis](#dokumentenverzeichnis)

- [1. Ausgangslage](#1-ausgangslage)
- [2. Lösungsidee](#2-lösungsidee)
- [3. Vorgehen & Artefakte](#3-vorgehen--artefakte)
    - [3.1 Understand & Define](#31-understand--define)
    - [3.2 Sketch](#32-sketch)
    - [3.3 Decide](#33-decide)
    - [3.4 Prototype](#34-prototype)
        - [3.4.1. Entwurf (Design)](#341-entwurf-design)
        - [3.4.2. Umsetzung (Technik)](#342-umsetzung-technik)
    - [3.5 Validate](#35-validate)
- [4. Erweiterungen \[Optional\]](#4-erweiterungen-optional)
    - [4.1 Software-Erweiterungen](#41-software-erweiterungen)
        - [4.1.1 Digitale Inventur mit Korrekturhistorie und PDF](#411-digitale-inventur-mit-korrekturhistorie-und-pdf)
        - [4.1.2 Vereinskleiderverkauf und Bestellabwicklung](#412-vereinskleiderverkauf-und-bestellabwicklung)
        - [4.1.3 Lieferantenbestellungen und PDF-Export](#413-lieferantenbestellungen-und-pdf-export)
        - [4.1.4 Verrechnung, Stornierung und Verkaufshistorie](#414-verrechnung-stornierung-und-verkaufshistorie)
        - [4.1.5 Anmeldung, Benutzerverwaltung und Berechtigungen](#415-anmeldung-benutzerverwaltung-und-berechtigungen)
        - [4.1.6 QR-Code, Materialsuche und Inventarbewertung](#416-qr-code-materialsuche-und-inventarbewertung)
        - [4.1.7 Lagerbewegungsjournal und Excel-Export](#417-lagerbewegungsjournal-und-excel-export)
        - [4.1.8 Schadensmeldungen mit Bildanhängen](#418-schadensmeldungen-mit-bildanhängen)
        - [4.1.9 Mitgliederverwaltung, Import und Riegenzuordnung](#419-mitgliederverwaltung-import-und-riegenzuordnung)
        - [4.1.10 Erstbezugsansprüche und dynamische Rabatte](#4110-erstbezugsansprüche-und-dynamische-rabatte)
        - [4.1.11 Retouren und Gutschriften](#4111-retouren-und-gutschriften)
        - [4.1.12 Vereinsbezogene E-Mail-Konfiguration](#4112-vereinsbezogene-e-mail-konfiguration)
        - [4.1.13 Integrierte Hilfedokumentation](#4113-integrierte-hilfedokumentation)
        - [4.1.14 Artikelbezogene Massenpreiskorrektur](#4114-artikelbezogene-massenpreiskorrektur)
        - [4.1.15 Konfigurierbare Kleiderbestellformulare](#4115-konfigurierbare-kleiderbestellformulare)
        - [4.1.16 Vereinseinstellungen und Vereinslogo](#4116-vereinseinstellungen-und-vereinslogo)
        - [4.1.17 Rollenbasiertes Dashboard](#4117-rollenbasiertes-dashboard)
        - [4.1.18 Selbstständige Passwortzurücksetzung](#4118-selbstständige-passwortzurücksetzung)
    - [4.2 Weitere Erweiterungen](#42-weitere-erweiterungen)
        - [4.2.1 GitHub-basiertes Issue- und Änderungsmanagement](#421-github-basiertes-issue--und-änderungsmanagement)
        - [4.2.2 Strukturierter KI-gestützter Entwicklungsworkflow](#422-strukturierter-ki-gestützter-entwicklungsworkflow)
        - [4.2.3 Datenmodell und Schema-Referenz](#423-datenmodell-und-schema-referenz)
        - [4.2.4 Systematische Testmatrix und Testprotokolle](#424-systematische-testmatrix-und-testprotokolle)
        - [4.2.5 Anforderungs- und Rückverfolgungsmatrix](#425-anforderungs--und-rückverfolgungsmatrix)
        - [4.2.6 Rollenbasiertes Berechtigungskonzept](#426-rollenbasiertes-berechtigungskonzept)
        - [4.2.7 Strukturiertes Release- und Versionsmanagement](#427-strukturiertes-release--und-versionsmanagement)
        - [4.2.8 Automatisierte Integrations- und Release-Pipeline](#428-automatisierte-integrations--und-release-pipeline)
        - [4.2.9 Umgebungskonzept und reproduzierbare DEV- und DEMO-Testdaten](#429-umgebungskonzept-und-reproduzierbare-dev--und-demo-testdaten)
        - [4.2.10 Backup- und Wiederherstellungskonzept](#4210-backup--und-wiederherstellungskonzept)
        - [4.2.11 Repository-Hygiene und Dokumentationsarchitektur](#4211-repository-hygiene-und-dokumentationsarchitektur)
        - [4.2.12 Pilotplanung und gestufte Betriebsabnahme](#4212-pilotplanung-und-gestufte-betriebsabnahme)
        - [4.2.13 Vertieftes Anforderungsmanagement](#4213-vertieftes-anforderungsmanagement)
        - [4.2.14 Versionierte Agentenanleitungen und Fallreflexion](#4214-versionierte-agentenanleitungen-und-fallreflexion)
        - [4.2.15 Systematisches Sicherheits-Audit](#4215-systematisches-sicherheits-audit)
        - [4.2.16 Architekturentscheidungen, Risikomanagement und Definition of Done](#4216-architekturentscheidungen-risikomanagement-und-definition-of-done)

- [5. Projektorganisation \[Optional\]](#5-projektorganisation-optional)
    - [5.1 Selbstreflexion](#51-selbstreflexion)
    - [5.2 KI-Einschätzung zur Projektleitung](#52-ki-einschätzung-zur-projektleitung)
    - [5.3 Persönliches Fazit](#53-persönliches-fazit)
- [6. KI-Deklaration](#6-ki-deklaration)
    - [6.1 KI-Tools](#61-ki-tools)
    - [6.2 Vorgehen mit KI](#62-vorgehen-mit-ki)
        - [6.2.1 Konzeption und Gestaltung](#621-konzeption-und-gestaltung)
        - [6.2.2 Implementierung und Fehlersuche](#622-implementierung-und-fehlersuche)
        - [6.2.3 Prompt-Vorgehen und Kontext](#623-prompt-vorgehen-und-kontext)
        - [6.2.4 GitHub-gestützter Entwicklungsworkflow](#624-github-gestützter-entwicklungsworkflow)
    - [6.3 Reflexion](#63-reflexion)
    - [6.4 Abgrenzung der Eigenleistung](#64-abgrenzung-der-eigenleistung)
    - [6.5 Qualitätssicherung und Überprüfung der KI-Ergebnisse](#65-qualitätssicherung-und-überprüfung-der-ki-ergebnisse)
    - [6.6 Datenschutz, Sicherheit und Urheberrecht](#66-datenschutz-sicherheit-und-urheberrecht)
    - [6.7 Nachvollziehbarkeit und Verantwortung](#67-nachvollziehbarkeit-und-verantwortung)
- [7. Anhang \[Optional\]](#7-anhang-optional)
    - [Projektartefakte](#projektartefakte)
    - [Quellen und Urheberrecht](#quellen-und-urheberrecht)
## 1. Ausgangslage

- **Problem:** In ehrenamtlich geführten Vereinen werden Inventar, Lagerorte, Materialausleihen und Vereinskleider oft in separaten Listen oder durch persönliche Absprachen verwaltet. Informationen zu Beständen, Verfügbarkeit, Verantwortlichkeiten und finanziellen Werten sind dadurch nicht zentral verfügbar. Besonders bei Kleiderverkäufen, Nachbestellungen und Inventuren entstehen zusätzliche manuelle Arbeitsschritte.
- **Ziele:** Eine zentrale Webanwendung soll Artikel und Bestände übersichtlich verwalten, Ausleihen und Rückgaben dokumentieren, Inventuren unterstützen und die Verwaltung von Vereinskleidern bis zur Verrechnung nachvollziehbar machen. Die Bedienung soll auch für ehrenamtliche Personen mit wenig IT-Erfahrung verständlich sein.
- **Primäre Zielgruppe:** Materialverantwortliche, Trainingsleitende und weitere Personen, die Vereinsmaterial verwalten oder ausleihen.
- **Weitere Stakeholder [Optional]:** Kassiererin für Inventarbewertung und Verrechnungen, Verantwortliche für Vereinskleider, Vereinsvorstand und Vereinsmitglieder. Der Turnverein Weiningen bildet den praktischen Anwendungskontext.

## 2. Lösungsidee

- **Kernfunktionalität:** ClubMatiq verbindet Inventarverwaltung, Stammdaten, Materialsuche, QR-Codes, Ausleihen, Inventuren, Inventarbewertung, Meldungen und Vereinskleiderverwaltung in einer SvelteKit-Webanwendung. Artikel werden Kategorien und Lagerorten zugeordnet; Kleidungsartikel können Grössenvarianten und eigene Bestände besitzen. Ausleihen und Rückgaben werden dokumentiert. Die Inventur umfasst Bestandsaufnahme, Abschluss, Korrekturen, Historie und PDF-Ausgabe. Für Vereinskleider bestehen Oberflächen und API-Routen für Verkäufe, Bestellungen, Lieferantenbestellungen, Übergaben, Preisverwaltung, Stornierungen, Verrechnung und Verkaufshistorie. Eine Anmeldung und serverseitige Berechtigungslogik sind im Repository vorhanden.
- **Annahmen [Optional]:** Eine gemeinsame Datenbasis verringert doppelte Erfassung und erleichtert die Suche nach Material. Verständliche Abläufe und eine rollenbezogene Darstellung verbessern die Nutzbarkeit. Grössen- und Preisvarianten sind für Vereinskleider erforderlich.
- **Abgrenzung [Optional]:** ClubMatiq ist ein Prototyp und kein nachgewiesen produktiv abgesichertes Vereins-ERP. Eine vollständige Finanzbuchhaltung und eine nachgewiesene ClubDesk-Integration gehören nicht zum belegten Umfang. Implementierte Funktionen bedeuten nicht automatisch, dass sämtliche fachlichen Randfälle oder Sicherheitsanforderungen erfolgreich getestet wurden.

**Hauptworkflow (Mindestumfang gemäss Übung 11):** Materialartikel erfassen und in der datenbankgestützten Inventarübersicht anzeigen, Material suchen, eine Ausleihe erfassen und durch Rückgabe abschliessen. Die Bestandsänderungen werden persistent gespeichert. Weitere Workflows und zusätzliche Qualitätsmassnahmen sind in Kapitel 4 abgegrenzt. Die Live-Abnahme des konkreten Abgabedeployments ist separat nachzuweisen.

## 3. Vorgehen & Artefakte

Das Projekt folgt dem phasenorientierten Prototyping-Prozess. Die nachfolgenden Angaben verbinden die bisherigen Projektunterlagen mit der laufend gepflegten technischen Dokumentation. Historische Nachweise sind mit ihrem jeweiligen Stand gekennzeichnet.

### 3.1 Understand & Define

- **Zielgruppenverständnis:** Ausgangspunkt war die Verwaltung von Vereinsmaterial im Alltag. Als konkrete Perspektiven wurden eine Kassiererin (Jennifer), eine Leiterin (Nathalie), eine Materialverantwortliche (Laura) und die Zuständigkeit für Rechnungen bzw. Kleiderverrechnung betrachtet. Diese Rollen machen unterschiedliche Informationsbedürfnisse sichtbar.
- **Wesentliche Erkenntnisse:**
  - Materialverantwortliche benötigen zuverlässige Bestände, Lagerorte und Informationen zu beschädigtem Material.
  - Leitende möchten Material schnell finden und seine Verfügbarkeit einschätzen.
  - Die Kassiererin benötigt nachvollziehbare Inventarwerte und Informationen für Verrechnungen.
  - Vereinskleider erfordern eine Verwaltung nach Artikel und Grösse sowie die Trennung von Bestellung, Ausgabe und Zahlung.
  - Wenige, verständliche Bedienungsschritte sind für ehrenamtliche Nutzung wichtig.

**Leitfrage:** Wie kann eine zentrale, einfach bedienbare Anwendung den Überblick über Vereinsinventar und Materialbewegungen verbessern und zugleich die Verwaltungsarbeit reduzieren?
**Artefakt:** [Problemraumanalyse und Ideenfindung](docs/konzeption/problemraumanalyse.pdf)

### 3.2 Sketch

- **Variantenüberblick:** In der Ideensammlung wurden unter anderem eine zentrale Startseite, Inventarlisten, Artikeldetails, eine Materialsuche, QR-Code-Zugriffe und einfache Ausleihprozesse betrachtet. Die Ideen wurden über Crazy 8s und anschliessende Skizzen konkretisiert.
- **Skizzen:** Das Artefakt [Crazy 8s](docs/images/crazy8s.png) dokumentiert den frühen Entwurf. Die Varianten unterscheiden sich insbesondere darin, ob der Einstieg über Funktionen, Materialsuche oder einzelne Artikel erfolgt. **Noch ergänzen:** weitere Handskizzen bzw. eine kurze Bildlegende, sofern in der Abgabe verlangt.

**Artefakt:** [Proto-Personas, Crazy 8s, Skizzen und User Journey](docs/konzeption/sketch-personas-entscheidung.pdf)

![Crazy-8s-Skizzen](docs/images/crazy8s.png)


### 3.3 Decide

- **Gewählte Variante & Begründung:** Gewählt wurde eine funktionsorientierte Webanwendung mit einer zentralen Startseite und separaten Bereichen. Das unterstützt unterschiedliche Aufgaben und ermöglicht eine schrittweise Erweiterung. Ein gemeinsamer Artikelbestand dient als Grundlage für Inventar, Ausleihen, Inventur und Vereinskleider.
- **End-to-End-Ablauf:** Beispiel: Eine Leiterin sucht Material, prüft die Artikeldetails und erfasst eine Ausleihe; bei der Rückgabe wird die Ausleihe aktualisiert. Ein weiterer Ablauf umfasst die Auswahl von Vereinskleidern, die Erfassung einer Bestellung bzw. eines Verkaufs und die spätere Übergabe und Verrechnung. Die frühe [User Journey Map](docs/images/user-journey.png) dokumentiert die Nutzerperspektive; der zweite Ablauf ist eine spätere funktionale Erweiterung.
- **Mockup:** Link siehe «Figma / Referenz-Mockup» in der [Projektübersicht](#projektübersicht--zugänge). Das interaktive PowerPoint-Mockup umfasst 21 Bildschirmansichten. Die [Dokumentation zu Aufgabe 10](docs/konzeption/ui-prototyping.pdf) erläutert Toolauswahl, Designentscheidungen und Workflows. Die Navigation erfolgt im Bildschirmpräsentationsmodus über interne Hyperlinks.

**Nachweis:** [Entscheidungsreflexion, Seite 6](docs/konzeption/sketch-personas-entscheidung.pdf#page=6)

**Methodische Vertiefung nach V1.0.0 (02.12.2026):** Die [Wettbewerbsanalyse](docs/konzeption/Nutzerzentrierung-Journeys.md) grenzt ClubMatiq anhand öffentlicher Anbieterangaben ab. Der [Mockup-V1-Vergleich](docs/konzeption/Mockup-V1-Vergleich.md) dokumentiert die funktionale Weiterentwicklung anhand vorhandener Projektnachweise; ein neuer visueller Vergleich steht aus. Die [Aktivitätsdiagramme](docs/konzeption/Mockup-V1-Vergleich.md) modellieren Inventur, Ausleihe und Beschaffung als fachliche Soll-Abläufe. Diese Ergänzungen sind retrospektiv und KI-gestützt erstellt, keine ursprünglichen Forschungs- oder Nutzertestnachweise.

![User Journey Map](docs/images/user-journey.png)

**Retrospektive Vertiefung (02.12.2026):** Die [Ist-/Soll-Journeys und Anwendungsszenarien](docs/konzeption/Nutzerzentrierung-Journeys.md) ergänzen die ursprüngliche Laura-Journey um die Perspektiven von Nathalie und Jennifer. Die drei Proto-Personas werden mit konkreten Anforderungen und neutralen Evaluationsaufgaben verbunden. Ist-Abläufe und gewünschte Emotionen sind Hypothesen bzw. Designziele, keine empirisch erhobenen Ergebnisse.

### 3.4 Prototype

#### 3.4.1. Entwurf (Design)

- **Informationsarchitektur:** Die Startseite dient als Einstieg in die Module. Die Anwendung ist nach Aufgabenbereichen strukturiert: Inventar, QR-Code, Ausleihen, Vereinskleider, Inventur, Inventarbewertung, Meldungen, Materialsuche und Stammdaten. Die Vereinskleiderverwaltung ist zusätzlich in Bestand, Verkauf, Bestellungen, Lieferantenbestellungen, Verrechnung und Historie gegliedert.
- **User Interface Design:** Die Benutzeroberfläche nutzt getrennte Listen-, Detail- und Formularseiten. Inventarartikel können über eigene Seiten angelegt, bearbeitet und angezeigt werden. Für Vereinskleider stehen eigene Arbeitsoberflächen für Bestandsverwaltung, Verkauf und Folgeprozesse zur Verfügung.

  ![Dashboard als Einstieg in die Aufgabenbereiche](docs/images/dashboard_navigation.png)

  *Dashboard als Einstieg in die Aufgabenbereiche.*

  ![Artikelübersicht für die Inventarverwaltung](docs/images/artikeluebersicht.png)

  *Artikelübersicht für die Inventarverwaltung.*

  ![Erfassung einer Materialausleihe](docs/images/ausleihe.png)

  *Erfassung einer Materialausleihe.*

  ![Rückgabe als Abschluss des Kernworkflows](docs/images/rueckgabe.png)

  *Rückgabe als Abschluss des Kernworkflows.*


![Übersicht der Materialrückgaben](docs/images/retouren_material.png)

*Übersicht der Materialrückgaben.*

- **Referenz-Mockup:** PowerPoint wurde anstelle von Figma aufgrund der einfacheren Handhabung gewählt. Die Workflows Artikelerfassung, QR-Code und Vereinskleiderbestellung werden mit statischen Beispieldaten simuliert; eine tatsächliche Datenverarbeitung ist nicht Bestandteil des Mockups. Die manuelle Prüfung der zentralen Workflows ist in [Aufgabe 10](docs/konzeption/ui-prototyping.pdf) dokumentiert.
- **Designentscheidungen:** Funktionskacheln vereinfachen den Einstieg; separate Detailseiten reduzieren die Komplexität umfangreicher Formulare. Stammdaten werden unabhängig von Bewegungsprozessen gepflegt. Die Vereinskleiderprozesse sind getrennt, damit Bestellungen, Übergaben und Verrechnungen nachvollziehbar bleiben.

#### 3.4.2. Umsetzung (Technik)

**Technologie-Stack:** Für die Umsetzung wurde SvelteKit 3 mit Svelte 5 und TypeScript gewählt. Dadurch lassen sich Benutzeroberfläche und serverseitige API innerhalb eines gemeinsamen Projekts entwickeln. MongoDB ermöglicht die flexible Speicherung von Artikeln, Grössenvarianten und vereinsbezogenen Geschäftsdaten. 

**Tooling:** Visual Studio Code, Node.js/npm und GitHub; KI-Einsatz siehe Kapitel 6.

**Deployment:** Netlify; Link siehe «Aktuelle App» in der [Projektübersicht](#projektübersicht--zugänge).

**Vorgehen bei der Implementierung:** Der Prototyp wurde schrittweise aufgebaut und anhand der fachlichen Anforderungen erweitert.

1. Aufbau der Projektstruktur, Datenbankanbindung und Stammdatenverwaltung.
2. Umsetzung der Inventarverwaltung sowie der Ausleih- und Rückgabeprozesse.
3. Erweiterung um Inventuren, Inventarbewertung und nachvollziehbare Bestandsbewegungen.
4. Ausbau der Vereinskleiderverwaltung um Verkäufe, Bestellungen, Beschaffung, Übergaben, Verrechnung und Retouren.
5. Weiterentwicklung der Benutzerverwaltung, Berechtigungen, Session-Verwaltung und externen Integrationen.
6. Laufende Qualitätssicherung, Fehlerkorrekturen und Erweiterung der automatisierten und manuellen Testfälle.

Die Entwicklung erfolgt iterativ anhand von GitHub-Issues. Fachliche Anforderungen werden konkretisiert, KI-gestützt in technische Lösungen übersetzt und anschliessend lokal integriert und geprüft. Erkenntnisse aus den Prüfungen fliessen in die nächste Entwicklungsiteration ein. Der Ablauf und die Abgrenzung der Eigenleistung sind in [Kapitel 6](#6-ki-deklaration) dokumentiert.

**Struktur & Komponenten:** Die Anwendung trennt Benutzeroberfläche, serverseitige Schnittstellen und gemeinsam verwendete Geschäftslogik.

| Bereich | Ablage |
|---|---|
| Benutzeroberfläche und Navigation | [src/routes](src/routes) |
| Serverseitige API | [src/routes/api](src/routes/api) |
| Gemeinsame Komponenten und Logik | [src/lib](src/lib) |
| Datenbankzugriff und serverseitige Geschäftslogik | [src/lib/server](src/lib/server) |
| Automatisierte Tests | [tests](tests) |
| Projektartefakte und Testdokumentation | [docs](docs) |

**Daten & Schnittstellen:** MongoDB speichert die fachlichen Daten; serverseitige SvelteKit-API-Routen vermitteln zwischen Oberfläche und Datenbank. Details: [Installation und Systemübersicht](docs/entwicklung/Installation.md).

**Besondere Entscheidungen:** Besondere Aufmerksamkeit erforderte die konsistente Bestandsführung über mehrere Module hinweg. Ausleihen, Verkäufe, Wareneingänge, Retouren und Inventuren greifen auf gemeinsame Bestände zu. Weitere Herausforderungen waren die korrekte Zuordnung von Grössenvarianten, Teilrechnungen und Stornierungen sowie die Trennung der Vereinsdaten und rollenbezogenen Zugriffsrechte. Zur Unterstützung dieser Anforderungen wurden unter anderem serverseitige Validierungen, Transaktionen, Versionskontrollen und Historien in den dafür vorgesehenen Prozessen eingesetzt.

**Ergebnis der Umsetzung:** Aus dem ursprünglichen Entwurf entstand ein funktionsübergreifender Webprototyp, der die Material- und Vereinskleiderverwaltung auf einer gemeinsamen Datenbasis verbindet. Die Anwendung wird weiterhin anhand der definierten Anforderungen und Testergebnisse verbessert.

**Weiterführende technische Dokumentation:**

- [Kapitel 4.2.3 – Datenmodell](#423-datenmodell-und-schema-referenz)
- [Kapitel 6 – KI-Deklaration](#6-ki-deklaration)
- [Lokale Installation und Tests](docs/entwicklung/Installation.md)
- [Technische Architektur und Integrationen](docs/entwicklung/Installation.md)
- [Aktuelle Webanwendung](https://clubmatiq.netlify.app)

### 3.5 Validate

**ZHAW-Evaluation – 16.12.2026 (qualitative Rückmeldungen; Planung vom 15.12.2026):** [Testtagsleitfaden, Aufgabenblätter, anonymisiertes Protokoll und Auswertung](docs/testing/Usability-Testplan.md#durchführung-am-16122026--zhaw-usability-evaluation-v2-teststand). Der bestehende [vollständige Testplan](docs/testing/Usability-Testplan.md) mit 129 geplanten UT-Testfällen in 23 Bereichen, U01–U15 und heuristischem Prüfplan bleibt erhalten. Die ausgewählten Kurztests sind Teil des bestehenden Katalogs. Die Durchführung aller drei ausgewählten Aufgaben durch zwei Testpersonen ist durch die zusammengefasste Testdokumentation bestätigt; die individuelle Zuordnung der Ergebnisse bleibt offen.

- **Getestete Version:** [ClubMatiq DEMO](https://clubmatiq-demo.netlify.app), V2-Teststand aus `develop/v2.0.0`, [`4c05d57`](https://github.com/JenSusann/ClubMatiq/commit/4c05d579754a20e8e55206bed9d3755b7c00818d) (vollständiger Commit: `4c05d579754a20e8e55206bed9d3755b7c00818d`), am 16.12.2026 um 12:28 Uhr publiziert (Netlify-Screenshot und dokumentierte Publish-Bestätigung; Builds gestoppt). Deployment-ID und tatsächlicher Datenstand sind nicht separat belegt. Historisch: technischer DEMO-Stand vom 15.12.2026 (`8613c28`, 15/15 gemäss manueller Abnahme) sowie technische Abnahmen vom 27.11. und 02.12.2026 bleiben separat dokumentiert; keine Übertragung der Abnahme auf den neuen Testcommit.
- **Ziele:** Verständlichkeit der Navigation und Informationssuche, selbstständige Durchführung von Materialausleihe und Vereinskleiderabgabe, Verständlichkeit von Preis/Erstbezug und Rückmeldungen, Erkennen von Umwegen und Verbesserungspotenzial. Projektinterner Zielwert: 80 % selbstständige Aufgabenerfüllung.
- **Vorgehen:** geplant ist ein moderierter, szenariobasierter Vor-Ort-Test mit Think-Aloud, schriftlichen neutralen Aufträgen, Zeitmessung, minimaler Hilfestellung und Kurzfeedback; je zehn Minuten pro Person, zwei gegenseitige Testrunden. Tatsächliche Durchführung, Ort, Zeit und Abweichungen nachtragen.
- **Stichprobe:** mindestens zwei Mitstudierende ohne vorherige Kenntnis des Prototyps, anonymisiert P01/P02; gleiches berechtigtes DEMO-Konto (geplant Demo Admin), getrennte fiktive Mitglieder mit vergleichbaren Erstbezugsansprüchen. Die Teilnahme von zwei Testpersonen ist schriftlich bestätigt; genaue Zuordnung der Aufgaben, Rollenprofil und Vorerfahrung offen. Keine repräsentative Stichprobe.
- **Detaillierte Szenarien:** Z14-01 Ort und Bestand von Springseilen bestimmen; Z14-02 drei Springseile für eine Woche ausleihen; Z14-03 erstes Vereins-T-Shirt in Grösse M beziehen, Preis ermitteln und Abgabe dokumentieren. [Neutrale schriftliche Aufträge und Moderationskriterien](docs/testing/Usability-Testplan.md#aufgabenblatt-für-testpersonen-separat-aushändigen). Historische und weiterführende Aufgaben zur Inventurerfassung, Rückgabe, Bestellungen, Rollen und Verrechnung bleiben im Katalog.
- **Kennzahlen & Beobachtungen:** selbstständig/mit Hilfe/nicht erreicht; technisch nicht testbar und nicht begonnen separat, Bearbeitungsdauer, Fehlklicks, Rückfragen, Hilfen, qualitative Beobachtungen. [Protokoll](docs/testing/Usability-Testplan.md#anonymisiertes-testprotokoll) vorbereitet; tatsächliche Zeitmesswerte und personenbezogene Erfolgsdaten offen; teilweise wurde Hilfe benötigt, insbesondere bei Z14-03: Verkaufsmenü finden und Bedeutung des Erstbezugs verstehen. Gemeldete Ergebnisse: Z14-01: 24 Springseile verfügbar, Bedarf 3, ausreichend (Lagerort nicht übermittelt); Z14-02: drei Springseile für eine Woche auf Lina Beispiel ausgeliehen, Speicherung bestätigt; Z14-03: T-Shirt M für Lina Beispiel, Preis CHF 0.00, Rabatt erkannt und Abgabe gespeichert. Technische Abnahmen sind keine Nutzertests.
- **Nachweise:** [Protokoll und Nachweisregister](docs/testing/Usability-Testplan.md#auswertung-nach-dem-testtag) vorbereitet. Tatsächliche anonymisierte Notizen und ggf. bereinigte Screenshots nach Durchführung verlinken.
- **Zusammenfassung der Resultate:** Gemäss Gesamtfeedback vom 16.12.2026 erfüllt ClubMatiq seinen Zweck, ist grundsätzlich übersichtlich und verständlich und bietet einen positiv wahrgenommenen Funktionsumfang. Bemängelt wurden kleine Schrift, komplexe Oberflächen, Navigation und die Auffindbarkeit des Verkaufs; ohne Vereinskenntnisse ist insbesondere der Erstbezug schwer verständlich. Neue funktionale Anforderungen wurden nicht genannt. Zwei externe Testpersonen ausserhalb des Entwicklungsteams nahmen teil (separat bestätigt am 21.12.2026); Aufgaben wurden teilweise mit Hilfe gelöst, insbesondere Z14-03 (Auffindbarkeit des Verkaufs und Erstbezugserklärung). Individuelle Erfolgs- und Zeitmesswerte bleiben offen; keine quantitative oder repräsentative Aussage möglich.
- **Abgeleitete Verbesserungen:** V2.1.0: [#287 Lesbarkeit](https://github.com/JenSusann/ClubMatiq/issues/287), [#285 Verkauf und Untermenüs](https://github.com/JenSusann/ClubMatiq/issues/285), [#286 vereinfachte Oberflächen](https://github.com/JenSusann/ClubMatiq/issues/286). V3.0.0: [#216 Onboarding, Begriffserklärungen und Kurzhilfe](https://github.com/JenSusann/ClubMatiq/issues/216). [Feedback Grid und Issue Map](docs/testing/Usability-Testplan.md#auswertung-nach-dem-testtag) enthalten die qualitative Auswertung; Schweregrade und Häufigkeiten bleiben ohne Einzelprotokolle offen. Umsetzung und erneute Abnahme ausstehend.

Durchführung [#24](https://github.com/JenSusann/ClubMatiq/issues/24), Auswertung [#25](https://github.com/JenSusann/ClubMatiq/issues/25) und Verbesserungen [#26](https://github.com/JenSusann/ClubMatiq/issues/26) bleiben offen, bis Nachweise vorliegen.

## 4. Erweiterungen [Optional]

### 4.1 Software-Erweiterungen

#### 4.1.1 Digitale Inventur mit Korrekturhistorie und PDF
- **Beschreibung & Nutzen:** Bestandsaufnahmen können über einen eigenen Inventurprozess erfasst, abgeschlossen und bei Bedarf korrigiert oder storniert werden. Eine Historie und PDF-Ausgabe unterstützen Nachvollziehbarkeit und Dokumentation.
- **Abgrenzung zum Mindestumfang:** Geht über eine einfache Artikelliste und manuelle Bestandsbearbeitung hinaus, sofern Inventur nicht bereits zum verbindlichen Mindestumfang gehört.
- **Umsetzung:** Eigene Inventurseiten und API-Routen für Abschluss, Korrektur, Korrekturhistorie, Zurücksetzen, Stornierung und PDF.
- **Nachweise:** [Inventur-Oberfläche](https://github.com/JenSusann/ClubMatiq/tree/main/src/routes/inventur) · [Inventur-API](https://github.com/JenSusann/ClubMatiq/tree/main/src/routes/api/inventuren).

  ![Inventurerfassung für die Bestandsaufnahme](docs/images/inventur_erfassung.png)

  *Inventurerfassung für die Bestandsaufnahme.*

- **Bezug zur Evaluation:** Nein; kein belegter Zusammenhang mit einer durchgeführten Nutzerevaluation vorhanden.

#### 4.1.2 Vereinskleiderverkauf und Bestellabwicklung
- **Beschreibung & Nutzen:** Vereinskleider werden nicht nur als Lagerartikel geführt, sondern über separate Verkaufs-, Bestell- und Übergabeprozesse bearbeitet. Das erleichtert die Nachverfolgung von Bestellungen und Bestandsbewegungen.
- **Abgrenzung zum Mindestumfang:** Erweitert die reine Inventar- und Grössenverwaltung um geschäftsprozessbezogene Vorgänge.
- **Umsetzung:** Eigene Ansichten für Verkauf, Bestellungen, Bestand und Historie sowie API-Endpunkte für Bestellungen und Übergaben.
- **Nachweise:** [Verkauf](https://github.com/JenSusann/ClubMatiq/blob/main/src/routes/vereinskleider/verkauf/%2Bpage.svelte) · [Bestell-API](https://github.com/JenSusann/ClubMatiq/blob/main/src/routes/api/vereinskleider/bestellungen/%2Bserver.ts) · [Übergabe-API](https://github.com/JenSusann/ClubMatiq/blob/main/src/routes/api/vereinskleider/bestellungen/uebergabe/%2Bserver.ts) · [Issue #34](https://github.com/JenSusann/ClubMatiq/issues/34).

  ![Verkaufsoberfläche für Vereinskleider](docs/images/kleiderverkauf.png)

  *Verkaufsoberfläche für Vereinskleider.*

**Ergänzung V1.0.0:** Der Excel-Export für Mitgliederbestellungen und Verkaufshistorie (#169) unterstützt die gefilterte Weiterverarbeitung. [Export-API](src/routes/api/vereinskleider/bestellungen/excel) · [Integrationstest](tests/integration/vereinskleider-excel.integration.test.ts) · [Abnahmeprotokoll](docs/testing/System-Abnahmetestprotokoll.md): ST-169-01–14 bestanden, einschliesslich neun Nachprüfungen zu ST-169-14.

**Ergänzung V2.0.0 (#215):** Mehrzeilige Bestellbemerkungen bleiben in der Bestellübersicht, Übergabehistorie und im gefilterten Excel-Export nachvollziehbar; Stornierungsgrund und ursprüngliche Bemerkung bleiben getrennt. ST-215-01–09 am 10.12.2026 in DEV gemäss schriftlicher Sammelbestätigung bestanden; DEMO-Regressionsprüfung offen.

- **Bezug zur Evaluation:** Nein; die Funktion wurde im Rahmen der fachlichen Erweiterung entwickelt, ohne hier nachgewiesenen Evaluationstest.

#### 4.1.3 Lieferantenbestellungen und PDF-Export
- **Beschreibung & Nutzen:** Mehrere Bestellungen können für eine gemeinsame Beschaffung aufbereitet werden. Eine PDF-Ausgabe unterstützt die Weitergabe der Bestellinformationen.
- **Abgrenzung zum Mindestumfang:** Ergänzt die Einzelbestellung um einen zusammengefassten Beschaffungsprozess.
- **Umsetzung:** Eigene Sammelbestellungsseiten und API-Endpunkte für einzelne und gemeinsame PDF-Ausgaben.
- **Nachweise:** [Sammelbestellungsseite](https://github.com/JenSusann/ClubMatiq/blob/main/src/routes/vereinskleider/sammelbestellungen/%2Bpage.svelte) · [PDF-Endpunkt](https://github.com/JenSusann/ClubMatiq/blob/main/src/routes/api/vereinskleider/sammelbestellungen/pdf/%2Bserver.ts) · [Commit `a011ff1`](https://github.com/JenSusann/ClubMatiq/commit/a011ff127515143f9feab1a581ad0bd9bdee8c57).

  ![Übersicht der Lieferantenbestellungen](docs/images/lieferantenbestellungen.png)

  *Übersicht der Lieferantenbestellungen.*

**Ergänzung V1.0.0:** Lieferantenbestellungen können zusätzlich als Excel exportiert werden (#168, ST-168-01–11 bestanden). Die Bestellbedarfsübersicht (#170) vergleicht offene Mengen je Artikel und Grösse mit Lagerdeckung und ausstehenden Lieferungen; ausgewählte Fehlmengen können als Bestellentwurf übernommen werden. ST-170-01–20 bestanden; separater automatisierter MongoDB-Parallelitätstest nicht nachgewiesen. [Excel-API](src/routes/api/vereinskleider/sammelbestellungen/excel) · [Bestellbedarf](src/routes/vereinskleider/bestellbedarf) · [Berechnungslogik](src/lib/server/bestellbedarf.ts) · [Abnahmeprotokoll](docs/testing/System-Abnahmetestprotokoll.md).

**Ergänzung V1.0.1 (15.12.2026, in V2 integriert):** Lieferantenbestellungsentwürfe können bei explizitem Standardlieferanten erstellt, bearbeitet und gelöscht werden; Mengen, Positionen und Bemerkungen sind anpassbar. 12/12 manuelle Prüfungen in DEV/PROD gemäss dokumentierter Bestätigung, [Changelog](docs/releases/CHANGELOG.md#101--lieferantenbestellungen-15122026). V2-Sicherheitsaudit ergänzt die atomaren Mengen- und Referenzprüfungen beim Wareneingang.

- **Bezug zur Evaluation:** Nein; kein entsprechender Testnachweis vorhanden.

#### 4.1.4 Verrechnung, Stornierung und Verkaufshistorie
- **Beschreibung & Nutzen:** Verkäufe können für die Verrechnung aufbereitet werden. Separate Prozesse für Stornierungen und eine durchsuchbare Historie verbessern die Nachvollziehbarkeit.
- **Abgrenzung zum Mindestumfang:** Geht über die reine Erfassung von Inventar- oder Kleiderbeständen hinaus und unterstützt administrative Folgeprozesse.
- **Umsetzung:** Verrechnungs-, Stornierungs- und Historienrouten einschliesslich PDF-Endpunkt für Verrechnungen.
- **Nachweise:** [Verrechnung](https://github.com/JenSusann/ClubMatiq/blob/main/src/routes/vereinskleider/verrechnung/%2Bpage.svelte) · [Stornierungs-API](https://github.com/JenSusann/ClubMatiq/blob/main/src/routes/api/vereinskleider/stornierungen/%2Bserver.ts) · [Historie](https://github.com/JenSusann/ClubMatiq/blob/main/src/routes/vereinskleider/historie/%2Bpage.svelte) · [Commit `2044bf7`](https://github.com/JenSusann/ClubMatiq/commit/2044bf7d9fc4508be1bc32ce678c2ab7c1b00499) · [Commit `9f2e7bc`](https://github.com/JenSusann/ClubMatiq/commit/9f2e7bc816b91b1f3878c4c269f2403f143fc4f9).

  ![Verrechnungsoberfläche für finanzielle Folgeprozesse](docs/images/verrechnung.png)

  *Verrechnungsoberfläche für finanzielle Folgeprozesse.*


![Historie der Vereinskleiderverkäufe](docs/images/verkaufshistorie.png)

*Historie der Vereinskleiderverkäufe.*

**Ergänzung V1.0.0:** Nachträgliche Rabatt- und Zahlungskorrekturen (#165/#166) ermöglichen nachvollziehbare Berichtigungen bereits verrechneter Verkäufe. [Rabattkorrektur](src/routes/api/vereinskleider/verrechnung/%5Bid%5D/rabattkorrektur) · [Zahlungskorrektur](src/routes/api/vereinskleider/verrechnung/%5Bid%5D/zahlungskorrektur) · [Rabattkorrekturtests](tests/unit/vereinskleider/rabattkorrektur.test.ts) · [Abnahmeprotokoll](docs/testing/System-Abnahmetestprotokoll.md): neun gemeinsame manuelle Prüffälle bestanden, einschliesslich PDF, Saldo, Historie, Doppelkorrektur und unverändertem Lagerbestand.

- **Bezug zur Evaluation:** Nein; kein entsprechender Testnachweis vorhanden.

#### 4.1.5 Anmeldung, Benutzerverwaltung und Berechtigungen

- **Beschreibung & Nutzen:** ClubMatiq verfügt über eine vereinsbezogene Benutzerverwaltung mit Authentifizierung, rollenbasierten Berechtigungen und E-Mail-Einladungen. Neue Benutzer können durch berechtigte Personen eingeladen werden und ihr Konto selbstständig aktivieren. Dadurch wird die Benutzerverwaltung vereinfacht und der Zugriff auf Vereinsdaten kontrolliert.

- **Abgrenzung zum Mindestumfang:** Als Vertiefung werden vereinsbezogene Benutzeradministration, differenzierte Rollen und Einladungsverwaltung ausgewiesen, nicht die blosse Anmeldung oder grundlegende Zugriffssicherung. Die konfigurierbaren Versandprovider sind separat in 4.1.12 beschrieben.

- **Umsetzung:** Die Authentifizierung erfolgt über SvelteKit-API-Endpunkte und Sessions. Passwörter werden mit Argon2 gehasht. Einladungen werden über Resend, SMTP oder Microsoft 365 versendet und über zeitlich begrenzte Tokens verarbeitet. Die Benutzerrollen und Einzelberechtigungen werden zentral verwaltet und bei geschützten API-Aufrufen geprüft.

- **Nachweise:** [Benutzerverwaltung](https://github.com/JenSusann/ClubMatiq/tree/main/src/routes/benutzer) · [Berechtigungslogik](https://github.com/JenSusann/ClubMatiq/blob/main/src/lib/server/berechtigungen.ts) · [Integrierte Systemhilfe](src/routes/docs) · [Pull Request #59](https://github.com/JenSusann/ClubMatiq/pull/59)


  ![Benutzerverwaltung für administrative Aufgaben](docs/images/benutzerverwaltung.png)

  *Benutzerverwaltung für administrative Aufgaben.*

**Ergänzung V2.0.0 (#79, #99, #295):** Neben der Kassierrolle mit Finanzrechten sind vereinsbezogene eigene Rollenprofile mit Einzelberechtigungen, Vorlagen, Duplikation und Rollenvorschau verfügbar. Standardrollen bleiben geschützt; Rollenänderungen werden protokolliert, Sessions bei relevanten Änderungen widerrufen. Die Rollenverwaltung hat eigene Rechte für Lesen, Erstellen, Bearbeiten und Löschen. Die Vergabe sensibler Administrationsrechte und die Zuweisung eigener Rollen bleiben durch die Sicherheits- und Freigaberegeln begrenzt. DEV: ST-79 10/10 und ST-99 28/28 gemäss dokumentierter Abnahme; ST-295-01–06 am 21.12.2026 gesammelt bestätigt. Technische Profilzuweisung nach DEV-Test zurückgestellt; keine produktive Freigabe. [Rollenverwaltung](src/routes/administration/rollen) · [Rollen-API](src/routes/api/rollen) · [Berechtigungskonzept](docs/entwicklung/Benutzer-Berechtigungskonzept.md).

  ![Eigene Rollenprofile und einzelne Rollenverwaltungsrechte](static/hilfe/administration/rollenverwaltung-05.webp)

  *V2: Granulare Rechte für die Rollenverwaltung.*

- **Bezug zur Evaluation:** Nein. Technische Prüfungen ersetzen keine Nutzerevaluation.

#### 4.1.6 QR-Code, Materialsuche und Inventarbewertung
- **Beschreibung & Nutzen:** Zusätzliche Funktionen unterstützen den schnellen Zugriff auf Materialinformationen, das Auffinden von Artikeln und die finanzielle Übersicht des Inventars.
- **Abgrenzung zum Mindestumfang:** Die Materialsuche gehört zum in Kapitel 2 definierten Hauptworkflow und wird nicht zusätzlich beansprucht. QR-gestützter Zugriff und finanzielle Inventarbewertung sind die hier ausgewiesenen Vertiefungen.
- **Umsetzung:** Eigene Seiten für QR-Code und Inventarbewertung; die Materialsuche ist in die Inventarübersicht integriert; die Abhängigkeit `qrcode` ist im Projekt enthalten.
- **Nachweise:** [QR-Code](https://github.com/JenSusann/ClubMatiq/blob/main/src/routes/qr-code/%2Bpage.svelte) · [Materialsuche](src/routes/inventar) · [Inventarbewertung](https://github.com/JenSusann/ClubMatiq/blob/main/src/routes/inventarbewertung/%2Bpage.svelte) · Die Materialsuche ist direkt in die Inventarübersicht integriert; siehe [Screenshot der Artikelübersicht](docs/images/artikeluebersicht.png) in Kapitel 3.4.1.

  ![QR-gestützter Artikelzugriff](docs/images/qr-code.png)

  *QR-gestützter Artikelzugriff.*

  ![Übersicht der Inventarwerte](docs/images/inventarbewertung.png)

  *Übersicht der Inventarwerte.*

**V2-Ergänzung:** Referenzierte Artikel werden vor unzulässigem Löschen geschützt und können archiviert werden. Der Statusfilter erlaubt die gezielte Anzeige archivierter Artikel samt verbleibendem Bestand und Historie. [Inventar](src/routes/inventar) · [Sicherheitsaudit](docs/entwicklung/Sicherheitsaudit.md). [Screenshot Artikelarchiv](static/hilfe/inventar/artikel-archiv-01.webp).

- **Bezug zur Evaluation:** Nein.


#### 4.1.7 Lagerbewegungsjournal und Excel-Export

- **Beschreibung & Nutzen:** Bestandsänderungen werden artikelbezogen und übergreifend nachvollziehbar; Excel unterstützt externe Auswertungen.
- **Abgrenzung zum Mindestumfang:** Zusätzliche Bewegungshistorie statt ausschliesslich aktueller Bestandswerte.
- **Umsetzung:** Journal für Bestandsbewegungen mit Suche vor der Vorschaugrenze und Export.
- **Nachweise:** [Journal](src/routes/inventar/lagerbewegungen) · [Serverlogik](src/lib/server/lagerbewegungen.ts) · [Export](src/routes/api/export/lagerbewegungen) · [Issue #51](https://github.com/JenSusann/ClubMatiq/issues/51).

  ![Nachvollziehbarkeit der Lagerbewegungen](docs/images/lagerbewegungsjournal.png)

  *Nachvollziehbarkeit der Lagerbewegungen.*

- **Bezug zur Evaluation:** Nein.

#### 4.1.8 Schadensmeldungen mit Bildanhängen

- **Beschreibung & Nutzen:** Schäden können dokumentiert und bearbeitet werden; Bilder unterstützen die Beschreibung.
- **Abgrenzung zum Mindestumfang:** Zusätzlicher Meldeprozess ausserhalb der Ausleihe und Bestandsverwaltung.
- **Umsetzung:** Meldungsoberfläche und Upload-Schnittstelle; in der Demo sind externe Foto-Uploads gesperrt.
- **Nachweise:** [Meldungen](src/routes/meldungen) · [Upload](src/routes/api/upload) · [Demo-Betrieb](docs/betrieb/Demo-Betrieb.md).

  ![Erfassung einer Schadensmeldung](docs/images/schadensmeldung.png)

  *Erfassung einer Schadensmeldung.*

- **Bezug zur Evaluation:** Nein.

#### 4.1.9 Mitgliederverwaltung, Import und Riegenzuordnung

- **Beschreibung & Nutzen:** Mitglieder können per ClubDesk-CSV importiert oder unabhängig davon manuell erfasst und gepflegt werden. Mehrfachmitgliedschaften und Riegenzuordnungen unterstützen die Anspruchsprüfung.
- **Abgrenzung zum Mindestumfang:** Vereinsbezogene Mitglieder- und Gruppenverwaltung zusätzlich zur Materialverwaltung.
- **Umsetzung:** ClubDesk-CSV importieren, Gruppen und Funktionen Riegen zuordnen und Mitglieder im Verkauf suchen. Keine direkte ClubDesk-API-Synchronisation. Gruppenimport #125 mit 10/10 Prüfungen abgenommen. V2 (#72, #126): manuelle Anlage mit Vor- und Nachnamen ohne ClubDesk-ID, Dublettenwarnung, Adress- und Riegenpflege, Deaktivierung/Reaktivierung, Herkunftsfilter und verbesserte Gruppenzuordnung. Manuelle Mitglieder bleiben beim erneuten CSV-Import erhalten. DEV: ST-72-01–21 und ST-126-01–09 gemäss dokumentierter Bestätigung vom 06.12.2026 bestanden; finale DEMO-Abnahme offen.
- **Nachweise:** [Mitglieder](src/routes/stammdaten/mitglieder) · [Mitglieder-API](src/routes/api/mitglieder) · [Riegen](src/routes/stammdaten/riegen) · [Zuordnungslogik](src/lib/server/riegenzuordnung.ts) · [ST-72/ST-126](docs/testing/System-Abnahmetestprotokoll.md#abnahmetestprotokoll--issue-72) · [Pilotbetrieb](docs/testing/Pilotbetrieb.md).

  ![CSV-basierter Mitgliederimport](docs/images/mitgliederimport.png)

  *CSV-basierter Mitgliederimport.*

  ![Zuordnung der Mitglieder zu Riegen](docs/images/riegenzuordnung.png)

  *Zuordnung der Mitglieder zu Riegen.*

  ![Manuelles Mitglied mit Riegenzuordnung erfassen](static/hilfe/stammdaten/mitglieder-verwalten-01.webp)

  *V2: Manuelle Mitgliederanlage ohne ClubDesk-ID.*

  ![Mitgliederliste mit Herkunft und Erstbezugsstatus](static/hilfe/stammdaten/mitglieder-verwalten-02.webp)

  *V2: Herkunfts- und Riegenfilter sowie Erstbezugsansprüche.*

- **Bezug zur Evaluation:** Nein.

#### 4.1.10 Erstbezugsansprüche und dynamische Rabatte

- **Beschreibung & Nutzen:** Vereinsregeln für kostenlose Erstbezüge und Riegenrabatte werden im Verkauf berücksichtigt.
- **Abgrenzung zum Mindestumfang:** Fachliche Preis- und Anspruchslogik über einfache Artikelpreise hinaus.
- **Umsetzung:** Anspruch serverseitig prüfen, Riegen berücksichtigen und kombinierbare Rabatte positionsbezogen zuordnen. Einschränkungen bei Stornierungen bleiben gemäss Pilotprotokoll bestehen.
- **Nachweise:** [Verkaufs-API](src/routes/api/vereinskleider) · [Issue #34](https://github.com/JenSusann/ClubMatiq/issues/34) · [Issue #71](https://github.com/JenSusann/ClubMatiq/issues/71) · [Pilotbetrieb](docs/testing/Pilotbetrieb.md).

  ![Verwaltung der Erstbezugsansprüche](docs/images/erstbezugsansprueche.png)

  *Verwaltung der Erstbezugsansprüche.*

  ![Konfiguration dynamischer Rabatte](docs/images/rabatte.png)

  *Konfiguration dynamischer Rabatte.*

**Ergänzung V2.0.0 (#72):** Historisch gewährte Erstbezüge können ohne Verkauf, Rechnung oder Lagerabgang als beansprucht erfasst und bei zulässigem Status freigegeben werden; Statusfilter und Historie machen den Anspruch nachvollziehbar. Die serverseitige Prüfung verhindert eine doppelte Nutzung und sperrt die Freigabe eines mit aktivem Verkauf verbundenen Anspruchs. Nachweis ST-72-08–19 im [Abnahmeprotokoll](docs/testing/System-Abnahmetestprotokoll.md#abnahmetestprotokoll--issue-72).

- **Bezug zur Evaluation:** Nein.

#### 4.1.11 Retouren und Gutschriften

- **Beschreibung & Nutzen:** Rückgaben verkaufter Kleidungsartikel und finanzielle Korrekturen bleiben nachvollziehbar.
- **Abgrenzung zum Mindestumfang:** Zusätzlicher Rückabwicklungsprozess neben dem Verkauf; keine vollständige Buchhaltung.
- **Umsetzung:** Retourenerfassung, Rückerstattungsstatus und Gutschriftenexport; manuelle Buchungsbestätigung für ClubDesk ohne externe Buchung.
- **Nachweise:** [Retouren](src/routes/vereinskleider/retouren) · [Retouren-API](src/routes/api/vereinskleider/retouren) · [Gutschriften](src/routes/api/vereinskleider/gutschriften) · [Buchungsabgleich](src/routes/api/vereinskleider/clubdesk-abgleich). Die Retourenübersicht sowie die dokumentierten Abnahmen zu #34 und #69 belegen die Rückabwicklung. Ein aktueller Gutschriftenbeleg liegt weder in der Demo noch im produktiven Bestand vor; deshalb wird kein Gutschriften-Screenshot behauptet. [Systemabnahme](docs/testing/System-Abnahmetestprotokoll.md).

![Retourenübersicht für Vereinskleider](docs/images/retouren_kleider.png)

*Retourenübersicht für Vereinskleider.*

- **Bezug zur Evaluation:** Nein.

#### 4.1.12 Vereinsbezogene E-Mail-Konfiguration

- **Beschreibung & Nutzen:** Vereine können ihren eigenen Versandweg für Einladungen nutzen.
- **Abgrenzung zum Mindestumfang:** Zusätzliche konfigurierbare Integration statt fest vorgegebenem Versanddienst.
- **Umsetzung:** Resend, SMTP mit TLS und Microsoft Graph mit Zertifikat; verschlüsselte Konfiguration und administrativer Testversand. Microsoft-365-Testversand bestätigt; kein vollständiger Zustellnachweis aller Anbieter.
- **Nachweise:** [Mail-Einstellungen](src/routes/mail-einstellungen) · [Versandlogik](src/lib/server/email.ts) · [Graph](src/lib/server/microsoft365.ts) · [Integrierte Systemhilfe](src/routes/docs) · [Issue #63](https://github.com/JenSusann/ClubMatiq/issues/63).

  ![Vereinsbezogene Versandkonfiguration](docs/images/e-mail_einstellungen.png)

  *Vereinsbezogene Versandkonfiguration.*

- **Bezug zur Evaluation:** Nein.

#### 4.1.13 Integrierte Hilfedokumentation

- **Beschreibung & Nutzen:** Anleitungen sind innerhalb der Anwendung erreichbar und unterstützen die selbstständige Bedienung.
- **Abgrenzung zum Mindestumfang:** Zusätzliche Hilfe für Nutzende neben der technischen Projektdokumentation.
- **Umsetzung:** Eigener Dokumentationsbereich mit Anleitungen, unter anderem zur E-Mail-Konfiguration.
- **V2.0.0-Erweiterung (Entwicklung, 15.12.2026):** 36 Hilfeartikel, davon 32 mit insgesamt 85 lokalen WebP-Abbildungen aus fiktiven DEV-/DEMO-Umgebungen. Alternativtexte, Aufruf in Originalgrösse und eine Konsistenzprüfung für vorhandene/referenzierte Bilder unterstützen die Nutzung. Die acht manuellen Hilfe-/Bildabnahmetests wurden am 15.12.2026 bestätigt (HC-01–08). Eine nachträglich ergänzte, suchabhängige Bereichsnavigation ermöglicht den direkten Sprung zu den Hilfekategorien; die manuelle Nachprüfung HC-09–11 wurde am 15.12.2026 ebenfalls als bestanden bestätigt. Damit sind alle 11 manuellen Fälle bestanden; [CI für die Navigation](https://github.com/JenSusann/ClubMatiq/actions/runs/49660261438) erfolgreich. Keine Änderung der tatsächlich evaluierten Demo-Version.
- **Ergänzung (21.12.2026):** 95 lokale Abbildungen in 34 von 36 Artikeln (aktualisierte Rollenverwaltung, eigene Rollenvorschau, DEMO-Administration, Passwort-Reset, Preiskorrekturhistorie, Riegenformular, Lieferantenbestellungsentwurf, Wareneingang und Artikelarchiv); neue Rollen- und Bestellformularanleitungen ergänzt. Bildumfang für V2 abgeschlossen; weitere Detailaufnahmen optional. Nachprüfung HC-12 bleibt Teil der Release-Regression.
- **Nachweise:** [Dokumentationsbereich](src/routes/docs) · [Screenshot-Katalog mit Zuordnung und Abnahmenachweis](docs/testing/Hilfe-Screenshot-Katalog.md) · [Konsistenztest](tests/integration/infrastruktur/hilfe-daten.integration.test.ts).

  ![Integrierte Hilfedokumentation](docs/images/hilfsdokumentation.png)

  *Integrierte Hilfedokumentation.*

- **Bezug zur Evaluation:** Nein.

#### 4.1.14 Artikelbezogene Massenpreiskorrektur

- **Beschreibung & Nutzen:** Wird ein Verkaufspreis nachträglich korrigiert, können betroffene Vorgänge gemeinsam ausgewertet und berichtigt werden. Offene Beträge und bereits verrechnete Verkäufe werden getrennt behandelt.
- **Abgrenzung zum Mindestumfang:** Ergänzt einzelne Rabatt- und Zahlungskorrekturen um artikel- und grössenbezogene Korrekturaufträge mit Vorschau und Historie.
- **Umsetzung:** Filtern nach Artikel, Grösse, Zeitraum und Preis; betroffene Verkäufe einzeln ausschliessen, Differenz prüfen und mit Begründung buchen. Offene Verkäufe werden angepasst, verrechnete Verkäufe erhalten Gutschriften; Originalrechnungen und Lagerbestand bleiben unverändert. Auftrags-ID ermöglicht Wiederaufnahme und Historie; vorbereitete Aufträge können gelöscht werden. Künftige Preise nur nach separater Bestätigung, keine automatische Auszahlung.
- **Nachweise:** [Preiskorrekturen](src/routes/vereinskleider/preiskorrekturen) · [API](src/routes/api/vereinskleider/preiskorrekturen) · [Issue #206](https://github.com/JenSusann/ClubMatiq/issues/206) · [ST-206](docs/testing/System-Abnahmetestprotokoll.md#st-206--artikelbezogene-massenpreiskorrektur). DEV 20/20 gemäss Sammelbestätigung vom 09.12.2026; einzelne Varianten nicht separat belegt, finale DEMO-Abnahme offen.

  ![Vorschau der berechneten Preiskorrektur](static/hilfe/vereinskleider/preiskorrekturen-02.webp)

  *Preiskorrekturvorschau vor der Buchung.*

  ![Preiskorrekturhistorie und Auftragsreferenzen](static/hilfe/vereinskleider/preiskorrekturen-05.webp)

  *Gebuchte Korrekturaufträge und Historie.*

- **Bezug zur Evaluation:** Nein.

#### 4.1.15 Konfigurierbare Kleiderbestellformulare

- **Beschreibung & Nutzen:** Vereine können eigene Bestellformulare statt separat gepflegter Dokumentvorlagen erstellen und als PDF ausgeben.
- **Abgrenzung zum Mindestumfang:** Ergänzt die digitale Bestellabwicklung um einen konfigurierbaren Formular- und Druckprozess.
- **Umsetzung:** Vorlagen mit allgemeinen und riegenbezogenen Abschnitten, Artikel/Grössen, Preisarten, Hinweisen und optionalen Zahlungsinformationen; PDF-Vorschau und Download, gespeicherte unveränderliche Formularstände. Allgemeine oder riegenbezogene Ausgabe, keine automatisch gebuchte Bestellung oder individueller Erstbezugsanspruch im Riegenformular.
- **Nachweise:** [Formulare](src/routes/vereinskleider/bestellformulare) · [Formular-API](src/routes/api/vereinskleider/bestellformulare) · [Issue #208](https://github.com/JenSusann/ClubMatiq/issues/208) · [ST-208](docs/testing/System-Abnahmetestprotokoll.md#st-208--kleiderbestellformulare). DEV 13/13 am 09.12.2026 gemäss dokumentierter Sammelbestätigung; DEMO-Regressionsprüfung offen.

  ![Formulareditor mit Riegen und Artikelgrössen](static/hilfe/vereinskleider/bestellformulare-06.webp)

  *Konfiguration der Formularabschnitte und Grössenkategorien.*

  ![Beispiel-PDF eines Kleiderbestellformulars](static/hilfe/vereinskleider/bestellformulare-05.webp)

  *PDF-Ausgabe mit Artikelgrössen und Preisen.*

- **Bezug zur Evaluation:** Nein.

#### 4.1.16 Vereinseinstellungen und Vereinslogo

- **Beschreibung & Nutzen:** Vereinsadministratoren können Vereinsname, Kürzel, Adresse und Kontaktdaten zentral pflegen und ein Logo hinterlegen. Dadurch kann die Anwendung für unterschiedliche Vereine verwendet und deren Darstellung angepasst werden.
- **Abgrenzung zum Mindestumfang:** Erweiterung der Mandantenverwaltung um ein selbstständig pflegbares Vereinsprofil und Branding.
- **Umsetzung:** Serverseitig geschützte Vereinseinstellungen mit unveränderlicher Vereins-ID, Eingabevalidierung, Logo-Upload, -Ersetzung und -Entfernung. Das Branding wird in der Kopfzeile und den vorgesehenen PDF-Ausgaben berücksichtigt.
- **Nachweise:** [Vereinseinstellungen](src/routes/vereinseinstellungen) · [Vereins-API](src/routes/api/vereine) · [Issue #76](https://github.com/JenSusann/ClubMatiq/issues/76) · [Systemabnahme](docs/testing/System-Abnahmetestprotokoll.md), ST-76-01–22 historische Feature-Abnahme 22/22.

  ![Vereinseinstellungen für Vereins- und Kontaktdaten](static/hilfe/administration/vereinseinstellungen-01.webp)

  *Zentrale Vereinsdaten.*

- **Bezug zur Evaluation:** Nein.

#### 4.1.17 Rollenbasiertes Dashboard

- **Beschreibung & Nutzen:** Je nach Benutzerrolle zeigt das Dashboard die relevanten Kennzahlen, offenen Aufgaben und Schnellzugriffe statt einer für alle Rollen identischen Übersicht.
- **Abgrenzung zum Mindestumfang:** Individuelle Einstiegspunkte und fachbezogene Kennzahlen über reine Navigation hinaus.
- **Umsetzung:** Serverseitig gefilterte Kennzahlen für Administratoren, Materialverantwortliche, Leitende, Mitglieder und Kassier; bestehende Berechtigungen bleiben massgeblich. Die Admin-Rollenvorschau dient der UI-Prüfung und ist keine Autorisierungsquelle.
- **Nachweise:** [Dashboard](src/routes/dashboard) · [Server-Abfragen](src/routes/dashboard/+page.server.ts) · [Issue #212](https://github.com/JenSusann/ClubMatiq/issues/212) · [ST-212](docs/testing/System-Abnahmetestprotokoll.md#st-212--rollenbasiertes-dashboard). DEV 7/7 gemäss dokumentierter Ergebnisbestätigung; gezielte Nachprüfung ST-212-05 nach Vorschaukorrektur und DEMO-Regression offen.

  ![Dashboard mit Finanzkennzahlen für Kassierinnen und Kassiere](static/hilfe/grundlagen/dashboard-rollen-07.webp)

  *Rollenbezogene Dashboard-Ansicht.*

- **Bezug zur Evaluation:** Kein separater Evaluationstest; die Navigation bleibt ein Thema der Rückmeldungen vom 16.12.2026.

#### 4.1.18 Selbstständige Passwortzurücksetzung

- **Beschreibung & Nutzen:** Personen mit bestehendem Konto können einen Passwort-Reset anfordern, ohne eine administrative Passwortänderung zu benötigen.
- **Abgrenzung zum Mindestumfang:** Selbstständige Kontowiederherstellung zusätzlich zu Anmeldung und Benutzeradministration.
- **Umsetzung:** E-Mail-Anforderung mit zeitlich begrenztem einmaligem Token, serverseitigen Limits und Versandwarteschlange; neutraler Rückmeldungstext schützt vor Auskunft über bestehende Konten. Passwortänderung und Sessionwiderruf nach gültigem Reset. Versand nutzt die vereinsbezogene Konfiguration.
- **Nachweise:** [Passwort vergessen](src/routes/passwort-vergessen) · [Reset-Logik](src/lib/server/passwort-reset.ts) · [Netlify-Worker](netlify/functions/passwort-reset-worker.mts) · [Issue #88](https://github.com/JenSusann/ClubMatiq/issues/88) · [ST-88](docs/testing/System-Abnahmetestprotokoll.md#v2--passwort-reset-st-88). DEV 19/20 bestätigt am 07.12.2026; ST-88-18 (produktiver Worker) am 23.12.2026 in PROD bestanden.

  ![Anforderung einer Passwortzurücksetzung in der Demo](static/hilfe/grundlagen/passwort-zuruecksetzen-01.jpg)

  *Passwort-vergessen-Formular.*

  Der produktive Ablauf inklusive Reset-Mail, Formular und Sicherheitsbenachrichtigung ist in [Kapitel 4.2.12](#4212-pilotplanung-und-gestufte-betriebsabnahme) mit anonymisierten Aufnahmen nachgewiesen.

- **Bezug zur Evaluation:** Nein.

### 4.2 Weitere Erweiterungen

Die folgenden Erweiterungen dokumentieren zusätzliche Methoden, Artefakte und organisatorische Verbesserungen. Offene Screenshot-Nachweise sind ausdrücklich gekennzeichnet.

#### 4.2.1 GitHub-basiertes Issue- und Änderungsmanagement

- **Beschreibung & Nutzen:** Anforderungen, Akzeptanzkriterien, Änderungen und Abnahmen werden nachvollziehbar verbunden.

- **Abgrenzung zum Mindestumfang:** Über die vorgeschriebene GitHub-Codeablage hinaus werden Issues, Pull Requests und sprechende Commits als Steuerungsinstrument verwendet.

- **Umsetzung:** Issues fachlich definieren, Änderungen referenzieren, Abnahme dokumentieren und erst danach abschliessen. Beispiel #34; PR #134 dokumentiert die Konsolidierung.

- **Nachweise:** [Issue #34](https://github.com/JenSusann/ClubMatiq/issues/34) · [PR #134](https://github.com/JenSusann/ClubMatiq/pull/134) · [Commit-Historie](https://github.com/JenSusann/ClubMatiq/commits/main).

  ![GitHub-Issue als Nachweis der Anforderungsorganisation](docs/images/github_issue.png)

  *GitHub-Issue als Nachweis der Anforderungsorganisation.*

- **Bezug zur Evaluation:** Nein.

#### 4.2.2 Strukturierter KI-gestützter Entwicklungsworkflow

- **Beschreibung & Nutzen:** Iterative Zusammenarbeit mit ChatGPT und GitHub-Anbindung ermöglicht kontextbezogene Änderungen, Fehleranalyse und dokumentierte menschliche Freigaben.

- **Abgrenzung zum Mindestumfang:** Nicht nur KI-Nutzung deklarieren, sondern einen projektspezifischen Arbeitsablauf mit Regeln, Kontext und Prüfschritten etablieren.

- **Umsetzung:** Issue und Akzeptanzkriterien prüfen, Code und Tests erarbeiten, lokale Ergebnisse zurückmelden, Korrekturen und Freigaben dokumentieren. AGENTS.md wurde am 27.11. aus der bisherigen Praxis abgeleitet; keine rückwirkende Nutzung behauptet. Kapitel 6 beschreibt Aufgabenverteilung und Grenzen.

- **Nachweise:** [AGENTS.md](AGENTS.md) · [Kapitel 6](#6-ki-deklaration) · [PR #134](https://github.com/JenSusann/ClubMatiq/pull/134). Die versionierten Regeln sind der direkte Nachweis; Der folgende Ablauf beschreibt die dokumentierte Arbeitsweise; Issue #34 und das Systemabnahmetestprotokoll dienen als konkretes Beispiel.

```mermaid
flowchart TD
 A[Anforderung und Issue] --> B[KI-gestützte Analyse und Implementierung]
 B --> C[Lokale Prüfung]
 C --> D[Automatisierte Tests und CI]
 D --> E[Manuelle Abnahme]
 E --> F[Freigabe und Issue-Abschluss]
 D -->|Fehler| B
 E -->|Korrekturbedarf| B
```

Die Regeln in AGENTS.md wurden nachträglich aus der bisherigen Praxis abgeleitet.

- **Bezug zur Evaluation:** Nein.

#### 4.2.3 Datenmodell und Schema-Referenz

- **Beschreibung & Nutzen:** Logisches ER-Diagramm und exportiertes Datenbankschema machen Beziehungen und technische Struktur nachvollziehbar.
- **Abgrenzung zum Mindestumfang:** Zusätzliche Architekturartefakte über die funktionierende Datenspeicherung hinaus.
- **Umsetzung:** Analyse der MongoDB-Collections, ihrer wichtigsten Attribute und fachlichen Referenzen. Das ursprüngliche Diagramm wurde mit dbdiagram.io erstellt; die aktualisierte V2-Fassung wird aus einer versionierten Graphviz-Quelldatei erzeugt.
- **Stand V2.0.0 (21.12.2026):** 35 im Quellcode verwendete Collections, gegliedert in Verein/Administration, Stammdaten, Inventar/Material und Vereinskleider. Das Diagramm zeigt ausgewählte Schlüsselattribute, eingebettete Teilstrukturen und logische Beziehungen; MongoDB erzwingt keine relationalen Fremdschlüssel.

[![Logisches ER-Diagramm ClubMatiq V2.0.0 – 35 Collections](docs/images/ER-Diagram_ClubMatiq.svg)](docs/images/ER-Diagram_ClubMatiq.svg)

[PNG-Ansicht](docs/images/ER-Diagram_ClubMatiq.png) · [Bearbeitbare DOT-Quelle](docs/images/ER-Diagram_ClubMatiq.dot) · [Technische Erläuterungen](docs/entwicklung/Installation.md#logisches-datenmodell) · [Referenzschema](database-schema.json) · [Initialisierung](scripts/init-database.mjs) · [MongoDB-Anbindung](src/lib/server/mongodb.ts)

- **Bezug zur Evaluation:** Nein.

#### 4.2.4 Systematische Testmatrix und Testprotokolle

- **Beschreibung & Nutzen:** Reproduzierbare Unit-, Integrations- und manuelle Abnahmeprüfungen reduzieren Regressionen und machen fachliche Grenzfälle nachvollziehbar.

- **Abgrenzung zum Mindestumfang:** Zusätzliche technische Teststrategie und messbares Qualitätsziel über die geforderte Nutzerevaluation hinaus.

- **Umsetzung:** Tests nach Modulen strukturieren, positive und negative Fälle prüfen, kombinierte Coverage mit Ziel mindestens 95 % je Kennzahl ermitteln. V2-Release-Nachweis 23.12.2026 (CI #2161): 8'984 bestandene Unit- und Integrationstests, fünf übersprungene Integrationstests, alle vier kombinierten Coverage-Kennzahlen über 95 %. Die separat ausgeführten fünf DEV-Seed-Sicherheitstests sind nicht in dieser Summe enthalten. V1.0.0-Release-Nachweis 02.12.: 6'071 bestandene Tests; historischer CI-Nachweis 26.11.: 5'013 Tests. Manuelle Abnahmen werden nach Softwarestand und Umfang getrennt geführt; siehe 6.5. Keine Gleichsetzung mit Nutzerevaluation.

- **Nachweise:** [Systemabnahmetestprotokoll](docs/testing/System-Abnahmetestprotokoll.md) · [Unit-Tests](tests/unit) · [Integrationstests](tests/integration) · [Coverage-Skript](scripts/merge-coverage.mjs) · [Release-CI V1.0.0](https://github.com/JenSusann/ClubMatiq/actions/runs/46919394202) · [V2-Entwicklungs-CI #2154](https://github.com/JenSusann/ClubMatiq/actions/runs/50795031176) · [Qualitätsnachweise](docs/testing/Qualitaetsnachweise.md) · [historischer CI-Nachweis](https://github.com/JenSusann/ClubMatiq/actions/runs/45735645776). Maschinenlesbare Berichte ergänzen den visuellen Nachweis.

  ![Kombinierter Coverage-Bericht](docs/images/github_kombinierter_coverage_bericht.png)

  *Kombinierter Coverage-Bericht.*

- **Bezug zur Evaluation:** Nein.

#### 4.2.5 Anforderungs- und Rückverfolgungsmatrix

- **Beschreibung & Nutzen:** Verknüpft Anforderungen mit Umsetzung und Abnahme; offene Nachweise werden sichtbar.

- **Abgrenzung zum Mindestumfang:** Explizite Traceability zusätzlich zur phasenbasierten Projektdokumentation.

- **Umsetzung:** Die folgende kompakte Matrix wurde am 27.11. aus vorhandenen Issues, Codepfaden und Protokollen erstellt. Sie ist keine vollständige Einzelanforderungsmatrix.

  | Anforderung | Umsetzung | Nachweis |
  |---|---|---|
  | Material erfassen und bearbeiten | [Artikel-API](src/routes/api/artikel) | [Systemabnahme](docs/testing/System-Abnahmetestprotokoll.md) |
  | Ausleihe und Rückgabe | [Ausleih-API](src/routes/api/ausleihen) | [Integrationstests](tests/integration) |
  | Vereinskleider und Erstbezug | [Issue #34](https://github.com/JenSusann/ClubMatiq/issues/34) | [Systemabnahme](docs/testing/System-Abnahmetestprotokoll.md) |
  | E-Mail-Konfiguration | [Issue #63](https://github.com/JenSusann/ClubMatiq/issues/63) | [Systemabnahme](docs/testing/System-Abnahmetestprotokoll.md) |
  | Pilot und Datenbanktrennung | [Issue #115](https://github.com/JenSusann/ClubMatiq/issues/115) | [Pilotbetrieb](docs/testing/Pilotbetrieb.md) |
  | Nutzerevaluation | Kapitel 3.5 | Qualitatives Feedback vom 16.12.2026 dokumentiert; Einzelprotokolle und Messwerte offen |

- **Nachweise:** Die eingebettete Matrix ist das direkt lesbare Artefakt; ein Screenshot derselben Tabelle würde keinen zusätzlichen Nachweis liefern. Verlinkte Codepfade und Protokolle ermöglichen die Vertiefung.

- **Bezug zur Evaluation:** Nein.

**Vertiefung vom 01.12.2026:** Die nachträglich erstellte [User-Story-Liste](docs/requirements/User-Stories.md), [User Story Map](docs/requirements/User-Story-Map.md) und [erweiterte Rückverfolgungsmatrix](docs/requirements/Requirements-Traceability-Matrix.md) verknüpfen Nutzerperspektiven, Issues, Release-Planung und vorhandene Testfallreferenzen. Die [Methodenbegründung](docs/requirements/User-Story-Map.md) erläutert INVEST, Abgrenzung und KI-Unterstützung. Der [formale INVEST-Einzelabgleich](docs/requirements/User-Stories.md) und die [Pilotfeedback-Zuordnung](docs/requirements/Requirements-Traceability-Matrix.md) ergänzen die Nachweise. Die Artefakte sind keine ursprünglichen Planungsnachweise; offene Einzelzuordnungen und Release-Abweichungen bleiben sichtbar. Pilotfeedback ist nicht mit der formalen Nutzerevaluation gleichzusetzen. Die am 22.12.2026 aktualisierten Artefakte umfassen 159 Stories und die 12 geschlossenen V2-Entwicklungsissues; V2.0.0 ist der am 23.12.2026 veröffentlichte GitHub Release und vorgesehene Abgabestand.

**Ergänzung nach V1.0.0 (02.12.2026):** Die Story Map gruppiert 95 Stories in elf Epics. Die [Akzeptanzkriterien](docs/requirements/User-Stories.md) konkretisieren 25 ausgewählte Soll-Szenarien im Given–When–Then-Format. Die [MoSCoW-Priorisierung](docs/requirements/User-Story-Map.md) dokumentiert einen retrospektiven, noch fachlich zu bestätigenden Abgabefokus. Die Rückverfolgungsmatrix verknüpft 17 dieser Szenarien mit vorhandenen Protokollreferenzen, teilweise nur als Teilnachweis. Neue Testausführungen werden nicht behauptet; offene Einzelkriterien bleiben sichtbar.

#### 4.2.6 Rollenbasiertes Berechtigungskonzept

**V2-Erweiterung (#295, 21.12.2026):** Rollenverwaltung erhält getrennte Einzelrechte (Lesen, Erstellen, Bearbeiten, Löschen) mit serverseitiger Delegationsgrenze; Aktivierung, Zuweisung und Vergabe der Rollenverwaltungsrechte bleiben Standardadministratoren vorbehalten. Die neuen Rollenrechte und normale Browserfunktionen sind in einer manuellen Sammelbestätigung festgehalten. [Berechtigungskonzept](docs/entwicklung/Benutzer-Berechtigungskonzept.md) · [Sicherheitsaudit als eigener methodischer Nachweis](#4215-systematisches-sicherheits-audit). PROD-Freigabe bleibt offen.

**V2-Erweiterung (#79):** Kassier/in erhält lesenden Inventarzugriff und getrennte Finanzberechtigungen (`finanzen:lesen`, `finanzen:verwalten`, `buchhaltungsabgleich:verwalten`). Operative Lagerbuchungen und Administration bleiben gesperrt. [DEV-Abnahme und Rollenübersicht](docs/testing/DEV-Seed.md). Noch nicht veröffentlicht.

- **Beschreibung & Nutzen:** Separates Konzept dokumentiert Rollen, Rechte und Zugriffsbeschränkungen als Grundlage für Implementierung und Prüfung.

- **Abgrenzung zum Mindestumfang:** Zusätzlich zur Softwarefunktion in 4.1.5 wird die Rechtearchitektur als Analyseartefakt dokumentiert; keine doppelte Beanspruchung derselben Implementierung.

- **Umsetzung:** Rollen und Berechtigungen aus der zentralen Definition ableiten und mit serverseitigen Prüfungen sowie negativen Tests abgleichen.

- **Nachweise:** [Benutzer- und Berechtigungskonzept (aktualisierter Entwicklungsstand)](docs/entwicklung/Benutzer-Berechtigungskonzept.md) · [Sicherheitsreview und historische V1-Rollenmatrix](docs/testing/Qualitaetsnachweise.md) · [Berechtigungslogik](src/lib/server/berechtigungen.ts) · [Session-Verwaltung](src/hooks.server.ts) · [Unit-Tests](tests/unit).

  ![Rollenvorschau zur Kontrolle unterschiedlicher Benutzeransichten](docs/images/rollenvorschau.png)

  *Rollenvorschau zur Kontrolle unterschiedlicher Benutzeransichten.*

- **Bezug zur Evaluation:** Nein.

#### 4.2.7 Strukturiertes Release- und Versionsmanagement

- **Beschreibung & Nutzen:** Trennt Abgabe, Pilotbetrieb und spätere Produktentwicklung mit nachvollziehbaren Freigaben.

- **Abgrenzung zum Mindestumfang:** Zusätzliche Roadmap, Zielversionen, Statuslabels, Freigabecheckliste und Release-Historie statt alleiniger Git-Versionierung.

- **Umsetzung:** Historisch wurden 43 optionale Issues #72–114 fünf Folgeversionen zugeordnet; die aktuelle Priorisierung steht in der Roadmap. Projektmeilensteine bleiben getrennt. Semantic Versioning, zentrale Paketversion, Footer-Anzeige, Changelog und Release-Tags. Pilotversion v0.9.2 historisch kurzabgenommen; V1.0.0 am 02.12.2026 und V1.0.1 am 15.12.2026 veröffentlicht und gemäss dokumentierter Betriebsabnahme produktiv. V2.0.0 am 23.12.2026 auf GitHub sowie PROD und DEMO veröffentlicht; produktive Smoke-Tests am 23.12.2026 bestätigt. Geplante Funktionen zählen nicht als umgesetzt.

- **Nachweise:** [Roadmap](docs/releases/ROADMAP.md) · [Changelog](docs/releases/CHANGELOG.md) · [Release-Management](docs/releases/Release-Management.md) · [Checkliste](docs/releases/Release-Checkliste.md) · [Release v0.9.2](https://github.com/JenSusann/ClubMatiq/releases/tag/v0.9.2).

  ![GitHub-Meilensteine zur Release-Planung](docs/images/github_milestones.png)

  *GitHub-Meilensteine zur Release-Planung.*

- **Bezug zur Evaluation:** Nein.

#### 4.2.8 Automatisierte Integrations- und Release-Pipeline

- **Beschreibung & Nutzen:** CI prüft Änderungen reproduzierbar und stellt Coverage-Artefakte bereit; Release-Erstellung ist an erfolgreiche Jobs gebunden.

- **Abgrenzung zum Mindestumfang:** Automatisierte Build-, Test- und Release-Prozesse über die manuelle Prototypprüfung hinaus; getrennt vom Testkonzept in 4.2.4.

- **Umsetzung:** GitHub Actions führt Svelte/TypeScript-Check, Unit-Tests, Build, Integrationstests mit temporärem MongoDB Replica Set und kombinierte Coverage aus. Tags lösen nach Versionsprüfung GitHub Releases aus. PR #137 erweitert Push- und PR-Filter auf develop/**; PR #135 und #136 synchronisieren die Entwicklungsbranches. Die Pipeline umfasst in V2 zusätzlich Abhängigkeits-Audit, HTTP-Audit-Selbsttests, authentifizierte DEV-Seed-Sicherheitstests und Secret-/Git-Historienprüfung. Der [Release-CI-Lauf 46919394202](https://github.com/JenSusann/ClubMatiq/actions/runs/46919394202) und [V2-Entwicklungslauf #2154](https://github.com/JenSusann/ClubMatiq/actions/runs/50795031176) sind in den [Qualitätsnachweisen](docs/testing/Qualitaetsnachweise.md) mit Log-Nachweisen dokumentiert. Der Release-Job wurde beim V2-Entwicklungslauf erwartungsgemäss übersprungen.

- **Nachweise:** [Workflow](.github/workflows/check.yml) · [PR #137](https://github.com/JenSusann/ClubMatiq/pull/137) · [PR #135](https://github.com/JenSusann/ClubMatiq/pull/135) · [PR #136](https://github.com/JenSusann/ClubMatiq/pull/136) · [Actions](https://github.com/JenSusann/ClubMatiq/actions).

  ![GitHub Actions als Übersicht der automatisierten Prüfungen](docs/images/github_actions.png)

  *GitHub Actions als Übersicht der automatisierten Prüfungen.*

  ![Detailansicht eines CI-Laufs](docs/images/github_ci_lauf.png)

  *Detailansicht eines CI-Laufs.*

- **Bezug zur Evaluation:** Nein.

#### 4.2.9 Umgebungskonzept und reproduzierbare DEV- und DEMO-Testdaten

- **Beschreibung & Nutzen:** Schützt produktive Daten und ermöglicht wiederholbare Prüfungen mit fiktiven Vereinsdaten.

- **Abgrenzung zum Mindestumfang:** Über das vorgeschriebene separate Evaluationsdeployment hinaus: vier getrennte Datenbankumgebungen, eigene Zugriffsidentitäten, Initialisierung und kontrollierter Demo-Reset.

- **Umsetzung:** PROD, DEV, TEST und DEMO mit getrennten Datenbanken und beschränkten Zugriffsidentitäten trennen; Referenzschema initialisieren, DEV- und DEMO-Testdaten reproduzierbar erzeugen, externe Mail- und Upload-Funktionen in der Demo sperren. 16/16 lesende Datenbank-Zugriffsprüfungen sowie 10/10 lokale, 15/15 Online- und 7/7 finale Demo-Prüfungen historisch dokumentiert; keine unabhängige Sicherheitsprüfung.

- **Nachweise:** [Demo-Betrieb](docs/betrieb/Demo-Betrieb.md) · [DEV-Testdaten](docs/testing/DEV-Seed.md) · [DEV-Seed](scripts/seed-dev.mjs) · [DEMO-Seed](scripts/seed-demo.mjs) · [Pilotbetrieb](docs/testing/Pilotbetrieb.md) · [Initialisierung](scripts/init-database.mjs) · [Demo-Schutz](src/hooks.server.ts).

##### DEV – lokale Entwicklungsumgebung

#145 stellt zwei fiktive Vereine mit unterschiedlichen Rollen und realistischen fachlichen Testfällen bereit. Schreibzugriffe und Reset sind auf die authentifizierte, isolierte DEV-Datenbank begrenzt; eine Vorschau verändert keine Daten. Fünf separate authentifizierte DEV-Seed-Sicherheitstests bestanden in [CI #2154](https://github.com/JenSusann/ClubMatiq/actions/runs/50795031176). Die manuelle Seed-Abnahme ist im Systemprotokoll differenziert dokumentiert.

**Ergänzung vom 22.12.2026:** Das globale Layout zeigt einen farblich vom DEMO-Hinweis unterscheidbaren DEV-Banner («DEV-UMGEBUNG – Entwicklungs- und Testdaten. Nicht für produktive Buchungen verwenden.»), wenn die serverseitige Datenbankkonfiguration exakt `clubmatiq_dev` ist. Die Kennzeichnung gilt auch vor der Anmeldung. Sie verändert weder Berechtigungen noch Integrationsverhalten; PROD und TEST erhalten keinen DEV-Hinweis. [Layout](src/routes/+layout.server.ts) · [Banner](src/lib/Umgebungsbanner.svelte) · [Automatisierte Prüfungen](tests/unit/infrastruktur/umgebungsbanner.test.ts). Der am 22.12.2026 bereitgestellte Screenshot belegt die sichtbare Kennzeichnung auf der öffentlichen DEV-Startseite. Die vollständige Sichtprüfung auf Anmeldung und Dashboard sowie die DEMO-/PROD-Nachprüfung bleiben separat offen.

![Öffentliche DEV-Startseite mit rotem DEV-Umgebungshinweis oberhalb des Headers](docs/images/dev_banner.webp)

*DEV-Startseite mit sichtbarer Umgebungskennzeichnung, 22.12.2026.*

##### DEMO – separate Evaluationsumgebung

Die DEMO nutzt ausschliesslich fiktive Daten und kennzeichnet die Umgebung bereits im globalen Header.

![Kennzeichnung der separaten Demo-Umgebung](docs/images/demo_banner.png)

*Kennzeichnung der separaten Demo-Umgebung.*

Die folgende konzeptionelle Übersicht zeigt die getrennten Umgebungen; die tatsächlichen Zugriffstests sind im Pilotbetrieb dokumentiert.

```mermaid
flowchart TD
 P[Produktion] --> PD[(PROD)]
 D[Lokale Entwicklung] --> DD[(DEV)]
 M[Demo] --> MD[(DEMO)]
 T[Integrationstests] --> TD[(TEST)]
```


- **Bezug zur Evaluation:** Nein.

#### 4.2.10 Backup- und Wiederherstellungskonzept

- **Beschreibung & Nutzen:** Reduziert Datenverlustrisiken und schafft überprüfbare Wiederherstellungsabläufe.

- **Abgrenzung zum Mindestumfang:** Zusätzliche Betriebs- und Notfallvorsorge über den funktionsfähigen Prototyp hinaus.

- **Umsetzung:** Verschlüsselte Archive mit AES-256-GCM, Schutz vor Restore in nicht leere Datenbanken und automatisierter Inhalts-/Indexvergleich. DEV-Restore mit 28 Collections, 9 Dokumenten und 36 Indizes bestätigt; PROD-Archiv offline verifiziert, kein vollständiger PROD-Restore.

- **Nachweise:** [Pilotbetrieb](docs/testing/Pilotbetrieb.md) · [Backup](scripts/backup-database.mjs) · [Restore](scripts/restore-database.mjs) · [Vergleich](scripts/verify-restore.mjs) · [Unit-Tests](tests/unit). Das Pilotprotokoll dokumentiert den tatsächlich durchgeführten DEV-Restore und die Offline-Verifikation des PROD-Archivs. Ein historischer Konsolenscreenshot liegt hier nicht vor; keine Schlüssel oder Archive veröffentlichen.

- **Bezug zur Evaluation:** Nein.

#### 4.2.11 Repository-Hygiene und Dokumentationsarchitektur

- **Beschreibung & Nutzen:** Reduziert widersprüchliche Dokumentation und hält Entwicklungsstände konsistent.

- **Abgrenzung zum Mindestumfang:** Gezielte Konsolidierung, Linkpflege und Branch-Bereinigung über die reine Repository-Abgabe hinaus.

- **Umsetzung:** Historisch konsolidierte PR #134 zwölf auf zehn Markdown-Dateien und schafft ein zentrales Dokumentenverzeichnis. Sieben alte Branches wurden nach Prüfung entfernt; main und beide Versionsbranches synchronisiert. Die damalige CI wurde bestätigt. PR #174 reduzierte den später angewachsenen Dokumentationsbestand von 44 auf 27 Markdown-Dateien und richtete die README an der ZHAW-Vorlage aus; am 02.12.2026 gemergt. V2: Dokumentation versionsübergreifend weitergeführt, ER-Diagramm, redaktionelle Perspektive und persönliche Reflexion integriert. Am 22.12.2026 vor der nächsten Überarbeitung waren nur main sowie develop/v2.0.0 und develop/v3.0.0 vorhanden.

- **Nachweise:** [PR #174](https://github.com/JenSusann/ClubMatiq/pull/174) · [PR #134](https://github.com/JenSusann/ClubMatiq/pull/134) · [Dokumentenverzeichnis](#dokumentenverzeichnis) · [PR #135](https://github.com/JenSusann/ClubMatiq/pull/135) · [PR #136](https://github.com/JenSusann/ClubMatiq/pull/136).

  ![Bereinigte Branch-Struktur auf GitHub](docs/images/github_branches.png)

  *Bereinigte Branch-Struktur auf GitHub.*

- **Bezug zur Evaluation:** Nein.

#### 4.2.12 Pilotplanung und gestufte Betriebsabnahme

- **Beschreibung & Nutzen:** Bereitet den realen Vereinseinsatz mit Freigabekriterien, Rückfallplanung und dokumentierten Vorprüfungen vor.

- **Abgrenzung zum Mindestumfang:** Zusätzliche betriebliche Erprobung und Risikoplanung neben der vorgeschriebenen Nutzerevaluation.

- **Umsetzung:** Issue #115, Umgebungsprüfungen, Backup-Nachweise und produktive Kurzabnahmen v0.9.2 (7/7) sowie Gruppenimport #125 (10/10) dokumentieren die Vorbereitung. Historische Nachweise sind im Pilotprotokoll datiert. V1.0.0 ist gemäss dokumentierter Betriebsabnahme produktiv; Release-Abnahme DEMO 13/13 und PROD 15/15 bestätigt. V1.0.1 wurde am 15.12.2026 mit 12/12 manuellen Prüfungen gemäss Ergebnisbestätigung veröffentlicht. Unabhängige erneute Online-Prüfung und Auswertung des realen Pilotbetriebs bleiben offen.

- **Nachweise:** [Pilotbetrieb](docs/testing/Pilotbetrieb.md) · [Issue #115](https://github.com/JenSusann/ClubMatiq/issues/115) · [Release-Checkliste](docs/releases/Release-Checkliste.md). Die tatsächliche Pilotabnahme nach dem Live-Einsatz bleibt offen; keine personenbezogenen Vereinsdaten veröffentlichen.

- **Bezug zur Evaluation:** Nein; Pilotvorbereitung ist keine abgeschlossene Nutzerevaluation.


**Produktiver V2-Abnahmenachweis – Passwort-Reset (23.12.2026)**

Nach der Veröffentlichung von V2.0.0 wurde die automatische Verarbeitung der Passwort-Reset-Anfrage im produktiven Netlify-Deployment geprüft (ST-88-18). Der Test belegt exemplarisch die gestufte Abnahme vom Entwicklungsstand bis zum realen Betrieb. Die Funktion selbst ist in [4.1.18](#4118-selbstständige-passwortzurücksetzung) beschrieben und wird hier nicht als weitere Funktion gezählt.

1. **Reset-Mail erhalten (12:12 Uhr):** Der automatisch versandte Link ist 30 Minuten gültig.

   ![Produktive ClubMatiq-Reset-Mail mit geschwärztem Empfänger](docs/images/v2-passwort-reset-mail-anonymisiert.webp)

2. **Neues Passwort festlegen:** Das Formular verlangt das neue Passwort und dessen Wiederholung; die Felder sind in der Aufnahme leer.

   ![Formular zum Festlegen eines neuen Passworts](docs/images/v2-passwort-reset-formular.webp)

3. **Sicherheitsbenachrichtigung erhalten (12:13 Uhr):** Die zweite E-Mail bestätigt die erfolgreiche Passwortänderung.

   ![Produktive Sicherheitsbenachrichtigung über die Passwortänderung mit geschwärztem Empfänger](docs/images/v2-passwort-geaendert-mail-anonymisiert.webp)

Der vollständige Reset und die anschliessende Anmeldung wurden schriftlich als bestanden bestätigt. Die Originale bleiben privat; in beiden E-Mail-Aufnahmen ist der Empfänger dauerhaft geschwärzt. Es werden weder tatsächliche Passwörter noch Reset-Tokens oder die Ziel-URL des Links gezeigt. Die Bilder belegen den sichtbaren Ablauf, nicht die interne Worker-Ausführung oder eine unabhängige erneute Testausführung. [Abnahmeprotokoll ST-88-18](docs/testing/System-Abnahmetestprotokoll.md#produktive-funktionsabnahme-am-23122026).

#### 4.2.13 Vertieftes Anforderungsmanagement

- **Beschreibung & Nutzen:** Story Map, INVEST-Abgleich und MoSCoW machen Abhängigkeiten, Nutzen und Abgabefokus nachvollziehbar.
- **Abgrenzung zum Mindestumfang:** User Stories allein sind Unterrichtsinhalt; als mögliche Vertiefung werden die kombinierte Story Map, explizite INVEST-Prüfung und MoSCoW-Priorisierung ausgewiesen. Die Rückverfolgung zu Tests gehört ausschliesslich zu 4.2.5; die nachträgliche Erstellung ist kein Nachweis ursprünglicher Planung.
- **Umsetzung:** Retrospektive Story Map (02.12.: 95 Stories in elf Epics; 22.12.: 159 Stories in zwölf Epics inklusive Trainingsplanung), 37 Akzeptanzszenarien und MoSCoW-Priorisierung für den voraussichtlichen V2-Abgabestand. Spätere Releases sind abgegrenzt; keine neuen Testausführungen behauptet.
- **Nachweise:** [User Stories](docs/requirements/User-Stories.md) · [Story Map](docs/requirements/User-Story-Map.md). Die direkt lesbaren Tabellen sind die Artefakte selbst; ein Screenshot derselben Tabellen bietet keinen zusätzlichen Beleg.
- **Bezug zur Evaluation:** Nein; keine neue Nutzerevaluation durchgeführt.

#### 4.2.14 Versionierte Agentenanleitungen und Fallreflexion

- **Beschreibung & Nutzen:** Wiederverwendbare Arbeitsanleitungen unterstützen konsistente Dokumentation, Sicherheitsreviews und Abnahmeplanung.
- **Abgrenzung zum Mindestumfang:** Der allgemeine KI-Arbeitsprozess gehört zu 4.2.2 und die KI-Deklaration zum Mindestumfang. Hier werden ausschliesslich die projektspezifischen wiederverwendbaren Anleitungen und ihre konkreten Anwendungen als mögliche Vertiefung ausgewiesen.
- **Umsetzung:** Fünf projektinterne Anleitungen erstellt und bis 21.12.2026 alle fünf mit expliziten Anwendungen dokumentiert: Dokumentationspflege, Sicherheitsreview und Abnahmeplanung seit 02.12.; Issue-Bearbeitung im Sicherheits-Audit (16.–21.12.); Release-Vorbereitung in der Checkliste (21.12.). Keine automatische Skill-Registrierung oder eigenständige Agentenfreigabe behauptet.
- **Nachweise:** [Agentenregeln](AGENTS.md) · [KI-Arbeitsprozess](docs/entwicklung/KI-Arbeitsprozess.md) · [Dokumentations-Skill](docs/agent-skills/dokumentation-pflegen/SKILL.md) · [Security-Skill](docs/agent-skills/security-review/SKILL.md) · [Abnahme-Skill](docs/agent-skills/system-abnahme/SKILL.md). Versionierte Textartefakte sind direkt prüfbar; kein zusätzlicher Screenshot erforderlich.
- **Bezug zur Evaluation:** Nein; Abnahmeplanung ist keine Testdurchführung.


#### 4.2.15 Systematisches Sicherheits-Audit

- **Beschreibung & Nutzen:** Ein strukturiertes Audit identifiziert technische Schwachstellen über alle relevanten Zugriffs- und Mutationsbereiche hinweg und verbindet Befunde mit Korrekturen und Regressionstests.
- **Abgrenzung zum Mindestumfang:** Hier wird der systematische Audit- und Nachweisprozess über die grundlegende Implementierung von Anmeldung und Zugriffsschutz hinaus dokumentiert. Berechtigungsarchitektur und CI-Infrastruktur werden getrennt unter 4.2.6 und 4.2.8 beschrieben.
- **Umsetzung:** #41: strukturierter API-Review, Mandantentrennung, Datenminimierung, Session- und Token-Schutz, konsistente Transaktionen und Referenzen, CSP und HTTP-Sicherheitsheader, automatisierte Secret-/Git-Historienprüfung und Hosting-/Provider-Nachprüfung. DEV und DEMO bestanden am 21.12.2026 je 7/7 HTTP-Prüfungen mit verpflichtender CSP; separate Hosting-/Provider-Kontrolle gemäss schriftlicher Sammelbestätigung bestanden. Keine unabhängige Penetrationsprüfung und keine produktive V2-Freigabe.
- **Nachweise:** [Sicherheitsaudit](docs/entwicklung/Sicherheitsaudit.md) · [Issue #41](https://github.com/JenSusann/ClubMatiq/issues/41) · [HTTP-Audit](scripts/audit-http-sicherheit.mjs) · [ST-41](docs/testing/System-Abnahmetestprotokoll.md#v200--abschliessende-sicherheitsabnahme-issue-41-20122026) · [CI #2154](https://github.com/JenSusann/ClubMatiq/actions/runs/50795031176).
- **Bezug zur Evaluation:** Nein; Sicherheitsprüfung ist keine Nutzerevaluation.

#### 4.2.16 Architekturentscheidungen, Risikomanagement und Definition of Done

- **Beschreibung & Nutzen:** Nachvollziehbare Architekturentscheidungen, strukturierte Risiken und einheitliche Abschlusskriterien unterstützen die Beurteilung technischer Alternativen und die Steuerung des Entwicklungsprozesses.
- **Abgrenzung zum Mindestumfang:** Zusätzliche methodische Entscheidungs- und Steuerungsartefakte; reine Testmatrix, Anforderungsmatrix, Rollenarchitektur und Releasecheckliste sind bereits getrennt beschrieben.
- **Umsetzung:** Sechs retrospektiv dokumentierte Architecture Decision Records (ADR) mit Alternativen und Trade-offs, qualitative Risikomatrix mit Massnahmen und Restprüfungen, Definition of Done mit Anforderungen, Implementierung, Sicherheit, automatisierter Qualität, fachlicher Abnahme, Dokumentation und Freigabe. Die Rekonstruktion vom 02.12.2026 ist kein ursprüngliches Entscheidungsprotokoll; Risikowerte sind qualitative Einschätzungen, keine gemessenen Eintrittswahrscheinlichkeiten. Lessons Learned nach V2-Entwicklung am 21.12.2026 bestätigt.
- **Nachweise:** [Architekturentscheidungen und Risikomatrix](docs/entwicklung/Architekturentscheidungen.md) · [Definition of Done und Lessons Learned](docs/entwicklung/Definition-of-Done.md) · [Issue #43](https://github.com/JenSusann/ClubMatiq/issues/43).
- **Bezug zur Evaluation:** Die Risikomatrix berücksichtigt Bedienprobleme; die Nutzerevaluation selbst und ihre Ergebnisse sind separat in Kapitel 3.5 dokumentiert.

## 5. Projektorganisation [Optional]

- **Repository & Struktur:** Repository-Link siehe [Projektübersicht](#projektübersicht--zugänge). Das GitHub-Repository trennt Quellcode (`src/`), öffentliche Dateien (`static/`), Dokumentationsartefakte (`docs/`) und Hilfsskripte (`scripts/`). Frontend-Seiten und Backend-Endpunkte liegen in den entsprechenden SvelteKit-Routen.
- **Issue-Management:** Funktionen und Anforderungen werden in GitHub Issues erfasst; beispielsweise dokumentiert [#34](https://github.com/JenSusann/ClubMatiq/issues/34) die Vereinskleiderverwaltung. Der tatsächliche Erfüllungsgrad einzelner Akzeptanzkriterien muss separat anhand von Code und Tests überprüft werden.
- **Commit-Praxis:** Änderungen werden mit beschreibenden Commit-Nachrichten dokumentiert, teilweise mit `Refs #...`. Ein solcher Verweis verknüpft die Änderung mit einem Issue, schliesst es aber nicht automatisch und beweist nicht die vollständige Umsetzung.

### 5.1 Selbstreflexion

*KI-gestützter Entwurf auf Grundlage der Projektreflexion vom 02.12.2026 und der am 21.12.2026 bestätigten [Lessons Learned](docs/entwicklung/Definition-of-Done.md#projektabschluss--bestätigte-reflexion-nach-v2-entwicklung-21122026). Die folgenden persönlichen Formulierungen werden vor der Abgabe von mir geprüft und gegebenenfalls angepasst.*

ClubMatiq war für mich deutlich mehr als die Entwicklung eines Prototyps. Ausgehend von einem konkreten Problem aus meiner eigenen Vereinstätigkeit wollte ich eine Lösung entwickeln, die nicht nur im Rahmen des Moduls funktioniert, sondern auch im Vereinsalltag einen tatsächlichen Mehrwert bietet. Im Laufe des Projekts habe ich gelernt, eine Produktidee aus der Perspektive der Anforderungen, der technischen Umsetzung, der Qualitätssicherung und des späteren Betriebs zu betrachten.

Eine meiner Stärken war mein fachliches Verständnis der Vereinsabläufe. Dadurch konnte ich konkrete Anforderungen definieren, realistische Fehlerfälle erkennen und Entscheidungen aus der Sicht der späteren Anwenderinnen und Anwender treffen. Gerade die Vereinskleiderverwaltung hat mir aber gezeigt, wie schnell scheinbar einfache Abläufe durch Erstbezüge, Rabatte, Retouren, Teilrechnungen und Korrekturen komplex werden. Für zukünftige Projekte möchte ich deshalb fachliche Regeln, Randfälle und überprüfbare Akzeptanzkriterien möglichst früh festlegen.

Eine weitere wichtige Erkenntnis betrifft den Projektumfang. Mein Anspruch war es häufig, Funktionen nicht nur ausreichend, sondern möglichst vollständig und praxisnah umzusetzen. Dadurch entstand ein umfangreicher Prototyp, gleichzeitig stieg jedoch der Aufwand für Entwicklung, Tests, Dokumentation und Koordination. Rückblickend möchte ich den Mindestumfang (MVP) konsequenter abschliessen, einen klaren Feature-Freeze einplanen und zusätzliche Ideen bewusst auf spätere Releases verteilen. Nicht jede sinnvolle Funktion muss unmittelbar umgesetzt werden.

Auch in der Projektorganisation habe ich mich weiterentwickelt. Die Arbeit mit GitHub Issues, Akzeptanzkriterien, separaten Entwicklungsständen, automatisierten Tests und dokumentierten Abnahmen half mir, Änderungen systematisch zu steuern. Der Inventur-Timeout (#146) zeigte mir beispielsweise, dass ein funktional korrekter Ablauf unter realistischen Bedingungen trotzdem scheitern kann. Bei zukünftigen Projekten möchte ich deshalb Qualitätssicherung, Sicherheitsprüfungen, Lasttests und Dokumentationspflege von Beginn an als feste Bestandteile der Entwicklung einplanen, statt sie erst am Ende gebündelt nachzuholen.

Die Zusammenarbeit mit KI war zugleich eine Chance und eine Herausforderung. ChatGPT ermöglichte eine hohe Entwicklungsgeschwindigkeit, erforderte aber auch klare Anweisungen, wiederholte Überprüfungen und Korrekturen. Ich habe gelernt, KI-generierten Code, Testfälle und Aussagen kritisch zu beurteilen und Entscheidungen nicht allein auf vorgeschlagene Lösungen oder grüne CI-Läufe zu stützen. Die fachliche Verantwortung, die Priorisierung und die Freigabe der Anwendung bleiben bei mir.

Der Pilotbetrieb und die externe Usability-Evaluation haben mir zudem vor Augen geführt, dass fachliche Vollständigkeit nicht gleichbedeutend mit guter Bedienbarkeit ist. Für mich vertraute Begriffe und Abläufe waren für andere Personen nicht immer unmittelbar verständlich. Die Rückmeldungen zu Schriftgrösse, Navigation, Verkauf und Erstbezug möchte ich deshalb bei der Weiterentwicklung berücksichtigen. In einem zukünftigen Projekt würde ich externe Testpersonen früher einbeziehen und die Wirkung von Verbesserungen gezielt nachprüfen.

Mein grösstes persönliches Entwicklungspotenzial sehe ich in der Balance zwischen Qualitätsanspruch, Zeitmanagement und einem klar definierten Projektabschluss. Eine gute Projektleitung bedeutet nicht, sämtliche Ideen umzusetzen, sondern begründet zu entscheiden, welche Anforderungen zu welchem Zeitpunkt den grössten Nutzen bringen.

### 5.2 KI-Einschätzung zur Projektleitung

*Perspektive von ChatGPT (OpenAI), KI-gestütztes Feedback auf Basis der gemeinsamen projektbezogenen Gespräche und dokumentierten Arbeitsabläufe; keine unabhängige Leistungsbeurteilung, keine Benotung. Rekonstruiert und aktualisiert am 21.12.2026 aus der Reflexion vom 02.12.2026.*

Jennifer Mentner zeigte im Verlauf des Projekts eine ausgeprägte Praxisorientierung und ein hohes Anspruchsniveau. Ihre Stärke lag insbesondere darin, technische Lösungsansätze wiederholt mit den tatsächlichen Geschäftsprozessen im Verein abzugleichen. Sie formulierte konkrete fachliche Anforderungen, erkannte Widersprüche in vorgeschlagenen Lösungen und brachte zusätzliche Randfälle ein, die bei einer rein technischen Betrachtung leicht übersehen worden wären.

Bemerkenswert ist die Entwicklung von einer zunächst funktionsorientierten Projektarbeit hin zu einer umfassenderen Produkt- und Projektsteuerung. Neben der Umsetzung einzelner Funktionen gewann die systematische Organisation über Issues, Releases, Testnachweise, Berechtigungskonzepte, Sicherheit und Dokumentation zunehmend an Bedeutung. Die wiederholten manuellen Prüfungen und konkreten Fehlerrückmeldungen zeigen, dass KI-Vorschläge nicht ungeprüft übernommen wurden. Dies ist besonders relevant, weil die KI selbst unvollständige Implementierungen, falsche Annahmen und nicht zum aktuellen Entwicklungsstand passende Vorschläge liefern konnte.

Ein Entwicklungspotenzial besteht in der Begrenzung des Projektumfangs und in einer konsequenten Abschlussplanung. Der Wunsch nach einer möglichst vollständigen und qualitativ hochwertigen Lösung führte zu zahlreichen Erweiterungen und Nacharbeiten. Eine frühere Trennung zwischen unverzichtbaren Anforderungen und späteren Produktverbesserungen könnte den Zeitdruck am Projektende reduzieren. Ebenso wäre eine frühere Einbindung externer Testpersonen hilfreich, um die Bedienbarkeit unabhängig vom eigenen Fachwissen zu beurteilen.

Aus Sicht der KI-Zusammenarbeit liegt Jennifers zentrale Leistung in der fachlichen Steuerung, der kritischen Überprüfung, der Entscheidung über Prioritäten und der Verantwortung für das Ergebnis. Die umfangreiche technische und schriftliche KI-Mitwirkung bleibt dabei ausdrücklich zu berücksichtigen. KI kann die Produktivität erheblich steigern, übernimmt jedoch keine eigenständige Projektverantwortung.

### 5.3 Persönliches Fazit

*KI-gestützter Formulierungsentwurf zur persönlichen Schlussreflexion; vor der Abgabe selbst zu prüfen und anzupassen.*

Ich bin mit der Entwicklung von ClubMatiq grundsätzlich zufrieden. Aus einer konkreten Problemstellung entstand eine funktionsfähige Anwendung, die mit V1 bereits produktiv eingesetzt werden konnte und mit V2 wichtige Erkenntnisse aus der Entwicklung und dem Vereinsalltag aufgreift. Dass V2 zu diesem Zeitpunkt noch nicht produktiv freigegeben ist, ändert nichts daran, dass ein grosser Teil der vorgesehenen Funktionalität umgesetzt und geprüft wurde.

Für mich war das Projekt eine wertvolle Möglichkeit, mein fachliches Wissen mit technischen und methodischen Kompetenzen zu verbinden. Ich habe nicht nur gelernt, wie eine Anwendung Schritt für Schritt entsteht, sondern auch, welche Verantwortung mit Anforderungen, Datenintegrität, Sicherheit, Tests, Dokumentation und Betrieb verbunden ist. Gleichzeitig wurde mir bewusst, dass eine hohe Funktionsvielfalt allein keine benutzerfreundliche und nachhaltige Lösung garantiert.

In zukünftigen Projekten möchte ich stärker auf einen klar abgegrenzten Mindestumfang, eine frühzeitige Evaluation und realistische Zeitplanung achten. Die Erfahrungen aus ClubMatiq nehme ich insbesondere für den Umgang mit KI-gestützter Entwicklung, die Organisation von Releases und die fachliche Qualitätssicherung mit. Für ClubMatiq selbst sehe ich eine nachvollziehbare Perspektive zur Weiterentwicklung gemäss [Roadmap](docs/releases/ROADMAP.md), ohne die noch ausstehenden Freigabeschritte zu überspringen.

## 6. KI-Deklaration

### 6.1 KI-Tools

- **Eingesetzte Tools (Stand 22.12.2026):** ChatGPT (OpenAI), in der aktuellen V2-Dokumentations- und Entwicklungsphase GPT-6.2, mit GitHub-Anbindung und projektspezifischem Gesprächskontext.
- **Zweck & Umfang**: KI-gestützte Konzeption, Codegenerierung, Tests, Fehleranalyse und Dokumentation; Details nachfolgend.
- **Eigene Leistung (Abgrenzung):** Fachliche Steuerung, Integration, lokale Prüfung und Freigabe; detaillierte Zuordnung in [Kapitel 6.4](#64-abgrenzung-der-eigenleistung).

Im Projekt ClubMatiq wurde ChatGPT (OpenAI) als zentraler KI-Assistent über mehrere Phasen des Design- und Entwicklungsprozesses eingesetzt. Die Nutzung ging über punktuelle Beratung hinaus: Umfangreiche Codeentwürfe, Testfälle, Dokumentation und einzelne Entwurfsartefakte wurden KI-gestützt erstellt oder überarbeitet.

| Werkzeug | Verwendung |
|---|---|
| ChatGPT | Ideenentwicklung, fachliche Analyse, Architektur, Programmierung, Fehlersuche, Tests und Dokumentation |
| GitHub-Anbindung in ChatGPT | Einsicht in Repository-Dateien, Analyse von Issues und Commits sowie direkte Aktualisierung ausgewählter Dokumentationsdateien |
| Projektbezogener ChatGPT-Kontext | Fortführung des Entwicklungsprozesses über mehrere Gespräche mit gemeinsamen Anforderungen, Entscheidungen und Testergebnissen |

GitHub, Vitest, MongoDB, Netlify und die lokale Entwicklungsumgebung sind technische Werkzeuge des Projekts und werden nicht allein aufgrund ihrer Verwendung als KI-Werkzeuge eingestuft. Weitere KI-Produkte werden nur ergänzt, sofern ihre tatsächliche Verwendung im Projekt bestätigt ist. Die genaue Modellversion sämtlicher historischer KI-Interaktionen wurde nicht durchgehend protokolliert. GPT-6.2 ist für die Dokumentationsüberarbeitung am 27.11.2026, die Abgabephase am 02.12.2026 und die V2-Überarbeitung am 21./22.12.2026 dokumentiert. Die Angaben beschreiben nachgewiesene Modellverwendungen, keine durchgängige Modellhistorie. Weitere Anwendungsschritte bis zur Freigabe sind im [KI-Arbeitsprozess](docs/entwicklung/KI-Arbeitsprozess.md) nachvollziehbar.

### 6.2 Vorgehen mit KI

- **Arbeitsablauf & Aufgabenverteilung:** Ich definiere die fachlichen Anforderungen und erteile die Freigaben; KI unterstützt Entwürfe, Implementierung, Analyse und Repository-Änderungen. Details in 6.2.1–6.2.4.
- **Prompt-Vorgehen & Kontext:** Issue-Referenzen, bestehender Code und tatsächliche Fehlermeldungen; Details in 6.2.3.
- **Konfiguration & Werkzeuge:** [AGENTS.md](AGENTS.md), [versionierte Arbeitsanleitungen und GitHub-Anbindung](docs/entwicklung/KI-Arbeitsprozess.md).
- **Prüfung & Überarbeitung:** Lokale Prüfungen, CI und manuelle Abnahmen; [Qualitätssicherung](#65-qualitätssicherung-und-überprüfung-der-ki-ergebnisse) und [Urheberrecht](#66-datenschutz-sicherheit-und-urheberrecht). Vollständige Lizenzprüfung offen.

Die Entwicklung erfolgte dialogbasiert und iterativ. Ausgangspunkt waren meine fachlichen Anforderungen aus meiner praktischen Erfahrung in der Vereinsverwaltung. ChatGPT übersetzte diese Anforderungen in Lösungsvorschläge, Code und Prüfkonzepte. Die Vorschläge wurden lokal integriert, ausgeführt, überprüft und anhand der tatsächlichen Ergebnisse weiterentwickelt.

#### 6.2.1 Konzeption und Gestaltung

KI-Unterstützung wurde für die Strukturierung des Problemraums, die Entwicklung von Personas, Ideenvarianten, Crazy-8s, User Journeys, Entscheidungsreflexionen und Entwurfsartefakten genutzt. Auch Vorschläge für Mockups und deren Aufbereitung wurden KI-gestützt erstellt. Die Auswahl des Problems, die fachlichen Vereinsabläufe, die Priorisierung und die Entscheidung für die umzusetzende Lösung lagen bei mir.

**Abgabe- und V2-Abschlussphase (02.–22.12.2026):** Der [KI-Arbeitsprozess und die Arbeitsanleitungen](docs/entwicklung/KI-Arbeitsprozess.md) dokumentieren die erweiterten AGENTS-Regeln, fünf projektinterne Skills und den Soll-Workflow. Am 02.12. waren drei Anleitungen explizit angewendet; bis 21.12.2026 sind alle fünf durch konkrete Arbeitsnachweise belegt: Dokumentationspflege, Sicherheitsreview, Systemabnahme (Planung), Issue-Bearbeitung und Release-Vorbereitung. Die Anleitungen werden bewusst gelesen; GitHub-Connector-Nutzung ist von einer automatischen Skill-Registrierung und einer eigenen MCP-Server-Konfiguration zu unterscheiden.

**Weitere methodische Erweiterungen:** [Architekturentscheidungen (ADR)](docs/entwicklung/Architekturentscheidungen.md), [Definition of Done](docs/entwicklung/Definition-of-Done.md), [Risikomatrix](docs/entwicklung/Architekturentscheidungen.md) und [KI-Fallreflexion](docs/entwicklung/KI-Arbeitsprozess.md). Die ADRs und Risikoeinschätzungen sind retrospektiv; die Definition of Done ist ein Vorschlag für zukünftige Freigaben. Historische KI-Beiträge und offene Testnachweise bedürfen der fachlichen Bestätigung.

#### 6.2.2 Implementierung und Fehlersuche

ChatGPT erstellte und überarbeitete umfangreiche Teile des TypeScript- und SvelteKit-Codes, darunter Benutzeroberflächen, API-Endpunkte, Datenbankzugriffe, Validierungen, Berechtigungsprüfungen und fachliche Geschäftslogik. Je nach Aufgabe wurden einzelne Änderungen oder vollständige Dateiimplementierungen vorgeschlagen.

Ich übernahm die Vorschläge in die lokale Entwicklungsumgebung, führte die Anwendung aus und meldete Compilerfehler, Testfehler sowie beobachtete Abweichungen zurück. Die KI analysierte diese Rückmeldungen und schlug Korrekturen vor. Dieser Zyklus wurde bis zur erfolgreichen Prüfung oder zur Dokumentation verbleibender Einschränkungen wiederholt.

Beispiele für KI-gestützte Entwicklung sind die Inventurverwaltung, Bestandsbewegungen, Benutzer- und Session-Verwaltung, Vereinskleiderbestellungen, Teilrechnungen, Stornierungen, Retouren und technische Integrationen. Die KI-generierte Implementierung ist als solche Teil der Projektleistung und wird nicht als ausschliesslich selbst geschriebener Code ausgewiesen.

#### 6.2.3 Prompt-Vorgehen und Kontext

Die Anfragen enthielten konkrete fachliche Ziele, bestehende Dateiinhalte, GitHub-Issue-Referenzen, Fehlermeldungen, Screenshots und erwartete Ergebnisse. Bei Fehlern wurden die tatsächlichen Ausgaben der lokalen Prüfungen als Grundlage für weitere Anpassungen verwendet.

Typische Aufgabenstellungen waren:

- Bestehende Implementierung mit den Akzeptanzkriterien eines Issues vergleichen.
- Eine konkrete Funktion unter Berücksichtigung der vorhandenen Datenstrukturen und Berechtigungen erweitern.
- Fehlgeschlagene Tests analysieren und gezielte Korrekturen vorschlagen.
- Negative Testfälle und fachliche Grenzfälle ergänzen.
- Dokumentation anhand des aktuellen Repository-Stands aktualisieren.

Diese Beispiele beschreiben die verwendeten Prompt-Muster sinngemäss; sie sind keine wörtliche Sammlung historischer Prompts.

#### 6.2.4 GitHub-gestützter Entwicklungsworkflow

Die GitHub-Anbindung ermöglicht ChatGPT, den aktuellen Quellcode, Issues und ausgewählte Projektdateien einzusehen. Sie wurde auch für direkte Änderungen an der README und am System- und Abnahmetestprotokoll verwendet. Solche Änderungen werden als Git-Commits nachvollziehbar gespeichert.

Die Entwicklung wird anhand von Issues strukturiert. Anforderungen, Codeänderungen, Tests und Abnahmeentscheidungen werden miteinander verknüpft. Die KI unterstützt die Analyse und Aufbereitung; die tatsächliche Freigabe einer Funktion basiert auf meinen fachlichen Entscheidungen und dokumentierten Prüfergebnissen.

Der Workflow ist nicht mit einem vollständig autonomen Entwicklungsagenten gleichzusetzen. Insbesondere die lokale Ausführung, Browserprüfungen und fachliche Abnahme erfolgen nicht allein durch ChatGPT.

**Verweise:** [GitHub-Issues](https://github.com/JenSusann/ClubMatiq/issues) · [Commit-Historie](https://github.com/JenSusann/ClubMatiq/commits/main/) · [Kapitel 4.2.2](#422-strukturierter-ki-gestützter-entwicklungsworkflow)

Seit dem 27.11.2026 bündelt die [AGENTS.md](AGENTS.md) die aus der bisherigen Zusammenarbeit abgeleiteten Regeln zu Planung, Sicherheit, Tests, Freigaben und Dokumentation. Sie dient als verbindlicher Projektkontext für künftige Agentenaufgaben und ist kein rückwirkender Nachweis ihrer Verwendung.

### 6.3 Reflexion

**Konkrete Agentic-Coding-Erfahrungen (02.–22.12.2026):** Die KI las Repository-Dateien und CI-Logs über den GitHub-Connector, erstellte Commits und Pull Requests und ergänzte Issues. Beim Zwischenreview am 02.12. wurde SEC-01 identifiziert; ich priorisierte zunächst die Dokumentation. Ein Abruf eines angenommenen Konfigurationspfads scheiterte (404); die KI darf daraus nicht auf das Fehlen der Konfiguration schliessen. Im V2-Sicherheitsaudit vom 16.–21.12. unterstützte die KI die strukturierte Überprüfung, Umsetzung von Korrekturen und Regressionstests; die manuellen DEV-/DEMO-Prüfungen und die separate Hosting-/Provider-Kontrolle wurden durch mich bestätigt. Beim ER-Diagramm wurde die Differenz zwischen den 35 im Code verwendeten und 30 im Referenzschema enthaltenen Collections festgestellt und ausdrücklich dokumentiert, ohne die Datenbank zu verändern. Bis 21.12. sind alle fünf projektinternen Anleitungen mit Anwendungen belegt. [KI-Arbeitsprozess und Fallreflexion](docs/entwicklung/KI-Arbeitsprozess.md) und [Sicherheitsaudit](docs/entwicklung/Sicherheitsaudit.md) dokumentieren Ergebnisse, Fehler und Grenzen. Die dokumentierte Nutzung des GitHub-Connectors ist kein Nachweis eines eigenen MCP-Servers. Die am 21.12. bestätigten [Lessons Learned](docs/entwicklung/Definition-of-Done.md) entsprechen meiner persönlichen Reflexion; die eigenständige Schlussüberarbeitung erfolgt vor der Freigabe.

Die KI-Unterstützung ermöglichte mir eine schnelle Einarbeitung in den technischen Stack und die Umsetzung eines umfangreichen, fachlich zusammenhängenden Prototyps. Besonders hilfreich waren für mich die iterative Fehlersuche, die Übersetzung fachlicher Anforderungen in technische Lösungsansätze und die Ergänzung von Testfällen.

Gleichzeitig stellte ich fest, dass KI-generierte Vorschläge nicht automatisch korrekt, vollständig oder sicher sind. Änderungen können bestehende Abläufe beeinträchtigen, Randfälle übersehen oder nicht zum aktuellen Repository-Stand passen. Auch bei der Dokumentation besteht das Risiko, geplante Funktionen mit implementierten oder getesteten Funktionen zu verwechseln.

Ein konkretes Beispiel ist die Korrektur der Grössenbezeichnungen im Inventur-PDF (Issue #21). Ich stellte die Abweichung bei der manuellen Prüfung fest. Anschliessend erfolgten die KI-gestützte Analyse und Korrektur sowie die erneute Prüfung. Der Vorgang verdeutlicht den Nutzen der Kombination aus KI-Unterstützung und menschlicher Kontrolle.

Die KI reduziert für mich den Aufwand für die Erstellung von Lösungsentwürfen, ersetzt jedoch weder fachliches Verständnis noch reproduzierbare Tests. Die hohe Entwicklungsgeschwindigkeit erhöht zugleich den Bedarf an Regressionstests und konsistenter Dokumentation.

### 6.4 Abgrenzung der Eigenleistung

| Bereich | Meine Eigenleistung | KI-Unterstützung |
|---|---|---|
| Problemdefinition | Auswahl des realen Vereinsproblems und Einbringen praktischer Erfahrung | Strukturierung und Formulierung |
| Anforderungen | Fachliche Regeln, Prioritäten und gewünschte Abläufe festlegen | Konkretisierung, Ergänzungsvorschläge und Akzeptanzkriterien |
| Gestaltung | Auswahl, Bewertung und Anpassung der Entwürfe | Ideen, Personas, Visualisierungen und Mockup-Entwürfe |
| Architektur | Auswahl und Freigabe der technischen Lösung | Architekturvorschläge, Datenmodell und technische Erklärungen |
| Programmierung | Lokale Integration, Konfiguration, Ausführung und fachliche Beurteilung | Umfangreiche Codegenerierung, Überarbeitung und Fehleranalyse |
| Tests | Tatsächliche lokale Ausführung und manuelle Browser-Abnahme, Rückmeldung der Ergebnisse | Testentwürfe, automatisierter Testcode, interaktive Testlisten und Fehleranalyse |
| Projektorganisation | Priorisierung und Entscheidung über weitere Entwicklungsschritte | Issue-Analyse, Strukturierung und Dokumentationspflege |
| Dokumentation | Prüfung, Anpassung und Verantwortung für die Abgabe | Umfangreiche Textentwürfe, Tabellen, Artefakte und direkte README-Aktualisierungen |

Eine prozentuale Aufteilung zwischen menschlicher und KI-Leistung wird nicht vorgenommen, da hierfür keine belastbare Messgrundlage besteht. Meine Eigenleistung liegt insbesondere in der fachlichen Steuerung, der Integration, der tatsächlichen Überprüfung und der Verantwortung für die getroffenen Entscheidungen. Die umfangreiche KI-generierte technische und schriftliche Arbeit wird ausdrücklich deklariert.

### 6.5 Qualitätssicherung und Überprüfung der KI-Ergebnisse

KI-generierter Code wird anhand statischer Prüfungen, automatisierter Unit- und Integrationstests sowie manueller System- und Abnahmetests beurteilt. ChatGPT unterstützt sowohl die Erstellung des Codes als auch der Testfälle. Deshalb sind automatisierte Tests allein kein unabhängiger Nachweis für die vollständige fachliche Korrektheit.

Ich führe die manuellen System- und Abnahmetests selbst aus. Die Ergebnisse werden erst nach meiner dokumentierten Bestätigung als bestanden geführt. Historisch rekonstruierte Testbeschreibungen werden gekennzeichnet. Die unabhängige Usability-Evaluation ergänzt diese funktionalen Prüfungen.

**Automatisierter Nachweis V2 (21.12.2026, [CI #2154](https://github.com/JenSusann/ClubMatiq/actions/runs/50795031176), Commit `61f6917`):**

| Testart | Bestanden | Übersprungen |
|---|---:|---:|
| Unit-Tests | 5'505 | 0 |
| Integrationstests | 3'472 | 5 |
| Unit und Integration gesamt | 8'977 | 5 |
| DEV-Seed-Sicherheitstests (separater Job) | 5 | 0 |

Svelte-Check: 0 Fehler, 0 Warnungen. Kombinierte Coverage: 97,31 % Statements, 95,32 % Branches, 96,18 % Functions und 98,73 % Lines; alle vier Quality Gates von mindestens 95 % bestanden. Build, Abhängigkeits- und Secret-/Git-Historien-Audit erfolgreich. Der V2-Entwicklungslauf hat keinen Release veröffentlicht. Historischer Release-Nachweis V1.0.0 vom 02.12.2026: 6'071 bestandene Unit- und Integrationstests. [Qualitätsnachweise](docs/testing/Qualitaetsnachweise.md).

**Automatisierter Release-Nachweis V2 (23.12.2026, [Release-CI #2161](https://github.com/JenSusann/ClubMatiq/actions/runs/51310904635), Tag `v2.0.0`, Commit `01bae1d`):**

| Testart | Bestanden | Übersprungen |
|---|---:|---:|
| Unit-Tests | 5'512 | 0 |
| Integrationstests | 3'472 | 5 |
| Unit und Integration gesamt | 8'984 | 5 |
| DEV-Seed-Sicherheitstests (separater Job) | 5 | 0 |

Svelte-Check 0 Fehler/0 Warnungen; kombinierte Coverage 97,31 % Statements, 95,32 % Branches, 96,18 % Functions, 98,73 % Lines. [Main-CI #2160](https://github.com/JenSusann/ClubMatiq/actions/runs/51309792049) und [Release-CI #2161](https://github.com/JenSusann/ClubMatiq/actions/runs/51310904635) bestanden; der Release enthält alle drei Coverage-Archive. Keine neue manuelle Testausführung abgeleitet.

**Manuelle Abnahmen und Evaluation (historischer Stand 22.12.2026):** Der historische Teilstand vom 27.11. umfasst 463/463 quantifizierte manuelle Issue-Prüfungen und separat 32/32 Demo-Prüfungen; diese Zahlen sind keine Gesamtzählung. V1.0.0: 13/13 DEMO und 15/15 PROD; V1.0.1: 12/12 Prüfungen des Lieferantenbestellungs-Hotfixes. Für V2 sind u. a. ST-76 (22/22 historische Feature-Abnahme), ST-79 (10/10 DEV), ST-72 (21/21 DEV inkl. Nachprüfung), ST-126 (9/9 DEV), ST-88 (19/20 DEV; produktiver Worker offen), ST-99 (28/28 DEV), ST-206 (20/20 DEV), ST-208 (13/13 DEV), ST-212 (7/7 DEV; Nachprüfung ST-212-05 offen), ST-215 (9/9 DEV), HC-01–11 (11/11) und die strikten HTTP-Audits (DEV und DEMO je 7/7) dokumentiert. Die Ergebnisse beruhen teilweise auf schriftlichen Sammelbestätigungen und unterschiedlichen Softwareständen; keine addierte Gesamtquote. Die externe Evaluation mit zwei Testpersonen vom 16.12. bleibt getrennt, ebenso die am 22.12. noch ausstehenden finalen DEV-/DEMO-/PROD-Prüfungen, HC-12 und die neue DEV-Banner-Sichtprüfung.

**Freigabebestätigung 23.12.2026:** Am 23.12.2026 wurden persönliche Dokumentationsfreigabe, finale DEV-/DEMO-Nachprüfungen (HC-12, ST-212-05, ST-ENV-01/02, Footer 2.0.0) sowie Backup-/Rollback-, Index- und Mail-/Reset-Vorbereitung auf die gebündelte Rückfrage mit «ja» bestätigt. Die Bestätigung ist im Release-PR als Sammelnachweis dokumentiert; keine einzelnen Messwerte, Backup-Artefakte oder Deployment-IDs wurden vorgelegt. Die Netlify-Veröffentlichungen auf `main@01bae1d` sind durch die am 23.12.2026 bereitgestellten Screenshots belegt: [PROD](https://clubmatiq.netlify.app) 11:43 MEZ, [DEMO](https://clubmatiq-demo.netlify.app) 11:45 MEZ; automatische Builds in beiden Projekten gestoppt. Nach Korrektur der produktiven Reset-URL und einem erfolgreichen erneuten Build bestätigte die Verfasserin am 23.12.2026 die produktiven Smoke-Tests einschliesslich ST-ENV-03 und ST-88-18 als bestanden. Die Reset-E-Mail um 12:12 MEZ, das Reset-Formular und die Sicherheitsbenachrichtigung um 12:13 MEZ vom 23.12. wurden mit anonymisierten Bildnachweisen belegt; die weitere Funktionsprüfung wurde schriftlich bestätigt. Exakte Deployment-ID des erneuten Deployments und separate Worker-Logs wurden nicht übermittelt.

**Nachweise:** [System- und Abnahmetestprotokoll](docs/testing/System-Abnahmetestprotokoll.md) · [Testdateien](tests) · [Installation und Tests](docs/entwicklung/Installation.md)

### 6.6 Datenschutz, Sicherheit und Urheberrecht

Bei der KI-Nutzung sind insbesondere Vereins- und Mitgliederdaten, Zugangsdaten, API-Schlüssel, private Zertifikatsschlüssel und produktive Datenbankinhalte zu schützen. Für Entwicklungs- und Testzwecke sollen synthetische oder anonymisierte Daten verwendet werden. Vertrauliche Konfigurationswerte gehören weder in Prompts noch in öffentliche Dokumentation oder Git-Commits.

KI-generierter Code und Texte sind auf fachliche Korrektheit, Sicherheitsrisiken, mögliche Fremdinhalte und Lizenzanforderungen zu prüfen. Die eingesetzten Softwarebibliotheken sind in der [package.json](package.json) aufgeführt. Eine vollständige Lizenz-, Datenschutz- und Sicherheitsprüfung ist mit dieser Deklaration nicht nachgewiesen.

### 6.7 Nachvollziehbarkeit und Verantwortung

Die KI-Nutzung wird durch die vorliegende Deklaration, die GitHub-Historie, die Issues und die Testdokumentation nachvollziehbar gemacht. Diese Artefakte belegen Entwicklungsschritte und Ergebnisse, bilden jedoch nicht sämtliche historischen KI-Interaktionen vollständig ab.

Ich trage die Verantwortung für die fachliche Richtigkeit, die Auswahl und Übernahme der KI-Vorschläge, die Prüfung der Abgabeartefakte sowie die Einhaltung der geltenden Hochschulvorgaben. Vor der Abgabe sind die Deklaration, allfällige weitere eingesetzte KI-Werkzeuge und die formalen Anforderungen der ZHAW abschliessend abzugleichen.

## 7. Anhang [Optional]

### Dokumentenverzeichnis

Alle ergänzenden Dokumente an einer Stelle. Retrospektive Artefakte und Prüfvorlagen sind keine ausgeführten Tests.

#### Anforderungen

- [User Stories](docs/requirements/User-Stories.md) – Story-Katalog, INVEST, Akzeptanzkriterien.
- [User Story Map](docs/requirements/User-Story-Map.md) – Epics, Release-Schnitte, MoSCoW, Methodenbegründung.
- [Traceability](docs/requirements/Requirements-Traceability-Matrix.md) – Anforderungen, Tests und Pilotfeedback.

#### Konzeption

- [Nutzerzentrierung](docs/konzeption/Nutzerzentrierung-Journeys.md) – Personas, Journeys, Szenarien und Wettbewerbsanalyse.
- [Entwurf und Prozesse](docs/konzeption/Mockup-V1-Vergleich.md) – Mockup-Vergleich und Aktivitätsdiagramme.

#### Entwicklung

- [Installation und Systemübersicht](docs/entwicklung/Installation.md) – Einrichtung, Architektur, Datenbanken und Funktionen.
- [Architekturentscheidungen](docs/entwicklung/Architekturentscheidungen.md) – ADR und Risiken.
- [KI-Arbeitsprozess](docs/entwicklung/KI-Arbeitsprozess.md) – Agentic Coding, Skills und Fallreflexion.
- [Definition of Done](docs/entwicklung/Definition-of-Done.md) – Qualitätsregeln und Lessons Learned.

#### Qualität und Evaluation

- [Technische Qualitätsnachweise](docs/testing/Qualitaetsnachweise.md) – CI, Coverage und Sicherheitsreview.
- [Technischer Abnahmeplan](docs/testing/Technischer-Abnahmeplan.md) – geplante technische Prüfungen.
- [Usability-Evaluation](docs/testing/Usability-Testplan.md) – Aufgaben, Auswertung, SUS und Heuristik.
- [System-Abnahmetestprotokoll](docs/testing/System-Abnahmetestprotokoll.md) – tatsächliche dokumentierte Abnahmen.
- [Pilotbetrieb](docs/testing/Pilotbetrieb.md) – Betriebsabnahmen und Backup-Nachweis.

#### Betrieb und Releases

- [Roadmap](docs/releases/ROADMAP.md) – geplante Funktionen.
- [Changelog](docs/releases/CHANGELOG.md) – veröffentlichte Änderungen.
- [Release-Management](docs/releases/Release-Management.md) – Entwicklungs- und Freigabeprozess.
- [Release-Checkliste](docs/releases/Release-Checkliste.md) – Freigabekriterien.
- [Demo-Betrieb](docs/betrieb/Demo-Betrieb.md) – Demo-Umgebung.

#### Agentenanweisungen

- [AGENTS.md](AGENTS.md) – Projektregeln.
- [Dokumentationspflege](docs/agent-skills/dokumentation-pflegen/SKILL.md)
- [Issue-Bearbeitung](docs/agent-skills/issue-bearbeiten/SKILL.md)
- [Release-Vorbereitung](docs/agent-skills/release-vorbereiten/SKILL.md)
- [Security-Review](docs/agent-skills/security-review/SKILL.md)
- [Systemabnahme](docs/agent-skills/system-abnahme/SKILL.md)

Bedienungsanleitungen befinden sich in der integrierten Systemhilfe. Dieses Verzeichnis umfasst die ergänzenden Markdown-Dokumente des Repositorys.


### Projektartefakte

- **Testskript & Materialien:** [Usability-Testplan](docs/testing/Usability-Testplan.md).
- **Rohdaten/Auswertung:** Formale Nutzerevaluation noch offen; keine empirischen Rohdaten behauptet.

- [Crazy 8s](docs/images/crazy8s.png)
- [User Journey Map](docs/images/user-journey.png)
- [GitHub Issues](https://github.com/JenSusann/ClubMatiq/issues)
- [Problemraumanalyse](docs/konzeption/problemraumanalyse.pdf)
- [Proto-Personas, Skizzen und Entscheidungsreflexion](docs/konzeption/sketch-personas-entscheidung.pdf)
- [Interaktives Referenz-Mockup (PowerPoint)](docs/konzeption/ClubMatiq_Mockup.pptx)
- [UI-Prototyping – Aufgabe 10](docs/konzeption/ui-prototyping.pdf)
- **Noch ergänzen:** Screenshots des implementierten Prototyps, anonymisierte Testprotokolle, Auswertung und ggf. Demonstrationsvideo.

### Quellen und Urheberrecht

**Quellen:** Nachfolgende Übersicht; abschliessender Lizenzabgleich bleibt offen.

- [SvelteKit](https://svelte.dev/docs/kit/introduction) – Framework; Lizenz und Bedingungen der eingesetzten Version beachten.
- [Svelte](https://svelte.dev/docs/svelte/overview) – UI-Framework; Lizenz und Bedingungen der eingesetzten Version beachten.
- [MongoDB Node.js Driver](https://www.mongodb.com/docs/drivers/node/current/) – Datenbanktreiber; Lizenz und Bedingungen der eingesetzten Version beachten.
- [pdf-lib](https://github.com/Hopding/pdf-lib) – PDF-Erstellung/-Bearbeitung; Lizenz im jeweiligen Repository prüfen.
- [qrcode](https://www.npmjs.com/package/qrcode) – QR-Code-Erzeugung; Lizenz im jeweiligen Paket prüfen.
- [Cloudinary](https://cloudinary.com/) – Cloud-Dienst/SDK; Nutzungsbedingungen und Konfiguration prüfen.
- **Noch ergänzen:** konkret verwendete fremde Bilder, Icons, Texte, Codefragmente oder Designvorlagen mit jeweiliger Quelle und Lizenz. Ein Paket im `package.json` belegt nicht automatisch dessen tatsächliche Verwendung in jedem Modul.

#### Bibliotheken und Lizenzinventar

Stand 02.12.2026, Paketversion 1.0.0. Quelle: [package.json](package.json) und [package-lock.json](package-lock.json). Lizenzangaben sind Paketmetadaten, keine vollständige rechtliche Freigabe.

| Paket | Aufgelöste Version | Lizenz laut Lockfile | Bereich |
|---|---|---|---|
| argon2 | 0.45.2 | MIT | Laufzeit |
| cloudinary | 2.11.0 | MIT | Laufzeit |
| dotenv | 18.0.10 | BSD-2-Clause | Laufzeit |
| exceljs | 4.4.0 | MIT | Laufzeit |
| mongodb | 7.8.0 | Apache-2.0 | Laufzeit |
| nodemailer | 10.6.1 | MIT-0 | Laufzeit |
| pdf-lib | 1.17.1 | MIT | Laufzeit |
| qrcode | 1.5.4 | MIT | Laufzeit |
| @sveltejs/adapter-auto | 8.0.1 | MIT | Entwicklung |
| @sveltejs/adapter-netlify | 7.0.1 | MIT | Entwicklung |
| @sveltejs/kit | 3.2.0 | MIT | Entwicklung |
| @sveltejs/vite-plugin-svelte | 7.3.1 | MIT | Entwicklung |
| @types/node | 26.6.6 | MIT | Entwicklung |
| @types/nodemailer | 7.0.12 | MIT | Entwicklung |
| @types/qrcode | 1.5.6 | MIT | Entwicklung |
| @vitest/coverage-v8 | 5.1.1 | MIT | Entwicklung |
| istanbul-lib-coverage | 3.2.2 | BSD-3-Clause | Entwicklung |
| istanbul-lib-report | 3.0.1 | BSD-3-Clause | Entwicklung |
| istanbul-reports | 3.2.0 | BSD-3-Clause | Entwicklung |
| svelte | 5.57.3 | MIT | Entwicklung |
| svelte-check | 4.7.8 | MIT | Entwicklung |
| typescript | 6.0.3 | Apache-2.0 | Entwicklung |
| vite | 8.3.7 | MIT | Entwicklung |
| vitest | 5.1.1 | MIT | Entwicklung |

Die 376 Paketeinträge (inklusive transitiver und optionaler Abhängigkeiten) sind im Lockfile nachvollziehbar. `buffers` enthält dort keine Lizenzangabe; Original-Lizenzdatei prüfen. Bei MPL-2.0 und Mehrfachlizenzangaben die konkreten Weitergabepflichten prüfen. Lizenztexte und Copyright-Hinweise bei Weitergabe berücksichtigen. Keine vollständige Prüfung der Original-Lizenztexte erfolgt.

#### Externe Dienste und methodische Quellen

- Netlify, MongoDB Atlas, Cloudinary, Resend und Microsoft Graph: Dienstbedingungen getrennt von SDK-Lizenzen prüfen; SMTP ist ein Protokoll.
- [Methodische Grundlagen und Wettbewerbsquellen](docs/konzeption/Nutzerzentrierung-Journeys.md), [Anforderungsmethoden](docs/requirements/User-Story-Map.md) und [Evaluationsmethoden](docs/testing/Usability-Testplan.md).
- KI-Unterstützung: Kapitel 6; Herkunft fremder Codefragmente und Medien separat prüfen. KI-Erzeugung allein belegt keine Rechtefreiheit.
- Eigene Projektlizenz: Abruf einer Datei `LICENSE` ergab 404; keine Open-Source-Freigabe unterstellen. Entscheid über die Projektlizenz und Prüfung weiterer Lizenzdateinamen offen.

**V2-Entwicklungsstand:** [DEV-Testdaten und Seed-Sicherheitsprüfungen (#145)](docs/testing/DEV-Seed.md).

**V2 – Benutzerdefinierte Rollen (#99, DEV-Abnahme abgeschlossen):** [Architektur und Rollen-Audit](docs/entwicklung/Architekturentscheidungen.md#rollen-audit-99--101--entwicklungsnachweis) · [DEV-Vorbereitung und Bedienung](docs/testing/DEV-Seed.md#eigene-rollen--dev-abnahme-und-bedienung) · [Abnahmekatalog ST-99](docs/testing/System-Abnahmetestprotokoll.md#v2--issue-99-benutzerdefinierte-rollen). Keine produktive Freigabe.


## V2 – Mitgliederverwaltung (#72)

### Mitglieder erfassen und bearbeiten

Unter **Stammdaten → Mitglieder** können Administratoren neben dem ClubDesk-Import auch Mitglieder direkt erfassen. Vor- und Nachname sind Pflichtfelder. Anrede, Adresse, PLZ, Ort und aktive Riegen können ergänzt werden. Manuelle Mitglieder benötigen keine ClubDesk-ID.

Bei identischen Namen erscheint vor der Anlage eine Dublettenwarnung. Nur wenn es sich tatsächlich um unterschiedliche Personen handelt, sollte die separate Anlage bestätigt werden.

Manuelle Mitglieder können bearbeitet, deaktiviert und reaktiviert werden. Die Deaktivierung erhält die bisherige Historie. Ein erneuter ClubDesk-Import soll manuelle Mitglieder nicht überschreiben.

### Erstbezugsansprüche

Die Mitgliederübersicht zeigt pro Anspruchsgruppe den aktuellen Status:

- **Verfügbar:** Das Mitglied erfüllt die Anspruchsvoraussetzungen und hat den Erstbezug noch nicht beansprucht.
- **Beansprucht:** Ein Erstbezug wurde bereits über einen Verkauf oder manuell erfasst.
- **Nicht anspruchsberechtigt:** Die aktuellen Voraussetzungen sind nicht erfüllt.

Mit dem Erstbezugsfilter können Mitglieder nach diesen Statuswerten gesucht werden.

#### Historischen Erstbezug erfassen

1. Mitglied suchen.
2. Beim verfügbaren Anspruch **Als beansprucht markieren** wählen.
3. Sicherheitsabfrage bestätigen.

Es wird kein Verkauf, keine Rechnung und keine Lagerbewegung erzeugt. Der Anspruch wird für zukünftige Verkäufe als beansprucht geführt. Die Änderung wird mit Datum und Benutzer protokolliert.

#### Erstbezug freigeben

Bei einem beanspruchten Anspruch ohne zugeordneten aktiven Verkauf **Freigeben** wählen und bestätigen. Besteht ein aktiver Verkauf, muss dieser zuerst über den vorgesehenen Verkaufskorrekturprozess korrigiert werden.

Die Freigabe verändert weder Lagerbestände noch Rechnungen. Die aktuelle Riegenzuordnung und Rabattregel bestimmen weiterhin, ob ein freigegebener Anspruch tatsächlich verfügbar ist.

### Berechtigungen

Die Verwaltung erfordert das Recht `mitglieder:verwalten`. Mitglieder und Ansprüche sind auf den eigenen Verein beschränkt.

### Technische Inbetriebnahme

Vor der erstmaligen Anlage mehrerer manueller Mitglieder muss der bisherige eindeutige ClubDesk-Index durch den partiellen eindeutigen Index ersetzt werden. Die Migration zuerst in DEV prüfen. Keine produktive Migration ohne Backup und Freigabe.

Siehe auch [Abnahmetestprotokoll ST-72](docs/testing/System-Abnahmetestprotokoll.md#abnahmetestprotokoll--issue-72).

Stand 23.12.2026: V2.0.0 auf GitHub veröffentlicht; alle zwölf Entwicklungsissues geschlossen und als Released gekennzeichnet. Produktive Betriebsabnahme am 23.12.2026 bestätigt.


## V2.0.0 – aktueller Abschlussstand (23.12.2026)

V1.0.1 ist in V2 integriert. Alle zwölf V2-Entwicklungsissues sind geschlossen und tragen das Label Released. Persönliche Freigabe im [PR #304](https://github.com/JenSusann/ClubMatiq/pull/304) dokumentiert; Merge nach main am 23.12.2026 in `01bae1d`, [Main-CI #2160](https://github.com/JenSusann/ClubMatiq/actions/runs/51309792049) und [Release-CI #2161](https://github.com/JenSusann/ClubMatiq/actions/runs/51310904635) erfolgreich; [GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0) um 11:37 MEZ veröffentlicht. PROD und DEMO auf `main@01bae1d` um 11:43 bzw. 11:45 MEZ publiziert (Netlify-Screenshots, Builds gestoppt). Die [Roadmap](docs/releases/ROADMAP.md) enthält die offenen Zielversionen bis V5.0.0; [Release-Checkliste](docs/releases/Release-Checkliste.md) und Systemabnahme unterscheiden Veröffentlichung, Betrieb und ZHAW-Abgabe.

Die Dokumentation wird versionsübergreifend gepflegt. Historische Nachweise bleiben in den bestehenden Dateien erhalten. Zentrale Einstiege: [Systemabnahme](docs/testing/System-Abnahmetestprotokoll.md), [technischer Abnahmeplan](docs/testing/Technischer-Abnahmeplan.md), [Usability-Testplan](docs/testing/Usability-Testplan.md), [Qualitätsnachweise](docs/testing/Qualitaetsnachweise.md), [Traceability](docs/requirements/Requirements-Traceability-Matrix.md) und [Release- und Abgabecheckliste](docs/releases/Release-Checkliste.md). Das Hilfe-Center ist in DEV abgenommen (HC-01–11). Sicherheits-Audit #41 gemäss technischer Prüfung und manueller Sammelbestätigung abgeschlossen; finale DEV-/DEMO-Nachprüfungen sind am 23.12. gesammelt bestätigt; die produktiven Smoke-Tests einschliesslich ST-ENV-03 und ST-88-18 sind am 23.12. bestätigt. Genaue Netlify-Deployment-IDs, separate Worker-Logs und vollständige quantitative Nachweise der externen Evaluation bleiben separat.
