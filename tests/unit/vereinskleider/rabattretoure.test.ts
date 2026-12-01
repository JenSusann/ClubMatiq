import { describe, expect, it } from 'vitest';
import { berechneRabattretoure } from '../../../src/lib/server/vereinskleider-rabattretoure';

const beleg = () => ({
  positionen: [{ menge: 3, einzelpreis: 20, positionsbetrag: 60 }],
  positionsRabatte: [{ bruttoRappen: 6000, regelRabattRappen: 0, manuellerRabattRappen: 1501 }],
  rabattTotal: 15.01, zusaetzlicherRabatt: 15.01, gesamtbetrag: 44.99
});
describe('Issue #159 – Rabattretoure', () => {
  it('verteilt Rundungsreste kumulativ ohne Übererstattung', () => {
    const b = beleg();
    const korrekturen = [0, 1, 2].map(i => berechneRabattretoure(b, 0, i, 1));
    expect(korrekturen.map(k => k.nettoKorrekturRappen)).toEqual([1500, 1499, 1500]);
    expect(korrekturen.reduce((s, k) => s + k.nettoKorrekturRappen, 0)).toBe(4499);
  });
  it('korrigiert vollständige Menge', () => {
    expect(berechneRabattretoure(beleg(), 0, 0, 3).nettoKorrekturRappen).toBe(4499);
  });
  it.each([{ rabattTotal: 15 }, { zusaetzlicherRabatt: 15 }, { gesamtbetrag: 45 },
    { positionsRabatte: [] }, { rabatte: [{}] }, { gesamtbetrag: NaN }])('verweigert inkonsistente Rechnung %j', change => {
    expect(() => berechneRabattretoure({ ...beleg(), ...change }, 0, 0, 1)).toThrow();
  });
  it.each([{ bruttoRappen: 5999 }, { regelRabattRappen: 1 }, { manuellerRabattRappen: -1 },
    { manuellerRabattRappen: 6001 }, { manuellerRabattRappen: 1.5 }])('verweigert ungültige Zuordnung %j', change => {
    const b = beleg();
    Object.assign(b.positionsRabatte[0], change);
    expect(() => berechneRabattretoure(b, 0, 0, 1)).toThrow();
  });
  it('verweigert Überretoure', () => {
    expect(() => berechneRabattretoure(beleg(), 0, 2, 2)).toThrow();
  });
});

describe('Issue #159 – Rückerstattung nach Teilrechnung', () => {
  it('erstattet nur den tatsächlich verrechneten Restbetrag nach vorherigem Storno', () => {
    const b = {
      positionen: [{ menge: 2, einzelpreis: 25, positionsbetrag: 50 }],
      positionsRabatte: [{ bruttoRappen: 5000, regelRabattRappen: 0, manuellerRabattRappen: 1000 }],
      rabattTotal: 10, zusaetzlicherRabatt: 10, gesamtbetrag: 40
    };
    expect(berechneRabattretoure(b, 0, 0, 1).nettoKorrekturRappen).toBe(2000);
    expect(berechneRabattretoure(b, 0, 1, 1).nettoKorrekturRappen).toBe(2000);
    expect(() => berechneRabattretoure(b, 0, 2, 1)).toThrow();
  });
  it('erstattet bei vollständig rabattierter Position keinen Geldbetrag', () => {
    const b = beleg();
    b.positionsRabatte[0].manuellerRabattRappen = 6000;
    b.rabattTotal = b.zusaetzlicherRabatt = 60;
    b.gesamtbetrag = 0;
    expect(berechneRabattretoure(b, 0, 0, 3).nettoKorrekturRappen).toBe(0);
  });
});
