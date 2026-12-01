import { describe, it, expect } from 'vitest';
import { berechneZahlungsstand } from '../../../src/lib/server/vereinskleider-teilzahlungen';

const bekannt = { artikelId: 'a', groesseId: null, menge: 1, einzelpreis: 189, preisOffen: false, rabattRappen: 13600 };
const offen = { artikelId: 'b', groesseId: null, menge: 1, einzelpreis: null, preisOffen: true };

describe('Issue #159 – rabattierter Zahlungsstand', () => {
  it('berechnet CHF 53 als bekannten Nettobetrag', () => {
    expect(berechneZahlungsstand([bekannt, offen], [])).toEqual({
      faellig: 53, bezahlt: 0, restbetrag: 53, offenePreispositionen: 1, status: 'preis_offen'
    });
  });
  it('erhält Rabatt nach Preisfestlegung', () => {
    expect(berechneZahlungsstand([bekannt, { ...offen, einzelpreis: 45, preisOffen: false }], [{ betrag: 53 }])).toEqual({
      faellig: 98, bezahlt: 53, restbetrag: 45, offenePreispositionen: 0, status: 'teilweise_bezahlt'
    });
  });
  it('erkennt vollständige Zahlung des Nettobetrags', () => {
    expect(berechneZahlungsstand([bekannt], [{ betrag: 53 }]).status).toBe('bezahlt');
  });
  it('weist Überzahlungen gegenüber dem Nettobetrag ab', () => {
    expect(() => berechneZahlungsstand([bekannt], [{ betrag: 54 }])).toThrow();
  });
  it('weist Rabatt auf offenem Preis ab', () => {
    expect(() => berechneZahlungsstand([{ ...offen, rabattRappen: 1 }], [])).toThrow();
  });
  it.each([-1, 0.5, NaN, Infinity, 18901])('weist ungültigen Rabatt %s ab', rabattRappen => {
    expect(() => berechneZahlungsstand([{ ...bekannt, rabattRappen }], [])).toThrow();
  });
  it('erlaubt vollständigen Rabatt', () => {
    expect(berechneZahlungsstand([{ ...bekannt, rabattRappen: 18900 }], []).status).toBe('bezahlt');
  });
  it('behält bisheriges Verhalten ohne Rabatt', () => {
    expect(berechneZahlungsstand([{ ...bekannt, rabattRappen: undefined }], []).faellig).toBe(189);
  });
});
