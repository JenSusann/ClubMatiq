import { describe, it, expect } from 'vitest';
import { verteileManuellenRabatt, erstellePositionsRabatte } from '../../../src/lib/rabattzuordnung';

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

describe('Positionsrabatte', () => {
  it('verteilt manuell nur den Rest nach Regelrabatten', () => {
    expect(erstellePositionsRabatte([2800, null, 5000], [2800, 0, 1000], 2000)).toEqual([
      { bruttoRappen: 2800, regelRabattRappen: 2800, manuellerRabattRappen: 0 },
      { bruttoRappen: null, regelRabattRappen: 0, manuellerRabattRappen: 0 },
      { bruttoRappen: 5000, regelRabattRappen: 1000, manuellerRabattRappen: 2000 }
    ]);
  });
  it('weist Regelrabatte auf offenen Preisen ab', () => {
    expect(() => erstellePositionsRabatte([null], [1], 0)).toThrow();
  });
  it('weist Regelrabatte über dem Positionswert ab', () => {
    expect(() => erstellePositionsRabatte([100], [101], 0)).toThrow();
  });
  it('weist manuelle Rabatte über dem verbleibenden Wert ab', () => {
    expect(() => erstellePositionsRabatte([100], [80], 21)).toThrow();
  });
  it('weist fehlende Regelzuordnungen ab', () => {
    expect(() => erstellePositionsRabatte([100], [], 0)).toThrow();
  });
  it.each([-1, 0.5, NaN, Infinity])('weist ungültigen Regelrabatt %s ab', regel => {
    expect(() => erstellePositionsRabatte([100], [regel], 0)).toThrow();
  });
});

describe('Issue #159 – Invarianten der Rabattverteilung', () => {
  it('erhält bei unterschiedlichen Warenkörben Summe und Positionsgrenzen', () => {
    for (let a = 0; a <= 12; a++) {
      for (let b = 0; b <= 12; b++) {
        for (let rabatt = 0; rabatt <= a + b; rabatt++) {
          const anteile = verteileManuellenRabatt([a, null, b, 0], rabatt);
          expect(anteile.reduce((summe, wert) => summe + wert, 0)).toBe(rabatt);
          expect(anteile[1]).toBe(0);
          expect(anteile[3]).toBe(0);
          expect(anteile[0]).toBeGreaterThanOrEqual(0);
          expect(anteile[0]).toBeLessThanOrEqual(a);
          expect(anteile[2]).toBeGreaterThanOrEqual(0);
          expect(anteile[2]).toBeLessThanOrEqual(b);
        }
      }
    }
  });

  it('erhält den bekannten Nettobetrag und offene Preise im Pilotfall', () => {
    const positionen = erstellePositionsRabatte([13000, 600, null, 3700, 1600], [0, 0, 0, 0, 0], 13600);
    expect(positionen[2]).toEqual({ bruttoRappen: null, regelRabattRappen: 0, manuellerRabattRappen: 0 });
    expect(positionen.reduce((summe, p) => summe + (p.bruttoRappen ?? 0) - p.regelRabattRappen - p.manuellerRabattRappen, 0)).toBe(5300);
  });
});
