import { describe, it, expect } from 'vitest';
import { korrigiereOffenenVerkauf } from '../../src/lib/server/vereinskleider-preiskorrektur-offen';

const verkauf = () => ({ _id: 'v', positionen: [{ einzelpreis: 85, menge: 2, positionsbetrag: 170 }],
  rabattTotal: 0, zusaetzlicherRabatt: 0, endbetrag: 170, zwischentotal: 170,
  bezahltBetrag: 50, restbetragBekannt: 120 });
const teile = [{ verkaufId: 'v', positionsIndex: 0, korrekturRappen: 2000 }];
describe('Unverrechnete Preiskorrektur', () => {
  it('korrigiert Preis, Gesamtbetrag und Restforderung ohne Eingabemutation', () => {
    const v = verkauf();
    expect(korrigiereOffenenVerkauf(v, teile, 75)).toMatchObject({
      positionen: [{ einzelpreis: 75, menge: 2, positionsbetrag: 150 }],
      endbetrag: 150, zwischentotal: 150, restbetragBekannt: 100, zahlungsstatus: 'teilweise_bezahlt'
    });
    expect(v.positionen[0].einzelpreis).toBe(85);
  });
  it.each([[0, 'offen'], [150, 'bezahlt']] as const)('berechnet Zahlungsstatus bei %i', (bezahlt, status) => {
    expect(korrigiereOffenenVerkauf({ ...verkauf(), bezahltBetrag: bezahlt, restbetragBekannt: 170 - bezahlt }, teile, 75).zahlungsstatus).toBe(status);
  });
  it.each([{ rechnungId: 'r' }, { trancheRechnungIds: ['r'] }, { rabattTotal: 10 }, { preisOffen: true },
    { retouren: [{}] }, { endbetrag: 169 }, { restbetragBekannt: 119 }, { bezahltBetrag: 170, restbetragBekannt: 0 }])
    ('blockiert nicht unterstützte oder inkonsistente Basis %j', patch => {
      expect(() => korrigiereOffenenVerkauf({ ...verkauf(), ...patch }, teile, 75)).toThrow();
    });
  it('verwirft falsche Differenz und doppelte Position', () => {
    expect(() => korrigiereOffenenVerkauf(verkauf(), [{ ...teile[0], korrekturRappen: 1999 }], 75)).toThrow();
    expect(() => korrigiereOffenenVerkauf(verkauf(), [...teile, ...teile], 75)).toThrow();
  });
});
