# User Stories, INVEST und Akzeptanzkriterien – ClubMatiq

Stand: 23.12.2026 (GitHub-Veröffentlichung; Story-Inhalte und Zielversionen vom 22.12. unverändert). Nachträgliche methodische Aufbereitung der bestehenden Anforderungen (ursprünglicher Katalog 01.12.2026). GitHub-Issues bleiben führend; US-Nummer entspricht Issue-Nummer. Rollen sind fachliche Perspektiven und keine Zusage technischer Rechte. Zielversion und Issue-Status wurden mit GitHub abgeglichen; ein geschlossenes Issue bedeutet nicht automatisch eine produktive Freigabe. V1.0.1 und [GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0) sind veröffentlicht. V2.0.0 mit 12 geschlossenen und als Released gekennzeichneten Entwicklungsissues ist der vorgesehene ZHAW-Abgabestand; produktive Smoke-Tests am 23.12.2026 bestätigt; Abgabe separat. Ab V2.1.0 sind die Funktionen für die Weiterentwicklung nach der Abgabe vorgesehen.

## Story-Katalog

159 Stories: bisherige 95 sowie 64 ergänzte Stories aus V2, Evaluation und weiterer Roadmap. Technische Querschnittsanforderungen wie #145 sind ausdrücklich als Entwicklungsperspektive dokumentiert.

