import { describe, it, expect } from 'vitest';
import { verteileRegelRabatt, erstellePositionsRabatte } from '../../../src/lib/rabattzuordnung';

describe('Issue #159 – Regelrabattzuordnung', () => {
  it('berücksichtigt nur berechtigte bekannte Positionen', () => {
    expect(verteileRegelRabatt([10000, 5000, null], [0, 0, 0], [10000, 0, 0], 2000)).toEqual([2000, 0, 0]);
  });
  it('verteilt proportional auf berechtigte Beträge', () => {
    expect(verteileRegelRabatt([10000, 5000], [0, 0], [10000, 5000], 3000)).toEqual([2000, 1000]);
  });
  it('erhält einen bereits vollständig rabattierten Erstbezug', () => {
    expect(verteileRegelRabatt([2800, 5500, null], [2800, 0, 0], [2800, 5500, 0], 1100)).toEqual([2800, 1100, 0]);
  });
  it('verteilt manuellen Rabatt erst nach Regelrabatten', () => {
    const brutto = [2800, 5500, null];
    const regeln = verteileRegelRabatt(brutto, [2800, 0, 0], [2800, 5500, 0], 1100);
    expect(erstellePositionsRabatte(brutto, regeln, 1000).map(p => p.manuellerRabattRappen)).toEqual([0, 1000, 0]);
  });
  it('erhält die Summe bei Rundungsresten', () => {
    expect(verteileRegelRabatt([1, 1, 1], [0, 0, 0], [1, 1, 1], 2)).toEqual([1, 0, 1]);
  });
  it('berücksichtigt begrenzte rabattberechtigte Mengen', () => {
    expect(verteileRegelRabatt([10000, 5000], [0, 0], [2500, 0], 2500)).toEqual([2500, 0]);
  });
  it('verwirft Überrabattierung statt auf unberechtigte Positionen auszuweichen', () => {
    expect(() => verteileRegelRabatt([1000, 5000], [900, 0], [1000, 0], 101)).toThrow();
  });
  it('verwirft offene Preise mit positiver Rabattbasis', () => {
    expect(() => verteileRegelRabatt([null], [0], [100], 0)).toThrow();
  });
  it('verwirft bereits gewährten Rabatt auf offenem Preis', () => {
    expect(() => verteileRegelRabatt([null], [1], [0], 0)).toThrow();
  });
  it('verwirft abweichende Arraylängen', () => {
    expect(() => verteileRegelRabatt([100], [], [100], 0)).toThrow();
  });
  it.each([-1, 0.5, NaN, Infinity, 101])('verwirft ungültige Basis %s', basis => {
    expect(() => verteileRegelRabatt([100], [0], [basis], 0)).toThrow();
  });
});
