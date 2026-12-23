import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';

const m = vi.hoisted(() => ({
  findOne: vi.fn(), find: vi.fn(), updateOne: vi.fn(), insertOne: vi.fn(),
  zaehler: vi.fn(), startSession: vi.fn(), endSession: vi.fn(), pruefeBerechtigung: vi.fn()
}));
vi.mock('../../../../src/lib/server/mongodb', () => ({
  db: { collection: (name: string) => ({
    findOne: (...args: unknown[]) => m.findOne(name, ...args),
    find: (...args: unknown[]) => m.find(name, ...args),
    updateOne: (...args: unknown[]) => m.updateOne(name, ...args),
    insertOne: (...args: unknown[]) => m.insertOne(name, ...args),
    findOneAndUpdate: (...args: unknown[]) => m.zaehler(name, ...args)
  }) },
  client: { startSession: m.startSession }
}));
vi.mock('../../../../src/lib/server/berechtigungen', () => ({
  pruefeBerechtigung: m.pruefeBerechtigung
}));
import { POST } from '../../../../src/routes/api/vereinskleider/verrechnung/tranche/+server';

const id = '507f1f77bcf86cd799439011';
const vereinId = '507f191e810c19729de860ea';
const verkauf = () => ({
  _id: new ObjectId(id), vereinId, kaeufer: 'Jen', riegen: ['Aktive'],
  aktualisiertAm: new Date('2026-11-21T08:00:00Z'), rabattTotal: 0,
  rabatte: [], zusaetzlicherRabatt: 0, endbetrag: 55,
  bezahltBetrag: 55, zahlungen: [{ betrag: 55, zahlungsart: 'twint', datum: new Date() }],
  positionen: [
    { artikelId: id, groesseId: null, artikelname: 'Shirt', menge: 1, einzelpreis: 25, preisOffen: false },
    { artikelId: id, groesseId: null, artikelname: 'Shorts', menge: 1, einzelpreis: 30, preisOffen: false },
    { artikelId: id, groesseId: null, artikelname: 'Jacke', menge: 1, einzelpreis: null, preisOffen: true }
  ]
});
const event = () => ({
  locals: { benutzer: { id, vereinId, rolle: 'admin' } },
  request: new Request('http://localhost/api/vereinskleider/verrechnung/tranche', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ verkaufId: id })
  })
});
let bestellung: ReturnType<typeof verkauf>;
let rechnungen: Record<string, any>[];
beforeEach(() => {
  vi.clearAllMocks();
  bestellung = verkauf();
  rechnungen = [];
  m.pruefeBerechtigung.mockReturnValue(null);
  m.startSession.mockReturnValue({ withTransaction: async (fn: () => Promise<unknown>) => fn(), endSession: m.endSession });
  m.findOne.mockImplementation(async (name: string) => name === 'vereinskleider_verkaeufe' ? bestellung : null);
  m.find.mockImplementation(() => ({ toArray: async () => rechnungen }));
  m.zaehler.mockResolvedValue({ nummer: rechnungen.length + 1 });
  m.updateOne.mockImplementation(async (_name: string, _filter: unknown, update: any) => {
    bestellung = { ...bestellung, aktualisiertAm: update.$set.aktualisiertAm };
    return { modifiedCount: 1 };
  });
  m.insertOne.mockImplementation(async (_name: string, doc: any) => {
    rechnungen.push(doc);
    return { acknowledged: true };
  });
});
describe('Issue #68 – mehrere Teilrechnungen zur selben Bestellung', () => {
  it('stellt zuerst nur CHF 55 aus und übernimmt keine offenen Preispositionen', async () => {
    const res = await POST(event() as never);
    expect(res.status).toBe(201);
    expect((await res.json()).rechnung).toMatchObject({ gesamtbetrag: 55, offenePreispositionen: 1 });
    expect(rechnungen).toHaveLength(1);
    expect(rechnungen[0].positionen.map((p: any) => p.positionsIndex)).toEqual([0, 1]);
    expect(rechnungen[0].bezahltBetrag).toBe(55);
    expect(rechnungen[0].zahlungen).toMatchObject([{ betrag: 55, zahlungsart: 'twint', quelle: 'verkauf' }]);
    expect(rechnungen[0].verkaufId).toBe(id);
  });
  it('stellt nach Preisfestlegung nur CHF 48 aus – ohne die ersten CHF 55 nochmals zu berechnen', async () => {
    expect((await POST(event() as never)).status).toBe(201);
    bestellung.positionen[2].einzelpreis = 48;
    bestellung.positionen[2].preisOffen = false;
    bestellung.endbetrag = 103;
    const res = await POST(event() as never);
    expect(res.status).toBe(201);
    expect((await res.json()).rechnung.gesamtbetrag).toBe(48);
    expect(rechnungen).toHaveLength(2);
    expect(rechnungen[1].positionen.map((p: any) => p.positionsIndex)).toEqual([2]);
    expect(rechnungen[1].bezahltBetrag).toBe(0);
    expect(rechnungen[1].zahlungen).toEqual([]);
    expect(rechnungen[0].verkaufId).toBe(rechnungen[1].verkaufId);
  });
  it('zieht spätere Rechnungseingänge nicht erneut vom Verkaufsguthaben ab', async () => {
    bestellung.bezahltBetrag = 50;
    bestellung.zahlungen[0].betrag = 50;
    expect((await POST(event() as never)).status).toBe(201);
    rechnungen[0].zahlungen.push({ betrag: 5, zahlungsart: 'bank', datum: new Date(), zahlungId: '12345678-1234-1234-1234-123456789012' });
    rechnungen[0].bezahltBetrag = 55;
    bestellung.positionen[2].einzelpreis = 48;
    bestellung.positionen[2].preisOffen = false;
    bestellung.endbetrag = 103;
    const res = await POST(event() as never);
    expect(res.status).toBe(201);
    expect(rechnungen[1].bezahltBetrag).toBe(0);
  });
  it('verhindert eine dritte Rechnung mit denselben Positionen', async () => {
    expect((await POST(event() as never)).status).toBe(201);
    bestellung.positionen[2].einzelpreis = 48;
    bestellung.positionen[2].preisOffen = false;
    bestellung.endbetrag = 103;
    expect((await POST(event() as never)).status).toBe(201);
    const res = await POST(event() as never);
    expect(res.status).toBe(409);
    expect(rechnungen).toHaveLength(2);
  });
  it('verweigert Teilrechnungen für vollständig stornierte Verkäufe', async () => {
    Object.assign(bestellung, { status: 'storniert' });
    const res = await POST(event() as never);
    expect(res.status).toBe(409);
    expect(m.zaehler).not.toHaveBeenCalled();
    expect(m.updateOne).not.toHaveBeenCalled();
    expect(m.insertOne).not.toHaveBeenCalled();
  });
  it('verweigert einen Rabatt ausserhalb des sicheren Rappenbereichs', async () => {
    bestellung.rabattTotal = Number.MAX_SAFE_INTEGER;
    const res = await POST(event() as never);
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ fehler: 'Ungültiger Betrag.' });
    expect(m.zaehler).not.toHaveBeenCalled();
    expect(m.updateOne).not.toHaveBeenCalled();
    expect(m.insertOne).not.toHaveBeenCalled();
  });
  it('schliesst vollständig stornierte Verkäufe auch beim atomaren Update aus', async () => {
    expect((await POST(event() as never)).status).toBe(201);
    expect(m.updateOne).toHaveBeenCalledWith('vereinskleider_verkaeufe',
      expect.objectContaining({ vereinId, status: { $ne: 'storniert' } }),
      expect.any(Object), expect.any(Object));
  });
  it('verhindert Rechnungen, wenn der Verkauf zwischenzeitlich geändert wurde', async () => {
    m.updateOne.mockResolvedValue({ modifiedCount: 0 });
    const res = await POST(event() as never);
    expect(res.status).toBe(409);
    expect(m.insertOne).not.toHaveBeenCalled();
  });
  it('verhindert eine weitere Rechnung bei widersprüchlichen Zahlungen', async () => {
    bestellung.bezahltBetrag = 56;
    const res = await POST(event() as never);
    expect(res.status).toBe(409);
    expect(m.insertOne).not.toHaveBeenCalled();
  });
  it('prüft die Berechtigung', async () => {
    m.pruefeBerechtigung.mockReturnValue(new Response('Verboten', { status: 403 }));
    expect((await POST(event() as never)).status).toBe(403);
    expect(m.findOne).not.toHaveBeenCalled();
  });
});


