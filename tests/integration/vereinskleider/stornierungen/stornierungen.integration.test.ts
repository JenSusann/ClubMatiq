import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findOne: vi.fn(), updateOne: vi.fn(), insertOne: vi.fn(),
  toArray: vi.fn(), endSession: vi.fn(), withTransaction: vi.fn(),
  permission: vi.fn(() => null),
}));
vi.mock('../../../../src/lib/server/mongodb', () => ({
  db: { collection: vi.fn((name: string) => ({
    findOne: (...a: unknown[]) => mocks.findOne(name, ...a),
    updateOne: (...a: unknown[]) => mocks.updateOne(name, ...a),
    insertOne: (...a: unknown[]) => mocks.insertOne(name, ...a),
    find: () => ({ toArray: mocks.toArray, sort: () => ({ limit: () => ({ project: () => ({ toArray: mocks.toArray }) }) }) })
  })) },
  client: { startSession: () => ({
    withTransaction: (cb: () => Promise<unknown>) => mocks.withTransaction(cb),
    endSession: mocks.endSession
  }) }
}));
vi.mock('../../../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: mocks.permission }));
import { GET, POST } from '../../../../src/routes/api/vereinskleider/stornierungen/+server';

const VID = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const AID = 'bbbbbbbbbbbbbbbbbbbbbbbb';
const RID = 'cccccccccccccccccccccccc';
const locals = { benutzer: { vereinId: VID, rolle: 'admin' } } as any;
const position = () => ({ artikelId: AID, groesseId: null, artikelname: 'Trainer', verkaufsart: 'bestellung', menge: 3, einzelpreis: 20, positionsbetrag: 60, uebergebenMenge: 0, reserviertMenge: 2 });
const verkauf = () => ({ _id: AID, vereinId: VID, status: 'offen', positionen: [position()], rabattTotal: 0, endbetrag: 60, zwischentotal: 60 });
const rechnung = () => ({ _id: RID, vereinId: VID, verkaufId: AID, rechnungsnummer: 'R-1', gesamtbetrag: 60, bezahltBetrag: 0, status: 'offen', positionen: [position()] });
const send = (body: unknown) => POST({ locals, request: new Request('http://localhost/api/vereinskleider/stornierungen', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) } as any);
const valid = () => ({ verkaufId: AID, positionsIndex: 0, menge: 1, grund: 'Nicht benötigt' });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.toArray.mockResolvedValue([]);
  mocks.permission.mockReturnValue(null);
  mocks.withTransaction.mockImplementation((cb: () => Promise<unknown>) => cb());
  mocks.endSession.mockResolvedValue(undefined);
  mocks.updateOne.mockResolvedValue({ modifiedCount: 1 });
  mocks.insertOne.mockResolvedValue({ insertedId: RID });
  mocks.findOne.mockImplementation((name: string) => name === 'vereinskleider_verkaeufe' ? verkauf() : rechnung());
});