| ID | Aktivität | User Story | Zielversion | Issue-Status |
|---|---|---|---|---|
| US-8 ([#8](https://github.com/JenSusann/ClubMatiq/issues/8)) | Inventar und Inventur | Als Vereinsverantwortliche möchte ich die wichtigsten Inventarinformationen auf einer zentralen Übersicht sehen, damit ich schnell zu meinen Verwaltungsaufgaben gelange. | v1.0.0 | closed |
| US-9 ([#9](https://github.com/JenSusann/ClubMatiq/issues/9)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Inventarartikel erfassen und bearbeiten, damit die Artikeldaten aktuell bleiben. | v1.0.0 | closed |
| US-10 ([#10](https://github.com/JenSusann/ClubMatiq/issues/10)) | Inventar und Inventur | Als Materialverantwortliche möchte ich aktuelle Lagerbestände einsehen, damit ich verfügbare Mengen kenne. | v1.0.0 | closed |
| US-11 ([#11](https://github.com/JenSusann/ClubMatiq/issues/11)) | Inventar und Inventur | Als Materialverantwortliche möchte ich eine Inventur erstellen und Ist-Mengen erfassen, damit ich Soll- und Ist-Bestände vergleichen kann. | v1.0.0 | closed |
| US-12 ([#12](https://github.com/JenSusann/ClubMatiq/issues/12)) | Inventar und Inventur | Als Materialverantwortliche möchte ich eine Inventur abschliessen, damit die gezählten Mengen als aktuelle Bestände übernommen werden. | v1.0.0 | closed |
| US-13 ([#13](https://github.com/JenSusann/ClubMatiq/issues/13)) | Verein und Zugang | Als Vereinsverantwortliche möchte ich meinen Verein registrieren, damit ich ClubMatiq für meinen Verein nutzen kann. | v1.0.0 | closed |
| US-14 ([#14](https://github.com/JenSusann/ClubMatiq/issues/14)) | Verein und Zugang | Als Benutzerin möchte ich mich anmelden und abmelden, damit ich auf meine geschützten Vereinsfunktionen zugreifen kann. | v1.0.0 | closed |
| US-15 ([#15](https://github.com/JenSusann/ClubMatiq/issues/15)) | Verein und Zugang | Als Administratorin möchte ich Benutzerkonten meines Vereins verwalten, damit nur berechtigte Personen Zugang zu den für sie vorgesehenen Funktionen erhalten. | v1.0.0 | closed |
| US-16 ([#16](https://github.com/JenSusann/ClubMatiq/issues/16)) | Verein und Zugang | Als Administratorin möchte ich Benutzern passende Rollen zuweisen, damit sie nur die für ihre Aufgaben vorgesehenen Funktionen nutzen können. | v1.0.0 | closed |
| US-18 ([#18](https://github.com/JenSusann/ClubMatiq/issues/18)) | Inventar und Inventur | Als Materialverantwortliche möchte ich abgeschlossene Inventuren begründet korrigieren, damit nachträglich erkannte Zählfehler nachvollziehbar berichtigt werden. | v1.0.0 | closed |
| US-19 ([#19](https://github.com/JenSusann/ClubMatiq/issues/19)) | Inventar und Inventur | Als Materialverantwortliche möchte ich fehlerhafte Inventuren stornieren, damit unrichtige Bestandsbuchungen rückgängig gemacht werden. | v1.0.0 | closed |
| US-20 ([#20](https://github.com/JenSusann/ClubMatiq/issues/20)) | Inventar und Inventur | Als Materialverantwortliche möchte ich die Inventurhistorie einsehen, damit ich frühere Zählungen und Änderungen nachvollziehen kann. | v1.0.0 | closed |
| US-21 ([#21](https://github.com/JenSusann/ClubMatiq/issues/21)) | Inventar und Inventur | Als Kassiererin möchte ich Inventurberichte herunterladen, damit ich die Ergebnisse archivieren und für die Buchhaltung nutzen kann. | v1.0.0 | closed |
| US-32 ([#32](https://github.com/JenSusann/ClubMatiq/issues/32)) | Verein und Zugang | Als Administratorin möchte ich meine Verwaltungsfunktionen zentral erreichen, damit ich administrative Aufgaben schnell erledigen kann. | v1.0.0 | closed |
| US-33 ([#33](https://github.com/JenSusann/ClubMatiq/issues/33)) | Ausleihe und QR | Als Leiterin möchte ich einen Artikel-QR-Code scannen, damit ich direkt die zugehörigen Artikelinformationen finde. | v1.0.0 | closed |
| US-34 ([#34](https://github.com/JenSusann/ClubMatiq/issues/34)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich Vereinskleiderverkäufe und Bestellungen erfassen und verrechnen, damit ich die Kleiderbörse nachvollziehbar abwickeln kann. | v1.0.0 | closed |
| US-35 ([#35](https://github.com/JenSusann/ClubMatiq/issues/35)) | Inventar und Inventur | Als Kassiererin möchte ich den Inventarwert ermitteln, damit ich die Jahresrechnung vorbereiten kann. | v1.0.0 | closed |
| US-36 ([#36](https://github.com/JenSusann/ClubMatiq/issues/36)) | Inventar und Inventur | Als Leiterin möchte ich beschädigtes oder fehlendes Material melden, damit die Materialverantwortliche den Bedarf bearbeiten kann. | v1.0.0 | closed |
| US-37 ([#37](https://github.com/JenSusann/ClubMatiq/issues/37)) | Inventar und Inventur | Als Leiterin möchte ich Material nach Artikel und Lagerort suchen, damit ich benötigtes Material schnell finde. | v1.0.0 | closed |
| US-44 ([#44](https://github.com/JenSusann/ClubMatiq/issues/44)) | Ausleihe und QR | Als Materialverantwortliche möchte ich Materialausleihen und Rückgaben erfassen, damit ich jederzeit nachvollziehen kann, welches Material ausgeliehen ist. | v1.0.0 | closed |
| US-45 ([#45](https://github.com/JenSusann/ClubMatiq/issues/45)) | Verein und Zugang | Als Administratorin möchte ich bestehende Mitgliederdaten aus ClubDesk importieren, damit ich Mitglieder ohne doppelte Datenerfassung für Vereinsprozesse auswählen kann. | v1.0.0 | closed |
| US-46 ([#46](https://github.com/JenSusann/ClubMatiq/issues/46)) | Kleider und Beschaffung | Als Materialverantwortliche möchte ich Bestellungen nach Lieferanten zusammenfassen, damit ich Vereinskleider gezielt beschaffen kann. | v1.0.0 | closed |
| US-47 ([#47](https://github.com/JenSusann/ClubMatiq/issues/47)) | Kleider und Beschaffung | Als Materialverantwortliche möchte ich Lieferantenbestellungen als PDF herunterladen, damit ich sie an Lieferanten übermitteln kann. | v1.0.0 | closed |
| US-48 ([#48](https://github.com/JenSusann/ClubMatiq/issues/48)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich Bestellungen ganz oder teilweise stornieren, damit nicht mehr benötigte Positionen und bereits verrechnete Beträge korrekt berücksichtigt werden. | v1.0.0 | closed |
| US-49 ([#49](https://github.com/JenSusann/ClubMatiq/issues/49)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich vergangene Vereinskleiderverkäufe einsehen, damit ich Bestellungen und Verkäufe nachvollziehen kann. | v1.0.0 | closed |
| US-50 ([#50](https://github.com/JenSusann/ClubMatiq/issues/50)) | Inventar und Inventur | Als Vereinsverantwortliche möchte ich relevante Kennzahlen und Schnellzugriffe sehen, damit ich dringende Aufgaben erkenne. | v1.0.0 | closed |
| US-51 ([#51](https://github.com/JenSusann/ClubMatiq/issues/51)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Bestandsbewegungen eines Artikels nachvollziehen, damit ich Bestandsänderungen erklären kann. | v1.0.0 | closed |
| US-52 ([#52](https://github.com/JenSusann/ClubMatiq/issues/52)) | Inventar und Inventur | Als Kassiererin möchte ich Inventar- und Bewertungsdaten exportieren, damit ich sie für die Buchhaltung weiterverwenden kann. | v1.0.0 | closed |
| US-56 ([#56](https://github.com/JenSusann/ClubMatiq/issues/56)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Mindestbestände festlegen und überwachen, damit ich Materialengpässe rechtzeitig erkenne. | v1.0.0 | closed |
| US-61 ([#61](https://github.com/JenSusann/ClubMatiq/issues/61)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich einzelne Bestellstornierungen einsehen, damit ich Teil- und Vollstornierungen nachvollziehen kann. | v1.0.0 | closed |
| US-62 ([#62](https://github.com/JenSusann/ClubMatiq/issues/62)) | Verein und Zugang | Als Administratorin möchte ich Benutzer ohne E-Mail-Einladung anlegen, damit ich auch ohne Mailversand Zugänge bereitstellen kann. | v1.0.0 | closed |
| US-63 ([#63](https://github.com/JenSusann/ClubMatiq/issues/63)) | Verein und Zugang | Als Administratorin möchte ich die Versandmethode meines Vereins konfigurieren, damit Vereinsnachrichten über den vorgesehenen Maildienst versendet werden. | v1.0.0 | closed |
| US-64 ([#64](https://github.com/JenSusann/ClubMatiq/issues/64)) | Verein und Zugang | Als Administratorin möchte ich offene Einladungen widerrufen und unbenutzte Konten löschen, damit ich nicht benötigte Zugänge bereinigen kann. | v1.0.0 | closed |
| US-66 ([#66](https://github.com/JenSusann/ClubMatiq/issues/66)) | Inventar und Inventur | Als Materialverantwortliche möchte ich das Lagerbewegungsjournal als Excel-Datei exportieren, damit ich Bestandsbewegungen weiter auswerten kann. | v1.0.0 | closed |
| US-67 ([#67](https://github.com/JenSusann/ClubMatiq/issues/67)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Artikel über die Stammdatenverwaltung erfassen, damit ich die Artikelpflege an einem zentralen Ort finde. | Ohne Versionsmeilenstein | closed |
| US-68 ([#68](https://github.com/JenSusann/ClubMatiq/issues/68)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich Bestellungen mit noch offenen Preisen verbindlich erfassen, damit ich auch vor der definitiven Preisfestlegung Bestellungen entgegennehmen kann. | v1.0.0 | closed |
| US-69 ([#69](https://github.com/JenSusann/ClubMatiq/issues/69)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich bereits übergebene Vereinskleider retournieren, damit Bestände und finanzielle Korrekturen nachvollziehbar bleiben. | v1.0.0 | closed |
| US-70 ([#70](https://github.com/JenSusann/ClubMatiq/issues/70)) | Finanzen | Als Kassiererin möchte ich erledigte Gutschriften und Rückerstattungen dokumentieren, damit ich offene Rückzahlungen zuverlässig erkenne. | v1.0.0 | closed |
| US-71 ([#71](https://github.com/JenSusann/ClubMatiq/issues/71)) | Verein und Zugang | Als Administratorin möchte ich importierte ClubDesk-Gruppen vereinsinternen Riegen zuordnen, damit Mitglieder automatisch korrekt zugewiesen werden und riegespezifische Funktionen genutzt werden können. | v1.0.0 | closed |
| US-72 ([#72](https://github.com/JenSusann/ClubMatiq/issues/72)) | Verein und Zugang | Als Administratorin möchte ich Mitglieder manuell erfassen, damit ich die Mitgliederfunktionen auch ohne ClubDesk nutzen kann. | v2.0.0 | closed |
| US-73 ([#73](https://github.com/JenSusann/ClubMatiq/issues/73)) | Ausleihe und QR | Als Leiterin möchte ich nach dem Scannen eines Artikel-QR-Codes direkt eine Ausleihe oder Rückgabe starten, damit ich Material ohne zusätzliche Navigation verwalten kann. | v2.2.0 | open |
| US-74 ([#74](https://github.com/JenSusann/ClubMatiq/issues/74)) | Kleider und Beschaffung | Als Materialverantwortliche möchte ich eine Packliste für offene Kleiderbestellungen erstellen, damit ich die richtigen Artikel pro Person bereitstellen kann. | v2.3.0 | open |
| US-75 ([#75](https://github.com/JenSusann/ClubMatiq/issues/75)) | Kleider und Beschaffung | Als Materialverantwortliche möchte ich nachvollziehbare Nachbestellvorschläge erhalten, damit ich Engpässe rechtzeitig vermeiden kann. | v2.1.0 | open |
| US-76 ([#76](https://github.com/JenSusann/ClubMatiq/issues/76)) | Verein und Zugang | Als Administratorin möchte ich Vereinsangaben und Logo selbst verwalten, damit die Anwendung und Dokumente meinen Verein korrekt repräsentieren. | v2.0.0 | closed |
| US-77 ([#77](https://github.com/JenSusann/ClubMatiq/issues/77)) | Kleider und Beschaffung | Als Käuferin möchte ich eine Bestellbestätigung erhalten, damit ich meine Bestellung nachvollziehen kann. | v3.0.0 | open |
| US-78 ([#78](https://github.com/JenSusann/ClubMatiq/issues/78)) | Ausleihe und QR | Als Materialverantwortliche möchte ich automatische Erinnerungen an Rückgaben und Kleiderabholungen versenden lassen, damit ich weniger manuell nachfragen muss. | v3.0.0 | open |
| US-79 ([#79](https://github.com/JenSusann/ClubMatiq/issues/79)) | Verein und Zugang | Als Kassiererin möchte ich auf die für meine Finanzaufgaben erforderlichen Funktionen zugreifen, damit ich die Vereinsbuchhaltung ohne administrative Rechte erledigen kann. | v2.0.0 | closed |
| US-80 ([#80](https://github.com/JenSusann/ClubMatiq/issues/80)) | Ausleihe und QR | Als Materialverantwortliche möchte ich überfällige Ausleihen erkennen, damit ich ausstehende Rückgaben gezielt nachverfolgen kann. | v2.2.0 | open |
| US-81 ([#81](https://github.com/JenSusann/ClubMatiq/issues/81)) | Ausleihe und QR | Als Materialverantwortliche möchte ich kostenpflichtige Ausleihen an externe Vereine erfassen, damit ich Vermietungen und Gebühren nachvollziehen kann. | v2.2.0 | open |
| US-82 ([#82](https://github.com/JenSusann/ClubMatiq/issues/82)) | Inventar und Inventur | Als Materialverantwortliche möchte ich vorhandene Artikel als Vorlage duplizieren, damit ich ähnliche Artikel schneller erfassen kann. | v2.1.0 | open |
| US-83 ([#83](https://github.com/JenSusann/ClubMatiq/issues/83)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Lagerortwechsel dokumentieren, damit ich den Standort und die Verschiebung von Material nachvollziehen kann. | v2.1.0 | open |
| US-84 ([#84](https://github.com/JenSusann/ClubMatiq/issues/84)) | Ausleihe und QR | Als Materialverantwortliche möchte ich QR-Code-Etiketten für mehrere Artikel gemeinsam drucken, damit ich das Inventar effizient beschriften kann. | v2.2.0 | open |
| US-85 ([#85](https://github.com/JenSusann/ClubMatiq/issues/85)) | Inventar und Inventur | Als Leiterin möchte ich Bilder von Inventarartikeln ansehen, damit ich benötigtes Material leichter identifizieren kann. | v2.1.0 | open |
| US-86 ([#86](https://github.com/JenSusann/ClubMatiq/issues/86)) | Finanzen | Als Kassiererin möchte ich offene Forderungen und Rückerstattungen zentral sehen, damit ich ausstehende Zahlungen gezielt bearbeiten kann. | v2.3.0 | open |
| US-87 ([#87](https://github.com/JenSusann/ClubMatiq/issues/87)) | Kleider und Beschaffung | Als Mitglied möchte ich Vereinskleider selbst online bestellen, damit ich meine Bestellung unabhängig von einer Kleiderbörse aufgeben kann. | v2.3.0 | open |
| US-88 ([#88](https://github.com/JenSusann/ClubMatiq/issues/88)) | Verein und Zugang | Als Benutzerin möchte ich mein vergessenes Passwort selbst zurücksetzen, damit ich ohne Unterstützung wieder auf mein Konto zugreifen kann. | v2.0.0 | closed |
| US-89 ([#89](https://github.com/JenSusann/ClubMatiq/issues/89)) | Inventar und Inventur | Als Materialverantwortliche möchte ich mehrere Inventarartikel gemeinsam bearbeiten, damit ich wiederkehrende Änderungen schneller vornehmen kann. | v2.1.0 | open |
| US-90 ([#90](https://github.com/JenSusann/ClubMatiq/issues/90)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Materialabgänge begründet erfassen, damit Bestände und Inventarwerte nachvollziehbar bleiben. | v2.1.0 | open |
| US-91 ([#91](https://github.com/JenSusann/ClubMatiq/issues/91)) | Ausleihe und QR | Als Mitglied möchte ich freigegebenes Material selbst ausleihen oder anfragen, damit ich benötigtes Vereinsmaterial unkompliziert nutzen kann. | v3.0.0 | open |
| US-92 ([#92](https://github.com/JenSusann/ClubMatiq/issues/92)) | Kleider und Beschaffung | Als Mitglied möchte ich einen Umtausch bereits erhaltener Vereinskleider beantragen, damit ich einen passenden Ersatz erhalten kann. | v2.3.0 | open |
| US-93 ([#93](https://github.com/JenSusann/ClubMatiq/issues/93)) | Kleider und Beschaffung | Als Mitglied möchte ich gebrauchte Vereinskleider innerhalb meines Vereins anbieten und finden, damit diese weiterverwendet werden können. | v3.0.0 | open |
| US-94 ([#94](https://github.com/JenSusann/ClubMatiq/issues/94)) | Finanzen | Als Kassiererin möchte ich überfällige Rechnungen automatisch mahnen lassen, damit ich offene Forderungen mit weniger manuellem Aufwand nachverfolgen kann. | v2.3.0 | open |
| US-95 ([#95](https://github.com/JenSusann/ClubMatiq/issues/95)) | Finanzen | Als Kassiererin möchte ich Belegnummernkreise an die Vereinsbuchhaltung anpassen, damit Rechnungen und Gutschriften eindeutig zugeordnet werden können. | v3.0.0 | open |
| US-96 ([#96](https://github.com/JenSusann/ClubMatiq/issues/96)) | Inventar und Inventur | Als Kassiererin möchte ich Abschreibungen und Restwerte langlebiger Artikel ermitteln, damit ich den Jahresabschluss vorbereiten kann. | v2.3.0 | open |
| US-97 ([#97](https://github.com/JenSusann/ClubMatiq/issues/97)) | Finanzen | Als Kassiererin möchte ich Umsatz, Einkaufskosten und Verkaufsmargen auswerten, damit ich die Wirtschaftlichkeit des Kleiderverkaufs beurteilen kann. | v2.3.0 | open |
| US-98 ([#98](https://github.com/JenSusann/ClubMatiq/issues/98)) | Inventar und Inventur | Als Leiterin möchte ich Materialbedarf zur Freigabe einreichen, damit notwendige Anschaffungen geprüft und koordiniert werden können. | v2.1.0 | open |
| US-99 ([#99](https://github.com/JenSusann/ClubMatiq/issues/99)) | Verein und Zugang | Als Administratorin möchte ich eigene Rollen mit passenden Berechtigungen definieren, damit ich die Aufgabenverteilung meines Vereins abbilden kann. | v2.0.0 | closed |
| US-100 ([#100](https://github.com/JenSusann/ClubMatiq/issues/100)) | Verein und Zugang | Als Benutzerin möchte ich mein Konto mit einem zweiten Anmeldefaktor schützen, damit ein gestohlenes Passwort allein keinen Zugang ermöglicht. | v3.0.0 | open |
| US-101 ([#101](https://github.com/JenSusann/ClubMatiq/issues/101)) | Verein und Zugang | Als Administratorin möchte ich einer Person mehrere Rollen zuweisen, damit sie ihre verschiedenen Vereinsaufgaben mit einem Konto erledigen kann. | v3.0.0 | open |
| US-102 ([#102](https://github.com/JenSusann/ClubMatiq/issues/102)) | Plattform | Als Benutzerin möchte ich ClubMatiq auf meinem Gerät installieren, damit ich die Anwendung direkt vom Startbildschirm öffnen kann. | v3.0.0 | open |
| US-103 ([#103](https://github.com/JenSusann/ClubMatiq/issues/103)) | Inventar und Inventur | Als Leiterin möchte ich verbrauchtes Material erfassen, damit der verbleibende Bestand den tatsächlichen Verbrauch berücksichtigt. | v2.1.0 | open |
| US-104 ([#104](https://github.com/JenSusann/ClubMatiq/issues/104)) | Plattform | Als Plattformbetreiberin möchte ich Vereine und deren Lizenzen zentral verwalten, damit ich Vertragslaufzeiten und Lizenzverrechnungen nachvollziehen kann. | v3.0.0 | open |
| US-105 ([#105](https://github.com/JenSusann/ClubMatiq/issues/105)) | Verein und Zugang | Als Administratorin möchte ich Änderungen an Stammdaten und Einstellungen nachvollziehen, damit ich erkennen kann, wer welche Änderungen vorgenommen hat. | v3.0.0 | open |
| US-106 ([#106](https://github.com/JenSusann/ClubMatiq/issues/106)) | Kleider und Beschaffung | Als Mitglied möchte ich artikelspezifische Grössentabellen einsehen, damit ich passende Vereinskleider auswählen kann. | v2.3.0 | open |
| US-107 ([#107](https://github.com/JenSusann/ClubMatiq/issues/107)) | Kleider und Beschaffung | Als Mitglied möchte ich Vereinskleider mit individuellen Aufdrucken bestellen, damit ich personalisierte Kleidung erhalte. | v2.3.0 | open |
| US-108 ([#108](https://github.com/JenSusann/ClubMatiq/issues/108)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Anschaffungsdaten und Garantiefristen verwalten, damit ich bei Schäden mögliche Garantieansprüche prüfen kann. | v2.1.0 | open |
| US-109 ([#109](https://github.com/JenSusann/ClubMatiq/issues/109)) | Inventar und Inventur | Als Leiterin möchte ich häufig benötigte Artikel als Favoriten markieren, damit ich sie schneller wiederfinde. | v2.1.0 | open |
| US-110 ([#110](https://github.com/JenSusann/ClubMatiq/issues/110)) | Ausleihe und QR | Als ausleihende Person möchte ich eine schriftliche Ausleihbestätigung erhalten, damit ich die erfasste Ausleihe nachvollziehen kann. | v2.2.0 | open |
| US-111 ([#111](https://github.com/JenSusann/ClubMatiq/issues/111)) | Ausleihe und QR | Als Leiterin möchte ich mehrere Artikel als Materialset gemeinsam ausleihen, damit ich wiederkehrende Ausleihen schneller erfassen kann. | v2.2.0 | open |
| US-112 ([#112](https://github.com/JenSusann/ClubMatiq/issues/112)) | Kleider und Beschaffung | Als Mitglied möchte ich gewünschte Vereinskleider auf einer Wunschliste merken, damit ich sie später wiederfinde und bestellen kann. | v3.0.0 | open |
| US-113 ([#113](https://github.com/JenSusann/ClubMatiq/issues/113)) | Plattform | Als Administratorin möchte ich PDF-Dokumente an das Vereinsdesign anpassen, damit sie ein einheitliches Erscheinungsbild haben. | v3.0.0 | open |
| US-114 ([#114](https://github.com/JenSusann/ClubMatiq/issues/114)) | Plattform | Als Vereinsverantwortliche möchte ich Verbesserungsvorschläge einreichen und diskutieren, damit ich die Weiterentwicklung von ClubMatiq mitgestalten kann. | v3.0.0 | open |
| US-126 ([#126](https://github.com/JenSusann/ClubMatiq/issues/126)) | Verein und Zugang | Als Administratorin möchte ich bei der Gruppenzuordnung nur noch nicht zugeordnete ClubDesk-Gruppen sehen, damit ich verbleibende Zuordnungen leichter erkenne. | v2.0.0 | closed |
| US-128 ([#128](https://github.com/JenSusann/ClubMatiq/issues/128)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich Verkaufspreise für alle Grössen eines Artikels gemeinsam erfassen, damit ich wiederholte Preiseingaben vermeide. | Ohne Versionsmeilenstein | closed |
| US-129 ([#129](https://github.com/JenSusann/ClubMatiq/issues/129)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich Artikel ohne Verkaufspreis gezielt filtern, damit ich fehlende Preise vor dem Verkauf ergänzen kann. | v2.3.0 | open |
| US-139 ([#139](https://github.com/JenSusann/ClubMatiq/issues/139)) | Plattform | Als Benutzerin möchte ich veröffentlichte Änderungen und geplante Releases einsehen, damit ich die Weiterentwicklung von ClubMatiq nachvollziehen kann. | v3.0.0 | open |
| US-145 ([#145](https://github.com/JenSusann/ClubMatiq/issues/145)) | Plattform | Als Entwicklerin möchte ich reproduzierbare fiktive DEV-Daten bereitstellen, um Tests sicher wiederholen zu können. | v2.0.0 | closed |
| US-148 ([#148](https://github.com/JenSusann/ClubMatiq/issues/148)) | Inventar und Inventur | Als Materialverantwortliche möchte ich eine noch nicht begonnene Inventur löschen, damit überflüssige Inventuren meine Übersicht nicht belasten. | v1.0.0 | closed |
| US-149 ([#149](https://github.com/JenSusann/ClubMatiq/issues/149)) | Kleider und Beschaffung | Als Materialverantwortliche möchte ich Bestellungen gezielt nach Artikel und Grösse filtern, damit ich relevante Bestellpositionen schnell finde. | v1.0.0 | closed |
| US-160 ([#160](https://github.com/JenSusann/ClubMatiq/issues/160)) | Finanzen | Als Kassiererin möchte ich breite Tabellen unabhängig von meiner vertikalen Scrollposition horizontal verschieben können, damit ich alle Spalten ohne Umwege erreiche. | v1.0.0 | closed |
| US-161 ([#161](https://github.com/JenSusann/ClubMatiq/issues/161)) | Finanzen | Als Kassiererin möchte ich nach Auswahl von «Zahlung erfassen» direkt zur Eingabemaske gelangen, damit ich Zahlungen ohne Suche erfassen kann. | v1.0.0 | closed |
| US-165 ([#165](https://github.com/JenSusann/ClubMatiq/issues/165)) | Finanzen | Als Kassiererin möchte ich einen nachträglichen Rabatt mit Korrekturbeleg erfassen, damit bereits verrechnete Verkäufe nachvollziehbar berichtigt werden. | v1.0.0 | closed |
| US-166 ([#166](https://github.com/JenSusann/ClubMatiq/issues/166)) | Finanzen | Als Kassiererin möchte ich falsch erfasste Zahlungen begründet korrigieren, damit die Verrechnung den tatsächlichen Zahlungseingängen entspricht. | v1.0.0 | closed |
| US-168 ([#168](https://github.com/JenSusann/ClubMatiq/issues/168)) | Kleider und Beschaffung | Als Materialverantwortliche möchte ich Lieferantenbestellungen als Excel-Datei exportieren, damit ich Bestelldaten weiterverarbeiten und übermitteln kann. | v1.0.0 | closed |
| US-169 ([#169](https://github.com/JenSusann/ClubMatiq/issues/169)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich Vereinskleiderbestellungen und Verkäufe als Excel-Datei exportieren, damit ich Mitgliederbestellungen weiter auswerten kann. | v1.0.0 | closed |
| US-170 ([#170](https://github.com/JenSusann/ClubMatiq/issues/170)) | Kleider und Beschaffung | Als Materialverantwortliche möchte ich offene Kleiderbestellungen nach Artikel und Grösse mit dem Lagerbestand vergleichen, damit ich Fehlmengen und Nachbestellbedarf erkenne. | v1.0.0 | closed |
| US-206 ([#206](https://github.com/JenSusann/ClubMatiq/issues/206)) | Finanzen | Als Kassiererin möchte ich einen falsch erfassten Artikelpreis für ausgewählte bestehende Verkäufe gesammelt korrigieren und die erforderlichen Gutschriften erstellen, damit ich nicht jeden Verkauf einzeln bearbeiten muss. | v2.0.0 | closed |
| US-208 ([#208](https://github.com/JenSusann/ClubMatiq/issues/208)) | Kleider und Beschaffung | Als Materialverantwortliche möchte ich Kleiderbestellformulare aus den vorhandenen Vereinskleiderdaten erstellen und individuell gestalten, damit ich für Kleiderbörsen und Bestellaktionen keine Word-Formulare mehr manuell pflegen muss. | v2.0.0 | closed |
| US-212 ([#212](https://github.com/JenSusann/ClubMatiq/issues/212)) | Plattform | Als Benutzerin oder Benutzer möchte ich ein auf meine Rolle abgestimmtes Dashboard sehen, damit ich relevante Informationen und Aufgaben direkt finde, ohne durch unnötige Kennzahlen abgelenkt zu werden. | v2.0.0 | closed |
| US-215 ([#215](https://github.com/JenSusann/ClubMatiq/issues/215)) | Kleider und Beschaffung | Als Materialverantwortliche möchte ich die bei einer Bestellung erfassten Beschreibungen und Bemerkungen auch später in der Übersicht, Historie und Detailansicht lesen können, damit der Bestellkontext nachvollziehbar bleibt. | v2.0.0 | closed |
| US-216 ([#216](https://github.com/JenSusann/ClubMatiq/issues/216)) | Plattform | Als Benutzerin oder Benutzer möchte ich beim ersten Verwenden von ClubMatiq und bei unbekannten Funktionen direkt im Programm verständliche Anleitungen erhalten, damit ich selbstständig navigieren, Aufgaben erledigen und Fragen klären kann. | v3.0.0 | open |
| US-219 ([#219](https://github.com/JenSusann/ClubMatiq/issues/219)) | Verein und Zugang | Als Administratorin möchte ich Mitglieder zentral pflegen und ausgewählte Gruppen gesammelt einladen, damit nur benötigte Personen Zugang erhalten und keine doppelten Stammdaten entstehen. | v3.0.0 | open |
| US-220 ([#220](https://github.com/JenSusann/ClubMatiq/issues/220)) | Inventar und Inventur | Als Materialverantwortliche möchte ich identische Artikel einzeln anhand ihrer Inventarnummer verwalten, um einzelne Materialstücke eindeutig zu verfolgen. | v3.1.0 | open |
| US-221 ([#221](https://github.com/JenSusann/ClubMatiq/issues/221)) | Inventar und Inventur | Als Materialverantwortliche möchte ich den Lebenslauf eines Materialstücks einsehen, um Anschaffung, Nutzung und Aussonderung nachvollziehen zu können. | v3.1.0 | open |
| US-222 ([#222](https://github.com/JenSusann/ClubMatiq/issues/222)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Materialzustände erfassen und historisieren, um nicht einsatzfähiges Material sicher zu erkennen. | v3.1.0 | open |
| US-223 ([#223](https://github.com/JenSusann/ClubMatiq/issues/223)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Lagerorte hierarchisch pflegen, um Material präzise zu lokalisieren. | v3.1.0 | open |
| US-224 ([#224](https://github.com/JenSusann/ClubMatiq/issues/224)) | Inventar und Inventur | Als Materialverantwortliche möchte ich QR-Etiketten für Lagerplätze erstellen, um den zugehörigen Bestand schnell aufzurufen. | v3.1.0 | open |
| US-225 ([#225](https://github.com/JenSusann/ClubMatiq/issues/225)) | Plattform | Als Benutzerin möchte ich berechtigte Datensätze und Funktionen zentral suchen, um Informationen schneller zu finden. | v3.1.0 | open |
| US-226 ([#226](https://github.com/JenSusann/ClubMatiq/issues/226)) | Plattform | Als Benutzerin möchte ich Warnungen und Aufgaben zentral sehen, um wichtige Ereignisse nicht zu verpassen. | v3.1.0 | open |
| US-227 ([#227](https://github.com/JenSusann/ClubMatiq/issues/227)) | Plattform | Als Benutzerin möchte ich meine Benachrichtigungen individuell einstellen, um relevante Meldungen gezielt zu erhalten. | v3.1.0 | open |
| US-228 ([#228](https://github.com/JenSusann/ClubMatiq/issues/228)) | Verein und Zugang | Als Administratorin möchte ich nur benötigte Module aktivieren, um ClubMatiq an den Verein anzupassen. | v3.1.0 | open |
| US-229 ([#229](https://github.com/JenSusann/ClubMatiq/issues/229)) | Verein und Zugang | Als Administratorin möchte ich einen neuen Verein schrittweise einrichten, um die notwendigen Einstellungen vollständig vorzunehmen. | v3.1.0 | open |
| US-230 ([#230](https://github.com/JenSusann/ClubMatiq/issues/230)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Dokumente pro Artikel verwalten, um Belege und Anleitungen schnell wiederzufinden. | v3.2.0 | open |
| US-231 ([#231](https://github.com/JenSusann/ClubMatiq/issues/231)) | Inventar und Inventur | Als Administratorin möchte ich eigene typisierte Artikelfelder definieren, um vereinsbezogene Informationen strukturiert zu erfassen. | v3.2.0 | open |
| US-232 ([#232](https://github.com/JenSusann/ClubMatiq/issues/232)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Inventarlisten aus Excel importieren, um bestehende Daten kontrolliert zu übernehmen. | v3.2.0 | open |
| US-233 ([#233](https://github.com/JenSusann/ClubMatiq/issues/233)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich Preise mit Gültigkeitszeitraum planen, um Preisänderungen ohne Verfälschung historischer Verkäufe umzusetzen. | v3.2.0 | open |
| US-234 ([#234](https://github.com/JenSusann/ClubMatiq/issues/234)) | Verein und Zugang | Als Administratorin möchte ich Aufbewahrung und Löschprozesse verwalten, um Datenschutzvorgaben nachvollziehbar zu berücksichtigen. | v3.2.0 | open |
| US-235 ([#235](https://github.com/JenSusann/ClubMatiq/issues/235)) | Plattform | Als Administratorin möchte ich eigene Vereinsdaten sichern und wiederherstellen, um Datenverlust kontrolliert begegnen zu können. | v3.2.0 | open |
| US-236 ([#236](https://github.com/JenSusann/ClubMatiq/issues/236)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Verbrauchs- und Bestandsprognosen einsehen, um Materialbedarf besser zu planen. | v3.3.0 | open |
| US-237 ([#237](https://github.com/JenSusann/ClubMatiq/issues/237)) | Ausleihe und QR | Als Leiterin möchte ich Material im Kalender reservieren, um Verfügbarkeit für künftige Anlässe abzuklären. | v3.3.0 | open |
| US-238 ([#238](https://github.com/JenSusann/ClubMatiq/issues/238)) | Ausleihe und QR | Als Leiterin möchte ich wiederkehrende Materialreservierungen erfassen, um regelmässige Trainings effizient zu planen. | v3.3.0 | open |
| US-239 ([#239](https://github.com/JenSusann/ClubMatiq/issues/239)) | Ausleihe und QR | Als Materialverantwortliche möchte ich Übergabe und Rückgabe anhand einer digitalen Checkliste dokumentieren, um Vollständigkeit und Zustand festzuhalten. | v3.5.0 | open |
| US-240 ([#240](https://github.com/JenSusann/ClubMatiq/issues/240)) | Ausleihe und QR | Als Materialverantwortliche möchte ich Materialzustände mit Fotos dokumentieren, um Schäden nachvollziehbar festzuhalten. | v3.5.0 | open |
| US-241 ([#241](https://github.com/JenSusann/ClubMatiq/issues/241)) | Ausleihe und QR | Als Leiterin möchte ich Material berechtigt stellvertretend zurückgeben, um Rückgaben flexibel abzuwickeln. | v3.5.0 | open |
| US-242 ([#242](https://github.com/JenSusann/ClubMatiq/issues/242)) | Kleider und Beschaffung | Als Leiterin möchte ich Kleider für mehrere Mitglieder gesammelt abholen, um Übergaben effizient und nachvollziehbar abzuwickeln. | v3.5.0 | open |
| US-243 ([#243](https://github.com/JenSusann/ClubMatiq/issues/243)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich zeitlich begrenzte Rabattaktionen definieren, um Aktionspreise kontrolliert anzuwenden. | v3.5.0 | open |
| US-244 ([#244](https://github.com/JenSusann/ClubMatiq/issues/244)) | Plattform | Als Benutzerin möchte ich zuletzt verwendete Funktionen und Datensätze wiederfinden, um wiederkehrende Aufgaben schneller aufzunehmen. | v3.5.0 | open |
| US-245 ([#245](https://github.com/JenSusann/ClubMatiq/issues/245)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Inventurzählungen offline durchführen, um auch ohne stabile Verbindung arbeiten zu können. | v3.5.0 | open |
| US-246 ([#246](https://github.com/JenSusann/ClubMatiq/issues/246)) | Ausleihe und QR | Als Leiterin möchte ich Materialbedarf eines Anlasses zusammenstellen, um Verfügbarkeit und Reservierungen rechtzeitig zu planen. | v4.0.0 | open |
| US-247 ([#247](https://github.com/JenSusann/ClubMatiq/issues/247)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich Kleiderbörsenverkäufe in einer schnellen Ansicht erfassen, um Zahlungen und Belege vor Ort effizient zu bearbeiten. | v4.0.0 | open |
| US-248 ([#248](https://github.com/JenSusann/ClubMatiq/issues/248)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich Pflichtausstattung pro Riege festlegen, um fehlende Ausstattung von Mitgliedern zu erkennen. | v4.0.0 | open |
| US-249 ([#249](https://github.com/JenSusann/ClubMatiq/issues/249)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich Kleiderbezüge je Mitglied nachvollziehen, um Grössen, Retouren und Stornos übersichtlich einzusehen. | v4.0.0 | open |
| US-250 ([#250](https://github.com/JenSusann/ClubMatiq/issues/250)) | Kleider und Beschaffung | Als Verkaufsverantwortliche möchte ich auslaufende Artikel und Nachfolger kennzeichnen, um Sortimentswechsel ohne Verlust der Historie zu verwalten. | v4.0.0 | open |
| US-251 ([#251](https://github.com/JenSusann/ClubMatiq/issues/251)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Teilbestände unterjährig kontrollieren, um Abweichungen fortlaufend zu erkennen. | v4.0.0 | open |
| US-252 ([#252](https://github.com/JenSusann/ClubMatiq/issues/252)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Bestände ohne sichtbare Sollmenge zählen lassen, um unbeeinflusste Zählergebnisse zu erhalten. | v4.0.0 | open |
| US-253 ([#253](https://github.com/JenSusann/ClubMatiq/issues/253)) | Inventar und Inventur | Als Materialverantwortliche möchte ich Inventuraufgaben verteilen, um Zählungen und Fortschritt zu koordinieren. | v4.0.0 | open |
| US-254 ([#254](https://github.com/JenSusann/ClubMatiq/issues/254)) | Finanzen | Als Kassierin möchte ich Inventarwerte zu vergangenen Stichtagen berechnen, um historische Bewertungen nachvollziehen zu können. | v4.0.0 | open |
| US-255 ([#255](https://github.com/JenSusann/ClubMatiq/issues/255)) | Finanzen | Als Kassierin möchte ich Materialkosten Riegen und Kostenstellen zuordnen, um Kosten korrekt aufzuteilen. | v4.0.0 | open |
| US-256 ([#256](https://github.com/JenSusann/ClubMatiq/issues/256)) | Finanzen | Als Kassierin möchte ich Budget und tatsächliche Materialausgaben vergleichen, um Ausgaben zu überwachen. | v4.0.0 | open |
| US-257 ([#257](https://github.com/JenSusann/ClubMatiq/issues/257)) | Plattform | Als Benutzerin möchte ich meine offenen Aufgaben zentral einsehen, um Fälligkeiten und Status im Blick zu behalten. | v4.0.0 | open |
| US-258 ([#258](https://github.com/JenSusann/ClubMatiq/issues/258)) | Plattform | Als Benutzerin möchte ich meine Tabellenfilter speichern, um wiederkehrende Suchen effizient auszuführen. | v4.0.0 | open |
| US-259 ([#259](https://github.com/JenSusann/ClubMatiq/issues/259)) | Plattform | Als Benutzerin möchte ich Fehler mit bereinigtem technischem Kontext melden, um dem Support eine nachvollziehbare Analyse zu ermöglichen. | v4.0.0 | open |
| US-260 ([#260](https://github.com/JenSusann/ClubMatiq/issues/260)) | Verein und Zugang | Als Administratorin möchte ich Vereinsfarben konfigurieren, um ClubMatiq optisch an den Verein anzupassen. | v4.0.0 | open |
| US-261 ([#261](https://github.com/JenSusann/ClubMatiq/issues/261)) | Ausleihe und QR | Als Leiterin möchte ich mich bei fehlender Materialverfügbarkeit auf eine Warteliste setzen lassen, um bei erneuter Verfügbarkeit informiert zu werden. | v4.1.0 | open |
| US-262 ([#262](https://github.com/JenSusann/ClubMatiq/issues/262)) | Finanzen | Als Kassierin möchte ich Zahlungsarten nach einer Veranstaltung abstimmen, um Kassendifferenzen nachvollziehen zu können. | v4.1.0 | open |
| US-263 ([#263](https://github.com/JenSusann/ClubMatiq/issues/263)) | Finanzen | Als Kassierin möchte ich QR-Zahlungseingänge Forderungen zuordnen, um offene Zahlungen zuverlässig abzugleichen. | v5.0.0 | open |
| US-264 ([#264](https://github.com/JenSusann/ClubMatiq/issues/264)) | Finanzen | Als Kassierin möchte ich Buchungen für externe Buchhaltungssysteme exportieren, um Daten validiert weiterzuverarbeiten. | v5.0.0 | open |
| US-265 ([#265](https://github.com/JenSusann/ClubMatiq/issues/265)) | Plattform | Als Benutzerin möchte ich Tabellenspalten individuell konfigurieren, um relevante Informationen übersichtlich darzustellen. | v5.0.0 | open |
| US-266 ([#266](https://github.com/JenSusann/ClubMatiq/issues/266)) | Plattform | Als Benutzerin möchte ich ClubMatiq in meiner bevorzugten Sprache nutzen, um Funktionen verständlich zu bedienen. | v5.0.0 | open |
| US-267 ([#267](https://github.com/JenSusann/ClubMatiq/issues/267)) | Verein und Zugang | Als Administratorin möchte ich passende Vereinsvorlagen nutzen, um Stammdaten effizient einzurichten. | v5.0.0 | open |
| US-268 ([#268](https://github.com/JenSusann/ClubMatiq/issues/268)) | Plattform | Als Administratorin möchte ich eigene Vereinsdaten vollständig exportieren, um Daten in dokumentierten Formaten verfügbar zu haben. | v5.0.0 | open |
| US-269 ([#269](https://github.com/JenSusann/ClubMatiq/issues/269)) | Plattform | Als Administratorin möchte ich autorisierte externe Systeme anbinden, um Daten kontrolliert zwischen Anwendungen auszutauschen. | v5.0.0 | open |
| US-270 ([#270](https://github.com/JenSusann/ClubMatiq/issues/270)) | Verein und Zugang | Als Administratorin möchte ich Mitglieder und Gruppen über eine autorisierte ClubDesk-Schnittstelle synchronisieren, um doppelte Pflege zu reduzieren. | v5.0.0 | open |
| US-271 ([#271](https://github.com/JenSusann/ClubMatiq/issues/271)) | Plattform | Als Administratorin möchte ich eine isolierte Testumgebung verwenden, um Funktionen ohne Auswirkungen auf produktive Daten zu prüfen. | v5.0.0 | open |
| US-285 ([#285](https://github.com/JenSusann/ClubMatiq/issues/285)) | Kleider und Beschaffung | Als berechtigte Person möchte ich den Verkauf und andere relevante Funktionen auf Anhieb finden, damit ich ohne Umwege arbeiten kann. | v2.1.0 | open |
| US-286 ([#286](https://github.com/JenSusann/ClubMatiq/issues/286)) | Plattform | Als Benutzerin möchte ich die wichtigsten Informationen und Aktionen einer Seite schnell erkennen, damit ich weniger suchen und Entscheidungen einfacher treffen kann. | v2.1.0 | open |
| US-287 ([#287](https://github.com/JenSusann/ClubMatiq/issues/287)) | Plattform | Als Benutzerin möchte ich Texte auch ohne zusätzlichen Zoom gut lesen können, damit ich Aufgaben sicher erledige. | v2.1.0 | open |
| US-293 ([#293](https://github.com/JenSusann/ClubMatiq/issues/293)) | Plattform | Als Trainingsverantwortliche möchte ich den Trainingsplan meines Vereins direkt in ClubMatiq erstellen, gemeinsam mit anderen Berechtigten pflegen, automatisiert auswerten und veröffentlichen können, damit ich keine separate Excel-Datei mit Makros führen muss und alle Beteiligten auf einen aktuellen, einheitlichen Plan zugreifen. | v2.1.0 | open |
| US-295 ([#295](https://github.com/JenSusann/ClubMatiq/issues/295)) | Verein und Zugang | Als Administratorin möchte ich Lesen, Erstellen, Bearbeiten und Löschen eigener Rollen separat vergeben, damit ich gezielt Fachrechte delegieren kann, ohne Benutzerverwaltung oder Volladministration zu gewähren. | v2.0.0 | closed |

## INVEST – formaler Einzelabgleich

Stand 22.12.2026. Die 95 ursprünglichen Stories wurden am 01.12. formal geprüft; 64 ergänzte Stories wurden aus den aktuellen Issue-Story-Abschnitten übernommen bzw. sprachlich präzisiert. Die formale Vorprüfung erfasst Rolle, Ziel, Nutzen und dokumentierte Akzeptanzkriterien. Sie ersetzt keine fachliche Prüfung der Unabhängigkeit, Verhandelbarkeit, Schätzbarkeit oder Grösse (I/N/E/S). Grössere Module wie #293 sind als Epic-ähnliche Stories in Teilanforderungen zu gliedern. Die exemplarische Prüfung steht in der [Methodenbegründung](User-Story-Map.md).

| Story | Form (V) | Kriterien (T) | Restprüfung |
|---|---|---|---|
| [US-8](https://github.com/JenSusann/ClubMatiq/issues/8) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-9](https://github.com/JenSusann/ClubMatiq/issues/9) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-10](https://github.com/JenSusann/ClubMatiq/issues/10) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-11](https://github.com/JenSusann/ClubMatiq/issues/11) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-12](https://github.com/JenSusann/ClubMatiq/issues/12) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-13](https://github.com/JenSusann/ClubMatiq/issues/13) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-14](https://github.com/JenSusann/ClubMatiq/issues/14) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-15](https://github.com/JenSusann/ClubMatiq/issues/15) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-16](https://github.com/JenSusann/ClubMatiq/issues/16) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-18](https://github.com/JenSusann/ClubMatiq/issues/18) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-19](https://github.com/JenSusann/ClubMatiq/issues/19) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-20](https://github.com/JenSusann/ClubMatiq/issues/20) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-21](https://github.com/JenSusann/ClubMatiq/issues/21) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-32](https://github.com/JenSusann/ClubMatiq/issues/32) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-33](https://github.com/JenSusann/ClubMatiq/issues/33) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-34](https://github.com/JenSusann/ClubMatiq/issues/34) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-35](https://github.com/JenSusann/ClubMatiq/issues/35) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-36](https://github.com/JenSusann/ClubMatiq/issues/36) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-37](https://github.com/JenSusann/ClubMatiq/issues/37) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-44](https://github.com/JenSusann/ClubMatiq/issues/44) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-45](https://github.com/JenSusann/ClubMatiq/issues/45) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-46](https://github.com/JenSusann/ClubMatiq/issues/46) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-47](https://github.com/JenSusann/ClubMatiq/issues/47) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-48](https://github.com/JenSusann/ClubMatiq/issues/48) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-49](https://github.com/JenSusann/ClubMatiq/issues/49) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-50](https://github.com/JenSusann/ClubMatiq/issues/50) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-51](https://github.com/JenSusann/ClubMatiq/issues/51) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-52](https://github.com/JenSusann/ClubMatiq/issues/52) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-56](https://github.com/JenSusann/ClubMatiq/issues/56) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-61](https://github.com/JenSusann/ClubMatiq/issues/61) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-62](https://github.com/JenSusann/ClubMatiq/issues/62) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-63](https://github.com/JenSusann/ClubMatiq/issues/63) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-64](https://github.com/JenSusann/ClubMatiq/issues/64) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-66](https://github.com/JenSusann/ClubMatiq/issues/66) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-67](https://github.com/JenSusann/ClubMatiq/issues/67) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-68](https://github.com/JenSusann/ClubMatiq/issues/68) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-69](https://github.com/JenSusann/ClubMatiq/issues/69) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-70](https://github.com/JenSusann/ClubMatiq/issues/70) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-71](https://github.com/JenSusann/ClubMatiq/issues/71) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-72](https://github.com/JenSusann/ClubMatiq/issues/72) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-73](https://github.com/JenSusann/ClubMatiq/issues/73) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-74](https://github.com/JenSusann/ClubMatiq/issues/74) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-75](https://github.com/JenSusann/ClubMatiq/issues/75) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-76](https://github.com/JenSusann/ClubMatiq/issues/76) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-77](https://github.com/JenSusann/ClubMatiq/issues/77) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-78](https://github.com/JenSusann/ClubMatiq/issues/78) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-79](https://github.com/JenSusann/ClubMatiq/issues/79) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-80](https://github.com/JenSusann/ClubMatiq/issues/80) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-81](https://github.com/JenSusann/ClubMatiq/issues/81) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-82](https://github.com/JenSusann/ClubMatiq/issues/82) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-83](https://github.com/JenSusann/ClubMatiq/issues/83) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-84](https://github.com/JenSusann/ClubMatiq/issues/84) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-85](https://github.com/JenSusann/ClubMatiq/issues/85) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-86](https://github.com/JenSusann/ClubMatiq/issues/86) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-87](https://github.com/JenSusann/ClubMatiq/issues/87) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-88](https://github.com/JenSusann/ClubMatiq/issues/88) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-89](https://github.com/JenSusann/ClubMatiq/issues/89) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-90](https://github.com/JenSusann/ClubMatiq/issues/90) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-91](https://github.com/JenSusann/ClubMatiq/issues/91) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-92](https://github.com/JenSusann/ClubMatiq/issues/92) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-93](https://github.com/JenSusann/ClubMatiq/issues/93) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-94](https://github.com/JenSusann/ClubMatiq/issues/94) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-95](https://github.com/JenSusann/ClubMatiq/issues/95) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-96](https://github.com/JenSusann/ClubMatiq/issues/96) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-97](https://github.com/JenSusann/ClubMatiq/issues/97) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-98](https://github.com/JenSusann/ClubMatiq/issues/98) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-99](https://github.com/JenSusann/ClubMatiq/issues/99) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-100](https://github.com/JenSusann/ClubMatiq/issues/100) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-101](https://github.com/JenSusann/ClubMatiq/issues/101) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-102](https://github.com/JenSusann/ClubMatiq/issues/102) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-103](https://github.com/JenSusann/ClubMatiq/issues/103) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-104](https://github.com/JenSusann/ClubMatiq/issues/104) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-105](https://github.com/JenSusann/ClubMatiq/issues/105) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-106](https://github.com/JenSusann/ClubMatiq/issues/106) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-107](https://github.com/JenSusann/ClubMatiq/issues/107) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-108](https://github.com/JenSusann/ClubMatiq/issues/108) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-109](https://github.com/JenSusann/ClubMatiq/issues/109) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-110](https://github.com/JenSusann/ClubMatiq/issues/110) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-111](https://github.com/JenSusann/ClubMatiq/issues/111) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-112](https://github.com/JenSusann/ClubMatiq/issues/112) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-113](https://github.com/JenSusann/ClubMatiq/issues/113) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-114](https://github.com/JenSusann/ClubMatiq/issues/114) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-126](https://github.com/JenSusann/ClubMatiq/issues/126) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-128](https://github.com/JenSusann/ClubMatiq/issues/128) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-129](https://github.com/JenSusann/ClubMatiq/issues/129) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-139](https://github.com/JenSusann/ClubMatiq/issues/139) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-145](https://github.com/JenSusann/ClubMatiq/issues/145) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-148](https://github.com/JenSusann/ClubMatiq/issues/148) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-149](https://github.com/JenSusann/ClubMatiq/issues/149) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-160](https://github.com/JenSusann/ClubMatiq/issues/160) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-161](https://github.com/JenSusann/ClubMatiq/issues/161) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-165](https://github.com/JenSusann/ClubMatiq/issues/165) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-166](https://github.com/JenSusann/ClubMatiq/issues/166) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-168](https://github.com/JenSusann/ClubMatiq/issues/168) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-169](https://github.com/JenSusann/ClubMatiq/issues/169) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-170](https://github.com/JenSusann/ClubMatiq/issues/170) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-206](https://github.com/JenSusann/ClubMatiq/issues/206) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-208](https://github.com/JenSusann/ClubMatiq/issues/208) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-212](https://github.com/JenSusann/ClubMatiq/issues/212) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-215](https://github.com/JenSusann/ClubMatiq/issues/215) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-216](https://github.com/JenSusann/ClubMatiq/issues/216) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-219](https://github.com/JenSusann/ClubMatiq/issues/219) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-220](https://github.com/JenSusann/ClubMatiq/issues/220) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-221](https://github.com/JenSusann/ClubMatiq/issues/221) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-222](https://github.com/JenSusann/ClubMatiq/issues/222) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-223](https://github.com/JenSusann/ClubMatiq/issues/223) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-224](https://github.com/JenSusann/ClubMatiq/issues/224) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-225](https://github.com/JenSusann/ClubMatiq/issues/225) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-226](https://github.com/JenSusann/ClubMatiq/issues/226) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-227](https://github.com/JenSusann/ClubMatiq/issues/227) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-228](https://github.com/JenSusann/ClubMatiq/issues/228) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-229](https://github.com/JenSusann/ClubMatiq/issues/229) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-230](https://github.com/JenSusann/ClubMatiq/issues/230) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-231](https://github.com/JenSusann/ClubMatiq/issues/231) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-232](https://github.com/JenSusann/ClubMatiq/issues/232) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-233](https://github.com/JenSusann/ClubMatiq/issues/233) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-234](https://github.com/JenSusann/ClubMatiq/issues/234) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-235](https://github.com/JenSusann/ClubMatiq/issues/235) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-236](https://github.com/JenSusann/ClubMatiq/issues/236) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-237](https://github.com/JenSusann/ClubMatiq/issues/237) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-238](https://github.com/JenSusann/ClubMatiq/issues/238) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-239](https://github.com/JenSusann/ClubMatiq/issues/239) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-240](https://github.com/JenSusann/ClubMatiq/issues/240) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-241](https://github.com/JenSusann/ClubMatiq/issues/241) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-242](https://github.com/JenSusann/ClubMatiq/issues/242) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-243](https://github.com/JenSusann/ClubMatiq/issues/243) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-244](https://github.com/JenSusann/ClubMatiq/issues/244) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-245](https://github.com/JenSusann/ClubMatiq/issues/245) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-246](https://github.com/JenSusann/ClubMatiq/issues/246) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-247](https://github.com/JenSusann/ClubMatiq/issues/247) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-248](https://github.com/JenSusann/ClubMatiq/issues/248) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-249](https://github.com/JenSusann/ClubMatiq/issues/249) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-250](https://github.com/JenSusann/ClubMatiq/issues/250) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-251](https://github.com/JenSusann/ClubMatiq/issues/251) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-252](https://github.com/JenSusann/ClubMatiq/issues/252) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-253](https://github.com/JenSusann/ClubMatiq/issues/253) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-254](https://github.com/JenSusann/ClubMatiq/issues/254) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-255](https://github.com/JenSusann/ClubMatiq/issues/255) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-256](https://github.com/JenSusann/ClubMatiq/issues/256) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-257](https://github.com/JenSusann/ClubMatiq/issues/257) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-258](https://github.com/JenSusann/ClubMatiq/issues/258) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-259](https://github.com/JenSusann/ClubMatiq/issues/259) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-260](https://github.com/JenSusann/ClubMatiq/issues/260) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-261](https://github.com/JenSusann/ClubMatiq/issues/261) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-262](https://github.com/JenSusann/ClubMatiq/issues/262) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-263](https://github.com/JenSusann/ClubMatiq/issues/263) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-264](https://github.com/JenSusann/ClubMatiq/issues/264) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-265](https://github.com/JenSusann/ClubMatiq/issues/265) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-266](https://github.com/JenSusann/ClubMatiq/issues/266) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-267](https://github.com/JenSusann/ClubMatiq/issues/267) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-268](https://github.com/JenSusann/ClubMatiq/issues/268) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-269](https://github.com/JenSusann/ClubMatiq/issues/269) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-270](https://github.com/JenSusann/ClubMatiq/issues/270) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-271](https://github.com/JenSusann/ClubMatiq/issues/271) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-285](https://github.com/JenSusann/ClubMatiq/issues/285) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-286](https://github.com/JenSusann/ClubMatiq/issues/286) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-287](https://github.com/JenSusann/ClubMatiq/issues/287) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-293](https://github.com/JenSusann/ClubMatiq/issues/293) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |
| [US-295](https://github.com/JenSusann/ClubMatiq/issues/295) | Rolle, Ziel, Nutzen vorhanden | Abschnitt vorhanden | I/N/E/S fachlich nicht abschliessend bewertet |

## Akzeptanzkriterien – Given / When / Then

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

### Ergänzende V2-Soll-Szenarien (22.12.2026)

Die folgenden Kriterien präzisieren die vorhandenen Issues retrospektiv. Sie sind keine neue Testausführung; vorhandene Abnahmen und offene Nachprüfungen sind in der Traceability Matrix aufgeführt.

| ID / Issue | Given – Vorbedingung | When – Aktion | Then – erwartetes Ergebnis |
|---|---|---|---|
| AC-72-01 / [#72](https://github.com/JenSusann/ClubMatiq/issues/72) | Berechtigte Mitgliederverwaltung; gültige manuelle Mitgliederdaten | Mitglied ohne ClubDesk-Import erstellen und erneut aufrufen | Vereinsbezogener Mitgliederdatensatz vorhanden und bearbeitbar; kein automatischer Benutzerzugang |
| AC-76-01 / [#76](https://github.com/JenSusann/ClubMatiq/issues/76) | Admin des eigenen Vereins | Vereinsangaben und zulässiges Logo aktualisieren | Angaben werden gespeichert; Vereins-ID bleibt erhalten |
| AC-79-01 / [#79](https://github.com/JenSusann/ClubMatiq/issues/79) | Standardrolle Kassier/in | Verrechnung und Inventarbewertung öffnen; operative Lagerbuchung versuchen | Finanzrechte verfügbar; nicht erlaubte Lagerbuchung verweigert |
| AC-88-01 / [#88](https://github.com/JenSusann/ClubMatiq/issues/88) | Gültiger, noch nicht verbrauchter Reset-Token | Neues gültiges Passwort setzen und Token nochmals verwenden | Passwort geändert; bisherige Sessions und Token ungültig |
| AC-99-01 / [#99](https://github.com/JenSusann/ClubMatiq/issues/99) | Aktivierte eigene Rollen und kontrolliert freigegebene Profil-Session | Ein Profil mit ausschliesslich expliziten Fachrechten zuweisen und anmelden | Nur wirksame Profilrechte; keine Rückfallrechte der Standardrolle; fremde Profile abgewiesen |
| AC-126-01 / [#126](https://github.com/JenSusann/ClubMatiq/issues/126) | ClubDesk-Gruppen teilweise einer Riege zugeordnet | Gruppenauswahl öffnen | Bereits zugeordnete Gruppen nicht nochmals zur Zuordnung angeboten |
| AC-145-01 / [#145](https://github.com/JenSusann/ClubMatiq/issues/145) | Isolierte autorisierte DEV-Datenbank | Seed in vorgesehener Betriebsart ausführen | Fiktive konsistente Testdaten; versehentlicher PROD-/DEMO-Zugriff verweigert |
| AC-206-01 / [#206](https://github.com/JenSusann/ClubMatiq/issues/206) | Ausgewählte bestehende Verkäufe mit falschem Artikelpreis | Korrektur vorbereiten, begründen und buchen | Betroffene Verkäufe nachvollziehbar korrigiert, erforderliche Gutschriften und Historie; keine unbeabsichtigte Doppelbuchung |
| AC-208-01 / [#208](https://github.com/JenSusann/ClubMatiq/issues/208) | Berechtigte Person mit Vereinskleiderartikeln und Riegen | Formular konfigurieren, speichern und PDF exportieren | Abschnitts-, Riegen- und Grössenauswahl im gespeicherten Formular bzw. PDF berücksichtigt |
| AC-212-01 / [#212](https://github.com/JenSusann/ClubMatiq/issues/212) | Benutzer mit Standard- oder Profilrechten | Dashboard aufrufen | Nur für die effektiven Rechte relevante Kennzahlen und Aktionen; keine unberechtigten Daten |
| AC-215-01 / [#215](https://github.com/JenSusann/ClubMatiq/issues/215) | Bestellung mit Beschreibung und Bemerkung | Übersicht, Historie und Details öffnen | Erfasster Bestellkontext bleibt sichtbar |
| AC-295-01 / [#295](https://github.com/JenSusann/ClubMatiq/issues/295) | Profil mit Rollen-Leserecht bzw. Lesen und Erstellen | Rollenverwaltung öffnen und ein Profil mit höheren Rechten anlegen versuchen | Lesen erlaubt; Schreiben nur mit passendem Recht und innerhalb der expliziten eigenen Fachrechte; keine Rechteeskalation |

### Nachweisführung

Bestehende Testreferenzen siehe [Requirements Traceability Matrix](Requirements-Traceability-Matrix.md) und [Systemabnahmeprotokoll](../testing/System-Abnahmetestprotokoll.md). Eine genaue Zuordnung jedes neuen AC-Szenarios zu einem bestehenden Testfall bleibt offen, bis Eingaben und erwartete Ergebnisse einzeln abgeglichen wurden. Insbesondere #34 enthält noch nicht abgehakte Originalkriterien; der geschlossene Issue-Status ersetzt diese Prüfung nicht.
