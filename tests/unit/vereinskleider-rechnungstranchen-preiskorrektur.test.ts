import { describe, it, expect } from 'vitest';
import { korrigiereRechnungstranche, offeneTranchePreiskorrekturen } from '../../src/lib/server/vereinskleider-rechnungstranchen';

describe('Korrigierte Rechnungstranchen (#206)', () => {
  const tranche = { positionen: [{ positionsIndex: 0, menge: 2, einzelpreis: 85, betrag: 170 }], gesamtbetrag: 170, offenePreispositionen: 0 };
  const historie = { auftragId: 'a', offenKorrekturRappen: 2000, positionen: [{ positionsIndex: 0, belegId: null, nettoDifferenzRappen: 2000 }] };
  it('überträgt den korrigierten Einzelpreis ohne Mutation', () => {
    const transfer = offeneTranchePreiskorrekturen([historie], []);
    expect(transfer.auftragIds).toEqual(['a']);
    expect(korrigiereRechnungstranche(tranche, transfer.positionen)).toMatchObject({
      gesamtbetrag: 150, positionen: [{ einzelpreis: 75, betrag: 150, menge: 2 }]
    });
    expect(tranche.gesamtbetrag).toBe(170);
  });
  it('überspringt bereits übertragene Korrekturen', () => {
    expect(offeneTranchePreiskorrekturen([{ ...historie, trancheRechnungId: 'r' }], ['r']))
      .toEqual({ positionen: [], auftragIds: [] });
  });
  it('verwirft fehlende Belegreferenzen', () => {
    expect(() => offeneTranchePreiskorrekturen([{ ...historie, trancheRechnungId: 'r' }], [])).toThrow();
  });
  it('verwirft doppelte Aufträge und inkonsistente Beträge', () => {
    expect(() => offeneTranchePreiskorrekturen([historie, historie], [])).toThrow();
    expect(() => offeneTranchePreiskorrekturen([{ ...historie, offenKorrekturRappen: 100 }], [])).toThrow();
  });
  it.each([1, 17002, -2, 0])('verwirft ungültige Korrektur %s', korrekturRappen => {
    expect(() => korrigiereRechnungstranche(tranche, [{ positionsIndex: 0, korrekturRappen }])).toThrow();
  });
  it('verwirft unbekannte Positionen', () => {
    expect(() => korrigiereRechnungstranche(tranche, [{ positionsIndex: 1, korrekturRappen: 2000 }])).toThrow();
  });
  it('erlaubt vollständig kostenlose korrigierte Positionen', () => {
    expect(korrigiereRechnungstranche(tranche, [{ positionsIndex: 0, korrekturRappen: 17000 }]).gesamtbetrag).toBe(0);
  });
});