describe('Issue #159 – rabattierte Rechnungstranchen', () => {
  const regelId = 'aaaaaaaaaaaaaaaaaaaaaaaa';
  const rabattieren = (manuell = 10, regel = 5) => {
    Object.assign(bestellung, {
      rabattTotal: manuell + regel, zusaetzlicherRabatt: manuell,
      rabatte: regel ? [{ rabattId: regelId, name: 'Testregel', betrag: regel }] : [],
      endbetrag: 55 - manuell - regel, bezahltBetrag: 55 - manuell - regel,
      zahlungen: 55 - manuell - regel > 0 ? [{ betrag: 55 - manuell - regel, zahlungsart: 'twint', datum: new Date() }] : [],
      positionsRabatte: [
        { bruttoRappen: 2500, manuellerRabattRappen: Math.min(manuell, 25 - regel) * 100, regelRabattRappen: regel * 100,
          regelDetails: regel ? [{ rabattId: regelId, rabattRappen: regel * 100 }] : [] },
        { bruttoRappen: 3000, manuellerRabattRappen: Math.max(0, manuell - (25 - regel)) * 100, regelRabattRappen: 0 },
        { bruttoRappen: null, manuellerRabattRappen: 0, regelRabattRappen: 0 }
      ]
    });
  };
  it('übernimmt Regelrabatt und manuellen Rabatt genau einmal', async () => {
    rabattieren();
    expect((await POST(event() as never)).status).toBe(201);
    expect(rechnungen[0]).toMatchObject({ zwischentotal: 55, rabattTotal: 15, zusaetzlicherRabatt: 10, gesamtbetrag: 40, bezahltBetrag: 40,
      rabatte: [{ rabattId: regelId, betrag: 5 }] });
    bestellung.positionen[2].einzelpreis = 48;
    bestellung.positionen[2].preisOffen = false;
    bestellung.endbetrag = 88;
    expect((await POST(event() as never)).status).toBe(201);
    expect(rechnungen[1]).toMatchObject({ zwischentotal: 48, rabattTotal: 0, gesamtbetrag: 48, bezahltBetrag: 0, rabatte: [] });
  });
  it('erstellt einen vollständig rabattierten Beleg mit CHF 0', async () => {
    rabattieren(55, 0);
    expect((await POST(event() as never)).status).toBe(201);
    expect(rechnungen[0]).toMatchObject({ zwischentotal: 55, rabattTotal: 55, gesamtbetrag: 0, status: 'bezahlt' });
  });
  it.each(['fehlend','laenge','regeln-format','null','regel-bruch','regel-negativ','manuell-bruch','manuell-negativ','zu-hoch','brutto','offen','summe','manuell-summe','regel-summe','details-fehlend','detail-id','detail-fremd','detail-negativ','detail-bruch','detail-doppelt','detail-summe'])('verweigert ungültige Rabattdaten: %s', async fall => {
    rabattieren();
    const b = bestellung as any;
    const z = b.positionsRabatte;
    if (fall === 'fehlend') delete b.positionsRabatte;
    if (fall === 'laenge') z.pop();
    if (fall === 'regeln-format') b.rabatte = {};
    if (fall === 'null') z[0] = null;
    if (fall === 'regel-bruch') z[0].regelRabattRappen = 0.5;
    if (fall === 'regel-negativ') z[0].regelRabattRappen = -1;
    if (fall === 'manuell-bruch') z[0].manuellerRabattRappen = 0.5;
    if (fall === 'manuell-negativ') z[0].manuellerRabattRappen = -1;
    if (fall === 'zu-hoch') z[0].manuellerRabattRappen = 2501;
    if (fall === 'brutto') z[0].bruttoRappen = 2501;
    if (fall === 'offen') z[2].bruttoRappen = 0;
    if (fall === 'summe') b.rabattTotal = 16;
    if (fall === 'manuell-summe') b.zusaetzlicherRabatt = 11;
    if (fall === 'regel-summe') b.rabatte[0].betrag = 6;
    if (fall === 'details-fehlend') delete z[0].regelDetails;
    if (fall === 'detail-id') z[0].regelDetails[0].rabattId = 123;
    if (fall === 'detail-fremd') z[0].regelDetails[0].rabattId = id;
    if (fall === 'detail-negativ') z[0].regelDetails[0].rabattRappen = -1;
    if (fall === 'detail-bruch') z[0].regelDetails[0].rabattRappen = 0.5;
    if (fall === 'detail-doppelt') z[0].regelDetails.push({ ...z[0].regelDetails[0] });
    if (fall === 'detail-summe') z[0].regelDetails[0].rabattRappen = 499;
    expect((await POST(event() as never)).status).toBe(409);
    expect(m.insertOne).not.toHaveBeenCalled();
    expect(m.updateOne).not.toHaveBeenCalled();
  });
});

