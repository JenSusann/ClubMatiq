import { describe, expect, it } from 'vitest';
import { verteileKorrekturrabatt, korrekturrabattRetoure, korrekturSaldo, korrekturRappen, korrekturGrund } from '../../src/lib/server/verrechnungskorrekturen';

describe('Nachträgliche Rabattverteilung', () => {
  it('verteilt CHF 136 auf CHF 226 rappengenau', () => {
    expect(verteileKorrekturrabatt(13600, [10000, 8000, 4600])).toEqual([6018, 4814, 2768]);
  });
  it('berücksichtigt kostenlose Positionen', () => {
    expect(verteileKorrekturrabatt(100, [0, 200])).toEqual([0, 100]);
  });
  it('verteilt Rundungsreste deterministisch', () => {
    expect(verteileKorrekturrabatt(2, [1, 1, 1])).toEqual([1, 1, 0]);
  });
  it('erlaubt vollständigen Rabatt', () => {
    expect(verteileKorrekturrabatt(300, [100, 200])).toEqual([100, 200]);
  });
  it.each([0, -1, 301, 1.5, NaN])('verwirft ungültigen Rabatt %s', betrag => {
    expect(() => verteileKorrekturrabatt(betrag, [100, 200])).toThrow();
  });
  it('verwirft negative Positionswerte', () => {
    expect(() => verteileKorrekturrabatt(1, [-1, 2])).toThrow();
  });
});
describe('Rabattanteile bei Teilretouren', () => {
  it('reduziert die Gutschrift um den Rabattanteil', () => {
    expect(5000 - korrekturrabattRetoure(3000, 3, 0, 1)).toBe(4000);
  });
  it('verbraucht bei vollständiger Retoure exakt den gewährten Rabatt', () => {
    const teile = [0, 1, 2].map(bisher => korrekturrabattRetoure(100, 3, bisher, 1));
    expect(teile).toEqual([33, 34, 33]);
    expect(teile.reduce((s, n) => s + n, 0)).toBe(100);
  });
  it('liefert für zusammengefasste Retouren denselben Betrag', () => {
    expect(korrekturrabattRetoure(100, 3, 0, 2)).toBe(67);
  });
  it('verwirft Überretouren', () => {
    expect(() => korrekturrabattRetoure(100, 3, 2, 2)).toThrow();
  });
});

describe('Korrigierter Rechnungssaldo', () => {
  it('Pilotfall: nach Rabatt und Zahlungskorrektur vollständig bezahlt', () => {
    expect(korrekturSaldo(226, 136, 90)).toEqual({
      nettoBetrag: 90, offenerBetrag: 0, rueckerstattungOffen: 0, status: 'bezahlt'
    });
  });
  it('zeigt vor Zahlungskorrektur eine Überzahlung ohne fingierte Auszahlung', () => {
    expect(korrekturSaldo(226, 136, 226).rueckerstattungOffen).toBe(136);
  });
  it('berücksichtigt tatsächlich erfolgte Rückerstattung', () => {
    expect(korrekturSaldo(226, 136, 226, 136).rueckerstattungOffen).toBe(0);
  });
  it('berechnet offene Teilzahlung', () => {
    expect(korrekturSaldo(226, 136, 40)).toEqual({
      nettoBetrag: 90, offenerBetrag: 50, rueckerstattungOffen: 0, status: 'teilweise_bezahlt'
    });
  });
  it('berechnet unbezahlte Forderung', () => {
    expect(korrekturSaldo(226, 136, 0).offenerBetrag).toBe(90);
  });
  it('verwirft überhöhte Gutschrift', () => {
    expect(() => korrekturSaldo(226, 227, 0)).toThrow();
  });
  it('verwirft Rückerstattung über Zahlung', () => {
    expect(() => korrekturSaldo(226, 136, 90, 91)).toThrow();
  });
  it.each([-1, 0.001, Infinity, NaN, '90', null])('verwirft ungültigen Geldbetrag %s', wert => {
    expect(() => korrekturRappen(wert)).toThrow();
  });
  it('akzeptiert gültige Rappen', () => expect(korrekturRappen(90.01)).toBe(9001));
  it.each(['', '   ', null, 'x'.repeat(1001)])('verwirft ungültigen Grund', grund => {
    expect(() => korrekturGrund(grund)).toThrow();
  });
  it('normalisiert Begründung', () => expect(korrekturGrund('  Korrektur  ')).toBe('Korrektur'));
});

import { nachtraeglicherRetourenrabatt } from '../../src/lib/server/verrechnungskorrekturen';

describe('Nachträglicher Retourenrabatt', () => {
  const g = { typ: 'rabattkorrektur', positionsKorrekturen: [1500], bereitsKorrigierteMengen: [0] };
  it('verteilt Rabatt auf drei Stück', () => {
    expect(nachtraeglicherRetourenrabatt([g], 0, 3, 0, 1)).toBe(500);
  });
  it('ignoriert gewöhnliche Gutschriften', () => {
    expect(nachtraeglicherRetourenrabatt([{typ:'retoure'}], 0, 3, 0, 1)).toBe(0);
  });
  it('berücksichtigt spätere Rabatte auf Restmengen', () => {
    expect(nachtraeglicherRetourenrabatt([g, {...g, positionsKorrekturen:[600], bereitsKorrigierteMengen:[1]}],0,3,1,1)).toBe(800);
  });
  it('überspringt Nullrabatt', () => {
    expect(nachtraeglicherRetourenrabatt([{...g, positionsKorrekturen:[0]}],0,3,0,1)).toBe(0);
  });
  it.each([{positionsKorrekturen:null},{bereitsKorrigierteMengen:null},{positionsKorrekturen:[-1]},{positionsKorrekturen:[0.5]},{bereitsKorrigierteMengen:[-1]},{bereitsKorrigierteMengen:[0.5]},{bereitsKorrigierteMengen:[1]},{positionsKorrekturen:[]}])('verwirft ungültige Basis %j', patch => {
    expect(() => nachtraeglicherRetourenrabatt([{...g,...patch}],0,3,0,1)).toThrow();
  });
  it('verwirft Überlauf', () => {
    const gross = {...g,positionsKorrekturen:[Number.MAX_SAFE_INTEGER]};
    expect(() => nachtraeglicherRetourenrabatt([gross,gross],0,1,0,1)).toThrow();
  });
  it('verteilt Rundungsreste vollständig', () => {
    const klein = {...g,positionsKorrekturen:[100]};
    expect([0,1,2].map(b=>nachtraeglicherRetourenrabatt([klein],0,3,b,1))).toEqual([33,34,33]);
  });
});
