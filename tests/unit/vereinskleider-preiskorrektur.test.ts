import { describe, it, expect } from 'vitest';
import { berechnePreisDifferenz, historischerPreisFilter, berechneNettoPreisDifferenz } from '../../src/lib/server/vereinskleider-preiskorrektur';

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

describe('historischerPreisFilter', () => {
  const artikelId = 'a'.repeat(24);
  const groesseId = 'b'.repeat(24);
  it('bindet Artikel, Grösse und Preis an dieselbe Position und denselben Verein', () => {
    expect(historischerPreisFilter('verein-a', { artikelId, groesseId, bisher: 85 })).toEqual({
      vereinId: 'verein-a', positionen: { $elemMatch: { artikelId, groesseId, einzelpreis: 85, preisOffen: { $ne: true } } }
    });
  });
  it('unterscheidet alle Grössen von Artikeln ohne Grösse', () => {
    expect(historischerPreisFilter('v', { artikelId, bisher: 85 }).positionen.$elemMatch).not.toHaveProperty('groesseId');
    expect(historischerPreisFilter('v', { artikelId, groesseId: null, bisher: 85 }).positionen.$elemMatch).toHaveProperty('groesseId', null);
  });
  it('schliesst den gesamten letzten UTC-Tag ein', () => {
    expect(historischerPreisFilter('v', { artikelId, bisher: 85, von: '2026-12-01', bis: '2026-12-07' }).erstelltAm).toEqual({
      $gte: new Date('2026-12-01T00:00:00Z'), $lt: new Date('2026-12-08T00:00:00Z')
    });
  });
  it.each(['2026-02-30', '2026-13-01', 'gestern'])('verwirft ungültiges Datum %s', von => {
    expect(() => historischerPreisFilter('v', { artikelId, bisher: 85, von })).toThrow();
  });
  it('verwirft umgekehrten Zeitraum', () => {
    expect(() => historischerPreisFilter('v', { artikelId, bisher: 85, von: '2026-12-08', bis: '2026-12-07' })).toThrow();
  });
  it('verwirft fehlenden Verein und ungültige IDs', () => {
    expect(() => historischerPreisFilter('', { artikelId, bisher: 85 })).toThrow();
    expect(() => historischerPreisFilter('v', { artikelId: 'x', bisher: 85 })).toThrow();
    expect(() => historischerPreisFilter('v', { artikelId, groesseId: 'x', bisher: 85 })).toThrow();
  });
});

describe('berechneNettoPreisDifferenz', () => {
  it('erhält einen kostenlosen Erstbezug', () => {
    expect(berechneNettoPreisDifferenz(85, 75, 1, { art: 'fixpreis', wertRappen: 0 }).nettoDifferenzRappen).toBe(0);
  });
  it('erhält einen vergünstigten Fixpreis', () => {
    expect(berechneNettoPreisDifferenz(85, 75, 2, { art: 'fixpreis', wertRappen: 5000 }).nettoDifferenzRappen).toBe(0);
  });
  it('begrenzt den Fixpreis auf den regulären Preis', () => {
    expect(berechneNettoPreisDifferenz(85, 40, 1, { art: 'fixpreis', wertRappen: 5000 }).nettoDifferenzRappen).toBe(1000);
  });
  it('berechnet einen historischen Prozentrabatt neu', () => {
    expect(berechneNettoPreisDifferenz(85, 75, 2, { art: 'prozent', basispunkte: 2000 }).nettoDifferenzRappen).toBe(1600);
  });
  it('erhält einen festen Positionsrabatt ohne negative Nettobeträge', () => {
    expect(berechneNettoPreisDifferenz(85, 5, 1, { art: 'betrag', wertRappen: 1000 }).neuNettoRappen).toBe(0);
  });
  it('verwirft ungültige Rabattwerte', () => {
    expect(() => berechneNettoPreisDifferenz(85, 75, 1, { art: 'prozent', basispunkte: 10001 })).toThrow();
    expect(() => berechneNettoPreisDifferenz(85, 75, 1, { art: 'betrag', wertRappen: -1 })).toThrow();
  });
  it('berechnet ohne Rabatt die volle Differenz', () => {
    expect(berechneNettoPreisDifferenz(85, 75, 7, { art: 'kein' }).nettoDifferenzRappen).toBe(7000);
  });
});

import { einfacheNettoVorschau, verbleibendePreisMenge, pruefeHistorischeRabattbasis } from '../../src/lib/server/vereinskleider-preiskorrektur';