describe('Issue #159 – Teilrechnung nach unverrechnetem Teilstorno', () => {
  it('verrechnet verbleibende Mengen und Rabatte ohne zweiten Mengenabzug', async () => {
    Object.assign(bestellung, {
      rabattTotal: 10, zusaetzlicherRabatt: 10, endbetrag: 40,
      bezahltBetrag: 0, zahlungen: [],
      positionen: [
        { ...bestellung.positionen[0], menge: 2, storniertMenge: 1, positionsbetrag: 50 },
        { ...bestellung.positionen[1], menge: 0, storniertMenge: 1, positionsbetrag: 0 },
        bestellung.positionen[2]
      ],
      rabattUrsprungsbasis: [
        { ursprungsMenge: 3, bruttoRappen: 7500, manuellerRabattRappen: 1500, regelRabattRappen: 0 },
        { ursprungsMenge: 1, bruttoRappen: 3000, manuellerRabattRappen: 0, regelRabattRappen: 0 },
        { ursprungsMenge: 1, bruttoRappen: null, manuellerRabattRappen: 0, regelRabattRappen: 0 }
      ],
      positionsRabatte: [
        { bruttoRappen: 5000, manuellerRabattRappen: 1000, regelRabattRappen: 0 },
        { bruttoRappen: 0, manuellerRabattRappen: 0, regelRabattRappen: 0 },
        { bruttoRappen: null, manuellerRabattRappen: 0, regelRabattRappen: 0 }
      ]
    });
    expect((await POST(event() as never)).status).toBe(201);
    expect(rechnungen[0]).toMatchObject({ zwischentotal: 50, rabattTotal: 10, gesamtbetrag: 40 });
    expect(rechnungen[0].positionen).toHaveLength(1);
    expect(rechnungen[0].positionen[0]).toMatchObject({ positionsIndex: 0, menge: 2, positionsbetrag: 50 });
    bestellung.positionen[2].einzelpreis = 48;
    bestellung.positionen[2].preisOffen = false;
    bestellung.endbetrag = 88;
    expect((await POST(event() as never)).status).toBe(201);
    expect(rechnungen[1]).toMatchObject({ zwischentotal: 48, rabattTotal: 0, gesamtbetrag: 48 });
    expect(rechnungen[1].positionen.map((p: any) => p.positionsIndex)).toEqual([2]);
    expect((await POST(event() as never)).status).toBe(409);
    expect(rechnungen).toHaveLength(2);
  });
});