describe('Stornierungen – weitere Validierungen und Transaktionen', () => {
  it.each([null, [], 12, 'text'])('lehnt ungültigen Body %s ab', async (body) => {
    expect((await send(body)).status).toBe(400);
  });
  it.each([
    { verkaufId: 'falsch' }, { positionsIndex: -1 }, { positionsIndex: 1.5 },
    { menge: 0 }, { menge: 10001 }, { menge: 1.5 }, { grund: ' ' },
    { grund: 'x'.repeat(1001) }
  ])('lehnt ungültige Eingabe %j ab', async (change) => {
    expect((await send({ ...valid(), ...change })).status).toBe(400);
  });
  it('meldet fehlenden Verkauf', async () => {
    mocks.findOne.mockResolvedValue(null);
    expect((await send(valid())).status).toBe(404);
  });
  it.each([
    ['bereits storniert', { status: 'storniert' }],
    ['bezahlter Verkauf ohne Beleg', { bezahltBetrag: 10 }],
    ['Zahlung ohne Beleg', { zahlungen: [{ betrag: 2 }] }],
    ['Rabatt', { rabatte: [{ betrag: 1 }] }],
    ['zusätzlicher Rabatt', { zusaetzlicherRabatt: 1 }],
    ['RabattTotal', { rabattTotal: 1 }],
    ['fehlende Positionen', { positionen: null }],
    ['keine Bestellposition', { positionen: [{ ...position(), verkaufsart: 'direkt' }] }],
    ['ungültige Menge', { positionen: [{ ...position(), menge: 0 }] }],
    ['zu viele übergeben', { positionen: [{ ...position(), uebergebenMenge: 4 }] }],
    ['negative Reserve', { positionen: [{ ...position(), reserviertMenge: -1 }] }],
    ['ungültiger Preis', { positionen: [{ ...position(), einzelpreis: Infinity }] }],
    ['inkonsistenter Verkaufspreis', { endbetrag: 0 }],
    ['ungültige Rechnungsreferenz', { rechnungId: 'falsch' }]
  ])('verweigert %s', async (_name, change) => {
    mocks.findOne.mockResolvedValue({ ...verkauf(), ...change });
    expect((await send(valid())).status).toBe(409);
  });
  it('verweigert Stornierung über offener Menge', async () => {
    expect((await send({ ...valid(), menge: 4 })).status).toBe(409);
  });
  it('meldet fehlenden Rechnungsbeleg', async () => {
    mocks.findOne.mockImplementation((name: string) => name === 'vereinskleider_verkaeufe' ? { ...verkauf(), rechnungId: RID } : null);
    expect((await send(valid())).status).toBe(409);
  });
  it.each([
    ['bereits stornierte Rechnung', { status: 'storniert' }],
    ['ungültiger Gesamtbetrag', { gesamtbetrag: -1 }],
    ['ungültiger Zahlbetrag', { bezahltBetrag: -1 }],
    ['ungültige Gutschrift', { gutgeschriebenBetrag: 0.001 }],
    ['Überzahlung', { bezahltBetrag: 100 }],
    ['zu hohe Gutschrift', { gutgeschriebenBetrag: 100 }],
    ['andere Rechnungsposition', { positionen: [{ ...position(), artikelId: RID }] }]
  ])('verweigert %s', async (_name, change) => {
    mocks.findOne.mockImplementation((name: string) => name === 'vereinskleider_verkaeufe' ? { ...verkauf(), rechnungId: RID } : { ...rechnung(), ...change });
    expect((await send(valid())).status).toBe(409);
  });
  it('meldet konkurrierende Rechnungsänderung', async () => {
    mocks.findOne.mockImplementation((name: string) => name === 'vereinskleider_verkaeufe' ? { ...verkauf(), rechnungId: RID } : rechnung());
    mocks.updateOne.mockResolvedValueOnce({ modifiedCount: 0 });
    expect((await send(valid())).status).toBe(409);
  });
  it('meldet konkurrierende Verkaufsänderung', async () => {
    mocks.updateOne.mockResolvedValueOnce({ modifiedCount: 0 });
    expect((await send(valid())).status).toBe(409);
  });
  it('storniert eine unbezahlte Position ohne Rechnung und gibt Reserve frei', async () => {
    const res = await send(valid());
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.stornierung).toMatchObject({ storniert: 1, freigegebeneReserve: 1, status: 'offen', gutschriftId: null });
    expect(mocks.updateOne).toHaveBeenCalledTimes(1);
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });
  it('storniert vollständig ohne Rechnung', async () => {
    const res = await send({ ...valid(), menge: 3 });
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung.status).toBe('storniert');
  });
  it('erzeugt eine Gutschrift bei bestehender Rechnung', async () => {
    mocks.findOne.mockImplementation((name: string) => name === 'vereinskleider_verkaeufe' ? { ...verkauf(), rechnungId: RID } : rechnung());
    const res = await send(valid());
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung.gutschriftBetrag).toBe(20);
    expect(mocks.insertOne).toHaveBeenCalledOnce();
    expect(mocks.updateOne).toHaveBeenCalledTimes(2);
  });
  it('berücksichtigt bereits ausgezahlte Gutschriften bei weiterer Stornierung', async () => {
    mocks.findOne.mockImplementation((name: string) => name === 'vereinskleider_verkaeufe'
      ? { ...verkauf(), rechnungId: RID, endbetrag: 40, zwischentotal: 40,
          positionen: [{ ...position(), menge: 2, positionsbetrag: 40, storniertMenge: 1 }] }
      : { ...rechnung(), bezahltBetrag: 60, gutgeschriebenBetrag: 20 });
    mocks.toArray.mockResolvedValue([{ betrag: 20, rueckerstattetBetrag: 20 }]);
    const res = await send(valid());
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung.rueckerstattungOffen).toBe(20);
    expect(mocks.updateOne).toHaveBeenCalledWith('vereinskleider_rechnungen', expect.anything(),
      { $set: expect.objectContaining({ gutgeschriebenBetrag: 40, rueckerstattungOffen: 20 }) }, expect.anything());
  });
  it('verweigert inkonsistente bisherige Gutschriften', async () => {
    mocks.findOne.mockImplementation((name: string) => name === 'vereinskleider_verkaeufe'
      ? { ...verkauf(), rechnungId: RID } : { ...rechnung(), gutgeschriebenBetrag: 20 });
    expect((await send(valid())).status).toBe(409);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
  it('liefert bei unerwartetem Transaktionsfehler 500 und beendet die Session', async () => {
    mocks.withTransaction.mockRejectedValue(new Error('DB down'));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await send(valid())).status).toBe(500);
    expect(mocks.endSession).toHaveBeenCalledOnce();
    spy.mockRestore();
  });
  it('liefert Gutschriftenliste und Begrenzungsindikator', async () => {
    mocks.toArray.mockResolvedValue([{ _id: { toString: () => RID }, betrag: 20 }]);
    const res = await GET({ locals } as any);
    expect(res.status).toBe(200);
    expect((await res.json()).gutschriften[0]._id).toBe(RID);
  });
  it('liefert 500 bei Fehler beim Laden der Gutschriften', async () => {
    mocks.toArray.mockRejectedValue(new Error('DB down'));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await GET({ locals } as any)).status).toBe(500);
    spy.mockRestore();
  });
});

