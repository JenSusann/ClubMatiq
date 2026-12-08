import { describe, expect, it } from 'vitest';
import { rekonstruiereRegelbuchung } from '../../src/lib/server/vereinskleider-preiskorrektur-regelbuchung';

describe('Historische Regelbuchung', () => {
  const preise = [{ bisher: 85, neu: 75, menge: 1 }];
  const abschnitt = { positionsIndex: 0, abStueck: 0, menge: 1, regelId: 'r' };
  it('berechnet Prozentregel und manuellen Zusatzrabatt neu', () => {
    const result = rekonstruiereRegelbuchung(preise, [{ id: 'r', art: 'prozent', wert: 10 }],
      [{ ...abschnitt, rabattRappen: 850 }], 5, [500]);
    expect(result).toMatchObject({ rabattTotal: 12.5, regelbetraege: [{ rabattId: 'r', betrag: 7.5 }],
      abschnitte: [{ rabattRappen: 750 }], positionen: [{ bisherNettoRappen: 7150, neuNettoRappen: 6250, nettoDifferenzRappen: 900 }] });
  });
  it('erhält einen absoluten Regelrabatt', () => {
    expect(rekonstruiereRegelbuchung(preise, [{ id: 'r', art: 'betrag', wert: 10 }],
      [{ ...abschnitt, rabattRappen: 1000 }], 0, [0])).toMatchObject({
      rabattTotal: 10, positionen: [{ nettoDifferenzRappen: 1000 }] });
  });
  it('erhält einen kostenlosen Erstbezug rechnerisch', () => {
    expect(rekonstruiereRegelbuchung(preise, [{ id: 'r', art: 'fixpreis', wert: 0 }],
      [{ ...abschnitt, rabattRappen: 8500 }], 0, [0])).toMatchObject({
      rabattTotal: 75, abschnitte: [{ rabattRappen: 7500 }], positionen: [{ neuNettoRappen: 0, nettoDifferenzRappen: 0 }] });
  });
  it('rekonstruiert zwei disjunkte Regeln', () => {
    const result = rekonstruiereRegelbuchung([{ bisher: 85, neu: 75, menge: 2 }],
      [{ id: 'r', art: 'fixpreis', wert: 0 }, { id: 's', art: 'prozent', wert: 10 }],
      [{ ...abschnitt, rabattRappen: 8500 }, { ...abschnitt, regelId: 's', abStueck: 1, rabattRappen: 850 }], 0, [0]);
    expect(result).toMatchObject({ rabattTotal: 82.5, positionen: [{ neuNettoRappen: 6750, nettoDifferenzRappen: 900 }] });
  });
  it('verweigert fehlende manuelle Rabattbasis', () => {
    expect(() => rekonstruiereRegelbuchung(preise, [{ id: 'r', art: 'prozent', wert: 10 }],
      [{ ...abschnitt, rabattRappen: 850 }], 0, [])).toThrow('Manuelle Rabattbasis fehlt');
  });
  it('verweigert falsche historische Regelbeträge', () => {
    expect(() => rekonstruiereRegelbuchung(preise, [{ id: 'r', art: 'prozent', wert: 10 }],
      [{ ...abschnitt, rabattRappen: 800 }], 0, [0])).toThrow();
  });
});
