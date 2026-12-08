import { describe, it, expect } from 'vitest';
import { korrigiereOffenenVerkauf } from '../../src/lib/server/vereinskleider-preiskorrektur-offen';

const verkauf = () => ({ _id: 'v', positionen: [{ einzelpreis: 85, menge: 2, positionsbetrag: 170 }],
  rabattTotal: 0, zusaetzlicherRabatt: 0, endbetrag: 170, zwischentotal: 170,
  bezahltBetrag: 50, restbetragBekannt: 120 });
const teile = [{ verkaufId: 'v', positionsIndex: 0, korrekturRappen: 2000 }];
describe('Unverrechnete Preiskorrektur', () => {
  it('korrigiert Preis, Gesamtbetrag und Restforderung ohne Eingabemutation', () => {
    const v = verkauf();
    expect(korrigiereOffenenVerkauf(v, teile, 75)).toMatchObject({
      positionen: [{ einzelpreis: 75, menge: 2, positionsbetrag: 150 }],
      endbetrag: 150, zwischentotal: 150, restbetragBekannt: 100, zahlungsstatus: 'teilweise_bezahlt'
    });
    expect(v.positionen[0].einzelpreis).toBe(85);
  });
  it.each([[0, 'offen'], [150, 'bezahlt']] as const)('berechnet Zahlungsstatus bei %i', (bezahlt, status) => {
    expect(korrigiereOffenenVerkauf({ ...verkauf(), bezahltBetrag: bezahlt, restbetragBekannt: 170 - bezahlt }, teile, 75).zahlungsstatus).toBe(status);
  });
  it.each([{ rechnungId: 'r' }, { trancheRechnungIds: ['r'] }, { rabattTotal: 10 }, { preisOffen: true },
    { retouren: [{}] }, { endbetrag: 169 }, { restbetragBekannt: 119 }, { bezahltBetrag: 170, restbetragBekannt: 0 }])
    ('blockiert nicht unterstützte oder inkonsistente Basis %j', patch => {
      expect(() => korrigiereOffenenVerkauf({ ...verkauf(), ...patch }, teile, 75)).toThrow();
    });
  it('verwirft falsche Differenz und doppelte Position', () => {
    expect(() => korrigiereOffenenVerkauf(verkauf(), [{ ...teile[0], korrekturRappen: 1999 }], 75)).toThrow();
    expect(() => korrigiereOffenenVerkauf(verkauf(), [...teile, ...teile], 75)).toThrow();
  });
});

describe('Historischer manueller Einzelpositionsrabatt', () => {
  const rabattVerkauf = () => {
    const basis = { bruttoRappen: 17000, regelRabattRappen: 0, manuellerRabattRappen: 1000 };
    return { ...verkauf(), rabattTotal: 10, zusaetzlicherRabatt: 10, endbetrag: 160, restbetragBekannt: 110,
      positionsRabatte: [basis], rabattUrsprungsbasis: [{ ...basis, ursprungsMenge: 2, einzelpreisRappen: 8500 }] };
  };
  it('erhält den absoluten Rabatt und aktualisiert seine Berechnungsbasis', () => {
    const v = rabattVerkauf();
    expect(korrigiereOffenenVerkauf(v, teile, 75)).toMatchObject({ endbetrag: 140, zwischentotal: 150,
      restbetragBekannt: 90, positionsRabatte: [{ bruttoRappen: 15000, manuellerRabattRappen: 1000 }],
      rabattUrsprungsbasis: [{ einzelpreisRappen: 7500, bruttoRappen: 15000, manuellerRabattRappen: 1000 }] });
    expect(v.rabattUrsprungsbasis[0].einzelpreisRappen).toBe(8500);
  });
  it('blockiert fehlende historische Basis', () => {
    expect(() => korrigiereOffenenVerkauf({ ...rabattVerkauf(), rabattUrsprungsbasis: [] }, teile, 75)).toThrow();
  });
  it('blockiert abweichende historische Rabattzuordnung', () => {
    const v = rabattVerkauf();
    v.positionsRabatte[0].manuellerRabattRappen = 900;
    expect(() => korrigiereOffenenVerkauf(v, teile, 75)).toThrow();
  });
});