describe('Issue #130 – Stornierung mehrerer Erstbezüge', () => {
  const hoseId = 'dddddddddddddddddddddddd';
  const mitgliedId = 'eeeeeeeeeeeeeeeeeeeeeeee';
  const regelIds = ['111111111111111111111111','222222222222222222222222'];
  const positionen = [
    { ...position(), menge: 1, reserviertMenge: 0, einzelpreis: 115, positionsbetrag: 115 },
    { ...position(), artikelId: hoseId, menge: 1, reserviertMenge: 0, einzelpreis: 98, positionsbetrag: 98 }
  ];
  const vorgang = () => ({
    ...verkauf(), mitgliedId, positionen, zwischentotal: 213, rabattTotal: 163, endbetrag: 50,
    erstbezugsIds: [AID,hoseId],
    erstbezugsPositionen: [AID,hoseId].map((anspruch,i) => ({
      anspruch, rabattId: regelIds[i], positionsIndex: i, rabattBetrag: [65,98][i]
    })),
    rabatte: regelIds.map((rabattId,i) => ({ rabattId, betrag: [65,98][i], einmaligProMitglied: true }))
  });
  it('gibt nur den Anspruch der kostenlosen Hose frei', async () => {
    mocks.findOne.mockResolvedValue(vorgang());
    const res = await send({ ...valid(), positionsIndex: 1 });
    expect(res.status).toBe(200);
    expect(mocks.updateOne).toHaveBeenCalledWith('clubdesk_mitglieder', expect.anything(),
      { $pullAll: { erstbezugsRabattIds: [hoseId] } }, expect.anything());
    expect(mocks.updateOne).toHaveBeenCalledWith('vereinskleider_verkaeufe', expect.anything(),
      { $set: expect.objectContaining({ endbetrag: 50, rabattTotal: 65, erstbezugsIds: [AID] }) }, expect.anything());
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });
  it('erstellt eine Gutschrift von CHF 50 für das Gwändli und behält den Hosenanspruch', async () => {
    mocks.findOne.mockImplementation((name: string) => name === 'vereinskleider_verkaeufe'
      ? { ...vorgang(), rechnungId: RID }
      : { ...rechnung(), gesamtbetrag: 50, positionen });
    const res = await send(valid());
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung.gutschriftBetrag).toBe(50);
    expect(mocks.insertOne).toHaveBeenCalledWith('vereinskleider_gutschriften',
      expect.objectContaining({ betrag: 50, rabattBetrag: 65 }), expect.anything());
    expect(mocks.updateOne).toHaveBeenCalledWith('clubdesk_mitglieder', expect.anything(),
      { $pullAll: { erstbezugsRabattIds: [AID] } }, expect.anything());
    expect(mocks.updateOne).toHaveBeenCalledWith('vereinskleider_verkaeufe', expect.anything(),
      { $set: expect.objectContaining({ endbetrag: 0, rabattTotal: 98, erstbezugsIds: [hoseId] }) }, expect.anything());
  });
});

