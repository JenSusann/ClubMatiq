import { historischeManuelleRabattVerteilung } from '../../src/lib/server/vereinskleider-preiskorrektur';
import { describe, it, expect } from 'vitest';
import { berechnePreisDifferenz, historischerPreisFilter, berechneNettoPreisDifferenz, historischeProzentVerteilung, historischeBetragVerteilung, historischeKombinationsVerteilung } from '../../src/lib/server/vereinskleider-preiskorrektur';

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

describe('historischeProzentVerteilung', () => {
  const teile = [
    { positionsIndex: 0, bisherRappen: 8500, neuRappen: 7500, rabattRappen: 1700 },
    { positionsIndex: 1, bisherRappen: 5000, neuRappen: 5000, rabattRappen: 1000 },
    { positionsIndex: 2, bisherRappen: 2500, neuRappen: 2500, rabattRappen: 500 }
  ];
  it('rekonstruiert den gesamten Warenkorb unabhängig von der Eingabereihenfolge', () => {
    const result = historischeProzentVerteilung(20, [...teile].reverse());
    expect(result.map(t => t.positionsIndex)).toEqual([0, 1, 2]);
    expect(result.map(t => t.nettoDifferenzRappen)).toEqual([800, 0, 0]);
    expect(result.reduce((s, t) => s + t.neuRabattRappen, 0)).toBe(3000);
  });
  it('berücksichtigt einen Rundungsrappen auf einer unveränderten Position', () => {
    const result = historischeProzentVerteilung(50, [
      { positionsIndex: 0, bisherRappen: 1, neuRappen: 0, rabattRappen: 1 },
      { positionsIndex: 1, bisherRappen: 1, neuRappen: 1, rabattRappen: 0 }
    ]);
    expect(result.map(t => t.neuRabattRappen)).toEqual([0, 1]);
    expect(result.map(t => t.nettoDifferenzRappen)).toEqual([0, 1]);
  });
  it('verteilt einen gerundeten Gesamtrabatt kumulativ', () => {
    const result = historischeProzentVerteilung(33.33, [
      { positionsIndex: 0, bisherRappen: 1, neuRappen: 1, rabattRappen: 0 },
      { positionsIndex: 1, bisherRappen: 1, neuRappen: 1, rabattRappen: 1 },
      { positionsIndex: 2, bisherRappen: 1, neuRappen: 0, rabattRappen: 0 }
    ]);
    expect(result.map(t => t.neuRabattRappen)).toEqual([1, 0, 0]);
    expect(result.reduce((s, t) => s + t.nettoDifferenzRappen, 0)).toBe(1);
  });
  it.each([0, 100])('berücksichtigt Grenzwert %s Prozent', prozent => {
    const result = historischeProzentVerteilung(prozent, teile.map(t => ({
      ...t, rabattRappen: prozent === 100 ? t.bisherRappen : 0
    })));
    expect(result.map(t => t.nettoDifferenzRappen)).toEqual([prozent === 100 ? 0 : 1000, 0, 0]);
  });
  it('behandelt eine vollständig entfallene Rabattbasis', () => {
    expect(historischeProzentVerteilung(20, teile.map(t => ({ ...t, neuRappen: 0 })))
      .map(t => t.neuRabattRappen)).toEqual([0, 0, 0]);
  });
  it.each([-1, 100.01, NaN, Infinity, 12.345])('verwirft ungültigen Prozentwert %s', prozent => {
    expect(() => historischeProzentVerteilung(prozent, teile)).toThrow();
  });
  it('verwirft fehlende Abschnitte', () => {
    expect(() => historischeProzentVerteilung(20, [])).toThrow();
  });
  it.each([
    { positionsIndex: 1 }, { positionsIndex: -1 }, { bisherRappen: -1 },
    { neuRappen: 1.5 }, { rabattRappen: 8501 }, { rabattRappen: 1699 }
  ])('verwirft inkonsistente historische Daten %j', patch => {
    expect(() => historischeProzentVerteilung(20, [{ ...teile[0], ...patch }, ...teile.slice(1)])).toThrow();
  });
  it('verwirft eine nicht sicher darstellbare Gesamtbasis', () => {
    expect(() => historischeProzentVerteilung(0, teile.map(t => ({
      ...t, bisherRappen: Number.MAX_SAFE_INTEGER, rabattRappen: 0
    })))).toThrow();
  });
});

