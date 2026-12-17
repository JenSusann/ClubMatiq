import { beforeAll, afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { MongoClient, ObjectId } from 'mongodb';

const m = vi.hoisted(() => ({
  findOne: vi.fn(), updateOne: vi.fn(), startSession: vi.fn(), endSession: vi.fn()
}));
const mode = vi.hoisted(() => ({ real: false }));
vi.mock('../../../src/lib/server/mongodb', async () => {
  const { config } = await import('dotenv');
  config({ path: '.env' });
  const { MongoClient } = await import('mongodb');
  const realClient = new MongoClient(process.env.MONGODB_TEST_URI ?? 'mongodb://127.0.0.1:1');
  const realDb = realClient.db('clubmatiq_test');
  return {
    db: new Proxy(realDb, { get(target, key) {
      if (!mode.real && key === 'collection') return () => ({ findOne: m.findOne, updateOne: m.updateOne });
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    } }),
    client: new Proxy(realClient, { get(target, key) {
      if (!mode.real && key === 'startSession') return m.startSession;
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    } })
  };
});
import { POST } from '../../../src/routes/api/vereinskleider/preisfestlegung/+server';

const id = '507f1f77bcf86cd799439011';
const vereinId = '507f191e810c19729de860ea';
const bestellung = () => ({
  _id: new ObjectId(id), vereinId, status: 'offen', rabattTotal: 0,
  zahlungen: [{ betrag: 55, datum: new Date(), zahlungsart: 'twint' }],
  positionen: [
    { artikelId: id, groesseId: null, menge: 1, einzelpreis: 25, preisOffen: false, positionsbetrag: 25, verkaufsart: 'bestellung' },
    { artikelId: id, groesseId: null, menge: 1, einzelpreis: 30, preisOffen: false, positionsbetrag: 30, verkaufsart: 'bestellung' },
    { artikelId: id, groesseId: null, menge: 1, einzelpreis: null, preisOffen: true, positionsbetrag: 0, verkaufsart: 'bestellung' }
  ]
});
const event = (body: unknown) => ({
  locals: { benutzer: { id, vereinId, rolle: 'admin' } },
  request: new Request('http://localhost/api/vereinskleider/preisfestlegung', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body)
  })
});
beforeEach(() => {
  vi.clearAllMocks();
  m.findOne.mockResolvedValue(bestellung());
  m.updateOne.mockResolvedValue({ modifiedCount: 1 });
  m.startSession.mockReturnValue({ withTransaction: async (cb: () => Promise<unknown>) => cb(), endSession: m.endSession });
});
describe('Issue #68 – spätere Preisfestlegung im selben Vorgang', () => {
  it('belässt CHF 55 bezahlt und fordert nach Festlegung CHF 48', async () => {
    const response = await POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48 }) as never);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.ergebnis).toMatchObject({ faellig: 103, bezahlt: 55, restbetrag: 48 });
    expect(m.updateOne.mock.calls[0][1].$set.positionen[2].einzelpreis).toBe(48);
  });
  it('erfasst zweite Zahlung ohne neue Bestellung', async () => {
    const response = await POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48,
      zahlung: { betrag: 48, zahlungsart: 'bar' } }) as never);
    expect(response.status).toBe(200);
    expect((await response.json()).ergebnis).toMatchObject({ faellig: 103, bezahlt: 103, restbetrag: 0, zahlungsstatus: 'bezahlt' });
    expect(m.updateOne.mock.calls[0][1].$set.zahlungen).toHaveLength(2);
  });
  it('verhindert eine Überzahlung', async () => {
    const response = await POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48,
      zahlung: { betrag: 49, zahlungsart: 'bar' } }) as never);
    expect(response.status).toBe(400);
    expect(m.updateOne).not.toHaveBeenCalled();
  });
  it('verhindert doppelte Preisfestlegung', async () => {
    const b = bestellung(); b.positionen[2].preisOffen = false; b.positionen[2].einzelpreis = 48;
    m.findOne.mockResolvedValue(b);
    const response = await POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48 }) as never);
    expect(response.status).toBe(409);
  });
  it('erlaubt die spätere Preisfestlegung nach einer ersten Teilrechnung', async () => {
    m.findOne.mockResolvedValue({ ...bestellung(), trancheRechnungIds: [id] });
    const response = await POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48 }) as never);
    expect(response.status).toBe(200);
    expect((await response.json()).ergebnis).toMatchObject({ faellig: 103, bezahlt: 55, restbetrag: 48 });
    expect(m.updateOne).toHaveBeenCalledTimes(1);
  });
  it('verhindert unzugeordnete Zahlung bei Preisfestlegung nach Teilrechnung', async () => {
    m.findOne.mockResolvedValue({ ...bestellung(), trancheRechnungIds: [id] });
    const response = await POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48,
      zahlung: { betrag: 48, zahlungsart: 'twint' } }) as never);
    expect(response.status).toBe(409);
    expect(m.updateOne).not.toHaveBeenCalled();
  });
  it('schützt bereits verrechnete Bestellungen', async () => {
    m.findOne.mockResolvedValue({ ...bestellung(), rechnungId: id });
    const response = await POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48 }) as never);
    expect(response.status).toBe(409);
  });
});

