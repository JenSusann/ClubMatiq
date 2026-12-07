import { describe, it, expect } from 'vitest';
import { berechnePreisDifferenz } from '../../src/lib/server/vereinskleider-preiskorrektur';

describe('berechnePreisDifferenz', () => {
  it('berechnet CHF 70 Differenz für sieben Einheiten in vier Verkäufen', () => {
    expect([2, 1, 3, 1].reduce((summe, menge) => summe + berechnePreisDifferenz(85, 75, menge).differenzRappen, 0)).toBe(7000);
  });
  it('kennzeichnet Preiserhöhungen separat', () => {
    expect(berechnePreisDifferenz(75, 85, 2)).toEqual({ bisherRappen: 15000, neuRappen: 17000, differenzRappen: -2000, typ: 'preiserhoehung' });
  });
  it('erkennt unveränderte Preise', () => {
    expect(berechnePreisDifferenz(75, 75, 1).typ).toBe('unveraendert');
  });
  it('berechnet Rappen ohne Rundungsdifferenz', () => {
    expect(berechnePreisDifferenz(0.29, 0.19, 3).differenzRappen).toBe(30);
  });
  it.each([0, -1, 1.5, NaN, Infinity])('verwirft ungültige Menge %s', menge => {
    expect(() => berechnePreisDifferenz(85, 75, menge)).toThrow();
  });
  it.each([-1, 1.001, NaN, Infinity])('verwirft ungültigen Preis %s', preis => {
    expect(() => berechnePreisDifferenz(preis, 75, 1)).toThrow();
    expect(() => berechnePreisDifferenz(85, preis, 1)).toThrow();
  });
  it('verwirft nicht sicher darstellbare Summen', () => {
    expect(() => berechnePreisDifferenz(85, 75, Number.MAX_SAFE_INTEGER)).toThrow();
  });
});