describe('historischeBetragVerteilung', () => {
  const teile = [
    { positionsIndex: 0, bisherRappen: 8500, neuRappen: 7500, rabattRappen: 1360 },
    { positionsIndex: 1, bisherRappen: 4000, neuRappen: 4000, rabattRappen: 640 }
  ];
  it('verteilt CHF 20 genau einmal auf den Warenkorb', () => {
    const result = historischeBetragVerteilung(20, [...teile].reverse());
    expect(result.map(t => t.neuRabattRappen)).toEqual([1304, 696]);
    expect(result.map(t => t.nettoDifferenzRappen)).toEqual([944, 56]);
    expect(result.reduce((s, t) => s + t.nettoDifferenzRappen, 0)).toBe(1000);
  });
  it('begrenzt den Rabatt auf die neue Basis', () => {
    const result = historischeBetragVerteilung(20, teile.map(t => ({ ...t, neuRappen: 500 })));
    expect(result.map(t => t.neuRabattRappen)).toEqual([500, 500]);
    expect(result.map(t => t.neuNettoRappen)).toEqual([0, 0]);
  });
  it('begrenzt den historischen Rabatt auf die alte Basis', () => {
    const result = historischeBetragVerteilung(20, [
      { positionsIndex: 0, bisherRappen: 500, neuRappen: 1500, rabattRappen: 500 },
      { positionsIndex: 1, bisherRappen: 500, neuRappen: 1500, rabattRappen: 500 }
    ]);
    expect(result.map(t => t.nettoDifferenzRappen)).toEqual([-500, -500]);
  });
  it('verteilt einen einzelnen Rappen kumulativ', () => {
    const result = historischeBetragVerteilung(0.01, [
      { positionsIndex: 0, bisherRappen: 1, neuRappen: 0, rabattRappen: 1 },
      { positionsIndex: 1, bisherRappen: 1, neuRappen: 1, rabattRappen: 0 }
    ]);
    expect(result.map(t => t.neuRabattRappen)).toEqual([0, 1]);
    expect(result.map(t => t.nettoDifferenzRappen)).toEqual([0, 1]);
  });
  it('behandelt einen Nullrabatt', () => {
    expect(historischeBetragVerteilung(0, teile.map(t => ({ ...t, rabattRappen: 0 })))
      .map(t => t.nettoDifferenzRappen)).toEqual([1000, 0]);
  });
  it('behandelt eine neue Nullbasis', () => {
    expect(historischeBetragVerteilung(20, teile.map(t => ({ ...t, neuRappen: 0 })))
      .map(t => t.neuRabattRappen)).toEqual([0, 0]);
  });
  it.each([-1, NaN, Infinity, 0.001])('verwirft ungültigen Betrag %s', betrag => {
    expect(() => historischeBetragVerteilung(betrag, teile)).toThrow();
  });
  it('verwirft leere Rabattabschnitte', () => {
    expect(() => historischeBetragVerteilung(20, [])).toThrow();
  });
  it('verwirft abweichende historische Verteilung trotz gleicher Gesamtsumme', () => {
    expect(() => historischeBetragVerteilung(20, [
      { ...teile[0], rabattRappen: 1359 }, { ...teile[1], rabattRappen: 641 }
    ])).toThrow();
  });
});