import { client, db } from '../../../src/lib/server/mongodb';
import { POST as teilzahlung } from '../../../src/routes/api/vereinskleider/teilzahlung/+server';
import { POST as verrechnung } from '../../../src/routes/api/vereinskleider/verrechnung/+server';

describe('Issue #68 – parallele Finanzvorgänge mit echter MongoDB', () => {
  const testVerein = new ObjectId().toString();
  const user = new ObjectId().toString();
  const req = (body: unknown) => ({
    locals: { benutzer: { id: user, vereinId: testVerein, rolle: 'admin' } },
    request: new Request('http://localhost/api/test', { method: 'POST',
      headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  }) as never;
  beforeAll(async () => {
    if (!process.env.MONGODB_TEST_URI || db.databaseName !== 'clubmatiq_test') throw new Error('Testdatenbank fehlt');
    mode.real = true;
    await client.connect();
  });
  afterAll(async () => {
    try {
      if (mode.real) for (const name of ['vereinskleider_verkaeufe','vereinskleider_rechnungen','vereinskleider_rechnungsnummern']) {
        await db.collection(name).deleteMany({ vereinId: testVerein });
      }
    } finally { await client.close(); mode.real = false; }
  });
  async function anlegen() {
    const _id = new ObjectId();
    await db.collection('vereinskleider_verkaeufe').insertOne({
      ...bestellung(), _id, vereinId: testVerein, kaeufer: 'Integration #68',
      zahlungsart: 'twint', bezahltBetrag: 55, zahlungsstatus: 'teilweise_bezahlt',
      preisOffen: true, endbetrag: 55, zwischentotal: 55,
      erstelltAm: new Date(), aktualisiertAm: new Date()
    });
    return _id;
  }
  const laden = (_id: ObjectId) => db.collection('vereinskleider_verkaeufe').findOne({ _id, vereinId: testVerein });
  const fixieren = (_id: ObjectId, einzelpreis = 48) => POST(req({ verkaufId: _id.toString(), positionsIndex: 2, einzelpreis }));
  it('fixiert einen offenen Preis bei zwei parallelen Anfragen genau einmal', async () => {
    const _id = await anlegen();
    const responses = await Promise.all([fixieren(_id,48),fixieren(_id,49)]);
    expect(responses.map(r=>r.status).sort()).toEqual([200,409]);
    const v = await laden(_id);
    expect([48,49]).toContain(v?.positionen[2].einzelpreis);
    expect(v?.positionen[2].preisOffen).toBe(false);
    expect(v?.bezahltBetrag).toBe(55);
  });
  it('verhindert parallele Überzahlung vor Verrechnung', async () => {
    const _id = await anlegen();
    expect((await fixieren(_id)).status).toBe(200);
    const zahlen = () => teilzahlung(req({ verkaufId: _id.toString(), betrag: 48, zahlungsart: 'bar' }));
    const responses = await Promise.all([zahlen(),zahlen()]);
    expect(responses.filter(r=>r.status===200)).toHaveLength(1);
    expect(responses.every(r=>[200,400,409].includes(r.status))).toBe(true);
    const v = await laden(_id);
    expect(v?.bezahltBetrag).toBe(103);
    expect(v?.zahlungen).toHaveLength(2);
  });
  it('erstellt bei paralleler Vollverrechnung nur eine Rechnung', async () => {
    const _id = await anlegen();
    expect((await fixieren(_id)).status).toBe(200);
    const rechnen = () => verrechnung(req({ verkaufId: _id.toString() }));
    const responses = await Promise.all([rechnen(),rechnen()]);
    expect(responses.map(r=>r.status).sort()).toEqual([201,409]);
    const rechnungen = await db.collection('vereinskleider_rechnungen').find({ vereinId: testVerein, verkaufId: _id.toString() }).toArray();
    expect(rechnungen).toHaveLength(1);
    expect(rechnungen[0]).toMatchObject({ gesamtbetrag: 103, bezahltBetrag: 55 });
    expect((await laden(_id))?.rechnungId).toBe(rechnungen[0]._id.toString());
  });
});


describe('Issue #159 – Preisfestlegung mit Rabattzuordnung', () => {
  const rabattBestellung = () => ({
    ...bestellung(), rabattTotal: 20, zahlungen: [{ betrag: 35, datum: new Date(), zahlungsart: 'twint' }],
    positionsRabatte: [
      { bruttoRappen: 2500, regelRabattRappen: 0, manuellerRabattRappen: 2000 },
      { bruttoRappen: 3000, regelRabattRappen: 0, manuellerRabattRappen: 0 },
      { bruttoRappen: null, regelRabattRappen: 0, manuellerRabattRappen: 0 }
    ]
  });
  const festlegen = () => POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48 }) as never);
  it('behält den ursprünglichen Rabatt bei und fordert nur den neuen Preis', async () => {
    m.findOne.mockResolvedValue(rabattBestellung());
    const res = await festlegen();
    expect(res.status).toBe(200);
    expect((await res.json()).ergebnis).toMatchObject({ faellig: 83, bezahlt: 35, restbetrag: 48 });
    expect(m.updateOne.mock.calls[0][1].$set).toMatchObject({ zwischentotal: 103, endbetrag: 83, restbetragBekannt: 48 });
  });
  it.each(['fehlend','laenge','negativ','regel-negativ','regel-bruch','manuell-bruch','brutto','offen','summe','null','zu-hoch','gesamt-negativ','gesamt-unendlich'])('verweigert inkonsistente Rabattbasis: %s', async fall => {
    const b: any = rabattBestellung();
    const z = b.positionsRabatte;
    if (fall === 'fehlend') delete b.positionsRabatte;
    if (fall === 'laenge') z.pop();
    if (fall === 'negativ') z[0].manuellerRabattRappen = -1;
    if (fall === 'regel-negativ') z[0].regelRabattRappen = -1;
    if (fall === 'regel-bruch') z[0].regelRabattRappen = 0.5;
    if (fall === 'manuell-bruch') z[0].manuellerRabattRappen = 0.5;
    if (fall === 'brutto') z[0].bruttoRappen = 2501;
    if (fall === 'offen') z[2].bruttoRappen = 4800;
    if (fall === 'summe') z[0].manuellerRabattRappen = 1000;
    if (fall === 'null') z[0] = null;
    if (fall === 'zu-hoch') z[0].manuellerRabattRappen = 2501;
    if (fall === 'gesamt-negativ') b.rabattTotal = -1;
    if (fall === 'gesamt-unendlich') b.rabattTotal = Infinity;
    m.findOne.mockResolvedValue(b);
    expect((await festlegen()).status).toBe(409);
    expect(m.updateOne).not.toHaveBeenCalled();
  });
  it('erlaubt Preisfestlegung nach Teilstorno einer ursprünglich offenen Position', async () => {
    const b: any = rabattBestellung();
    b.positionen[2].storniertMenge = 1;
    b.rabattUrsprungsbasis = b.positionsRabatte.map((z: any, i: number) => ({ ...z, ursprungsMenge: i === 2 ? 2 : 1 }));
    m.findOne.mockResolvedValue(b);
    expect((await festlegen()).status).toBe(200);
  });
  it('verweigert Preisfestlegung nach Teilstorno ohne konsistente Ursprungsmenge', async () => {
    const b: any = rabattBestellung();
    b.positionen[2].storniertMenge = 1;
    b.rabattUrsprungsbasis = b.positionsRabatte.map((z: any) => ({ ...z, ursprungsMenge: 1 }));
    m.findOne.mockResolvedValue(b);
    expect((await festlegen()).status).toBe(409);
    expect(m.updateOne).not.toHaveBeenCalled();
  });
});