describe('Manueller Mehrpositionsrabatt', () => {
  const suche = { artikelId: 'a', groesseId: 'm', bisher: 85 };
  const warenkorb = () => {
    const basis = { bruttoRappen: 8500, regelRabattRappen: 0, manuellerRabattRappen: 500 };
    return { ...verkauf(), positionen: [
      { artikelId: 'a', groesseId: 'm', einzelpreis: 85, menge: 1, positionsbetrag: 85 },
      { artikelId: 'a', groesseId: 'l', einzelpreis: 85, menge: 1, positionsbetrag: 85 }
    ], rabattTotal: 10, zusaetzlicherRabatt: 10, endbetrag: 160, restbetragBekannt: 110,
      positionsRabatte: [{ ...basis }, { ...basis }],
      rabattUrsprungsbasis: [0, 1].map(() => ({ ...basis, ursprungsMenge: 1, einzelpreisRappen: 8500 })) };
  };
  const plan = [{ verkaufId: 'v', positionsIndex: 0, korrekturRappen: 969 },
    { verkaufId: 'v', positionsIndex: 1, korrekturRappen: 31 }];
  it('ändert nur die ausgewählte Grösse und verteilt den Rabatt neu', () => {
    expect(korrigiereOffenenVerkauf(warenkorb(), plan, 75, suche)).toMatchObject({
      positionen: [{ einzelpreis: 75 }, { einzelpreis: 85 }], endbetrag: 150, restbetragBekannt: 100,
      positionsRabatte: [{ manuellerRabattRappen: 469 }, { manuellerRabattRappen: 531 }]
    });
  });
  it('blockiert eine fehlende Rabattfolgeposition', () => {
    expect(() => korrigiereOffenenVerkauf(warenkorb(), plan.slice(0, 1), 75, suche)).toThrow('Nettodifferenz');
  });
  it('blockiert eine falsche Grössenzuordnung', () => {
    expect(() => korrigiereOffenenVerkauf(warenkorb(), plan, 75, { ...suche, groesseId: 'l' })).toThrow('Nettodifferenz');
  });
});

describe('Historischer prozentualer Einzelpositionsrabatt', () => {
  const regelVerkauf = () => {
    const basis = { bruttoRappen: 17000, regelRabattRappen: 1700, manuellerRabattRappen: 500 };
    return { ...verkauf(), rabattTotal: 22, zusaetzlicherRabatt: 5, endbetrag: 148, restbetragBekannt: 98,
      positionsRabatte: [{ ...basis }], rabattUrsprungsbasis: [{ ...basis, ursprungsMenge: 2, einzelpreisRappen: 8500 }],
      rabatte: [{ rabattId: 'r', betrag: 17 }],
      rabattRegelSnapshot: [{ rabattId: 'r', rabattart: 'prozent', wert: 10, einmaligProMitglied: false }],
      rabattAbschnitte: [{ positionsIndex: 0, abStueck: 0, menge: 2, regelId: 'r', rabattRappen: 1700 }] };
  };
  const plan = [{ verkaufId: 'v', positionsIndex: 0, korrekturRappen: 1800 }];
  it('rekonstruiert Regelrabatt und Zusatzrabatt ohne Mutation', () => {
    const v = regelVerkauf();
    expect(korrigiereOffenenVerkauf(v, plan, 75)).toMatchObject({
      positionen: [{ einzelpreis: 75, positionsbetrag: 150 }],
      rabattTotal: 20, endbetrag: 130, restbetragBekannt: 80, zahlungsstatus: 'teilweise_bezahlt',
      rabatte: [{ rabattId: 'r', betrag: 15 }],
      rabattAbschnitte: [{ rabattRappen: 1500 }],
      positionsRabatte: [{ bruttoRappen: 15000, regelRabattRappen: 1500, manuellerRabattRappen: 500 }],
      rabattUrsprungsbasis: [{ einzelpreisRappen: 7500, regelRabattRappen: 1500 }]
    });
    expect(v.rabattAbschnitte[0].rabattRappen).toBe(1700);
    expect(v.rabatte[0].betrag).toBe(17);
  });
  it.each([{ rechnungId: 'r' }, { retouren: [{}] }, { erstbezugsIds: ['e'] },
    { rabattTotal: 21 }, { rabattAbschnitte: [] }, { bezahltBetrag: 140, restbetragBekannt: 8 }])
    ('blockiert unsichere Regelbuchung %j', patch => {
      expect(() => korrigiereOffenenVerkauf({ ...regelVerkauf(), ...patch }, plan, 75)).toThrow();
    });
  it('blockiert abweichende Vorschau', () => {
    expect(() => korrigiereOffenenVerkauf(regelVerkauf(), [{ ...plan[0], korrekturRappen: 1799 }], 75)).toThrow();
  });
});