describe('historischeKombinationsVerteilung', () => {
  const positionen = [{ bisher: 85, neu: 75, menge: 3 }, { bisher: 40, neu: 40, menge: 1 }];
  const regeln = [
    { id: 'fix', art: 'fixpreis' as const, wert: 0 },
    { id: 'prozent', art: 'prozent' as const, wert: 20 },
    { id: 'betrag', art: 'betrag' as const, wert: 10 }
  ];
  const abschnitte = [
    { positionsIndex: 0, abStueck: 0, menge: 1, rabattRappen: 8500, regelId: 'fix' },
    { positionsIndex: 0, abStueck: 1, menge: 1, rabattRappen: 1700, regelId: 'prozent' },
    { positionsIndex: 0, abStueck: 2, menge: 1, rabattRappen: 680, regelId: 'betrag' },
    { positionsIndex: 1, abStueck: 0, menge: 1, rabattRappen: 320, regelId: 'betrag' }
  ];
  it('rekonstruiert drei disjunkte Regeln inklusive kostenlosem Erstbezug', () => {
    const result = historischeKombinationsVerteilung(positionen, regeln, [...abschnitte].reverse());
    expect(result).toMatchObject([
      { bisherRabattRappen: 10880, neuRabattRappen: 9652, nettoDifferenzRappen: 1772 },
      { bisherRabattRappen: 320, neuRabattRappen: 348, nettoDifferenzRappen: 28 }
    ]);
  });
  it('behält nicht rabattierte Stücke bei', () => {
    const result = historischeKombinationsVerteilung(
      [{ bisher: 85, neu: 75, menge: 3 }], regeln.slice(0, 2), abschnitte.slice(0, 2));
    expect(result[0].nettoDifferenzRappen).toBe(1800);
  });
  it('verwirft nur eine Regel', () => {
    expect(() => historischeKombinationsVerteilung(positionen, regeln.slice(0, 1), abschnitte)).toThrow();
  });
  it('verwirft doppelte Regel-IDs', () => {
    expect(() => historischeKombinationsVerteilung(positionen, [regeln[0], regeln[0]], abschnitte)).toThrow();
  });
  it.each([
    { positionsIndex: -1 }, { positionsIndex: 2 }, { positionsIndex: 0.5 },
    { abStueck: -1 }, { abStueck: 0.5 }, { menge: 0 }, { menge: 4 },
    { regelId: 'fremd' }
  ])('verwirft ungültige Abschnitte %j', patch => {
    expect(() => historischeKombinationsVerteilung(positionen, regeln, [
      { ...abschnitte[0], ...patch }, ...abschnitte.slice(1)
    ])).toThrow();
  });
  it('verwirft überlappende Abschnitte', () => {
    expect(() => historischeKombinationsVerteilung(positionen, regeln, [
      abschnitte[0], { ...abschnitte[1], abStueck: 0 }, ...abschnitte.slice(2)
    ])).toThrow();
  });
  it('verwirft fehlende Regelabschnitte', () => {
    expect(() => historischeKombinationsVerteilung(positionen, regeln, abschnitte.slice(0, 2))).toThrow();
  });
  it('verwirft mehrere Abschnitte derselben Regel auf einer Position', () => {
    expect(() => historischeKombinationsVerteilung(positionen, regeln.slice(0, 2), [
      abschnitte[0], abschnitte[1], { ...abschnitte[1], abStueck: 2 }
    ])).toThrow();
  });
  it('verwirft falsche historische Fixpreise', () => {
    expect(() => historischeKombinationsVerteilung(positionen, regeln, [
      { ...abschnitte[0], rabattRappen: 8499 }, ...abschnitte.slice(1)
    ])).toThrow();
  });
  it('verwirft falsche historische Betragsverteilungen', () => {
    expect(() => historischeKombinationsVerteilung(positionen, regeln, [
      ...abschnitte.slice(0, 3), { ...abschnitte[3], rabattRappen: 319 }
    ])).toThrow();
  });
});

describe('historischeManuelleRabattVerteilung', () => {
  const teile = [
    { bisherRappen: 8500, neuRappen: 7500, bisherRabattRappen: 1700, neuRabattRappen: 1500, manuellerRabattRappen: 630 },
    { bisherRappen: 4000, neuRappen: 4000, bisherRabattRappen: 0, neuRabattRappen: 0, manuellerRabattRappen: 370 }
  ];
  it('verteilt den unveränderten Zusatzrabatt nach Regelrabatten neu', () => {
    expect(historischeManuelleRabattVerteilung(10, teile)).toEqual([
      { positionsIndex: 0, bisherManuellerRabattRappen: 630, neuManuellerRabattRappen: 600, bisherNettoRappen: 6170, neuNettoRappen: 5400, nettoDifferenzRappen: 770 },
      { positionsIndex: 1, bisherManuellerRabattRappen: 370, neuManuellerRabattRappen: 400, bisherNettoRappen: 3630, neuNettoRappen: 3600, nettoDifferenzRappen: 30 }
    ]);
  });
  it('behält kostenlose Positionen bei', () => {
    expect(historischeManuelleRabattVerteilung(10, [
      { bisherRappen: 8500, neuRappen: 7500, bisherRabattRappen: 8500, neuRabattRappen: 7500, manuellerRabattRappen: 0 },
      { ...teile[1], manuellerRabattRappen: 1000 }
    ]).map(t => t.nettoDifferenzRappen)).toEqual([0, 0]);
  });
  it('sperrt einen nicht mehr gedeckten Zusatzrabatt', () => {
    expect(() => historischeManuelleRabattVerteilung(10, [
      { bisherRappen: 1000, neuRappen: 999, bisherRabattRappen: 0, neuRabattRappen: 0, manuellerRabattRappen: 1000 }
    ])).toThrow();
  });
  it('verwirft fehlende Basis', () => {
    expect(() => historischeManuelleRabattVerteilung(0, [])).toThrow();
  });
  it.each([{ bisherRappen: -1 }, { neuRappen: 0.5 }, { bisherRabattRappen: 8501 }, { neuRabattRappen: 7501 }, { manuellerRabattRappen: 629 }])(
    'verwirft inkonsistente Basis %j', patch => {
      expect(() => historischeManuelleRabattVerteilung(10, [{ ...teile[0], ...patch }, teile[1]])).toThrow();
    }
  );
  it('unterstützt reine Zusatzrabatte ohne Regelrabatt', () => {
    expect(historischeManuelleRabattVerteilung(5, [
      { bisherRappen: 8500, neuRappen: 7500, bisherRabattRappen: 0, neuRabattRappen: 0, manuellerRabattRappen: 500 }
    ])[0].nettoDifferenzRappen).toBe(1000);
  });
});


