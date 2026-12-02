import { describe, expect, it } from 'vitest';
import { verteileKorrekturrabatt, korrekturrabattRetoure } from '../../src/lib/server/verrechnungskorrekturen';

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
