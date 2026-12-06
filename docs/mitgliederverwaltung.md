# Mitgliederverwaltung

## Mitglieder erfassen und bearbeiten

Unter **Stammdaten → Mitglieder** können Administratoren neben dem ClubDesk-Import auch Mitglieder direkt erfassen. Vor- und Nachname sind Pflichtfelder. Anrede, Adresse, PLZ, Ort und aktive Riegen können ergänzt werden. Manuelle Mitglieder benötigen keine ClubDesk-ID.

Bei identischen Namen erscheint vor der Anlage eine Dublettenwarnung. Nur wenn es sich tatsächlich um unterschiedliche Personen handelt, sollte die separate Anlage bestätigt werden.

Manuelle Mitglieder können bearbeitet, deaktiviert und reaktiviert werden. Die Deaktivierung erhält die bisherige Historie. Ein erneuter ClubDesk-Import soll manuelle Mitglieder nicht überschreiben.

## Erstbezugsansprüche

Die Mitgliederübersicht zeigt pro Anspruchsgruppe den aktuellen Status:

- **Verfügbar:** Das Mitglied erfüllt die Anspruchsvoraussetzungen und hat den Erstbezug noch nicht beansprucht.
- **Beansprucht:** Ein Erstbezug wurde bereits über einen Verkauf oder manuell erfasst.
- **Nicht anspruchsberechtigt:** Die aktuellen Voraussetzungen sind nicht erfüllt.

Mit dem Erstbezugsfilter können Mitglieder nach diesen Statuswerten gesucht werden.

### Historischen Erstbezug erfassen

1. Mitglied suchen.
2. Beim verfügbaren Anspruch **Als beansprucht markieren** wählen.
3. Sicherheitsabfrage bestätigen.

Es wird kein Verkauf, keine Rechnung und keine Lagerbewegung erzeugt. Der Anspruch wird für zukünftige Verkäufe als beansprucht geführt. Die Änderung wird mit Datum und Benutzer protokolliert.

### Erstbezug freigeben

Bei einem beanspruchten Anspruch ohne zugeordneten aktiven Verkauf **Freigeben** wählen und bestätigen. Besteht ein aktiver Verkauf, muss dieser zuerst über den vorgesehenen Verkaufskorrekturprozess korrigiert werden.

Die Freigabe verändert weder Lagerbestände noch Rechnungen. Die aktuelle Riegenzuordnung und Rabattregel bestimmen weiterhin, ob ein freigegebener Anspruch tatsächlich verfügbar ist.

## Berechtigungen

Die Verwaltung erfordert das Recht `mitglieder:verwalten`. Mitglieder und Ansprüche sind auf den eigenen Verein beschränkt.

## Technische Inbetriebnahme

Vor der erstmaligen Anlage mehrerer manueller Mitglieder muss der bisherige eindeutige ClubDesk-Index durch den partiellen eindeutigen Index ersetzt werden. Die Migration zuerst in DEV prüfen. Keine produktive Migration ohne Backup und Freigabe.

Siehe auch [Abnahmetestprotokoll ST-72](testing/ST-72-Mitgliederverwaltung.md).

Stand: V2.0.0 in Entwicklung; Veröffentlichung nach erfolgreicher Abnahme.