import { historischeBelegMengen } from '../../src/lib/server/vereinskleider-preiskorrektur';

describe('Historische Belegmengen', () => {
  const sale = () => ({ _id: 'verkauf', vereinId: 'verein-a',
    positionen: [{ artikelId: 'artikel-a', groesseId: null, einzelpreis: 85, menge: 3 }] });
  const beleg = (id = 'teil-a', menge = 1) => ({
    _id: id, vereinId: 'verein-a', verkaufId: 'verkauf', rechnungstranche: true,
    positionen: [{ ...sale().positionen[0], positionsIndex: 0, menge }]
  });
  it('erkennt unverrechnete Mengen', () => {
    expect(historischeBelegMengen(sale(), [], 'verein-a')).toEqual([
      { positionsIndex: 0, unverrechnetMenge: 3, belege: [] }
    ]);
  });
  it('ordnet Vollbelege ohne Positionsindex zu', () => {
    expect(historischeBelegMengen({ ...sale(), rechnungId: 'voll' }, [
      { ...beleg('voll', 3), rechnungstranche: false, positionen: sale().positionen }
    ], 'verein-a')).toEqual([{ positionsIndex: 0, unverrechnetMenge: 0, belege: [{ belegId: 'voll', menge: 3 }] }]);
  });
  it('ordnet mehrere Teilbelege und unverrechnete Restmengen zu', () => {
    expect(historischeBelegMengen({ ...sale(), trancheRechnungIds: ['teil-a', 'teil-b'] },
      [beleg('teil-b'), beleg()], 'verein-a')).toEqual([
      { positionsIndex: 0, unverrechnetMenge: 1, belege: [{ belegId: 'teil-a', menge: 1 }, { belegId: 'teil-b', menge: 1 }] }
    ]);
  });
  it('ignoriert fremde Vereine und Verkäufe', () => {
    expect(historischeBelegMengen(sale(), [
      { ...beleg(), vereinId: 'fremd' }, { ...beleg(), verkaufId: 'fremd' }
    ], 'verein-a')[0].unverrechnetMenge).toBe(3);
  });
  it.each(['fehlend', 'zusaetzlich', 'doppelt', 'doppelterBeleg', 'fremd', 'falscherVerkauf', 'art', 'leer', 'index', 'doppelterIndex', 'artikel', 'groesse', 'preis', 'menge', 'nullmenge', 'bruchmenge'])(
    'sperrt inkonsistente Teilbelege: %s', fall => {
      const v = { ...sale(), trancheRechnungIds: ['teil-a'] };
      const b = beleg();
      const bs = [b];
      if (fall === 'fehlend') bs.pop();
      if (fall === 'zusaetzlich') bs.push(beleg('teil-b'));
      if (fall === 'doppelt') v.trancheRechnungIds.push('teil-a');
      if (fall === 'doppelterBeleg') bs.push(beleg());
      if (fall === 'fremd') b.vereinId = 'fremd';
      if (fall === 'falscherVerkauf') b.verkaufId = 'fremd';
      if (fall === 'art') b.rechnungstranche = false;
      if (fall === 'leer') b.positionen.pop();
      if (fall === 'index') b.positionen[0].positionsIndex = 1;
      if (fall === 'doppelterIndex') b.positionen.push({ ...b.positionen[0] });
      if (fall === 'artikel') b.positionen[0].artikelId = 'fremd';
      if (fall === 'groesse') Object.assign(b.positionen[0], { groesseId: 'fremd' });
      if (fall === 'preis') b.positionen[0].einzelpreis = 75;
      if (fall === 'menge') b.positionen[0].menge = 4;
      if (fall === 'nullmenge') b.positionen[0].menge = 0;
      if (fall === 'bruchmenge') b.positionen[0].menge = 0.5;
      expect(() => historischeBelegMengen(v, bs, 'verein-a')).toThrow();
    }
  );
  it('sperrt gemischte Voll- und Teilbelegreferenzen', () => {
    expect(() => historischeBelegMengen({ ...sale(), rechnungId: 'voll', trancheRechnungIds: ['teil-a'] }, [], 'verein-a')).toThrow();
  });
  it('sperrt zu kleine Vollbelegmengen', () => {
    expect(() => historischeBelegMengen({ ...sale(), rechnungId: 'voll' }, [
      { ...beleg('voll'), rechnungstranche: false }
    ], 'verein-a')).toThrow();
  });
  it('sperrt falschen Vereinskontext', () => {
    expect(() => historischeBelegMengen(sale(), [], 'fremd')).toThrow();
  });
  it('sperrt ungültige Verkaufsmengen', () => {
    const v = sale(); v.positionen[0].menge = 0;
    expect(() => historischeBelegMengen(v, [], 'verein-a')).toThrow();
  });
});