describe('einfacheNettoVorschau', () => {
  const historie = { retouren: [], gutschriften: [], rabattTotal: 0, rabatte: [], zusaetzlicherRabatt: 0 };
  it('berechnet die verbleibende Menge ohne doppelten Stornoabzug', () => {
    expect(einfacheNettoVorschau({ menge: 6, storniertMenge: 1, retourniertMenge: 2 }, 0, 85, 75, {
      ...historie, retouren: [{ positionsIndex: 0, menge: 2 }, { positionsIndex: 1, menge: 3 }]
    })).toMatchObject({ ursprungsMenge: 7, restMenge: 4, nettoDifferenzRappen: 4000, ausfuehrbar: false });
  });
  it('sperrt vollständig retournierte Positionen', () => {
    expect(einfacheNettoVorschau({ menge: 2 }, 0, 85, 75, {
      ...historie, retouren: [{ positionsIndex: 0, menge: 2 }]
    })).toMatchObject({ restMenge: 0, nettoDifferenzRappen: null, ausfuehrbar: false });
  });
  it('sperrt bestehende Gutschriften', () => {
    expect(einfacheNettoVorschau({ menge: 2 }, 0, 85, 75, {
      ...historie, gutschriften: [{ typ: 'rabattkorrektur' }]
    })).toMatchObject({ nettoDifferenzRappen: null, ausfuehrbar: false });
  });
  it('sperrt rabattierte Verkäufe', () => {
    expect(einfacheNettoVorschau({ menge: 2 }, 0, 85, 75, {
      ...historie, rabattTotal: 10
    })).toMatchObject({ nettoDifferenzRappen: null, ausfuehrbar: false });
  });
  it('kennzeichnet Preiserhöhungen ohne Freigabe', () => {
    expect(einfacheNettoVorschau({ menge: 2 }, 0, 75, 85, historie)).toMatchObject({
      typ: 'preiserhoehung', nettoDifferenzRappen: -2000, ausfuehrbar: false
    });
  });
  it('verwirft überhöhte Retourenmengen', () => {
    expect(() => verbleibendePreisMenge({ menge: 1 }, [{ positionsIndex: 0, menge: 2 }], 0)).toThrow();
  });
  it('verwirft widersprüchliche Retourenprotokolle', () => {
    expect(() => verbleibendePreisMenge({ menge: 2, retourniertMenge: 1 }, [], 0)).toThrow();
  });
  it('verwirft negative Stornomengen', () => {
    expect(() => verbleibendePreisMenge({ menge: 2, storniertMenge: -1 }, [], 0)).toThrow();
  });
});

describe('pruefeHistorischeRabattbasis', () => {
  const basis = { bruttoRappen: 8500, regelRabattRappen: 1700, manuellerRabattRappen: 0, ursprungsMenge: 1, einzelpreisRappen: 8500 };
  it('bestätigt rechnerisch passende historische Rabatte ohne Ausführungsfreigabe', () => {
    expect(pruefeHistorischeRabattbasis(85, 75, 1, basis, { art: 'prozent', basispunkte: 2000 })).toMatchObject({
      nettoDifferenzRappen: 800, ausfuehrbar: false
    });
  });
  it('sperrt abweichende historische Rabatte', () => {
    expect(pruefeHistorischeRabattbasis(85, 75, 1, basis, { art: 'prozent', basispunkte: 1000 })).not.toHaveProperty('nettoDifferenzRappen');
  });
  it('sperrt kombinierte Rabatte', () => {
    expect(pruefeHistorischeRabattbasis(85, 75, 1, { ...basis, regelRabattRappen: 1000, manuellerRabattRappen: 700 }, { art: 'prozent', basispunkte: 2000 })).not.toHaveProperty('nettoDifferenzRappen');
  });
});

import { historischeAbschnittsVorschau } from '../../src/lib/server/vereinskleider-preiskorrektur';

describe('historischeAbschnittsVorschau', () => {
  const basis = { bruttoRappen: 25500, regelRabattRappen: 8500, manuellerRabattRappen: 0, ursprungsMenge: 3, einzelpreisRappen: 8500 };
  const erstbezug = { abStueck: 0, menge: 1, rabattRappen: 8500, rabatt: { art: 'fixpreis' as const, wertRappen: 0 } };
  it('schützt kostenlosen Erstbezug neben zwei regulären Artikeln', () => {
    expect(historischeAbschnittsVorschau(85, 75, 3, basis, [erstbezug])).toMatchObject({ bisherNettoRappen: 17000, neuNettoRappen: 15000, nettoDifferenzRappen: 2000, ausfuehrbar: false });
  });
  it('berechnet gemischte historische Regeln unabhängig von der Reihenfolge', () => {
    const prozent = { abStueck: 1, menge: 1, rabattRappen: 1700, rabatt: { art: 'prozent' as const, basispunkte: 2000 } };
    expect(historischeAbschnittsVorschau(85, 75, 3, { ...basis, regelRabattRappen: 10200 }, [prozent, erstbezug])).toMatchObject({ nettoDifferenzRappen: 1800 });
  });
  it.each([{ ursprungsMenge: 2 }, { bruttoRappen: 25000 }, { einzelpreisRappen: 8400 }, { manuellerRabattRappen: 100 }, { regelRabattRappen: -1 }, { regelRabattRappen: 8400 }])('sperrt abweichende Basis %j', patch => {
    expect(historischeAbschnittsVorschau(85, 75, 3, { ...basis, ...patch }, [erstbezug]).nettoDifferenzRappen).toBeNull();
  });
  it.each([{ abStueck: -1 }, { abStueck: 0.5 }, { menge: 0 }, { menge: 4 }, { menge: 1.5 }, { rabattRappen: 8400 }])('sperrt ungültigen Abschnitt %j', patch => {
    expect(historischeAbschnittsVorschau(85, 75, 3, basis, [{ ...erstbezug, ...patch }]).nettoDifferenzRappen).toBeNull();
  });
  it('sperrt überlappende Abschnitte', () => {
    expect(historischeAbschnittsVorschau(85, 75, 3, basis, [erstbezug, erstbezug]).nettoDifferenzRappen).toBeNull();
  });
});