describe('Historische Betrags- und Fixpreisregeln', () => {
  const regelVerkauf = (art: 'betrag' | 'fixpreis', wert: number, rabatt: number) => {
    const basis = { bruttoRappen: 8500, regelRabattRappen: rabatt * 100, manuellerRabattRappen: 0 };
    return { ...verkauf(), positionen: [{ einzelpreis: 85, menge: 1, positionsbetrag: 85 }],
      bezahltBetrag: 0, zwischentotal: 85, rabattTotal: rabatt, endbetrag: 85 - rabatt,
      restbetragBekannt: 85 - rabatt, positionsRabatte: [basis],
      rabattUrsprungsbasis: [{ ...basis, ursprungsMenge: 1, einzelpreisRappen: 8500 }],
      rabatte: [{ rabattId: 'r', betrag: rabatt }],
      rabattRegelSnapshot: [{ rabattId: 'r', rabattart: art, wert, einmaligProMitglied: false, geltungsbereich: 'artikel' }],
      rabattAbschnitte: [{ positionsIndex: 0, abStueck: 0, menge: 1, regelId: 'r', rabattRappen: rabatt * 100 }] };
  };
  const plan = [{ verkaufId: 'v', positionsIndex: 0, korrekturRappen: 1000 }];
  it('erhält den absoluten Rabatt bei sinkendem Artikelpreis', () => {
    expect(korrigiereOffenenVerkauf(regelVerkauf('betrag', 10, 10), plan, 75)).toMatchObject({
      rabattTotal: 10, endbetrag: 65, restbetragBekannt: 65,
      rabattAbschnitte: [{ rabattRappen: 1000 }], zahlungsstatus: 'offen'
    });
  });
  it('blockiert eine positive Nettokorrektur bei unverändertem Fixpreis', () => {
    expect(() => korrigiereOffenenVerkauf(regelVerkauf('fixpreis', 50, 35), plan, 75)).toThrow();
  });
  it('blockiert einen Fixpreis auf Warenkorbebene', () => {
    const v = regelVerkauf('fixpreis', 50, 35);
    v.rabattRegelSnapshot[0].geltungsbereich = 'warenkorb';
    expect(() => korrigiereOffenenVerkauf(v, plan, 75)).toThrow('Regelrabatt benötigt weitere Prüfung.');
  });
  it('blockiert eine inkonsistente historische Betragsregel', () => {
    expect(() => korrigiereOffenenVerkauf(regelVerkauf('betrag', 10, 9), plan, 75)).toThrow();
  });
});