describe('Issue #159 – zusätzliche Preisfestlegungsgrenzen', () => {
  it.each([{ einzelpreis: -1 }, { einzelpreis: 1.001 }, { einzelpreis: '48' }, { einzelpreis: Number.MAX_SAFE_INTEGER },
    { zahlung: { betrag: Number.MAX_SAFE_INTEGER, zahlungsart: 'bar' } }, { zahlung: { betrag: 0.000000001, zahlungsart: 'bar' } },
    { positionsIndex: 1.5 }, { positionsIndex: -1 }, { verkaufId: 'x' },
    { zahlung: null }, { zahlung: [] }, { zahlung: { betrag: 0, zahlungsart: 'bar' } },
    { zahlung: { betrag: 1, zahlungsart: 'karte' } }])('verweigert ungültige Eingabe %j', async change => {
    expect((await POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48, ...change }) as never)).status).toBe(400);
    expect(m.updateOne).not.toHaveBeenCalled();
  });
  it.each([
    { status: 'storniert' }, { positionen: [] }, { zahlungen: {} },
    { zahlungen: [null] }, { zahlungen: [{ betrag: 0, zahlungsart: 'bar' }] },
    { zahlungen: [{ betrag: 1, zahlungsart: 'karte' }] }
  ])('verweigert inkonsistente Bestellung %j', async change => {
    m.findOne.mockResolvedValue({ ...bestellung(), ...change });
    const res = await POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48 }) as never);
    expect(res.status).toBe('positionen' in change ? 404 : 409);
    expect(m.updateOne).not.toHaveBeenCalled();
  });
  it('verweigert einen Positionsbetrag ausserhalb des sicheren Rappenbereichs', async () => {
    const b = bestellung();
    b.positionen[2].menge = Number.MAX_SAFE_INTEGER;
    m.findOne.mockResolvedValue(b);
    const res = await POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48 }) as never);
    expect(res.status).toBe(409);
    expect(m.updateOne).not.toHaveBeenCalled();
  });
  it('verweigert ein zu grosses Bruttototal auch bei sicherem rabattiertem Endbetrag', async () => {
    const b = bestellung();
    const brutto = 40_000_000_000_000;
    b.positionen[0].einzelpreis = brutto;
    b.positionen[0].positionsbetrag = brutto;
    b.rabattTotal = brutto;
    m.findOne.mockResolvedValue({ ...b, zahlungen: [], positionsRabatte: [
      { bruttoRappen: brutto * 100, regelRabattRappen: 0, manuellerRabattRappen: brutto * 100 },
      { bruttoRappen: 3000, regelRabattRappen: 0, manuellerRabattRappen: 0 },
      { bruttoRappen: null, regelRabattRappen: 0, manuellerRabattRappen: 0 }
    ] });
    const res = await POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 60_000_000_000_000 }) as never);
    expect(res.status).toBe(409);
    expect(m.updateOne).not.toHaveBeenCalled();
  });
  it('erkennt konkurrierende Preisfestlegung', async () => {
    m.updateOne.mockResolvedValue({ modifiedCount: 0 });
    expect((await POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48 }) as never)).status).toBe(409);
    expect(m.endSession).toHaveBeenCalled();
  });
});


