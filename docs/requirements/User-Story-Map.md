# User Story Map, Priorisierung und Methodenbegründung

Stand 23.12.2026 (Release-Status; Story-Zuordnungen vom 22.12. unverändert). Nachträgliche analytische Rekonstruktion (erstellt 02.12.2026, aktualisiert anhand des [Story-Katalogs](User-Stories.md) mit 159 Stories und der [Roadmap](../releases/ROADMAP.md)). Horizontale Achse: fachliche Aktivitäten; vertikale Achse: Epics und Release-Schnitte. V1, V1.0.1 und [GitHub Release v2.0.0](https://github.com/JenSusann/ClubMatiq/releases/tag/v2.0.0) sind veröffentlicht. V2.0.0 ist der vorgesehene Abgabestand. Die zwölf V2-Entwicklungsissues sind geschlossen und als Released gekennzeichnet; produktive Smoke-Tests am 23.12.2026 bestätigt. V2.1 und später folgen nach der ZHAW-Abgabe. Die Zuordnung ist eine methodische Aufbereitung, keine ursprüngliche Nutzererhebung oder Zusage einer Implementierung.

## Visuelle Übersicht

| Release-Schnitt | Zugang und Rollen | Mitglieder und Kommunikation | Artikel und Lager | Bestandskontrolle und Inventur | Schäden und Bedarf | Ausleihe und Rückgabe | QR-Zugang | Verkauf und Ansprüche | Beschaffung und Übergabe | Zahlungen und Belege | Betrieb und Weiterentwicklung | Trainingsplanung |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| V1 – geschlossen, Release-Zuordnung | [#13](https://github.com/JenSusann/ClubMatiq/issues/13), [#14](https://github.com/JenSusann/ClubMatiq/issues/14), [#15](https://github.com/JenSusann/ClubMatiq/issues/15), [#16](https://github.com/JenSusann/ClubMatiq/issues/16), [#32](https://github.com/JenSusann/ClubMatiq/issues/32), [#62](https://github.com/JenSusann/ClubMatiq/issues/62), [#64](https://github.com/JenSusann/ClubMatiq/issues/64) | [#45](https://github.com/JenSusann/ClubMatiq/issues/45), [#63](https://github.com/JenSusann/ClubMatiq/issues/63), [#71](https://github.com/JenSusann/ClubMatiq/issues/71) | [#8](https://github.com/JenSusann/ClubMatiq/issues/8), [#9](https://github.com/JenSusann/ClubMatiq/issues/9), [#10](https://github.com/JenSusann/ClubMatiq/issues/10), [#37](https://github.com/JenSusann/ClubMatiq/issues/37), [#50](https://github.com/JenSusann/ClubMatiq/issues/50), [#52](https://github.com/JenSusann/ClubMatiq/issues/52), [#56](https://github.com/JenSusann/ClubMatiq/issues/56), [#160](https://github.com/JenSusann/ClubMatiq/issues/160) | [#11](https://github.com/JenSusann/ClubMatiq/issues/11), [#12](https://github.com/JenSusann/ClubMatiq/issues/12), [#18](https://github.com/JenSusann/ClubMatiq/issues/18), [#19](https://github.com/JenSusann/ClubMatiq/issues/19), [#20](https://github.com/JenSusann/ClubMatiq/issues/20), [#21](https://github.com/JenSusann/ClubMatiq/issues/21), [#35](https://github.com/JenSusann/ClubMatiq/issues/35), [#51](https://github.com/JenSusann/ClubMatiq/issues/51), [#66](https://github.com/JenSusann/ClubMatiq/issues/66), [#148](https://github.com/JenSusann/ClubMatiq/issues/148) | [#36](https://github.com/JenSusann/ClubMatiq/issues/36) | [#44](https://github.com/JenSusann/ClubMatiq/issues/44) | [#33](https://github.com/JenSusann/ClubMatiq/issues/33) | [#34](https://github.com/JenSusann/ClubMatiq/issues/34), [#49](https://github.com/JenSusann/ClubMatiq/issues/49), [#61](https://github.com/JenSusann/ClubMatiq/issues/61), [#68](https://github.com/JenSusann/ClubMatiq/issues/68), [#69](https://github.com/JenSusann/ClubMatiq/issues/69), [#169](https://github.com/JenSusann/ClubMatiq/issues/169) | [#46](https://github.com/JenSusann/ClubMatiq/issues/46), [#47](https://github.com/JenSusann/ClubMatiq/issues/47), [#48](https://github.com/JenSusann/ClubMatiq/issues/48), [#149](https://github.com/JenSusann/ClubMatiq/issues/149), [#168](https://github.com/JenSusann/ClubMatiq/issues/168), [#170](https://github.com/JenSusann/ClubMatiq/issues/170) | [#70](https://github.com/JenSusann/ClubMatiq/issues/70), [#161](https://github.com/JenSusann/ClubMatiq/issues/161), [#165](https://github.com/JenSusann/ClubMatiq/issues/165), [#166](https://github.com/JenSusann/ClubMatiq/issues/166) | – | – |
| Geschlossen ohne Versionsmeilenstein | – | – | [#67](https://github.com/JenSusann/ClubMatiq/issues/67) | – | – | – | – | [#128](https://github.com/JenSusann/ClubMatiq/issues/128) | – | – | – | – |
| V2.0.0 – GitHub Release veröffentlicht | [#76](https://github.com/JenSusann/ClubMatiq/issues/76), [#79](https://github.com/JenSusann/ClubMatiq/issues/79), [#88](https://github.com/JenSusann/ClubMatiq/issues/88), [#99](https://github.com/JenSusann/ClubMatiq/issues/99), [#295](https://github.com/JenSusann/ClubMatiq/issues/295) | [#72](https://github.com/JenSusann/ClubMatiq/issues/72), [#126](https://github.com/JenSusann/ClubMatiq/issues/126) | – | – | – | – | – | [#208](https://github.com/JenSusann/ClubMatiq/issues/208) | [#215](https://github.com/JenSusann/ClubMatiq/issues/215) | [#206](https://github.com/JenSusann/ClubMatiq/issues/206) | [#145](https://github.com/JenSusann/ClubMatiq/issues/145), [#212](https://github.com/JenSusann/ClubMatiq/issues/212) | – |
| V2.1.0 – geplant | – | – | [#82](https://github.com/JenSusann/ClubMatiq/issues/82), [#83](https://github.com/JenSusann/ClubMatiq/issues/83), [#85](https://github.com/JenSusann/ClubMatiq/issues/85), [#89](https://github.com/JenSusann/ClubMatiq/issues/89), [#90](https://github.com/JenSusann/ClubMatiq/issues/90), [#103](https://github.com/JenSusann/ClubMatiq/issues/103), [#108](https://github.com/JenSusann/ClubMatiq/issues/108), [#109](https://github.com/JenSusann/ClubMatiq/issues/109) | – | [#98](https://github.com/JenSusann/ClubMatiq/issues/98) | – | – | [#285](https://github.com/JenSusann/ClubMatiq/issues/285) | [#75](https://github.com/JenSusann/ClubMatiq/issues/75) | – | [#286](https://github.com/JenSusann/ClubMatiq/issues/286), [#287](https://github.com/JenSusann/ClubMatiq/issues/287) | [#293](https://github.com/JenSusann/ClubMatiq/issues/293) |
| V2.2.0 – geplant | – | – | – | – | – | [#80](https://github.com/JenSusann/ClubMatiq/issues/80), [#81](https://github.com/JenSusann/ClubMatiq/issues/81), [#110](https://github.com/JenSusann/ClubMatiq/issues/110), [#111](https://github.com/JenSusann/ClubMatiq/issues/111) | [#73](https://github.com/JenSusann/ClubMatiq/issues/73), [#84](https://github.com/JenSusann/ClubMatiq/issues/84) | – | – | – | – | – |
| V2.3.0 – geplant | – | – | – | [#96](https://github.com/JenSusann/ClubMatiq/issues/96) | – | – | – | [#87](https://github.com/JenSusann/ClubMatiq/issues/87), [#92](https://github.com/JenSusann/ClubMatiq/issues/92), [#106](https://github.com/JenSusann/ClubMatiq/issues/106), [#107](https://github.com/JenSusann/ClubMatiq/issues/107), [#129](https://github.com/JenSusann/ClubMatiq/issues/129) | [#74](https://github.com/JenSusann/ClubMatiq/issues/74) | [#86](https://github.com/JenSusann/ClubMatiq/issues/86), [#94](https://github.com/JenSusann/ClubMatiq/issues/94), [#97](https://github.com/JenSusann/ClubMatiq/issues/97) | – | – |
| V3.x – geplant | [#100](https://github.com/JenSusann/ClubMatiq/issues/100), [#101](https://github.com/JenSusann/ClubMatiq/issues/101), [#228](https://github.com/JenSusann/ClubMatiq/issues/228), [#229](https://github.com/JenSusann/ClubMatiq/issues/229), [#234](https://github.com/JenSusann/ClubMatiq/issues/234) | [#219](https://github.com/JenSusann/ClubMatiq/issues/219) | [#220](https://github.com/JenSusann/ClubMatiq/issues/220), [#221](https://github.com/JenSusann/ClubMatiq/issues/221), [#222](https://github.com/JenSusann/ClubMatiq/issues/222), [#223](https://github.com/JenSusann/ClubMatiq/issues/223), [#230](https://github.com/JenSusann/ClubMatiq/issues/230), [#231](https://github.com/JenSusann/ClubMatiq/issues/231), [#232](https://github.com/JenSusann/ClubMatiq/issues/232), [#236](https://github.com/JenSusann/ClubMatiq/issues/236) | [#245](https://github.com/JenSusann/ClubMatiq/issues/245) | [#240](https://github.com/JenSusann/ClubMatiq/issues/240) | [#78](https://github.com/JenSusann/ClubMatiq/issues/78), [#91](https://github.com/JenSusann/ClubMatiq/issues/91), [#237](https://github.com/JenSusann/ClubMatiq/issues/237), [#238](https://github.com/JenSusann/ClubMatiq/issues/238), [#239](https://github.com/JenSusann/ClubMatiq/issues/239), [#241](https://github.com/JenSusann/ClubMatiq/issues/241) | [#224](https://github.com/JenSusann/ClubMatiq/issues/224) | [#93](https://github.com/JenSusann/ClubMatiq/issues/93), [#112](https://github.com/JenSusann/ClubMatiq/issues/112), [#233](https://github.com/JenSusann/ClubMatiq/issues/233), [#243](https://github.com/JenSusann/ClubMatiq/issues/243) | [#77](https://github.com/JenSusann/ClubMatiq/issues/77), [#242](https://github.com/JenSusann/ClubMatiq/issues/242) | [#95](https://github.com/JenSusann/ClubMatiq/issues/95) | [#102](https://github.com/JenSusann/ClubMatiq/issues/102), [#104](https://github.com/JenSusann/ClubMatiq/issues/104), [#105](https://github.com/JenSusann/ClubMatiq/issues/105), [#113](https://github.com/JenSusann/ClubMatiq/issues/113), [#114](https://github.com/JenSusann/ClubMatiq/issues/114), [#139](https://github.com/JenSusann/ClubMatiq/issues/139), [#216](https://github.com/JenSusann/ClubMatiq/issues/216), [#225](https://github.com/JenSusann/ClubMatiq/issues/225), [#226](https://github.com/JenSusann/ClubMatiq/issues/226), [#227](https://github.com/JenSusann/ClubMatiq/issues/227), [#235](https://github.com/JenSusann/ClubMatiq/issues/235), [#244](https://github.com/JenSusann/ClubMatiq/issues/244) | – |
| V4.x – geplant | [#260](https://github.com/JenSusann/ClubMatiq/issues/260) | – | – | [#251](https://github.com/JenSusann/ClubMatiq/issues/251), [#252](https://github.com/JenSusann/ClubMatiq/issues/252), [#253](https://github.com/JenSusann/ClubMatiq/issues/253), [#254](https://github.com/JenSusann/ClubMatiq/issues/254) | [#246](https://github.com/JenSusann/ClubMatiq/issues/246) | [#261](https://github.com/JenSusann/ClubMatiq/issues/261) | – | [#247](https://github.com/JenSusann/ClubMatiq/issues/247), [#248](https://github.com/JenSusann/ClubMatiq/issues/248), [#249](https://github.com/JenSusann/ClubMatiq/issues/249), [#250](https://github.com/JenSusann/ClubMatiq/issues/250) | – | [#255](https://github.com/JenSusann/ClubMatiq/issues/255), [#256](https://github.com/JenSusann/ClubMatiq/issues/256), [#262](https://github.com/JenSusann/ClubMatiq/issues/262) | [#257](https://github.com/JenSusann/ClubMatiq/issues/257), [#258](https://github.com/JenSusann/ClubMatiq/issues/258), [#259](https://github.com/JenSusann/ClubMatiq/issues/259) | – |
| V5.x – geplant | [#267](https://github.com/JenSusann/ClubMatiq/issues/267) | [#270](https://github.com/JenSusann/ClubMatiq/issues/270) | – | – | – | – | – | – | – | [#263](https://github.com/JenSusann/ClubMatiq/issues/263), [#264](https://github.com/JenSusann/ClubMatiq/issues/264) | [#265](https://github.com/JenSusann/ClubMatiq/issues/265), [#266](https://github.com/JenSusann/ClubMatiq/issues/266), [#268](https://github.com/JenSusann/ClubMatiq/issues/268), [#269](https://github.com/JenSusann/ClubMatiq/issues/269), [#271](https://github.com/JenSusann/ClubMatiq/issues/271) | – |

## Lesbare Epic-Übersicht

### E01 – Zugang und Rollen

- **V1 – geschlossen, Release-Zuordnung:** [#13](https://github.com/JenSusann/ClubMatiq/issues/13), [#14](https://github.com/JenSusann/ClubMatiq/issues/14), [#15](https://github.com/JenSusann/ClubMatiq/issues/15), [#16](https://github.com/JenSusann/ClubMatiq/issues/16), [#32](https://github.com/JenSusann/ClubMatiq/issues/32), [#62](https://github.com/JenSusann/ClubMatiq/issues/62), [#64](https://github.com/JenSusann/ClubMatiq/issues/64)
- **V2.0.0 – GitHub Release veröffentlicht:** [#76](https://github.com/JenSusann/ClubMatiq/issues/76), [#79](https://github.com/JenSusann/ClubMatiq/issues/79), [#88](https://github.com/JenSusann/ClubMatiq/issues/88), [#99](https://github.com/JenSusann/ClubMatiq/issues/99), [#295](https://github.com/JenSusann/ClubMatiq/issues/295)
- **V3.x – geplant:** [#100](https://github.com/JenSusann/ClubMatiq/issues/100), [#101](https://github.com/JenSusann/ClubMatiq/issues/101), [#228](https://github.com/JenSusann/ClubMatiq/issues/228), [#229](https://github.com/JenSusann/ClubMatiq/issues/229), [#234](https://github.com/JenSusann/ClubMatiq/issues/234)
- **V4.x – geplant:** [#260](https://github.com/JenSusann/ClubMatiq/issues/260)
- **V5.x – geplant:** [#267](https://github.com/JenSusann/ClubMatiq/issues/267)

### E02 – Mitglieder und Kommunikation

- **V1 – geschlossen, Release-Zuordnung:** [#45](https://github.com/JenSusann/ClubMatiq/issues/45), [#63](https://github.com/JenSusann/ClubMatiq/issues/63), [#71](https://github.com/JenSusann/ClubMatiq/issues/71)
- **V2.0.0 – GitHub Release veröffentlicht:** [#72](https://github.com/JenSusann/ClubMatiq/issues/72), [#126](https://github.com/JenSusann/ClubMatiq/issues/126)
- **V3.x – geplant:** [#219](https://github.com/JenSusann/ClubMatiq/issues/219)
- **V5.x – geplant:** [#270](https://github.com/JenSusann/ClubMatiq/issues/270)

### E03 – Artikel und Lager

- **V1 – geschlossen, Release-Zuordnung:** [#8](https://github.com/JenSusann/ClubMatiq/issues/8), [#9](https://github.com/JenSusann/ClubMatiq/issues/9), [#10](https://github.com/JenSusann/ClubMatiq/issues/10), [#37](https://github.com/JenSusann/ClubMatiq/issues/37), [#50](https://github.com/JenSusann/ClubMatiq/issues/50), [#52](https://github.com/JenSusann/ClubMatiq/issues/52), [#56](https://github.com/JenSusann/ClubMatiq/issues/56), [#160](https://github.com/JenSusann/ClubMatiq/issues/160)
- **Geschlossen ohne Versionsmeilenstein:** [#67](https://github.com/JenSusann/ClubMatiq/issues/67)
- **V2.1.0 – geplant:** [#82](https://github.com/JenSusann/ClubMatiq/issues/82), [#83](https://github.com/JenSusann/ClubMatiq/issues/83), [#85](https://github.com/JenSusann/ClubMatiq/issues/85), [#89](https://github.com/JenSusann/ClubMatiq/issues/89), [#90](https://github.com/JenSusann/ClubMatiq/issues/90), [#103](https://github.com/JenSusann/ClubMatiq/issues/103), [#108](https://github.com/JenSusann/ClubMatiq/issues/108), [#109](https://github.com/JenSusann/ClubMatiq/issues/109)
- **V3.x – geplant:** [#220](https://github.com/JenSusann/ClubMatiq/issues/220), [#221](https://github.com/JenSusann/ClubMatiq/issues/221), [#222](https://github.com/JenSusann/ClubMatiq/issues/222), [#223](https://github.com/JenSusann/ClubMatiq/issues/223), [#230](https://github.com/JenSusann/ClubMatiq/issues/230), [#231](https://github.com/JenSusann/ClubMatiq/issues/231), [#232](https://github.com/JenSusann/ClubMatiq/issues/232), [#236](https://github.com/JenSusann/ClubMatiq/issues/236)

### E04 – Bestandskontrolle und Inventur

- **V1 – geschlossen, Release-Zuordnung:** [#11](https://github.com/JenSusann/ClubMatiq/issues/11), [#12](https://github.com/JenSusann/ClubMatiq/issues/12), [#18](https://github.com/JenSusann/ClubMatiq/issues/18), [#19](https://github.com/JenSusann/ClubMatiq/issues/19), [#20](https://github.com/JenSusann/ClubMatiq/issues/20), [#21](https://github.com/JenSusann/ClubMatiq/issues/21), [#35](https://github.com/JenSusann/ClubMatiq/issues/35), [#51](https://github.com/JenSusann/ClubMatiq/issues/51), [#66](https://github.com/JenSusann/ClubMatiq/issues/66), [#148](https://github.com/JenSusann/ClubMatiq/issues/148)
- **V2.3.0 – geplant:** [#96](https://github.com/JenSusann/ClubMatiq/issues/96)
- **V3.x – geplant:** [#245](https://github.com/JenSusann/ClubMatiq/issues/245)
- **V4.x – geplant:** [#251](https://github.com/JenSusann/ClubMatiq/issues/251), [#252](https://github.com/JenSusann/ClubMatiq/issues/252), [#253](https://github.com/JenSusann/ClubMatiq/issues/253), [#254](https://github.com/JenSusann/ClubMatiq/issues/254)

### E05 – Schäden und Bedarf

- **V1 – geschlossen, Release-Zuordnung:** [#36](https://github.com/JenSusann/ClubMatiq/issues/36)
- **V2.1.0 – geplant:** [#98](https://github.com/JenSusann/ClubMatiq/issues/98)
- **V3.x – geplant:** [#240](https://github.com/JenSusann/ClubMatiq/issues/240)
- **V4.x – geplant:** [#246](https://github.com/JenSusann/ClubMatiq/issues/246)

### E06 – Ausleihe und Rückgabe

- **V1 – geschlossen, Release-Zuordnung:** [#44](https://github.com/JenSusann/ClubMatiq/issues/44)
- **V2.2.0 – geplant:** [#80](https://github.com/JenSusann/ClubMatiq/issues/80), [#81](https://github.com/JenSusann/ClubMatiq/issues/81), [#110](https://github.com/JenSusann/ClubMatiq/issues/110), [#111](https://github.com/JenSusann/ClubMatiq/issues/111)
- **V3.x – geplant:** [#78](https://github.com/JenSusann/ClubMatiq/issues/78), [#91](https://github.com/JenSusann/ClubMatiq/issues/91), [#237](https://github.com/JenSusann/ClubMatiq/issues/237), [#238](https://github.com/JenSusann/ClubMatiq/issues/238), [#239](https://github.com/JenSusann/ClubMatiq/issues/239), [#241](https://github.com/JenSusann/ClubMatiq/issues/241)
- **V4.x – geplant:** [#261](https://github.com/JenSusann/ClubMatiq/issues/261)

### E07 – QR-Zugang

- **V1 – geschlossen, Release-Zuordnung:** [#33](https://github.com/JenSusann/ClubMatiq/issues/33)
- **V2.2.0 – geplant:** [#73](https://github.com/JenSusann/ClubMatiq/issues/73), [#84](https://github.com/JenSusann/ClubMatiq/issues/84)
- **V3.x – geplant:** [#224](https://github.com/JenSusann/ClubMatiq/issues/224)

### E08 – Verkauf und Ansprüche

- **V1 – geschlossen, Release-Zuordnung:** [#34](https://github.com/JenSusann/ClubMatiq/issues/34), [#49](https://github.com/JenSusann/ClubMatiq/issues/49), [#61](https://github.com/JenSusann/ClubMatiq/issues/61), [#68](https://github.com/JenSusann/ClubMatiq/issues/68), [#69](https://github.com/JenSusann/ClubMatiq/issues/69), [#169](https://github.com/JenSusann/ClubMatiq/issues/169)
- **Geschlossen ohne Versionsmeilenstein:** [#128](https://github.com/JenSusann/ClubMatiq/issues/128)
- **V2.0.0 – GitHub Release veröffentlicht:** [#208](https://github.com/JenSusann/ClubMatiq/issues/208)
- **V2.1.0 – geplant:** [#285](https://github.com/JenSusann/ClubMatiq/issues/285)
- **V2.3.0 – geplant:** [#87](https://github.com/JenSusann/ClubMatiq/issues/87), [#92](https://github.com/JenSusann/ClubMatiq/issues/92), [#106](https://github.com/JenSusann/ClubMatiq/issues/106), [#107](https://github.com/JenSusann/ClubMatiq/issues/107), [#129](https://github.com/JenSusann/ClubMatiq/issues/129)
- **V3.x – geplant:** [#93](https://github.com/JenSusann/ClubMatiq/issues/93), [#112](https://github.com/JenSusann/ClubMatiq/issues/112), [#233](https://github.com/JenSusann/ClubMatiq/issues/233), [#243](https://github.com/JenSusann/ClubMatiq/issues/243)
- **V4.x – geplant:** [#247](https://github.com/JenSusann/ClubMatiq/issues/247), [#248](https://github.com/JenSusann/ClubMatiq/issues/248), [#249](https://github.com/JenSusann/ClubMatiq/issues/249), [#250](https://github.com/JenSusann/ClubMatiq/issues/250)

### E09 – Beschaffung und Übergabe

- **V1 – geschlossen, Release-Zuordnung:** [#46](https://github.com/JenSusann/ClubMatiq/issues/46), [#47](https://github.com/JenSusann/ClubMatiq/issues/47), [#48](https://github.com/JenSusann/ClubMatiq/issues/48), [#149](https://github.com/JenSusann/ClubMatiq/issues/149), [#168](https://github.com/JenSusann/ClubMatiq/issues/168), [#170](https://github.com/JenSusann/ClubMatiq/issues/170)
- **V2.0.0 – GitHub Release veröffentlicht:** [#215](https://github.com/JenSusann/ClubMatiq/issues/215)
- **V2.1.0 – geplant:** [#75](https://github.com/JenSusann/ClubMatiq/issues/75)
- **V2.3.0 – geplant:** [#74](https://github.com/JenSusann/ClubMatiq/issues/74)
- **V3.x – geplant:** [#77](https://github.com/JenSusann/ClubMatiq/issues/77), [#242](https://github.com/JenSusann/ClubMatiq/issues/242)

### E10 – Zahlungen und Belege

- **V1 – geschlossen, Release-Zuordnung:** [#70](https://github.com/JenSusann/ClubMatiq/issues/70), [#161](https://github.com/JenSusann/ClubMatiq/issues/161), [#165](https://github.com/JenSusann/ClubMatiq/issues/165), [#166](https://github.com/JenSusann/ClubMatiq/issues/166)
- **V2.0.0 – GitHub Release veröffentlicht:** [#206](https://github.com/JenSusann/ClubMatiq/issues/206)
- **V2.3.0 – geplant:** [#86](https://github.com/JenSusann/ClubMatiq/issues/86), [#94](https://github.com/JenSusann/ClubMatiq/issues/94), [#97](https://github.com/JenSusann/ClubMatiq/issues/97)
- **V3.x – geplant:** [#95](https://github.com/JenSusann/ClubMatiq/issues/95)
- **V4.x – geplant:** [#255](https://github.com/JenSusann/ClubMatiq/issues/255), [#256](https://github.com/JenSusann/ClubMatiq/issues/256), [#262](https://github.com/JenSusann/ClubMatiq/issues/262)
- **V5.x – geplant:** [#263](https://github.com/JenSusann/ClubMatiq/issues/263), [#264](https://github.com/JenSusann/ClubMatiq/issues/264)

### E11 – Betrieb und Weiterentwicklung

- **V2.0.0 – GitHub Release veröffentlicht:** [#145](https://github.com/JenSusann/ClubMatiq/issues/145), [#212](https://github.com/JenSusann/ClubMatiq/issues/212)
- **V2.1.0 – geplant:** [#286](https://github.com/JenSusann/ClubMatiq/issues/286), [#287](https://github.com/JenSusann/ClubMatiq/issues/287)
- **V3.x – geplant:** [#102](https://github.com/JenSusann/ClubMatiq/issues/102), [#104](https://github.com/JenSusann/ClubMatiq/issues/104), [#105](https://github.com/JenSusann/ClubMatiq/issues/105), [#113](https://github.com/JenSusann/ClubMatiq/issues/113), [#114](https://github.com/JenSusann/ClubMatiq/issues/114), [#139](https://github.com/JenSusann/ClubMatiq/issues/139), [#216](https://github.com/JenSusann/ClubMatiq/issues/216), [#225](https://github.com/JenSusann/ClubMatiq/issues/225), [#226](https://github.com/JenSusann/ClubMatiq/issues/226), [#227](https://github.com/JenSusann/ClubMatiq/issues/227), [#235](https://github.com/JenSusann/ClubMatiq/issues/235), [#244](https://github.com/JenSusann/ClubMatiq/issues/244)
- **V4.x – geplant:** [#257](https://github.com/JenSusann/ClubMatiq/issues/257), [#258](https://github.com/JenSusann/ClubMatiq/issues/258), [#259](https://github.com/JenSusann/ClubMatiq/issues/259)
- **V5.x – geplant:** [#265](https://github.com/JenSusann/ClubMatiq/issues/265), [#266](https://github.com/JenSusann/ClubMatiq/issues/266), [#268](https://github.com/JenSusann/ClubMatiq/issues/268), [#269](https://github.com/JenSusann/ClubMatiq/issues/269), [#271](https://github.com/JenSusann/ClubMatiq/issues/271)

### E12 – Trainingsplanung

- **V2.1.0 – geplant:** [#293](https://github.com/JenSusann/ClubMatiq/issues/293)

## MoSCoW – retrospektive Priorisierung

Stand 22.12.2026. Must bleibt der vorgeschlagene Material-Kernworkflow und ist nicht die verbindliche ZHAW-Mindestanforderungsliste. Should umfasst wichtige bereits umgesetzte Ergänzungen, einschliesslich V2; Could bezeichnet zusätzliche geschlossene Stories. Won't (Abgabestand) bezeichnet spätere Releases, nicht dauerhaft verworfene Funktionen. Die V2-Zuordnung folgt dem vorgesehenen Abgabestand; eine endgültige Freigabe und fachliche Priorisierung erfolgen separat.

| Story | Aktivität | Priorität | Begründung |
|---|---|---|---|
| [US-8](https://github.com/JenSusann/ClubMatiq/issues/8) | Inventar und Inventur | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-9](https://github.com/JenSusann/ClubMatiq/issues/9) | Inventar und Inventur | Must | Kernablauf oder notwendiger Zugang |
| [US-10](https://github.com/JenSusann/ClubMatiq/issues/10) | Inventar und Inventur | Must | Kernablauf oder notwendiger Zugang |
| [US-11](https://github.com/JenSusann/ClubMatiq/issues/11) | Inventar und Inventur | Must | Kernablauf oder notwendiger Zugang |
| [US-12](https://github.com/JenSusann/ClubMatiq/issues/12) | Inventar und Inventur | Must | Kernablauf oder notwendiger Zugang |
| [US-13](https://github.com/JenSusann/ClubMatiq/issues/13) | Verein und Zugang | Must | Kernablauf oder notwendiger Zugang |
| [US-14](https://github.com/JenSusann/ClubMatiq/issues/14) | Verein und Zugang | Must | Kernablauf oder notwendiger Zugang |
| [US-15](https://github.com/JenSusann/ClubMatiq/issues/15) | Verein und Zugang | Must | Kernablauf oder notwendiger Zugang |
| [US-16](https://github.com/JenSusann/ClubMatiq/issues/16) | Verein und Zugang | Must | Kernablauf oder notwendiger Zugang |
| [US-18](https://github.com/JenSusann/ClubMatiq/issues/18) | Inventar und Inventur | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-19](https://github.com/JenSusann/ClubMatiq/issues/19) | Inventar und Inventur | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-20](https://github.com/JenSusann/ClubMatiq/issues/20) | Inventar und Inventur | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-21](https://github.com/JenSusann/ClubMatiq/issues/21) | Inventar und Inventur | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-32](https://github.com/JenSusann/ClubMatiq/issues/32) | Verein und Zugang | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-33](https://github.com/JenSusann/ClubMatiq/issues/33) | Ausleihe und QR | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-34](https://github.com/JenSusann/ClubMatiq/issues/34) | Kleider und Beschaffung | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-35](https://github.com/JenSusann/ClubMatiq/issues/35) | Inventar und Inventur | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-36](https://github.com/JenSusann/ClubMatiq/issues/36) | Inventar und Inventur | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-37](https://github.com/JenSusann/ClubMatiq/issues/37) | Inventar und Inventur | Must | Kernablauf oder notwendiger Zugang |
| [US-44](https://github.com/JenSusann/ClubMatiq/issues/44) | Ausleihe und QR | Must | Kernablauf oder notwendiger Zugang |
| [US-45](https://github.com/JenSusann/ClubMatiq/issues/45) | Verein und Zugang | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-46](https://github.com/JenSusann/ClubMatiq/issues/46) | Kleider und Beschaffung | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-47](https://github.com/JenSusann/ClubMatiq/issues/47) | Kleider und Beschaffung | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-48](https://github.com/JenSusann/ClubMatiq/issues/48) | Kleider und Beschaffung | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-49](https://github.com/JenSusann/ClubMatiq/issues/49) | Kleider und Beschaffung | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-50](https://github.com/JenSusann/ClubMatiq/issues/50) | Inventar und Inventur | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-51](https://github.com/JenSusann/ClubMatiq/issues/51) | Inventar und Inventur | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-52](https://github.com/JenSusann/ClubMatiq/issues/52) | Inventar und Inventur | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-56](https://github.com/JenSusann/ClubMatiq/issues/56) | Inventar und Inventur | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-61](https://github.com/JenSusann/ClubMatiq/issues/61) | Kleider und Beschaffung | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-62](https://github.com/JenSusann/ClubMatiq/issues/62) | Verein und Zugang | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-63](https://github.com/JenSusann/ClubMatiq/issues/63) | Verein und Zugang | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-64](https://github.com/JenSusann/ClubMatiq/issues/64) | Verein und Zugang | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-66](https://github.com/JenSusann/ClubMatiq/issues/66) | Inventar und Inventur | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-67](https://github.com/JenSusann/ClubMatiq/issues/67) | Inventar und Inventur | Could | Zusätzliche bereits geschlossene Story |
| [US-68](https://github.com/JenSusann/ClubMatiq/issues/68) | Kleider und Beschaffung | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-69](https://github.com/JenSusann/ClubMatiq/issues/69) | Kleider und Beschaffung | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-70](https://github.com/JenSusann/ClubMatiq/issues/70) | Finanzen | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-71](https://github.com/JenSusann/ClubMatiq/issues/71) | Verein und Zugang | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-72](https://github.com/JenSusann/ClubMatiq/issues/72) | Verein und Zugang | Should | Teil des vorgesehenen V2-Abgabestands |
| [US-73](https://github.com/JenSusann/ClubMatiq/issues/73) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v2.2.0; nach der Abgabe |
| [US-74](https://github.com/JenSusann/ClubMatiq/issues/74) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v2.3.0; nach der Abgabe |
| [US-75](https://github.com/JenSusann/ClubMatiq/issues/75) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-76](https://github.com/JenSusann/ClubMatiq/issues/76) | Verein und Zugang | Should | Teil des vorgesehenen V2-Abgabestands |
| [US-77](https://github.com/JenSusann/ClubMatiq/issues/77) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-78](https://github.com/JenSusann/ClubMatiq/issues/78) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-79](https://github.com/JenSusann/ClubMatiq/issues/79) | Verein und Zugang | Should | Teil des vorgesehenen V2-Abgabestands |
| [US-80](https://github.com/JenSusann/ClubMatiq/issues/80) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v2.2.0; nach der Abgabe |
| [US-81](https://github.com/JenSusann/ClubMatiq/issues/81) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v2.2.0; nach der Abgabe |
| [US-82](https://github.com/JenSusann/ClubMatiq/issues/82) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-83](https://github.com/JenSusann/ClubMatiq/issues/83) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-84](https://github.com/JenSusann/ClubMatiq/issues/84) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v2.2.0; nach der Abgabe |
| [US-85](https://github.com/JenSusann/ClubMatiq/issues/85) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-86](https://github.com/JenSusann/ClubMatiq/issues/86) | Finanzen | Won't (Abgabestand) | Geplant für v2.3.0; nach der Abgabe |
| [US-87](https://github.com/JenSusann/ClubMatiq/issues/87) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v2.3.0; nach der Abgabe |
| [US-88](https://github.com/JenSusann/ClubMatiq/issues/88) | Verein und Zugang | Should | Teil des vorgesehenen V2-Abgabestands |
| [US-89](https://github.com/JenSusann/ClubMatiq/issues/89) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-90](https://github.com/JenSusann/ClubMatiq/issues/90) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-91](https://github.com/JenSusann/ClubMatiq/issues/91) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-92](https://github.com/JenSusann/ClubMatiq/issues/92) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v2.3.0; nach der Abgabe |
| [US-93](https://github.com/JenSusann/ClubMatiq/issues/93) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-94](https://github.com/JenSusann/ClubMatiq/issues/94) | Finanzen | Won't (Abgabestand) | Geplant für v2.3.0; nach der Abgabe |
| [US-95](https://github.com/JenSusann/ClubMatiq/issues/95) | Finanzen | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-96](https://github.com/JenSusann/ClubMatiq/issues/96) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v2.3.0; nach der Abgabe |
| [US-97](https://github.com/JenSusann/ClubMatiq/issues/97) | Finanzen | Won't (Abgabestand) | Geplant für v2.3.0; nach der Abgabe |
| [US-98](https://github.com/JenSusann/ClubMatiq/issues/98) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-99](https://github.com/JenSusann/ClubMatiq/issues/99) | Verein und Zugang | Should | Teil des vorgesehenen V2-Abgabestands |
| [US-100](https://github.com/JenSusann/ClubMatiq/issues/100) | Verein und Zugang | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-101](https://github.com/JenSusann/ClubMatiq/issues/101) | Verein und Zugang | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-102](https://github.com/JenSusann/ClubMatiq/issues/102) | Plattform | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-103](https://github.com/JenSusann/ClubMatiq/issues/103) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-104](https://github.com/JenSusann/ClubMatiq/issues/104) | Plattform | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-105](https://github.com/JenSusann/ClubMatiq/issues/105) | Verein und Zugang | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-106](https://github.com/JenSusann/ClubMatiq/issues/106) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v2.3.0; nach der Abgabe |
| [US-107](https://github.com/JenSusann/ClubMatiq/issues/107) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v2.3.0; nach der Abgabe |
| [US-108](https://github.com/JenSusann/ClubMatiq/issues/108) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-109](https://github.com/JenSusann/ClubMatiq/issues/109) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-110](https://github.com/JenSusann/ClubMatiq/issues/110) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v2.2.0; nach der Abgabe |
| [US-111](https://github.com/JenSusann/ClubMatiq/issues/111) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v2.2.0; nach der Abgabe |
| [US-112](https://github.com/JenSusann/ClubMatiq/issues/112) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-113](https://github.com/JenSusann/ClubMatiq/issues/113) | Plattform | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-114](https://github.com/JenSusann/ClubMatiq/issues/114) | Plattform | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-126](https://github.com/JenSusann/ClubMatiq/issues/126) | Verein und Zugang | Should | Teil des vorgesehenen V2-Abgabestands |
| [US-128](https://github.com/JenSusann/ClubMatiq/issues/128) | Kleider und Beschaffung | Could | Zusätzliche bereits geschlossene Story |
| [US-129](https://github.com/JenSusann/ClubMatiq/issues/129) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v2.3.0; nach der Abgabe |
| [US-139](https://github.com/JenSusann/ClubMatiq/issues/139) | Plattform | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-145](https://github.com/JenSusann/ClubMatiq/issues/145) | Plattform | Should | Teil des vorgesehenen V2-Abgabestands |
| [US-148](https://github.com/JenSusann/ClubMatiq/issues/148) | Inventar und Inventur | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-149](https://github.com/JenSusann/ClubMatiq/issues/149) | Kleider und Beschaffung | Could | Zusätzliche bereits geschlossene Story |
| [US-160](https://github.com/JenSusann/ClubMatiq/issues/160) | Finanzen | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-161](https://github.com/JenSusann/ClubMatiq/issues/161) | Finanzen | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-165](https://github.com/JenSusann/ClubMatiq/issues/165) | Finanzen | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-166](https://github.com/JenSusann/ClubMatiq/issues/166) | Finanzen | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-168](https://github.com/JenSusann/ClubMatiq/issues/168) | Kleider und Beschaffung | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-169](https://github.com/JenSusann/ClubMatiq/issues/169) | Kleider und Beschaffung | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-170](https://github.com/JenSusann/ClubMatiq/issues/170) | Kleider und Beschaffung | Should | Ergänzt Kernabläufe und betriebliche Nachvollziehbarkeit |
| [US-206](https://github.com/JenSusann/ClubMatiq/issues/206) | Finanzen | Should | Teil des vorgesehenen V2-Abgabestands |
| [US-208](https://github.com/JenSusann/ClubMatiq/issues/208) | Kleider und Beschaffung | Should | Teil des vorgesehenen V2-Abgabestands |
| [US-212](https://github.com/JenSusann/ClubMatiq/issues/212) | Plattform | Should | Teil des vorgesehenen V2-Abgabestands |
| [US-215](https://github.com/JenSusann/ClubMatiq/issues/215) | Kleider und Beschaffung | Should | Teil des vorgesehenen V2-Abgabestands |
| [US-216](https://github.com/JenSusann/ClubMatiq/issues/216) | Plattform | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-219](https://github.com/JenSusann/ClubMatiq/issues/219) | Verein und Zugang | Won't (Abgabestand) | Geplant für v3.0.0; nach der Abgabe |
| [US-220](https://github.com/JenSusann/ClubMatiq/issues/220) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v3.1.0; nach der Abgabe |
| [US-221](https://github.com/JenSusann/ClubMatiq/issues/221) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v3.1.0; nach der Abgabe |
| [US-222](https://github.com/JenSusann/ClubMatiq/issues/222) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v3.1.0; nach der Abgabe |
| [US-223](https://github.com/JenSusann/ClubMatiq/issues/223) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v3.1.0; nach der Abgabe |
| [US-224](https://github.com/JenSusann/ClubMatiq/issues/224) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v3.1.0; nach der Abgabe |
| [US-225](https://github.com/JenSusann/ClubMatiq/issues/225) | Plattform | Won't (Abgabestand) | Geplant für v3.1.0; nach der Abgabe |
| [US-226](https://github.com/JenSusann/ClubMatiq/issues/226) | Plattform | Won't (Abgabestand) | Geplant für v3.1.0; nach der Abgabe |
| [US-227](https://github.com/JenSusann/ClubMatiq/issues/227) | Plattform | Won't (Abgabestand) | Geplant für v3.1.0; nach der Abgabe |
| [US-228](https://github.com/JenSusann/ClubMatiq/issues/228) | Verein und Zugang | Won't (Abgabestand) | Geplant für v3.1.0; nach der Abgabe |
| [US-229](https://github.com/JenSusann/ClubMatiq/issues/229) | Verein und Zugang | Won't (Abgabestand) | Geplant für v3.1.0; nach der Abgabe |
| [US-230](https://github.com/JenSusann/ClubMatiq/issues/230) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v3.2.0; nach der Abgabe |
| [US-231](https://github.com/JenSusann/ClubMatiq/issues/231) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v3.2.0; nach der Abgabe |
| [US-232](https://github.com/JenSusann/ClubMatiq/issues/232) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v3.2.0; nach der Abgabe |
| [US-233](https://github.com/JenSusann/ClubMatiq/issues/233) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v3.2.0; nach der Abgabe |
| [US-234](https://github.com/JenSusann/ClubMatiq/issues/234) | Verein und Zugang | Won't (Abgabestand) | Geplant für v3.2.0; nach der Abgabe |
| [US-235](https://github.com/JenSusann/ClubMatiq/issues/235) | Plattform | Won't (Abgabestand) | Geplant für v3.2.0; nach der Abgabe |
| [US-236](https://github.com/JenSusann/ClubMatiq/issues/236) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v3.3.0; nach der Abgabe |
| [US-237](https://github.com/JenSusann/ClubMatiq/issues/237) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v3.3.0; nach der Abgabe |
| [US-238](https://github.com/JenSusann/ClubMatiq/issues/238) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v3.3.0; nach der Abgabe |
| [US-239](https://github.com/JenSusann/ClubMatiq/issues/239) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v3.5.0; nach der Abgabe |
| [US-240](https://github.com/JenSusann/ClubMatiq/issues/240) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v3.5.0; nach der Abgabe |
| [US-241](https://github.com/JenSusann/ClubMatiq/issues/241) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v3.5.0; nach der Abgabe |
| [US-242](https://github.com/JenSusann/ClubMatiq/issues/242) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v3.5.0; nach der Abgabe |
| [US-243](https://github.com/JenSusann/ClubMatiq/issues/243) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v3.5.0; nach der Abgabe |
| [US-244](https://github.com/JenSusann/ClubMatiq/issues/244) | Plattform | Won't (Abgabestand) | Geplant für v3.5.0; nach der Abgabe |
| [US-245](https://github.com/JenSusann/ClubMatiq/issues/245) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v3.5.0; nach der Abgabe |
| [US-246](https://github.com/JenSusann/ClubMatiq/issues/246) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-247](https://github.com/JenSusann/ClubMatiq/issues/247) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-248](https://github.com/JenSusann/ClubMatiq/issues/248) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-249](https://github.com/JenSusann/ClubMatiq/issues/249) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-250](https://github.com/JenSusann/ClubMatiq/issues/250) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-251](https://github.com/JenSusann/ClubMatiq/issues/251) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-252](https://github.com/JenSusann/ClubMatiq/issues/252) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-253](https://github.com/JenSusann/ClubMatiq/issues/253) | Inventar und Inventur | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-254](https://github.com/JenSusann/ClubMatiq/issues/254) | Finanzen | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-255](https://github.com/JenSusann/ClubMatiq/issues/255) | Finanzen | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-256](https://github.com/JenSusann/ClubMatiq/issues/256) | Finanzen | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-257](https://github.com/JenSusann/ClubMatiq/issues/257) | Plattform | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-258](https://github.com/JenSusann/ClubMatiq/issues/258) | Plattform | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-259](https://github.com/JenSusann/ClubMatiq/issues/259) | Plattform | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-260](https://github.com/JenSusann/ClubMatiq/issues/260) | Verein und Zugang | Won't (Abgabestand) | Geplant für v4.0.0; nach der Abgabe |
| [US-261](https://github.com/JenSusann/ClubMatiq/issues/261) | Ausleihe und QR | Won't (Abgabestand) | Geplant für v4.1.0; nach der Abgabe |
| [US-262](https://github.com/JenSusann/ClubMatiq/issues/262) | Finanzen | Won't (Abgabestand) | Geplant für v4.1.0; nach der Abgabe |
| [US-263](https://github.com/JenSusann/ClubMatiq/issues/263) | Finanzen | Won't (Abgabestand) | Geplant für v5.0.0; nach der Abgabe |
| [US-264](https://github.com/JenSusann/ClubMatiq/issues/264) | Finanzen | Won't (Abgabestand) | Geplant für v5.0.0; nach der Abgabe |
| [US-265](https://github.com/JenSusann/ClubMatiq/issues/265) | Plattform | Won't (Abgabestand) | Geplant für v5.0.0; nach der Abgabe |
| [US-266](https://github.com/JenSusann/ClubMatiq/issues/266) | Plattform | Won't (Abgabestand) | Geplant für v5.0.0; nach der Abgabe |
| [US-267](https://github.com/JenSusann/ClubMatiq/issues/267) | Verein und Zugang | Won't (Abgabestand) | Geplant für v5.0.0; nach der Abgabe |
| [US-268](https://github.com/JenSusann/ClubMatiq/issues/268) | Plattform | Won't (Abgabestand) | Geplant für v5.0.0; nach der Abgabe |
| [US-269](https://github.com/JenSusann/ClubMatiq/issues/269) | Plattform | Won't (Abgabestand) | Geplant für v5.0.0; nach der Abgabe |
| [US-270](https://github.com/JenSusann/ClubMatiq/issues/270) | Verein und Zugang | Won't (Abgabestand) | Geplant für v5.0.0; nach der Abgabe |
| [US-271](https://github.com/JenSusann/ClubMatiq/issues/271) | Plattform | Won't (Abgabestand) | Geplant für v5.0.0; nach der Abgabe |
| [US-285](https://github.com/JenSusann/ClubMatiq/issues/285) | Kleider und Beschaffung | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-286](https://github.com/JenSusann/ClubMatiq/issues/286) | Plattform | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-287](https://github.com/JenSusann/ClubMatiq/issues/287) | Plattform | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-293](https://github.com/JenSusann/ClubMatiq/issues/293) | Plattform | Won't (Abgabestand) | Geplant für v2.1.0; nach der Abgabe |
| [US-295](https://github.com/JenSusann/ClubMatiq/issues/295) | Verein und Zugang | Should | Teil des vorgesehenen V2-Abgabestands |

---

## Methodenbegründung

Stand 01.12.2026. Die Artefakte wurden KI-gestützt nachträglich aus bestehenden Issues, Roadmap und Testprotokoll aufbereitet. Sie ersetzen weder ursprüngliche Designartefakte noch empirische Evaluation.

### User Stories und INVEST

Vorlesung 12 (Folien 7–10) stellt funktionale Anforderungen aus Rolle, Ziel und Nutzen sowie INVEST vor. Technische Aufgaben und reine Fehlerkorrekturen werden separat geführt. Independent: fachliche Abhängigkeiten explizit in Issues belassen; Negotiable: keine Implementierung in der Story vorschreiben; Valuable: Nutzen nennen; Estimable und Small: Umfang anhand Akzeptanzkriterien prüfen, grosse Issues bei Bedarf aufteilen; Testable: beobachtbare Kriterien und Nachweise verknüpfen. Die vollständige individuelle INVEST-Prüfung ist noch offen; eine Story pro Issue ist nicht automatisch ein unabhängiger Vertical Slice.

### User Story Mapping

Die [Story Map](#visuelle-übersicht) ordnet Anforderungen nach fachlichen Aktivitäten und Release-Schnitten. Sie ergänzt die Roadmap um Nutzerperspektiven und macht Lücken sichtbar. Die Methode wird als Vertiefung der im Unterricht behandelten User Stories eingesetzt, nicht als garantiert zusätzlicher Bewertungspunkt.

### Requirements Traceability

Die [Matrix](Requirements-Traceability-Matrix.md) verbindet Stories mit Issues und vorhandenen Testfall-IDs. Sie erweitert die kompakte README-Matrix, vermeidet doppelte Testprotokolle und kennzeichnet fehlende Zuordnungen. Pilotfeedback (#115) ist als Quelle von Verbesserungsissues von der formalen Nutzerevaluation (#23–26) zu unterscheiden. Die zwei externen Testpersonen vom 16.12.2026 lieferten konkrete Verbesserungsbedarfe: #285–287 sowie #216. Die Wirksamkeitsnachprüfung #26 bleibt offen. Keine nachträgliche Behauptung neuer Tests oder ursprünglicher Planung.

### Quellen

ZHAW, Prototyping – Vorlesung 12, Weitere Tools und Methoden, Folien 7–10 und 19–20; [INVEST](https://xp123.com/articles/invest-in-good-stories-and-smart-tasks/); [Projekt-Roadmap](../releases/ROADMAP.md); [README](../../README.md).

### INVEST – exemplarische Prüfung

| Story | I / N / V | E / S | T | Entscheidung |
|---|---|---|---|---|
| US-9 | Fachlicher Nutzen klar; Stammdaten vorausgesetzt | Erfassen und Bearbeiten gemeinsam; Aufwand nicht separat geschätzt | Akzeptanzkriterien im Issue | Bei Bedarf in Anlage und Bearbeitung teilen |
| US-34 | Nutzen klar; Abhängigkeiten zu Mitgliedern und Bestand | Breiter Funktionsumfang, kein kleiner Slice | ST-34 und weitere Verkaufsabnahmen | Als Epic-ähnliche Story behandeln; Teilfunktionen über Folgeissues |
| US-148 | Nutzen klar; Inventur vorausgesetzt | Enger Löschvorgang; Aufwand im Issue vorläufig klein | Kriterien für begonnene und unbegonnene Inventur | Geeigneter kleiner Slice, Nachweis separat prüfen |
| US-170 | Nutzen klar; Bestellungen und Lager vorausgesetzt | Übersicht, Export und Entwurfserstellung zusammen; Aufwand nicht separat geschätzt | ST-170-01–20 bestanden | Breiter Slice; bei weiterer Planung in Übersicht, Export und Entwurf trennen |

Die Prüfung ist exemplarisch, keine vollständige INVEST-Zertifizierung aller Stories. [Pilotfeedback-Zuordnung](Requirements-Traceability-Matrix.md).