describe('Issue #159 – Transaktionsgrenzen bei Teilrechnungen', () => {
  it('meldet einen Schreibfehler bei der Rechnung und beendet die Session', async () => {
    m.insertOne.mockRejectedValueOnce(new Error('Simulierter Schreibfehler'));
    const res = await POST(event() as never);
    expect(res.status).toBe(500);
    expect(rechnungen).toHaveLength(0);
    expect(m.endSession).toHaveBeenCalledTimes(1);
  });
  it('verhindert die Rechnungserstellung bei einem konkurrierenden rabattierten Verkauf', async () => {
    Object.assign(bestellung, {
      rabattTotal: 10, zusaetzlicherRabatt: 10, endbetrag: 45, bezahltBetrag: 45,
      zahlungen: [{ betrag: 45, zahlungsart: 'twint', datum: new Date() }],
      positionsRabatte: [
        { bruttoRappen: 2500, manuellerRabattRappen: 1000, regelRabattRappen: 0 },
        { bruttoRappen: 3000, manuellerRabattRappen: 0, regelRabattRappen: 0 },
        { bruttoRappen: null, manuellerRabattRappen: 0, regelRabattRappen: 0 }
      ]
    });
    m.updateOne.mockResolvedValueOnce({ modifiedCount: 0 });
    expect((await POST(event() as never)).status).toBe(409);
    expect(m.insertOne).not.toHaveBeenCalled();
    expect(m.endSession).toHaveBeenCalledTimes(1);
  });
});