describe('Issue #159 – vollständig stornierte Positionen bei Preisfestlegung', () => {
  const fall = () => {
    const b = bestellung();
    b.positionen.push({ ...b.positionen[2], menge: 0 });
    return { ...b, rabattUrsprungsbasis: [], positionen: b.positionen.map((p, i) =>
      i === 3 ? { ...p, storniertMenge: 1 } : p) };
  };
  const festlegen = () => POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48 }) as never);
  it('ignoriert vollständig stornierte offene Positionen im Zahlungsstand', async () => {
    m.findOne.mockResolvedValue(fall());
    const res = await festlegen();
    expect(res.status).toBe(200);
    expect((await res.json()).ergebnis).toMatchObject({ faellig: 103, bezahlt: 55, restbetrag: 48, offenePreispositionen: 0 });
  });
  it.each([{ storniertMenge: undefined }, { storniertMenge: 0 }, { positionsbetrag: 1 }])(
    'verweigert ungültige vollständig stornierte Position %j', async change => {
      const b = fall();
      Object.assign(b.positionen[3], change);
      m.findOne.mockResolvedValue(b);
      expect((await festlegen()).status).toBe(409);
      expect(m.updateOne).not.toHaveBeenCalled();
    });
  it('verweigert bereits übergebene offene Position', async () => {
    const b = bestellung();
    Object.assign(b.positionen[2], { uebergebenMenge: 1 });
    m.findOne.mockResolvedValue(b);
    expect((await festlegen()).status).toBe(409);
    expect(m.updateOne).not.toHaveBeenCalled();
  });
});