import { pruefeTrancheRabattbasis } from '../../src/lib/server/vereinskleider-preiskorrektur';
describe('Historische Tranche-Rabattbasis', () => {
  const beleg = () => ({
    positionen: [{ positionsIndex: 3, menge: 2, einzelpreis: 85, positionsbetrag: 170 },
      { positionsIndex: 1, menge: 1, einzelpreis: 40, positionsbetrag: 40 }],
    positionsRabatte: [{ bruttoRappen: 17000, regelRabattRappen: 3400, manuellerRabattRappen: 100 },
      { bruttoRappen: 4000, regelRabattRappen: 0, manuellerRabattRappen: 0 }],
    rabattTotal: 35, gesamtbetrag: 175
  });
  it('prüft den Rabatt anhand des lokalen Belegindex', () => {
    expect(() => pruefeTrancheRabattbasis(beleg(), 3, 13500)).not.toThrow();
    expect(() => pruefeTrancheRabattbasis(beleg(), 1, 4000)).not.toThrow();
  });
  it.each(['leer', 'basis', 'index', 'doppelt', 'menge', 'brutto', 'positionsbetrag', 'regel', 'manuell', 'zuhoch', 'netto', 'total', 'rabatt', 'fehlend'])(
    'verwirft inkonsistente Belege: %s', fall => {
      const b = beleg();
      let index = 3, netto = 13500;
      if (fall === 'leer') b.positionen = [];
      if (fall === 'basis') b.positionsRabatte.pop();
      if (fall === 'index') b.positionen[0].positionsIndex = -1;
      if (fall === 'doppelt') b.positionen[1].positionsIndex = 3;
      if (fall === 'menge') b.positionen[0].menge = 0;
      if (fall === 'brutto') b.positionsRabatte[0].bruttoRappen = 1;
      if (fall === 'positionsbetrag') b.positionen[0].positionsbetrag = 169;
      if (fall === 'regel') b.positionsRabatte[0].regelRabattRappen = -1;
      if (fall === 'manuell') b.positionsRabatte[0].manuellerRabattRappen = 0.5;
      if (fall === 'zuhoch') b.positionsRabatte[0].regelRabattRappen = 18000;
      if (fall === 'netto') netto = 13501;
      if (fall === 'total') b.gesamtbetrag = 174;
      if (fall === 'rabatt') b.rabattTotal = 34;
      if (fall === 'fehlend') index = 9;
      expect(() => pruefeTrancheRabattbasis(b, index, netto)).toThrow();
    });
  it('akzeptiert rabattfreie Belege ohne Rabattarray', () => {
    const b = beleg();
    expect(() => pruefeTrancheRabattbasis({ ...b, positionsRabatte: undefined, rabattTotal: 0, gesamtbetrag: 210 }, 3, 17000)).not.toThrow();
  });
});