describe('Historische Mehrpositionsregel', () => {
  const suche = { artikelId: 'a', groesseId: 'm', bisher: 85 };
  const warenkorb = () => {
    const b = { bruttoRappen: 8500, regelRabattRappen: 850, manuellerRabattRappen: 0 };
    return { ...verkauf(), positionen: ['m','l'].map(groesseId => ({
      artikelId: 'a', groesseId, einzelpreis: 85, menge: 1, positionsbetrag: 85
    })), rabattTotal: 17, endbetrag: 153, restbetragBekannt: 103,
      positionsRabatte: [{ ...b }, { ...b }],
      rabattUrsprungsbasis: [0,1].map(() => ({ ...b, ursprungsMenge: 1, einzelpreisRappen: 8500 })),
      rabatte: [{ rabattId: 'r', betrag: 17 }],
      rabattRegelSnapshot: [{ rabattId: 'r', rabattart: 'prozent', wert: 10, einmaligProMitglied: false }],
      rabattAbschnitte: [0,1].map(positionsIndex => ({ positionsIndex, abStueck: 0, menge: 1, regelId: 'r', rabattRappen: 850 })) };
  };
  const plan = [{ verkaufId: 'v', positionsIndex: 0, korrekturRappen: 900 }];
  it('korrigiert nur die ausgewählte Grösse', () => {
    expect(korrigiereOffenenVerkauf(warenkorb(), plan, 75, suche)).toMatchObject({
      positionen: [{ einzelpreis: 75 }, { einzelpreis: 85 }], rabattTotal: 16,
      endbetrag: 144, restbetragBekannt: 94, zahlungsstatus: 'teilweise_bezahlt',
      positionsRabatte: [{ regelRabattRappen: 750 }, { regelRabattRappen: 850 }]
    });
  });
  it.each([{ rechnungId: 'r' }, { trancheRechnungIds: ['r'] }, { preisOffen: true },
    { status: 'storniert' }, { retouren: [{}] }, { stornierungen: [{}] }, { erstbezugsIds: ['e'] },
    { erstbezugsPositionen: [{}] }, { rabattRegelSnapshot: [] }, { rabatte: [] },
    { positionsRabatte: [] }, { rabattUrsprungsbasis: [] }, { rabattAbschnitte: [] },
    { endbetrag: 152 }, { zwischentotal: 169 }, { restbetragBekannt: 102 }])
    ('blockiert inkonsistente Basis %j', patch => {
      expect(() => korrigiereOffenenVerkauf({ ...warenkorb(), ...patch }, plan, 75, suche)).toThrow();
    });
  it.each([{ menge: 0 }, { menge: 1.5 }, { preisOffen: true }, { storniertMenge: 1 },
    { retourniertMenge: 1 }, { positionsbetrag: 84 }])('blockiert ungültige Position %j', patch => {
    const v = warenkorb();
    Object.assign(v.positionen[0], patch);
    expect(() => korrigiereOffenenVerkauf(v, plan, 75, suche)).toThrow();
  });
  it.each([[{ verkaufId: 'x', positionsIndex: 0, korrekturRappen: 900 }],
    [{ verkaufId: 'v', positionsIndex: 9, korrekturRappen: 900 }],
    [{ verkaufId: 'v', positionsIndex: 0, korrekturRappen: 0 }],
    [...plan, ...plan], [], [{ ...plan[0], korrekturRappen: 899 }]])
    ('blockiert ungültigen Plan %j', (...args) => {
      // Vitest spreads array rows into arguments.
      const teile = args as typeof plan;
      expect(() => korrigiereOffenenVerkauf(warenkorb(), teile, 75, suche)).toThrow();
    });
  it('blockiert Überzahlung', () => {
    expect(() => korrigiereOffenenVerkauf({ ...warenkorb(), bezahltBetrag: 150, restbetragBekannt: 3 }, plan, 75, suche)).toThrow();
  });
  it.each([[0,'offen'], [144,'bezahlt']] as const)('berechnet Zahlungsstatus bei %i', (bezahlt,status) => {
    expect(korrigiereOffenenVerkauf({ ...warenkorb(), bezahltBetrag: bezahlt, restbetragBekannt: 153-bezahlt }, plan, 75, suche).zahlungsstatus).toBe(status);
  });
});