describe('Issue #159 – weitere Preisfestlegungs- und Zugriffsgrenzen', () => {
  const festlegen = () => POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48 }) as never);
  it.each([{ verkaufsart: 'direkt' }, { menge: 0 }, { menge: 1.5 }, { einzelpreis: 1 }])(
    'verweigert unzulässige Zielposition %j', async change => {
      const b = bestellung();
      Object.assign(b.positionen[2], change);
      m.findOne.mockResolvedValue(b);
      expect((await festlegen()).status).toBe(409);
      expect(m.updateOne).not.toHaveBeenCalled();
    });
  it('findet keine Bestellung ausserhalb des eigenen Vereins', async () => {
    m.findOne.mockResolvedValue(null);
    expect((await festlegen()).status).toBe(404);
    expect(m.findOne).toHaveBeenCalledWith({ _id: new ObjectId(id), vereinId }, expect.anything());
    expect(m.updateOne).not.toHaveBeenCalled();
  });
  it.each([0, 55])('behält weitere offene Preise bei Zahlung CHF %s bei', async bezahlt => {
    const b = bestellung();
    b.positionen.push({ ...b.positionen[2] });
    if (!bezahlt) b.zahlungen = [];
    m.findOne.mockResolvedValue(b);
    const res = await festlegen();
    expect(res.status).toBe(200);
    expect((await res.json()).ergebnis).toMatchObject({
      faellig: 103, bezahlt, restbetrag: 103 - bezahlt, offenePreispositionen: 1,
      zahlungsstatus: bezahlt ? 'teilweise_bezahlt' : 'preis_offen'
    });
  });
  it.each([null, [], {}])('verweigert ungültigen Request %j', async body => {
    expect((await POST(event(body) as never)).status).toBe(400);
    expect(m.startSession).not.toHaveBeenCalled();
  });
  it('verweigert syntaktisch ungültiges JSON', async () => {
    const e = event({});
    e.request = new Request('http://localhost/api/vereinskleider/preisfestlegung', { method: 'POST', body: '{' });
    expect((await POST(e as never)).status).toBe(400);
    expect(m.startSession).not.toHaveBeenCalled();
  });
  it('beendet die Session auch bei unerwartetem Datenbankfehler', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      m.findOne.mockRejectedValueOnce(new Error('Preis: interne DB-Information'));
      const res = await festlegen();
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ fehler: 'Preisfestlegung konnte nicht gespeichert werden.' });
      expect(log).toHaveBeenCalledWith('Preisfestlegung fehlgeschlagen.');
      expect(m.endSession).toHaveBeenCalledTimes(1);
      expect(m.updateOne).not.toHaveBeenCalled();
    } finally { log.mockRestore(); }
  });
});


describe('Issue #159 – Schutz der ursprünglichen Rabattbasis', () => {
  it.each(['brutto','zuordnung','manuell','regel','aktuell-manuell','aktuell-regel','bruch','negativ'])(
    'verweigert Teilstorno mit ungültiger Ursprungsbasis: %s', async fall => {
      const b: any = bestellung();
      b.positionen[2].storniertMenge = 1;
      b.positionsRabatte = [
        { bruttoRappen: 2500, regelRabattRappen: 0, manuellerRabattRappen: 0 },
        { bruttoRappen: 3000, regelRabattRappen: 0, manuellerRabattRappen: 0 },
        { bruttoRappen: null, regelRabattRappen: 0, manuellerRabattRappen: 0 }
      ];
      b.rabattUrsprungsbasis = b.positionsRabatte.map((z: any) => ({ ...z, ursprungsMenge: 2 }));
      const u = b.rabattUrsprungsbasis[2], z = b.positionsRabatte[2];
      if (fall === 'brutto') u.bruttoRappen = 1;
      if (fall === 'zuordnung') z.bruttoRappen = 1;
      if (fall === 'manuell') u.manuellerRabattRappen = 1;
      if (fall === 'regel') u.regelRabattRappen = 1;
      if (fall === 'aktuell-manuell') z.manuellerRabattRappen = 1;
      if (fall === 'aktuell-regel') z.regelRabattRappen = 1;
      if (fall === 'bruch') b.positionen[2].storniertMenge = 0.5;
      if (fall === 'negativ') b.positionen[2].storniertMenge = -1;
      m.findOne.mockResolvedValue(b);
      expect((await POST(event({ verkaufId: id, positionsIndex: 2, einzelpreis: 48 }) as never)).status).toBe(409);
      expect(m.updateOne).not.toHaveBeenCalled();
    });
});
