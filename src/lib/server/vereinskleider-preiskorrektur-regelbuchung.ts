import { historischeKombinationsVerteilung, historischeManuelleRabattVerteilung } from './vereinskleider-preiskorrektur';
import { korrekturRappen } from './verrechnungskorrekturen';

type Preis = { bisher: number; neu: number; menge: number };
type Regel = { id: string; art: 'prozent' | 'betrag' | 'fixpreis'; wert: number };
type Abschnitt = { positionsIndex: number; abStueck: number; menge: number; rabattRappen: number; regelId: string };

export function rekonstruiereRegelbuchung(preise: readonly Preis[], regeln: readonly Regel[],
  abschnitte: readonly Abschnitt[], manuell: number, alteManuelleRabatte: readonly number[]) {
  // Die Buchung benötigt eine eindeutige Zuordnung des Regelbetrags je Position.
  // Mehrere Abschnitte derselben Regel auf derselben Position dürfen nicht
  // jeweils den gesamten Positionsrabatt erhalten.
  const schluessel = new Set<string>();
  for (const a of abschnitte) {
    const key = JSON.stringify([a.regelId, a.positionsIndex]);
    if (schluessel.has(key)) throw new Error('Mehrdeutige Regelabschnitte für Buchung.');
    schluessel.add(key);
  }
  const verteilt = historischeKombinationsVerteilung(preise, regeln, abschnitte, true);
  if (alteManuelleRabatte.length !== preise.length) throw new Error('Manuelle Rabattbasis fehlt.');
  const zusatz = historischeManuelleRabattVerteilung(manuell, verteilt.map((t, i) => ({
    ...t, manuellerRabattRappen: alteManuelleRabatte[i]
  })));
  const neueAbschnitte = abschnitte.map(a => ({ ...a }));
  const regelbetraege = regeln.map(regel => {
    const teile = abschnitte.filter(a => a.regelId === regel.id);
    const lokal = historischeKombinationsVerteilung(preise, [regel], teile, true);
    for (const a of neueAbschnitte.filter(a => a.regelId === regel.id)) {
      a.rabattRappen = lokal[a.positionsIndex].neuRabattRappen;
    }
    return { rabattId: regel.id, betrag: lokal.reduce((s, t) => s + t.neuRabattRappen, 0) / 100 };
  });
  const rabattTotal = (regelbetraege.reduce((s, r) => s + korrekturRappen(r.betrag), 0) + korrekturRappen(manuell)) / 100;
  return { abschnitte: neueAbschnitte, regelbetraege, rabattTotal,
    positionen: verteilt.map((t, i) => ({ ...t, ...zusatz[i] })) };
}