describe('Kombinierte historische Rabattbuchung', () => {
  const suche = { artikelId: 'a', groesseId: 'm', bisher: 85 };
  const plan = [{ verkaufId: 'v', positionsIndex: 0, korrekturRappen: 900 }];
  const kombiniert = () => {
    const basis = [850, 1000].map(regelRabattRappen => ({ bruttoRappen: 8500, regelRabattRappen, manuellerRabattRappen: 0 }));
    return { ...verkauf(), zusaetzlicherRabatt: 0, zwischentotal: 170, rabattTotal: 18.5,
      endbetrag: 151.5, bezahltBetrag: 50, restbetragBekannt: 101.5,
      positionen: ['m','l'].map(groesseId => ({ artikelId: 'a', groesseId, einzelpreis: 85, menge: 1, positionsbetrag: 85 })),
      positionsRabatte: basis.map(b => ({ ...b })),
      rabattUrsprungsbasis: basis.map(b => ({ ...b, ursprungsMenge: 1, einzelpreisRappen: 8500 })),
      rabatte: [{ rabattId: 'p', betrag: 8.5 }, { rabattId: 'b', betrag: 10 }],
      rabattRegelSnapshot: [{ rabattId: 'p', rabattart: 'prozent', wert: 10, einmaligProMitglied: false },
        { rabattId: 'b', rabattart: 'betrag', wert: 10, einmaligProMitglied: false }],
      rabattAbschnitte: basis.map((b, positionsIndex) => ({ positionsIndex, abStueck: 0, menge: 1,
        regelId: positionsIndex === 0 ? 'p' : 'b', rabattRappen: b.regelRabattRappen })) };
  };
  it('berechnet beide historischen Regeln getrennt und erhält die unveränderte Position', () => {
    const v = kombiniert();
    expect(korrigiereOffenenVerkauf(v, plan, 75, suche)).toMatchObject({
      rabattTotal: 17.5, endbetrag: 142.5, restbetragBekannt: 92.5,
      rabatte: [{ rabattId: 'p', betrag: 7.5 }, { rabattId: 'b', betrag: 10 }],
      rabattAbschnitte: [{ rabattRappen: 750 }, { rabattRappen: 1000 }]
    });
    expect(v.rabatte[0].betrag).toBe(8.5);
  });
  it.each(['doppelte Regel', 'doppelte Zuordnung', 'falscher Betrag', 'unbekannte Regel', 'einmalige Regel', 'unvollständiger Abschnitt'])
    ('blockiert %s', fall => {
      const v = kombiniert();
      switch (fall) {
        case 'doppelte Regel': v.rabattRegelSnapshot[1].rabattId = 'p'; break;
        case 'doppelte Zuordnung': v.rabatte[1].rabattId = 'p'; break;
        case 'falscher Betrag': v.rabatte[1].betrag = 9; break;
        case 'unbekannte Regel': v.rabattAbschnitte[1].regelId = 'x'; break;
        case 'einmalige Regel': v.rabattRegelSnapshot[1].einmaligProMitglied = true; break;
        case 'unvollständiger Abschnitt': v.rabattAbschnitte[1].menge = 0; break;
      }
      expect(() => korrigiereOffenenVerkauf(v, plan, 75, suche)).toThrow();
    });
});

describe('Mehrere historische Regeln innerhalb einer Position', () => {
  const suche = { artikelId: 'a', bisher: 85 };
  const plan = [{ verkaufId: 'v', positionsIndex: 0, korrekturRappen: 1900 }];
  const kombiniert = () => {
    const basis = { bruttoRappen: 17000, regelRabattRappen: 1850, manuellerRabattRappen: 0 };
    return { ...verkauf(), zusaetzlicherRabatt: 0, zwischentotal: 170, rabattTotal: 18.5,
      endbetrag: 151.5, bezahltBetrag: 50, restbetragBekannt: 101.5,
      positionen: [{ artikelId: 'a', einzelpreis: 85, menge: 2, positionsbetrag: 170 }],
      positionsRabatte: [{ ...basis }],
      rabattUrsprungsbasis: [{ ...basis, ursprungsMenge: 2, einzelpreisRappen: 8500 }],
      rabatte: [{ rabattId: 'p', betrag: 8.5 }, { rabattId: 'b', betrag: 10 }],
      rabattRegelSnapshot: [{ rabattId: 'p', rabattart: 'prozent', wert: 10, einmaligProMitglied: false },
        { rabattId: 'b', rabattart: 'betrag', wert: 10, einmaligProMitglied: false }],
      rabattAbschnitte: [{ positionsIndex: 0, abStueck: 0, menge: 1, regelId: 'p', rabattRappen: 850 },
        { positionsIndex: 0, abStueck: 1, menge: 1, regelId: 'b', rabattRappen: 1000 }] };
  };
  it('bucht zwei getrennte Mengenabschnitte mit unterschiedlichen Regeln', () => {
    const v = kombiniert();
    expect(korrigiereOffenenVerkauf(v, plan, 75, suche)).toMatchObject({
      positionen: [{ einzelpreis: 75, positionsbetrag: 150 }], rabattTotal: 17.5,
      endbetrag: 132.5, restbetragBekannt: 82.5,
      rabattAbschnitte: [{ rabattRappen: 750 }, { rabattRappen: 1000 }],
      positionsRabatte: [{ regelRabattRappen: 1750 }]
    });
    expect(v.rabattAbschnitte[0].rabattRappen).toBe(850);
  });
  it.each([{ abStueck: 0 }, { abStueck: 2 }, { abStueck: 1.5 }, { menge: 0 },
    { menge: 2 }, { menge: 0.5 }, { regelId: 'unbekannt' }])
    ('blockiert fehlerhaften Mengenabschnitt %j', patch => {
      const v = kombiniert();
      Object.assign(v.rabattAbschnitte[1], patch);
      expect(() => korrigiereOffenenVerkauf(v, plan, 75, suche)).toThrow();
    });
  it('blockiert eine fehlende Vorschauzuordnung', () => {
    expect(() => korrigiereOffenenVerkauf(kombiniert(), plan, 75)).toThrow();
  });
});

