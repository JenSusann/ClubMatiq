import { describe, it, expect } from 'vitest';
import { berechneAnteiligStorno } from '../../../src/lib/rabattkorrektur';

describe('Issue #159 – anteilige Rabattkorrektur', () => {
  it('korrigiert eine Teilmenge centgenau', () => {
    expect(berechneAnteiligStorno(4000, 3, 1000, 0, 1)).toEqual({
      bruttoKorrekturRappen: 4000, rabattKorrekturRappen: 333,
      nettoKorrekturRappen: 3667, restRabattRappen: 667
    });
  });
  it('gleicht Rundungsdifferenzen bei wiederholten Stornierungen aus', () => {
    const teile = [0, 1, 2].map(i => berechneAnteiligStorno(4000, 3, 1000, i, 1));
    expect(teile.map(t => t.rabattKorrekturRappen)).toEqual([333, 334, 333]);
    expect(teile.reduce((s, t) => s + t.nettoKorrekturRappen, 0)).toBe(11000);
    expect(teile[2].restRabattRappen).toBe(0);
  });
  it('liefert bei gemeinsamer und einzelner Stornierung denselben Gesamtbetrag', () => {
    const a = berechneAnteiligStorno(4000, 3, 1000, 0, 2);
    const b = berechneAnteiligStorno(4000, 3, 1000, 0, 1);
    const c = berechneAnteiligStorno(4000, 3, 1000, 1, 1);
    expect(a.nettoKorrekturRappen).toBe(b.nettoKorrekturRappen + c.nettoKorrekturRappen);
  });
  it('korrigiert bei Vollstorno den gesamten Rabatt', () => {
    expect(berechneAnteiligStorno(4000, 3, 1000, 0, 3).nettoKorrekturRappen).toBe(11000);
  });
  it('liefert bei vollständigem Rabatt netto null', () => {
    expect(berechneAnteiligStorno(4000, 3, 12000, 1, 1).nettoKorrekturRappen).toBe(0);
  });
  it('unterstützt Positionen ohne Rabatt', () => {
    expect(berechneAnteiligStorno(4000, 3, 0, 0, 2).nettoKorrekturRappen).toBe(8000);
  });
  it('unterstützt kostenlose Positionen', () => {
    expect(berechneAnteiligStorno(0, 3, 0, 0, 1).nettoKorrekturRappen).toBe(0);
  });
  it('rundet einen halben Rappen auf', () => {
    expect(berechneAnteiligStorno(100, 2, 1, 0, 1).rabattKorrekturRappen).toBe(1);
  });
  it.each([-1, 0.5, NaN, Infinity])('verwirft ungültige Rabattwerte %s', rabatt => {
    expect(() => berechneAnteiligStorno(4000, 3, rabatt, 0, 1)).toThrow();
  });
  it('verwirft Rabatt oberhalb des Bruttobetrags', () => {
    expect(() => berechneAnteiligStorno(4000, 3, 12001, 0, 1)).toThrow();
  });
  it('verwirft Stornierungen oberhalb der Restmenge', () => {
    expect(() => berechneAnteiligStorno(4000, 3, 1000, 2, 2)).toThrow();
  });
  it('verwirft eine Stornierungsmenge von null', () => {
    expect(() => berechneAnteiligStorno(4000, 3, 1000, 0, 0)).toThrow();
  });
  it('verwirft unsichere Bruttobeträge', () => {
    expect(() => berechneAnteiligStorno(Number.MAX_SAFE_INTEGER, 2, 0, 0, 1)).toThrow();
  });
});