import { preisVorschauFingerabdruck } from '../../src/lib/server/vereinskleider-preiskorrektur';
describe('Vorschau-Fingerabdruck', () => {
  const eingabe = { bisher: 85, neu: 75, grund: 'Preis' };
  const sale = { _id: 'a', positionen: [{ menge: 2, einzelpreis: 85 }], aktualisiertAm: new Date('2026-12-01') };
  const beleg = { _id: 'b', bezahltBetrag: 0 };
  const kredit = { _id: 'c', betrag: 10 };
  const hash = () => preisVorschauFingerabdruck('verein-a', eingabe, [sale], [beleg], [kredit]);
  it('ist deterministisch und unabhängig von Objektschlüsselreihenfolge', () => {
    expect(hash()).toMatch(/^[a-f0-9]{64}$/);
    expect(preisVorschauFingerabdruck('verein-a', { neu: 75, grund: 'Preis', bisher: 85 }, [sale], [beleg], [kredit])).toBe(hash());
  });
  it('ist unabhängig von der Datenbankreihenfolge', () => {
    const zweiter = { ...sale, _id: 'z' };
    expect(preisVorschauFingerabdruck('verein-a', eingabe, [sale, zweiter], [], []))
      .toBe(preisVorschauFingerabdruck('verein-a', eingabe, [zweiter, sale], [], []));
  });
  it.each(['verein', 'preis', 'grund', 'menge', 'datum', 'zahlung', 'gutschrift', 'neuerVerkauf', 'neuerBeleg', 'neueGutschrift'])(
    'erkennt Änderungen: %s', fall => {
      const e = { ...eingabe }, v = { ...sale, positionen: sale.positionen.map(p => ({ ...p })) };
      const b = { ...beleg }, g = { ...kredit };
      const vs = [v], bs = [b], gs = [g];
      if (fall === 'preis') e.neu = 76;
      if (fall === 'grund') e.grund = 'Anderer Grund';
      if (fall === 'menge') v.positionen[0].menge = 1;
      if (fall === 'datum') v.aktualisiertAm = new Date('2026-12-02');
      if (fall === 'zahlung') b.bezahltBetrag = 10;
      if (fall === 'gutschrift') g.betrag = 11;
      if (fall === 'neuerVerkauf') vs.push({ ...v, _id: 'z' });
      if (fall === 'neuerBeleg') bs.push({ ...b, _id: 'z' });
      if (fall === 'neueGutschrift') gs.push({ ...g, _id: 'z' });
      expect(preisVorschauFingerabdruck(fall === 'verein' ? 'verein-b' : 'verein-a', e, vs, bs, gs)).not.toBe(hash());
    });
});


import { normalisierePreisVorschau, validierePreisAusfuehrung } from '../../src/lib/server/vereinskleider-preiskorrektur';
describe('Korrekturauftrag', () => {
  const d = { artikelId: 'a'.repeat(24), bisher: 85, neu: 75, grund: ' Preis ',
    fingerabdruck: 'a'.repeat(64), auftragId: '12345678-1234-4123-8123-123456789abc',
    ausgeschlossen: ['c'.repeat(24), 'b'.repeat(24)] };
  it('normalisiert Suchparameter und ignoriert fremde Vereinsangaben', () => {
    expect(normalisierePreisVorschau('verein-a', { ...d, vereinId: 'fremd', von: '' })).toEqual({
      artikelId: d.artikelId, bisher: 85, neu: 75, grund: 'Preis', groesseId: undefined, von: undefined, bis: undefined
    });
  });
  it('sortiert Ausschlüsse und übernimmt die Auftrags-ID', () => {
    expect(validierePreisAusfuehrung('verein-a', d)).toMatchObject({
      auftragId: d.auftragId, fingerabdruck: d.fingerabdruck, ausgeschlossen: [...d.ausgeschlossen].sort()
    });
  });
  it.each([{ fingerabdruck: '' }, { auftragId: 'x' }, { ausgeschlossen: null },
    { ausgeschlossen: ['x'] }, { ausgeschlossen: ['b'.repeat(24), 'b'.repeat(24)] },
    { ausgeschlossen: Array.from({ length: 501 }, (_, i) => i.toString(16).padStart(24, '0')) },
    { neu: 90 }, { neu: 85 }, { grund: '' }, { von: 1 }, { bis: null }, { artikelId: 'x' }])(
    'verwirft ungültige Aufträge %j', patch => {
      expect(() => validierePreisAusfuehrung('verein-a', { ...d, ...patch })).toThrow();
    });
});
