import { describe, it, expect } from 'vitest';
import { berechneNaechsteRechnungstranche as tranche } from '../../../src/lib/server/vereinskleider-rechnungstranchen';

const bekannt = { positionsIndex: 0, menge: 1, einzelpreis: 189, rabattRappen: 13600 };
const offen = { positionsIndex: 1, menge: 1, einzelpreis: null, preisOffen: true };

describe('Issue #159 – rabattierte Rechnungstranchen', () => {
  it('verrechnet nur bekannte Nettobeträge', () => {
    expect(tranche([bekannt, offen], [])).toEqual({
      positionen: [{ positionsIndex: 0, menge: 1, einzelpreis: 189, betrag: 189, rabattRappen: 13600 }],
      gesamtbetrag: 53, offenePreispositionen: 1
    });
  });
  it('verrechnet später festgelegten Preis ohne erneuten Rabatt', () => {
    expect(tranche([bekannt, { ...offen, einzelpreis: 45, preisOffen: false }], [{ positionsIndex: 0, menge: 1 }]).gesamtbetrag).toBe(45);
  });
  it('verrechnet bereits abgerechnete Position nicht erneut', () => {
    expect(tranche([bekannt], [{ positionsIndex: 0, menge: 1 }]).positionen).toEqual([]);
  });
  it('erlaubt vollständig rabattierte Positionen in der Berechnung', () => {
    expect(tranche([{ ...bekannt, rabattRappen: 18900 }], []).gesamtbetrag).toBe(0);
  });
  it.each([-1, 0.5, NaN, Infinity, 18901])('verwirft ungültigen Rabatt %s', rabattRappen => {
    expect(() => tranche([{ ...bekannt, rabattRappen }], [])).toThrow();
  });
  it('verwirft Rabatt auf offenem Preis', () => {
    expect(() => tranche([{ ...offen, rabattRappen: 1 }], [])).toThrow();
  });
  it('sperrt vorläufig mehrdeutige Teilmengen', () => {
    expect(() => tranche([{ ...bekannt, menge: 2 }], [{ positionsIndex: 0, menge: 1 }])).toThrow();
  });
  it('sperrt vorläufig rabattierte Teilstornierungen', () => {
    expect(() => tranche([{ ...bekannt, menge: 2, storniertMenge: 1 }], [])).toThrow();
  });
});

describe('Issue #159 – bereits korrigierte Bestellmengen', () => {
  it('verrechnet nach Teilstorno die gesamte verbleibende Menge mit Rest-Rabatt', () => {
    const p = { ...bekannt, menge: 2, einzelpreis: 25, rabattRappen: 1000,
      storniertMenge: 1, mengeBereitsKorrigiert: true };
    expect(tranche([p, offen], [])).toEqual({
      positionen: [{ positionsIndex: 0, menge: 2, einzelpreis: 25, betrag: 50, rabattRappen: 1000 }],
      gesamtbetrag: 40, offenePreispositionen: 1
    });
  });
  it('überspringt vollständig stornierte Positionen', () => {
    const p = { ...bekannt, menge: 0, rabattRappen: 0,
      storniertMenge: 3, mengeBereitsKorrigiert: true };
    expect(tranche([p, offen], [])).toEqual({
      positionen: [], gesamtbetrag: 0, offenePreispositionen: 1
    });
  });
  it('weist Rest-Rabatte auf vollständig stornierten Positionen ab', () => {
    expect(() => tranche([{ ...bekannt, menge: 0, rabattRappen: 1,
      storniertMenge: 3, mengeBereitsKorrigiert: true }], [])).toThrow();
  });
});