describe('Historischer kostenloser Erstbezug bei kombinierter Preiskorrektur', () => {
  const suche = { artikelId: 'a', bisher: 85 };
  const plan = [{ verkaufId: 'v', positionsIndex: 0, korrekturRappen: 900 }];
  const erstbezug = () => {
    const basis = { bruttoRappen: 17000, regelRabattRappen: 9350, manuellerRabattRappen: 0 };
    return { ...verkauf(), zusaetzlicherRabatt: 0, zwischentotal: 170, rabattTotal: 93.5,
      endbetrag: 76.5, bezahltBetrag: 50, restbetragBekannt: 26.5,
      positionen: [{ artikelId: 'a', einzelpreis: 85, menge: 2, positionsbetrag: 170 }],
      positionsRabatte: [{ ...basis }],
      rabattUrsprungsbasis: [{ ...basis, ursprungsMenge: 2, einzelpreisRappen: 8500 }],
      rabatte: [{ rabattId: 'e', betrag: 85 }, { rabattId: 'p', betrag: 8.5 }],
      rabattRegelSnapshot: [{ rabattId: 'e', rabattart: 'fixpreis', wert: 0, einmaligProMitglied: true },
        { rabattId: 'p', rabattart: 'prozent', wert: 10, einmaligProMitglied: false }],
      rabattAbschnitte: [{ positionsIndex: 0, abStueck: 0, menge: 1, regelId: 'e', rabattRappen: 8500 },
        { positionsIndex: 0, abStueck: 1, menge: 1, regelId: 'p', rabattRappen: 850 }],
      erstbezugsIds: ['anspruch-e'], erstbezugsPositionen: [{ anspruch: 'anspruch-e', rabattId: 'e', positionsIndex: 0, rabattBetrag: 85 }] };
  };
  it('erhält den eingelösten Anspruch und korrigiert nur den zahlbaren Nettobetrag', () => {
    const v = erstbezug();
    const result = korrigiereOffenenVerkauf(v, plan, 75, suche);
    expect(result).toMatchObject({ rabattTotal: 82.5, endbetrag: 67.5, restbetragBekannt: 17.5,
      erstbezugsPositionen: [{ anspruch: 'anspruch-e', rabattId: 'e', positionsIndex: 0, rabattBetrag: 75 }],
      rabattAbschnitte: [{ rabattRappen: 7500 }, { rabattRappen: 750 }] });
    expect(result).not.toHaveProperty('erstbezugsIds');
    expect(v.erstbezugsPositionen[0].rabattBetrag).toBe(85);
  });
  it.each([{ erstbezugsIds: [] }, { erstbezugsPositionen: [] }, { erstbezugsIds: ['falsch'] }])
    ('blockiert inkonsistente Ansprüche %j', patch => {
      expect(() => korrigiereOffenenVerkauf({ ...erstbezug(), ...patch }, plan, 75, suche)).toThrow();
    });
  it.each([{ rabattBetrag: 84 }, { positionsIndex: 1 }, { rabattId: 'p' }, { anspruch: '' }])
    ('blockiert inkonsistente Anspruchsdaten %j', patch => {
      const v = erstbezug();
      Object.assign(v.erstbezugsPositionen[0], patch);
      expect(() => korrigiereOffenenVerkauf(v, plan, 75, suche)).toThrow();
    });
  it('blockiert einen nicht kostenlosen einmaligen Fixpreis', () => {
    const v = erstbezug();
    v.rabattRegelSnapshot[0].wert = 1;
    expect(() => korrigiereOffenenVerkauf(v, plan, 75, suche)).toThrow();
  });
});