describe('Issue #130 – gemischte Rabattabschnitte', () => {
  const positionen = [{ ...position(), menge: 2, reserviertMenge: 0, einzelpreis: 150, positionsbetrag: 300 }];
  const vorgang = () => ({
    ...verkauf(), mitgliedId: 'eeeeeeeeeeeeeeeeeeeeeeee', positionen,
    zwischentotal: 300, rabattTotal: 245, endbetrag: 55,
    erstbezugsIds: [AID],
    erstbezugsPositionen: [{ anspruch: AID, rabattId: 'gw', positionsIndex: 0, rabattBetrag: 100 }],
    rabatte: [{ rabattId: 'gw', betrag: 100, einmaligProMitglied: true }, { rabattId: 'sonstiges', betrag: 145 }],
    rabattAbschnitte: [
      { positionsIndex: 0, abStueck: 0, menge: 1, rabattRappen: 10000, regelId: 'gw' },
      { positionsIndex: 0, abStueck: 1, menge: 1, rabattRappen: 14500, regelId: 'sonstiges' }
    ]
  });
  it('storniert das zweite Stück ohne Freigabe des Erstbezugs', async () => {
    mocks.findOne.mockResolvedValue(vorgang());
    expect((await send(valid())).status).toBe(200);
    expect(mocks.updateOne).toHaveBeenCalledTimes(1);
    expect(mocks.updateOne).toHaveBeenCalledWith('vereinskleider_verkaeufe', expect.anything(),
      { $set: expect.objectContaining({ endbetrag: 50, rabattTotal: 100, erstbezugsIds: [AID], rabattAbschnitte: [vorgang().rabattAbschnitte[0]] }) }, expect.anything());
  });
  it('schreibt bei bestehender Rechnung CHF 5 gut', async () => {
    mocks.findOne.mockImplementation((name: string) => name === 'vereinskleider_verkaeufe'
      ? { ...vorgang(), rechnungId: RID }
      : { ...rechnung(), gesamtbetrag: 55, positionen });
    const res = await send(valid());
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung.gutschriftBetrag).toBe(5);
    expect(mocks.insertOne).toHaveBeenCalledWith('vereinskleider_gutschriften', expect.objectContaining({ betrag: 5, rabattBetrag: 145 }), expect.anything());
  });
  it('storniert beide Stücke und gibt den Anspruch frei', async () => {
    mocks.findOne.mockResolvedValue(vorgang());
    expect((await send({...valid(),menge:2})).status).toBe(200);
    expect(mocks.updateOne).toHaveBeenCalledWith('clubdesk_mitglieder', expect.anything(), { $pullAll: { erstbezugsRabattIds: [AID] } }, expect.anything());
    expect(mocks.updateOne).toHaveBeenCalledWith('vereinskleider_verkaeufe', expect.anything(),
      { $set: expect.objectContaining({ endbetrag: 0, rabattTotal: 0, rabattAbschnitte: [], erstbezugsIds: [] }) }, expect.anything());
  });
  it('blockiert inkonsistente Rabattabschnitte', async () => {
    const v = vorgang();
    v.rabattAbschnitte[1].rabattRappen = 14400;
    mocks.findOne.mockResolvedValue(v);
    expect((await send(valid())).status).toBe(409);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
});


describe('Issue #159 – unverrechnete rabattierte Bestellungen', () => {
  const basis = () => {
    const z = [{ bruttoRappen: 6000, regelRabattRappen: 0, manuellerRabattRappen: 1500 },
      { bruttoRappen: null, regelRabattRappen: 0, manuellerRabattRappen: 0 }];
    return { ...verkauf(), endbetrag: 45, rabattTotal: 15, zusaetzlicherRabatt: 15,
      positionen: [position(), { ...position(), menge: 2, einzelpreis: null, positionsbetrag: 0, preisOffen: true, reserviertMenge: 0 }],
      positionsRabatte: z, rabattUrsprungsbasis: z.map((p,i) => ({ ...p, ursprungsMenge: i === 0 ? 3 : 2, einzelpreisRappen: i === 0 ? 2000 : null })) };
  };
  it('korrigiert Brutto, Rabatt und Netto bei Teilstorno', async () => {
    mocks.findOne.mockResolvedValue(basis());
    expect((await send(valid())).status).toBe(200);
    expect(mocks.updateOne.mock.calls[0][2].$set).toMatchObject({ zwischentotal: 40, rabattTotal: 10, endbetrag: 30, restbetragBekannt: 30 });
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });
  it('storniert offene Preisposition ohne finanzielle Korrektur', async () => {
    mocks.findOne.mockResolvedValue(basis());
    expect((await send({ ...valid(), positionsIndex: 1, menge: 2 })).status).toBe(200);
    expect(mocks.updateOne.mock.calls[0][2].$set).toMatchObject({ endbetrag: 45, offenePreispositionen: 0, preisOffen: false });
  });
  it.each(['basis-format','zuordnung-format','basis-laenge','zuordnung-laenge','index','direkt','menge','uebergabe-bruch','uebergabe-negativ','reserve-bruch','reserve-negativ','reserve-hoch','menge-hoch','bezahlt','zahlung','basis-null','regel','regel-aktuell','einzelpreis','ursprungsmenge','rabatt-hoch','rabatt-aktuell','brutto','total','netto','rabatt-total','manuell'])('verweigert inkonsistente Stornobasis: %s', async fall => {
    const b: any = basis();
    const p = b.positionen[0], z = b.positionsRabatte[0], u = b.rabattUrsprungsbasis[0];
    const input = valid();
    switch(fall) {
      case 'basis-format': b.rabattUrsprungsbasis = {}; break;
      case 'zuordnung-format': b.positionsRabatte = {}; break;
      case 'basis-laenge': b.rabattUrsprungsbasis.pop(); break;
      case 'zuordnung-laenge': b.positionsRabatte.pop(); break;
      case 'index': input.positionsIndex = 99; break;
      case 'direkt': p.verkaufsart = 'direkt'; break;
      case 'menge': p.menge = 1.5; break;
      case 'uebergabe-bruch': p.uebergebenMenge = 0.5; break;
      case 'uebergabe-negativ': p.uebergebenMenge = -1; break;
      case 'reserve-bruch': p.reserviertMenge = 0.5; break;
      case 'reserve-negativ': p.reserviertMenge = -1; break;
      case 'reserve-hoch': p.reserviertMenge = 4; break;
      case 'menge-hoch': input.menge = 4; break;
      case 'bezahlt': b.bezahltBetrag = 1; break;
      case 'zahlung': b.zahlungen = [{ betrag: 1 }]; break;
      case 'basis-null': b.rabattUrsprungsbasis[0] = null; break;
      case 'regel': u.regelRabattRappen = 1; break;
      case 'regel-aktuell': z.regelRabattRappen = 1; break;
      case 'einzelpreis': u.einzelpreisRappen = 20; break;
      case 'ursprungsmenge': u.ursprungsMenge = 4; break;
      case 'rabatt-hoch': u.manuellerRabattRappen = 6001; break;
      case 'rabatt-aktuell': z.manuellerRabattRappen = 1499; break;
      case 'brutto': z.bruttoRappen = 5999; break;
      case 'total': b.zwischentotal = 1; break;
      case 'netto': b.endbetrag = 1; break;
      case 'rabatt-total': b.rabattTotal = 1; break;
      case 'manuell': b.zusaetzlicherRabatt = 14; break;
    }
    mocks.findOne.mockResolvedValue(b);
    expect((await send(input)).status).toBe(409);
    expect(mocks.updateOne).not.toHaveBeenCalled();
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });
  it.each(['regel','manuell','regel-aktuell','manuell-aktuell','menge','preis','brutto','netto'])('verweigert inkonsistente offene Position: %s', async fall => {
    const b: any = basis(), p = b.positionen[1], z = b.positionsRabatte[1], u = b.rabattUrsprungsbasis[1];
    if (fall === 'regel') u.regelRabattRappen = 1;
    if (fall === 'manuell') u.manuellerRabattRappen = 1;
    if (fall === 'regel-aktuell') z.regelRabattRappen = 1;
    if (fall === 'manuell-aktuell') z.manuellerRabattRappen = 1;
    if (fall === 'menge') u.ursprungsMenge = 3;
    if (fall === 'preis') p.einzelpreis = 1;
    if (fall === 'brutto') p.positionsbetrag = 1;
    if (fall === 'netto') b.endbetrag = -1;
    mocks.findOne.mockResolvedValue(b);
    expect((await send({ ...valid(), positionsIndex: 1 })).status).toBe(409);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
  it.each([0,1])('erkennt konkurrierende Stornierung an Position %s', async positionsIndex => {
    mocks.findOne.mockResolvedValue(basis());
    mocks.updateOne.mockResolvedValue({ modifiedCount: 0 });
    expect((await send({ ...valid(), positionsIndex })).status).toBe(409);
  });
});


describe('Issue #159 – verrechnete manuelle Rabatte', () => {
  const basis = () => {
    const z = { bruttoRappen: 6000, regelRabattRappen: 0, manuellerRabattRappen: 1500 };
    return { v: { ...verkauf(), rechnungId: RID, endbetrag: 45, rabattTotal: 15,
      zusaetzlicherRabatt: 15, positionsRabatte: [{...z}] },
      r: { ...rechnung(), gesamtbetrag: 45, rabattTotal: 15, zusaetzlicherRabatt: 15,
        positionsRabatte: [{...z}] } };
  };
  const setup = (b: ReturnType<typeof basis>) => mocks.findOne.mockImplementation(
    (name: string) => name === 'vereinskleider_verkaeufe' ? b.v : b.r);
  it.each([[0,0,'offen'],[10,0,'teilweise_bezahlt'],[30,0,'bezahlt'],[45,15,'bezahlt']])(
    'korrigiert Rechnung bei Zahlung %s', async (paid, refund, status) => {
      const b = basis(); b.r.bezahltBetrag = paid as number; setup(b);
      const res = await send(valid());
      expect(res.status).toBe(200);
      expect((await res.json()).stornierung).toMatchObject({gutschriftBetrag:15,rueckerstattungOffen:refund});
      expect(mocks.insertOne).toHaveBeenCalledWith('vereinskleider_gutschriften',
        expect.objectContaining({betrag:15,rabattBetrag:5}),expect.anything());
      expect(mocks.updateOne).toHaveBeenCalledWith('vereinskleider_rechnungen',expect.anything(),
        {$set:expect.objectContaining({gutgeschriebenBetrag:15,status})},expect.anything());
      expect(mocks.updateOne).toHaveBeenCalledWith('vereinskleider_verkaeufe',expect.anything(),
        {$set:expect.objectContaining({endbetrag:30,zwischentotal:40,rabattTotal:10})},expect.anything());
    });
  it.each(['index','direkt','offen','referenz','menge','uebergabe-bruch','uebergabe-negativ','reserve-bruch','reserve-negativ','reserve-hoch','zu-viele','retoure',
    'beleg-fehlt','beleg-position','artikel','groesse','art','preis','beleg-storno','beleg-total','beleg-zahlung','beleg-gutschrift','beleg-menge',
    'zuordnung-fehlt','regel','rabatt','brutto','verkauf-total','verkauf-netto','verkauf-rabatt','verkauf-manuell',
    'gutschrift-betrag','erstattung-negativ','erstattung-hoch','gutschrift-summe','ueberzahlung'])(
    'blockiert inkonsistente Daten: %s', async fall => {
      const b: any = basis(), p = b.v.positionen[0], bp = b.r.positionen[0], z = b.v.positionsRabatte[0];
      const input = valid();
      switch(fall) {
        case 'index': input.positionsIndex=9; break;
        case 'direkt': p.verkaufsart='direkt'; break;
        case 'offen': p.preisOffen=true; break;
        case 'referenz': b.v.rechnungId='falsch'; break;
        case 'menge': p.menge=1.5; break;
        case 'uebergabe-bruch': p.uebergebenMenge=.5; break;
        case 'uebergabe-negativ': p.uebergebenMenge=-1; break;
        case 'reserve-bruch': p.reserviertMenge=.5; break;
        case 'reserve-negativ': p.reserviertMenge=-1; break;
        case 'reserve-hoch': p.reserviertMenge=4; break;
        case 'zu-viele': input.menge=4; break;
        case 'retoure': b.v.retouren=[{menge:1}]; break;
        case 'beleg-fehlt': b.r=null; break;
        case 'beleg-position': b.r.positionen=[]; break;
        case 'artikel': bp.artikelId=RID; break;
        case 'groesse': bp.groesseId=RID; break;
        case 'art': bp.verkaufsart='direkt'; break;
        case 'preis': bp.einzelpreis=21; break;
        case 'beleg-storno': bp.storniertMenge=1; break;
        case 'beleg-total': b.r.gesamtbetrag=-1; break;
        case 'beleg-zahlung': b.r.bezahltBetrag=-1; break;
        case 'beleg-gutschrift': b.r.gutgeschriebenBetrag=.001; break;
        case 'beleg-menge': bp.menge=4; break;
        case 'zuordnung-fehlt': b.v.positionsRabatte=[]; break;
        case 'regel': z.regelRabattRappen=1; break;
        case 'rabatt': z.manuellerRabattRappen=1499; break;
        case 'brutto': z.bruttoRappen=5999; break;
        case 'verkauf-total': b.v.zwischentotal=1; break;
        case 'verkauf-netto': b.v.endbetrag=44; break;
        case 'verkauf-rabatt': b.v.rabattTotal=1; break;
        case 'verkauf-manuell': b.v.zusaetzlicherRabatt=14; break;
        case 'gutschrift-betrag': mocks.toArray.mockResolvedValue([{betrag:-1}]); break;
        case 'erstattung-negativ': mocks.toArray.mockResolvedValue([{betrag:1,rueckerstattetBetrag:-1}]); break;
        case 'erstattung-hoch': mocks.toArray.mockResolvedValue([{betrag:1,rueckerstattetBetrag:2}]); break;
        case 'gutschrift-summe': mocks.toArray.mockResolvedValue([{betrag:1}]); break;
        case 'ueberzahlung': b.r.bezahltBetrag=46; break;
      }
      setup(b);
      expect((await send(input)).status).toBe(409);
      expect(mocks.updateOne).not.toHaveBeenCalled();
      expect(mocks.insertOne).not.toHaveBeenCalled();
    });
  it.each([0,1])('erkennt konkurrierende Änderung beim Schreibzugriff %s', async n => {
    setup(basis());
    if(n===1) mocks.updateOne.mockResolvedValueOnce({modifiedCount:1});
    mocks.updateOne.mockResolvedValueOnce({modifiedCount:0});
    expect((await send(valid())).status).toBe(409);
    expect(mocks.endSession).toHaveBeenCalledOnce();
  });
  it('storniert die vollständige rabattierte Bestellung', async () => {
    setup(basis());
    const res=await send({...valid(),menge:3});
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung).toMatchObject({status:'storniert',gutschriftBetrag:45});
  });
});


describe('Issue #159 – kumulative Rechnungskorrekturen', () => {
  const setup = (rabatt: number, vorher = 0, erstattet = 0) => {
    const original = {bruttoRappen:6000,regelRabattRappen:0,manuellerRabattRappen:rabatt*100};
    const restRabatt = rabatt*(3-vorher)/3;
    const netto = 60-rabatt;
    const gutschrift = netto*vorher/3;
    mocks.findOne.mockImplementation((name:string)=>name==='vereinskleider_verkaeufe'?
      {...verkauf(),rechnungId:RID,positionen:[{...position(),menge:3-vorher,
        reserviertMenge:0,positionsbetrag:20*(3-vorher),storniertMenge:vorher}],
        endbetrag:netto-gutschrift,zwischentotal:20*(3-vorher),rabattTotal:restRabatt,
        zusaetzlicherRabatt:restRabatt,positionsRabatte:[{...original,bruttoRappen:2000*(3-vorher),manuellerRabattRappen:restRabatt*100}]}:
      {...rechnung(),gesamtbetrag:netto,bezahltBetrag:netto,gutgeschriebenBetrag:gutschrift,
        rabattTotal:rabatt,zusaetzlicherRabatt:rabatt,positionsRabatte:[original]});
    mocks.toArray.mockResolvedValue(vorher?[{betrag:gutschrift,rueckerstattetBetrag:erstattet}]:[]);
  };
  it('storniert kostenloses Stück ohne finanzielle Gutschrift',async()=>{
    setup(60);
    const res=await send(valid());
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung).toMatchObject({gutschriftId:null,gutschriftBetrag:0});
    expect(mocks.insertOne).not.toHaveBeenCalled();
    expect(mocks.updateOne).toHaveBeenCalledTimes(1);
  });
  it.each([0,5,15])('berücksichtigt frühere Rückerstattung CHF %s',async erstattet=>{
    setup(15,1,erstattet);
    const res=await send(valid());
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung).toMatchObject({gutschriftBetrag:15,rueckerstattungOffen:30-erstattet});
    expect(mocks.updateOne).toHaveBeenCalledWith('vereinskleider_rechnungen',expect.anything(),
      {$set:expect.objectContaining({gutgeschriebenBetrag:30})},expect.anything());
  });
  it('verweigert Rückerstattung oberhalb der bisherigen Gutschrift',async()=>{
    setup(15,1,16);
    expect((await send(valid())).status).toBe(409);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
  it('schliesst die letzte offene Bestellmenge nach vorheriger Stornierung',async()=>{
    setup(15,1,15);
    const res=await send({...valid(),menge:2});
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung).toMatchObject({status:'storniert',gutschriftBetrag:30,rueckerstattungOffen:30});
  });
});
