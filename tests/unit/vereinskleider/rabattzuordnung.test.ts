import { describe, it, expect } from 'vitest';
import { verteileManuellenRabatt } from '../../../src/lib/rabattzuordnung';

describe('Issue #159 – manueller Rabatt', () => {
  it('verteilt CHF 136 ausschliesslich auf bekannte CHF 189', () => {
    expect(verteileManuellenRabatt([13000, 600, null, 3700, 1600], 13600))
      .toEqual([9354, 432, 0, 2663, 1151]);
  });
  it('erlaubt vollständigen Rabatt auf bekannte Preise', () => {
    expect(verteileManuellenRabatt([null, 100, 200], 300)).toEqual([0, 100, 200]);
  });
  it('erhält Nullbeträge und offene Preise', () => {
    expect(verteileManuellenRabatt([null, 0], 0)).toEqual([0, 0]);
  });
  it('verteilt einzelne Rappen ohne Rundungsdifferenz', () => {
    expect(verteileManuellenRabatt([1, 1, 1], 2)).toEqual([1, 0, 1]);
  });
  it.each([[-1], [101], [0.5], [NaN], [Infinity]])('weist ungültigen Rabatt %s ab', rabatt => {
    expect(() => verteileManuellenRabatt([100, null], rabatt)).toThrow();
  });
  it('weist Rabatt auf ausschliesslich offene Preise ab', () => {
    expect(() => verteileManuellenRabatt([null], 1)).toThrow();
  });
  it.each([-1, 0.5, NaN, Infinity])('weist ungültigen Restbetrag %s ab', betrag => {
    expect(() => verteileManuellenRabatt([betrag], 0)).toThrow();
  });
  it('weist nicht sicher darstellbare Summen ab', () => {
    expect(() => verteileManuellenRabatt([Number.MAX_SAFE_INTEGER, 1], 0)).toThrow();
  });
});
