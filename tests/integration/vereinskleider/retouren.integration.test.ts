import { beforeEach, describe, expect, it, vi } from 'vitest';
const mock = vi.hoisted(() => ({
  findOne: vi.fn(), find: vi.fn(), updateOne: vi.fn(), insertOne: vi.fn(),
  movement: vi.fn(), permission: vi.fn(() => null), endSession: vi.fn()
}));
vi.mock('../../../src/lib/server/mongodb', () => ({
  db: { collection: () => ({
    findOne: mock.findOne, find: mock.find, updateOne: mock.updateOne,
    insertOne: mock.insertOne
  }) },
  client: { startSession: () => ({
    withTransaction: async (cb: () => Promise<unknown>) => cb(),
    endSession: mock.endSession
  }) }
}));
vi.mock('../../../src/lib/server/berechtigungen', () => ({
  pruefeBerechtigung: mock.permission
}));
vi.mock('../../../src/lib/server/lagerbewegungen', () => ({
  protokolliereLagerbewegung: mock.movement
}));
import { GET, POST } from '../../../src/routes/api/vereinskleider/retouren/+server';
import { GET as GETHistorie } from '../../../src/routes/api/vereinskleider/retouren/historie/+server';
const id = '507f1f77bcf86cd799439011';
const request = (body: Record<string, unknown>) => ({
  locals: { benutzer: { vereinId: 'verein-1', id: 'user-1' } },
  request: new Request('http://localhost/api/vereinskleider/retouren', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ verkaufId: id, positionsIndex: 0, menge: 1,
      grund: 'falsche_groesse', wiederverkaufbar: true,
      bemerkung: '', datum: '2026-11-21', ...body })
  })
}) as never;
beforeEach(() => {
  vi.resetAllMocks();
  mock.permission.mockReturnValue(null);
});
describe('Issue #69 – Retouren API', () => {
  it('verweigert ungültige Mengen und Daten vor Datenbankzugriff', async () => {
    for (const body of [
      { menge: 0 }, { menge: 1.5 }, { grund: 'unbekannt' },
      { grund: ['falsche_groesse'] }, { grund: { toString: 'defekt' } },
      { datum: '2026-02-30' }, { wiederverkaufbar: 'ja' },
      { positionsIndex: -1 }
    ]) {
      const response = await POST(request(body));
      expect(response.status).toBe(400);
    }
    expect(mock.findOne).not.toHaveBeenCalled();
  });
  it.each(['10001', '9007199254740991'])('verweigert übergrosse Historienseite %s', async seite => {
    const response = await GETHistorie({
      locals: { benutzer: { vereinId: 'verein-1' } },
      url: new URL('http://localhost/api/vereinskleider/retouren/historie?seite=' + seite)
    } as never);
    expect(response.status).toBe(400);
  });
  it('verweigert fehlende Verkäufe mandantengetrennt', async () => {
    mock.findOne.mockResolvedValue(null);
    const response = await POST(request({}));
    expect(response.status).toBe(404);
    expect(mock.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ vereinId: 'verein-1' }), expect.any(Object)
    );
  });
  it('verweigert nicht nachweisbare Übergaben', async () => {
    mock.findOne.mockResolvedValue({
      positionen: [{ artikelId: id, groesseId: null, menge: 1, einzelpreis: 28 }],
      uebergaben: []
    });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
  });
  it('verweigert mehrdeutige Rechnungszuordnung ohne Lagerbewegung', async () => {
    mock.findOne.mockResolvedValue({
      positionen: [{ artikelId: id, groesseId: null, menge: 1, einzelpreis: 28, uebergebenMenge: 1 }],
      uebergaben: [{ positionsIndex: 0, menge: 1 }], retouren: []
    });
    mock.find.mockReturnValue({ toArray: async () => [] });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.movement).not.toHaveBeenCalled();
  });
  it('prüft Berechtigungen vor Datenbankzugriff', async () => {
    mock.permission.mockReturnValue(new Response('Forbidden', { status: 403 }) as never);
    expect((await POST(request({}))).status).toBe(403);
    expect(mock.findOne).not.toHaveBeenCalled();
  });
  const vorbereiten = () => {
    mock.findOne.mockResolvedValue({
      _id: id, vereinId: 'verein-1',
      positionen: [{ artikelId: id, groesseId: null, menge: 2,
        einzelpreis: 28, verkaufsart: 'direkt' }],
      retouren: [], rabattTotal: 0, rabatte: []
    });
    mock.find.mockImplementation((filter: { rechnungId?: string }) => ({ toArray: async () => filter.rechnungId ? [] : [{
      _id: id, vereinId: 'verein-1', rechnungsnummer: '2026-001',
      positionen: [{ positionsIndex: 0, artikelId: id, groesseId: null,
        menge: 2, einzelpreis: 28 }],
      gesamtbetrag: 56, bezahltBetrag: 56, gutgeschriebenBetrag: 0,
      rueckerstattungOffen: 0
    }] }));
    mock.updateOne.mockResolvedValue({ modifiedCount: 1 });
    mock.insertOne.mockResolvedValue({ insertedId: id });
    mock.movement.mockResolvedValue(undefined);
  };
  it.each(['rabatt','manuell','regel','offener-preis'])('verhindert derzeit nicht eindeutig berechenbare Retoure: %s', async fall => {
    vorbereiten();
    const v: any = { positionen: [{ artikelId: id, groesseId: null, menge: 2, einzelpreis: 28, verkaufsart: 'direkt' }], retouren: [], rabattTotal: 0, rabatte: [] };
    if (fall === 'rabatt') v.rabattTotal = 10;
    if (fall === 'manuell') v.zusaetzlicherRabatt = 10;
    if (fall === 'regel') v.rabatte = [{ betrag: 10 }];
    if (fall === 'offener-preis') { v.positionen[0].einzelpreis = null; v.positionen[0].preisOffen = true; }
    mock.findOne.mockResolvedValue(v);
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
    expect(mock.insertOne).not.toHaveBeenCalled();
    expect(mock.movement).not.toHaveBeenCalled();
  });
  it.each(['rechnung','artikel','variante','verkauf'])('meldet konkurrierende Änderung bei %s', async fall => {
    vorbereiten();
    if (fall === 'variante' || fall === 'verkauf') {
      mock.findOne.mockResolvedValue({ positionen: [{ artikelId: id, groesseId: id, menge: 2, einzelpreis: 28, verkaufsart: 'direkt' }], retouren: [], rabattTotal: 0 });
      mock.find.mockImplementation((filter: { rechnungId?: string }) => ({ toArray: async () => filter.rechnungId ? [] : [{
        _id: id, vereinId: 'verein-1', rechnungsnummer: '2026-001',
        positionen: [{ positionsIndex: 0, artikelId: id, groesseId: id, menge: 2, einzelpreis: 28 }],
        gesamtbetrag: 56, bezahltBetrag: 56, gutgeschriebenBetrag: 0, rueckerstattungOffen: 0
      }] }));
    }
    const vorher = fall === 'rechnung' ? 0 : fall === 'artikel' ? 1 : fall === 'variante' ? 2 : 3;
    for (let i = 0; i < vorher; i++) mock.updateOne.mockResolvedValueOnce({ modifiedCount: 1 });
    mock.updateOne.mockResolvedValueOnce({ modifiedCount: 0 });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).toHaveBeenCalledTimes(vorher + 1);
    expect(mock.insertOne).not.toHaveBeenCalled();
  });
  it('verbucht eine wiederverkaufbare Direktverkaufsretoure mit Gutschrift und Lagerzugang', async () => {
    vorbereiten();
    const response = await POST(request({}));
    expect(response.status).toBe(201);
    expect(mock.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({ vereinId: 'verein-1' }),
      expect.objectContaining({ $inc: { menge: 1 } }),
      expect.any(Object)
    );
    expect(mock.insertOne).toHaveBeenCalledTimes(1);
    expect(mock.movement).toHaveBeenCalledTimes(1);
  });
  it('erstellt bei nicht wiederverkaufbarer Ware eine Gutschrift ohne Lagerzugang', async () => {
    vorbereiten();
    const response = await POST(request({ wiederverkaufbar: false, grund: 'defekt' }));
    expect(response.status).toBe(201);
    expect(mock.movement).not.toHaveBeenCalled();
    expect(mock.updateOne).not.toHaveBeenCalledWith(
      expect.anything(), expect.objectContaining({ $inc: { menge: 1 } }), expect.anything()
    );
    expect(mock.insertOne).toHaveBeenCalledTimes(1);
  });
  it('blockiert bereits vollständig retournierte Positionen ohne zweite Gutschrift', async () => {
    vorbereiten();
    mock.findOne.mockResolvedValue({
      positionen: [{ artikelId: id, groesseId: null, menge: 1,
        einzelpreis: 28, verkaufsart: 'direkt' }],
      retouren: [{ positionsIndex: 0, menge: 1 }]
    });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.insertOne).not.toHaveBeenCalled();
  });
  it('berücksichtigt eine bereits dokumentierte Rückerstattung bei der nächsten Gutschrift', async () => {
    vorbereiten();
    mock.find.mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [{
        betrag: 28, rueckerstattetBetrag: 28
      }] : [{
        _id: id, vereinId: 'verein-1', rechnungsnummer: '2026-001',
        positionen: [{ positionsIndex: 0, artikelId: id, groesseId: null,
          menge: 2, einzelpreis: 28 }],
        gesamtbetrag: 56, bezahltBetrag: 56, gutgeschriebenBetrag: 28,
        rueckerstattungOffen: 0
      }]
    }));
    const antwort = await POST(request({}));
    expect(antwort.status).toBe(201);
    expect(mock.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({ vereinId: 'verein-1' }),
      expect.objectContaining({ $set: expect.objectContaining({
        rueckerstattungOffen: 28
      }) }), expect.any(Object)
    );
  });
  it('sperrt inkonsistente Gutschriften ohne Bestandsänderung', async () => {
    vorbereiten();
    mock.find.mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [] : [{
        _id: id, vereinId: 'verein-1', rechnungsnummer: '2026-001',
        positionen: [{ positionsIndex: 0, artikelId: id, groesseId: null,
          menge: 2, einzelpreis: 28 }],
        gesamtbetrag: 56, bezahltBetrag: 56, gutgeschriebenBetrag: 28,
        rueckerstattungOffen: 0
      }]
    }));
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
  });
  it('verhindert eine Gutschrift, wenn der Retourenstand parallel geändert wurde', async () => {
    vorbereiten();
    mock.updateOne.mockImplementation(async (filter: Record<string, unknown>) => {
      if ('retouren' in filter) return { modifiedCount: 0 };
      return { modifiedCount: 1 };
    });
    const antwort = await POST(request({}));
    expect(antwort.status).toBe(409);
    expect(mock.insertOne).not.toHaveBeenCalled();
    expect(mock.movement).not.toHaveBeenCalled();
    expect(mock.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({
        vereinId: 'verein-1',
        retouren: []
      }),
      expect.any(Object), expect.any(Object)
    );
  });
  it('verknüpft Retourengutschrift mit Rechnung und markiert ClubDesk-Export als ausstehend', async () => {
    vorbereiten();
    const antwort = await POST(request({}));
    expect(antwort.status).toBe(201);
    expect(mock.insertOne).toHaveBeenCalledWith(
      expect.objectContaining({
        vereinId: 'verein-1',
        verkaufId: id,
        rechnungId: id,
        rechnungsnummer: '2026-001',
        retourId: expect.any(String),
        gutschriftnummer: expect.stringMatching(/^GS-/),
        clubdeskExportStatus: 'nicht_exportiert',
        pdfStatus: 'ausstehend'
      }),
      expect.any(Object)
    );
  });
  it('GET validiert Verkaufs-ID', async () => {
    const response = await GET({
      locals: { benutzer: { vereinId: 'verein-1' } },
      url: new URL('http://localhost/api/vereinskleider/retouren?verkaufId=invalid')
    } as never);
    expect(response.status).toBe(400);
  });
});


describe('Issue #159 – Retouren: Belegkonsistenz und Übersicht', () => {
  const position = { artikelId: id, groesseId: null, menge: 2, einzelpreis: 28, verkaufsart: 'direkt' };
  const sale = { positionen: [position], retouren: [], rabattTotal: 0 };
  const invoice = { _id: id, positionen: [{ ...position, positionsIndex: 0 }],
    gesamtbetrag: 56, bezahltBetrag: 0, gutgeschriebenBetrag: 0, rueckerstattungOffen: 0 };
  beforeEach(() => {
    mock.updateOne.mockReset().mockResolvedValue({ modifiedCount: 1 });
    mock.findOne.mockResolvedValue(sale);
    mock.find.mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [] : [invoice]
    }));
  });
  it.each([{ gesamtbetrag: -1 }, { bezahltBetrag: -1 }, { bezahltBetrag: 57 },
    { gutgeschriebenBetrag: -1 }, { gesamtbetrag: 20 }, { rueckerstattungOffen: 1 },
    { gesamtbetrag: NaN }, { gesamtbetrag: '56' }, { bezahltBetrag: 0.001 },
    { gutgeschriebenBetrag: 0.001 }, { rueckerstattungOffen: 0.001 }])('verweigert inkonsistente Belegbeträge %j', async change => {
    mock.find.mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [] : [{ ...invoice, ...change }]
    }));
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
    expect(mock.insertOne).not.toHaveBeenCalled();
  });
  it.each([{ menge: '2' }, { menge: 1.5 }, { menge: 0 }, { einzelpreis: '28' },
    { einzelpreis: Infinity }, { einzelpreis: 29 }, { einzelpreis: 28.001 },
    { artikelId: 'aaaaaaaaaaaaaaaaaaaaaaaa' }, { groesseId: id }, { positionsIndex: 1 }])('verweigert inkonsistente Rechnungsposition %j', async change => {
    mock.find.mockReturnValue({ toArray: async () => [{ ...invoice, positionen: [{ ...invoice.positionen[0], ...change }] }] });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
  });
  it('verweigert Retouren für vollständig stornierte Verkäufe', async () => {
    mock.findOne.mockResolvedValue({ ...sale, status: 'storniert' });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
    expect(mock.insertOne).not.toHaveBeenCalled();
    expect(mock.movement).not.toHaveBeenCalled();
  });
  it.each([0, 10, 28])('setzt Rechnungsstatus bei Zahlung CHF %s korrekt', async bezahltBetrag => {
    mock.find.mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [] : [{ ...invoice, bezahltBetrag }]
    }));
    expect((await POST(request({}))).status).toBe(201);
    expect(mock.updateOne.mock.calls[0][1].$set.status).toBe(bezahltBetrag === 28 ? 'bezahlt' : bezahltBetrag ? 'teilweise_bezahlt' : 'offen');
  });
  const overview = () => GET({ locals: { benutzer: { vereinId: 'verein-1' } },
    url: new URL('http://localhost/api/vereinskleider/retouren?verkaufId=' + id) } as never);
  it('zeigt verfügbare Menge ohne automatische Finanzfreigabe', async () => {
    const res = await overview();
    expect(res.status).toBe(200);
    expect((await res.json()).positionen[0]).toMatchObject({ maximal: 2, freigegeben: false });
  });
  it('zeigt bei vollständig retournierter Position keine verfügbare Menge', async () => {
    mock.findOne.mockResolvedValue({ ...sale, retouren: [{ positionsIndex: 0, menge: 2 }] });
    expect((await (await overview()).json()).positionen[0]).toMatchObject({ maximal: 0 });
  });
  it('liefert 404 für unbekannten Verkauf', async () => {
    mock.findOne.mockResolvedValue(null);
    expect((await overview()).status).toBe(404);
  });
  it('liefert leere Übersicht bei fehlenden Positionsdaten', async () => {
    mock.findOne.mockResolvedValue({});
    expect(await (await overview()).json()).toMatchObject({ positionen: [], retouren: [] });
  });
});


describe('Issue #159 – Retouren: Teilrechnungen und Infrastrukturfehler', () => {
  const p = { artikelId: id, groesseId: null, menge: 2, einzelpreis: 28, verkaufsart: 'direkt' };
  const sale = { positionen: [p], retouren: [], rabattTotal: 0 };
  const invoice = { _id: id, positionen: [{ ...p, positionsIndex: 0 }], gesamtbetrag: 56, bezahltBetrag: 0 };
  const overview = () => GET({ locals: { benutzer: { vereinId: 'verein-1' } },
    url: new URL('http://localhost/api/vereinskleider/retouren?verkaufId=' + id) } as never);
  beforeEach(() => {
    mock.updateOne.mockReset().mockResolvedValue({ modifiedCount: 1 });
    mock.findOne.mockReset().mockResolvedValue(sale);
    mock.find.mockReset().mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [] : [invoice]
    }));
  });
  it.each([{ trancheRechnungIds: [id, 'aaaaaaaaaaaaaaaaaaaaaaaa'] },
    { trancheRechnungIds: ['aaaaaaaaaaaaaaaaaaaaaaaa'] },
    { trancheRechnungIds: [id], rechnungId: id }])('verweigert widersprüchliche Teilrechnungsreferenzen %j', async change => {
    mock.findOne.mockResolvedValue({ ...sale, ...change });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
  });
  it('ordnet eine Retoure eindeutig einer Teilrechnung zu', async () => {
    mock.findOne.mockResolvedValue({ ...sale, trancheRechnungIds: [id] });
    expect((await POST(request({}))).status).toBe(201);
    expect(mock.insertOne).toHaveBeenCalledWith(expect.objectContaining({ rechnungId: id, betrag: 28 }), expect.anything());
  });
  it('verweigert Teilrechnung ohne passenden Positionsindex', async () => {
    mock.findOne.mockResolvedValue({ ...sale, trancheRechnungIds: [id] });
    mock.find.mockReturnValue({ toArray: async () => [{ ...invoice, positionen: [{ ...p, positionsIndex: 1 }] }] });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
  });
  it('verweigert GET ohne Berechtigung', async () => {
    mock.permission.mockReturnValue(new Response('Forbidden', { status: 403 }) as never);
    expect((await overview()).status).toBe(403);
    expect(mock.findOne).not.toHaveBeenCalled();
  });
  it('meldet Datenbankfehler bei GET und POST', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      mock.findOne.mockRejectedValueOnce(new Error('DB unavailable'));
      expect((await overview()).status).toBe(500);
      mock.findOne.mockRejectedValueOnce(new Error('DB unavailable'));
      expect((await POST(request({}))).status).toBe(500);
      expect(mock.endSession).toHaveBeenCalledTimes(1);
      expect(mock.updateOne).not.toHaveBeenCalled();
    } finally { log.mockRestore(); }
  });
  it('zeigt bei rabattierter Ware einen Hinweis statt Finanzfreigabe', async () => {
    mock.findOne.mockResolvedValue({ ...sale, rabattTotal: 10 });
    const body = await (await overview()).json();
    expect(body.positionen[0]).toMatchObject({ maximal: 2, freigegeben: false });
    expect(body.positionen[0].hinweis).not.toBe('');
  });
});

describe('Issue #159 – manuell rabattierte Retouren', () => {
  const p = { artikelId: id, groesseId: null, menge: 3, einzelpreis: 20, positionsbetrag: 60, verkaufsart: 'direkt' };
  const zuordnung = [{ bruttoRappen: 6000, regelRabattRappen: 0, manuellerRabattRappen: 1500 }];
  const sale = { positionen: [p], retouren: [], rabattTotal: 15, zusaetzlicherRabatt: 15, positionsRabatte: zuordnung };
  const invoice = { _id: id, positionen: [{ ...p, positionsIndex: 0 }], positionsRabatte: zuordnung,
    rabattTotal: 15, zusaetzlicherRabatt: 15, gesamtbetrag: 45, bezahltBetrag: 45, gutgeschriebenBetrag: 0, rueckerstattungOffen: 0 };
  beforeEach(() => {
    mock.findOne.mockReset().mockResolvedValue(sale);
    mock.updateOne.mockReset().mockResolvedValue({ modifiedCount: 1 });
    mock.find.mockReset().mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [] : [invoice]
    }));
  });
  it.each([1, 2, 3])('erstellt Nettogutschrift für %s Stück', async menge => {
    const res = await POST(request({ menge }));
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ betrag: menge * 15 });
    expect(mock.insertOne).toHaveBeenCalledWith(expect.objectContaining({
      betrag: menge * 15, rabattBetrag: menge * 5, menge
    }), expect.anything());
    expect(mock.updateOne.mock.calls[0][1].$set).toMatchObject({
      gutgeschriebenBetrag: menge * 15, rueckerstattungOffen: menge * 15
    });
  });
  it.each([
    {rabattTotal:14},{zusaetzlicherRabatt:14},{gesamtbetrag:44},
    {rabatte:[{betrag:15}]},{positionsRabatte:[]},
    ...[{bruttoRappen:5999},{regelRabattRappen:1},{manuellerRabattRappen:-1},
      {manuellerRabattRappen:6001},{manuellerRabattRappen:1.5}]
      .map(change=>({positionsRabatte:[{...zuordnung[0],...change}]})),
    {positionen:[{...invoice.positionen[0],positionsbetrag:59}]},
    {positionen:[{...invoice.positionen[0],storniertMenge:1}]}
  ])('blockiert inkonsistente Rabattrechnung %j', async change=>{
    mock.find.mockImplementation((filter: {rechnungId?:string})=>({
      toArray:async()=>filter.rechnungId?[]:[{...invoice,...change}]
    }));
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
    expect(mock.insertOne).not.toHaveBeenCalled();
    expect(mock.movement).not.toHaveBeenCalled();
  });
  it.each([{betrag:-1},{betrag:1,rueckerstattetBetrag:-1},
    {betrag:1,rueckerstattetBetrag:2},{betrag:1}])(
    'blockiert inkonsistente frühere Gutschrift %j',async g=>{
      mock.find.mockImplementation((filter: {rechnungId?:string})=>({
        toArray:async()=>filter.rechnungId?[g]:[invoice]
      }));
      expect((await POST(request({}))).status).toBe(409);
      expect(mock.updateOne).not.toHaveBeenCalled();
      expect(mock.insertOne).not.toHaveBeenCalled();
    });
  it.each([0,10,30])('korrigiert rabattierte Rechnung mit Zahlung %s',async bezahltBetrag=>{
    mock.find.mockImplementation((filter: {rechnungId?:string})=>({
      toArray:async()=>filter.rechnungId?[]:[{...invoice,bezahltBetrag}]
    }));
    expect((await POST(request({}))).status).toBe(201);
    expect(mock.updateOne.mock.calls[0][1].$set).toMatchObject({
      gutgeschriebenBetrag:15,rueckerstattungOffen:0,
      status:bezahltBetrag===30?'bezahlt':bezahltBetrag?'teilweise_bezahlt':'offen'
    });
  });
  it('retourniert eine nicht rabattierte spätere Teilrechnung ohne erneuten Rabatt', async () => {
    mock.findOne.mockResolvedValue({...sale,trancheRechnungIds:[id]});
    mock.find.mockImplementation((filter: {rechnungId?:string})=>({
      toArray:async()=>filter.rechnungId?[]:[{...invoice,positionsRabatte:undefined,
        rabattTotal:0,zusaetzlicherRabatt:0,gesamtbetrag:60,bezahltBetrag:60}]
    }));
    const res=await POST(request({}));
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({betrag:20});
    expect(mock.insertOne).toHaveBeenCalledWith(expect.objectContaining({betrag:20}),expect.anything());
  });
  it('verweigert fehlende Rabattbasis auf dem Beleg', async () => {
    mock.find.mockReturnValue({ toArray: async () => [{ ...invoice, positionsRabatte: undefined }] });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
  });
  it('verweigert nicht eindeutig zugeordnete frühere Retoure', async () => {
    mock.findOne.mockResolvedValue({ ...sale, retouren: [{ positionsIndex: 0, menge: 1 }] });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
  });
  it('berücksichtigt bereits gutgeschriebene Teilretoure', async () => {
    mock.findOne.mockResolvedValue({ ...sale, retouren: [{ positionsIndex: 0, menge: 1, rechnungId: id }] });
    mock.find.mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [{ betrag: 15, rueckerstattetBetrag: 15 }] :
        [{ ...invoice, gutgeschriebenBetrag: 15 }]
    }));
    expect((await POST(request({ menge: 2 }))).status).toBe(201);
    expect(mock.updateOne.mock.calls[0][1].$set).toMatchObject({
      gutgeschriebenBetrag: 45, rueckerstattungOffen: 30, status: 'storniert'
    });
  });
});

describe('Issue #159 – Retoure nach Storno vor Teilrechnung', () => {
  const p = { artikelId: id, groesseId: null, menge: 2, einzelpreis: 25,
    positionsbetrag: 50, verkaufsart: 'direkt', storniertMenge: 1 };
  const zuordnung = [{ bruttoRappen: 5000, regelRabattRappen: 0, manuellerRabattRappen: 1000 }];
  const sale = { positionen: [p], retouren: [], rabattTotal: 10, zusaetzlicherRabatt: 10,
    positionsRabatte: zuordnung, trancheRechnungIds: [id],
    rabattUrsprungsbasis: [{ ursprungsMenge: 3 }] };
  const invoice = { _id: id, rechnungstranche: true, positionen: [{ ...p, positionsIndex: 0 }],
    positionsRabatte: zuordnung, rabattTotal: 10, zusaetzlicherRabatt: 10,
    gesamtbetrag: 40, bezahltBetrag: 40, gutgeschriebenBetrag: 0, rueckerstattungOffen: 0 };
  beforeEach(() => {
    mock.findOne.mockReset().mockResolvedValue(sale);
    mock.updateOne.mockReset().mockResolvedValue({ modifiedCount: 1 });
    mock.find.mockReset().mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [] : [invoice]
    }));
  });
  it('erstellt eine Nettogutschrift von CHF 20', async () => {
    const res = await POST(request({}));
    expect(res.status).toBe(201);
    expect(mock.insertOne).toHaveBeenCalledWith(expect.objectContaining({
      betrag: 20, rabattBetrag: 5, rechnungId: id
    }), expect.anything());
  });
  it('sperrt nach der Rechnungsstellung geänderte Stornomengen', async () => {
    mock.findOne.mockResolvedValue({ ...sale, positionen: [{ ...p, storniertMenge: 2 }] });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.insertOne).not.toHaveBeenCalled();
    expect(mock.updateOne).not.toHaveBeenCalled();
  });
});

describe('Issue #159 – Retouren mit Regelrabatt', () => {
  const p = { artikelId: id, groesseId: null, menge: 3, einzelpreis: 20,
    positionsbetrag: 60, verkaufsart: 'direkt' };
  const rabatte = [{ rabattId: 'regel-1', betrag: 6 }];
  const positionsRabatte = [{ bruttoRappen: 6000, regelRabattRappen: 600,
    manuellerRabattRappen: 900, regelDetails: [{ rabattId: 'regel-1', rabattRappen: 600 }] }];
  const sale = { positionen: [p], retouren: [], rabattTotal: 15,
    zusaetzlicherRabatt: 9, rabatte, positionsRabatte };
  const invoice = { _id: id, positionen: [{ ...p, positionsIndex: 0 }],
    rabattTotal: 15, zusaetzlicherRabatt: 9, rabatte, positionsRabatte,
    gesamtbetrag: 45, bezahltBetrag: 45, gutgeschriebenBetrag: 0, rueckerstattungOffen: 0 };
  beforeEach(() => {
    mock.findOne.mockReset().mockResolvedValue(sale);
    mock.updateOne.mockReset().mockResolvedValue({ modifiedCount: 1 });
    mock.find.mockReset().mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [] : [invoice]
    }));
  });
  it.each([1, 2, 3])('erstellt korrekte Nettogutschrift für %s Stück', async menge => {
    expect((await POST(request({ menge }))).status).toBe(201);
    expect(mock.insertOne).toHaveBeenCalledWith(expect.objectContaining({
      betrag: menge * 15, rabattBetrag: menge * 5, menge
    }), expect.anything());
  });
  it('sperrt Erstbezugsansprüche bis zur eindeutigen Anspruchskorrektur', async () => {
    mock.findOne.mockResolvedValue({ ...sale, erstbezugsIds: [id] });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
    expect(mock.insertOne).not.toHaveBeenCalled();
  });
});

describe('Issue #159 – Schutz bestehender Erstbezugsansprüche', () => {
  it('verändert bei nicht eindeutig rückabwickelbarem Erstbezug weder Bestand noch Anspruch', async () => {
    mock.findOne.mockReset().mockResolvedValue({
      positionen: [{ artikelId: id, groesseId: null, menge: 1, einzelpreis: 25,
        positionsbetrag: 25, verkaufsart: 'direkt' }],
      retouren: [], erstbezugsIds: [id], rabattTotal: 25,
      rabatte: [{ rabattId: id, betrag: 25, einmaligProMitglied: true }],
      positionsRabatte: [{ bruttoRappen: 2500, regelRabattRappen: 2500,
        manuellerRabattRappen: 0, regelDetails: [{ rabattId: id, rabattRappen: 2500 }] }]
    });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
    expect(mock.insertOne).not.toHaveBeenCalled();
    expect(mock.movement).not.toHaveBeenCalled();
  });
});

describe('Issue #159 – positionsbezogener Erstbezugsschutz', () => {
  const shirtId = '507f1f77bcf86cd799439012';
  const positionen = [
    { artikelId: id, groesseId: null, menge: 1, einzelpreis: 50, positionsbetrag: 50, verkaufsart: 'direkt' },
    { artikelId: shirtId, groesseId: null, menge: 1, einzelpreis: 25, positionsbetrag: 25, verkaufsart: 'direkt' }
  ];
  const rabatte = [{ rabattId: 'erstbezug', betrag: 25, einmaligProMitglied: true }];
  const positionsRabatte = [
    { bruttoRappen: 5000, regelRabattRappen: 0, manuellerRabattRappen: 1000 },
    { bruttoRappen: 2500, regelRabattRappen: 2500, manuellerRabattRappen: 0,
      regelDetails: [{ rabattId: 'erstbezug', rabattRappen: 2500 }] }
  ];
  const zuordnung = { anspruch: id, rabattId: 'erstbezug', positionsIndex: 1, rabattBetrag: 25 };
  const sale = { positionen, retouren: [], rabatte, positionsRabatte, rabattTotal: 35,
    zusaetzlicherRabatt: 10, erstbezugsIds: [id], erstbezugsPositionen: [zuordnung] };
  beforeEach(() => {
    mock.findOne.mockReset().mockResolvedValue(sale);
    mock.updateOne.mockReset().mockResolvedValue({ modifiedCount: 1 });
    mock.find.mockReset().mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [] : [{
        _id: id, positionen: positionen.map((p, positionsIndex) => ({ ...p, positionsIndex })),
        rabatte, positionsRabatte, rabattTotal: 35, zusaetzlicherRabatt: 10,
        gesamtbetrag: 40, bezahltBetrag: 40, gutgeschriebenBetrag: 0, rueckerstattungOffen: 0
      }]
    }));
  });
  it('retourniert den bezahlten Artikel für CHF 40 ohne Anspruchsfreigabe', async () => {
    expect((await POST(request({}))).status).toBe(201);
    expect(mock.insertOne).toHaveBeenCalledWith(expect.objectContaining({ betrag: 40, rabattBetrag: 10 }), expect.anything());
    expect(mock.updateOne.mock.calls.some(([, update]) => update.$pullAll?.erstbezugsRabattIds ||
      update.$pull?.erstbezugsRabattIds || update.$set?.erstbezugsIds)).toBe(false);
  });
  it('sperrt den Erstbezugsartikel selbst', async () => {
    expect((await POST(request({ positionsIndex: 1 }))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
  });
  it.each([[], [{ ...zuordnung, rabattBetrag: 24 }], [{ ...zuordnung, positionsIndex: 2 }]])
    ('sperrt inkonsistente Anspruchszuordnung %#', async (...args) => {
      // Vitest verteilt Array-Zeilen auf Argumente.
      mock.findOne.mockResolvedValue({ ...sale, erstbezugsPositionen: args });
      expect((await POST(request({}))).status).toBe(409);
      expect(mock.updateOne).not.toHaveBeenCalled();
    });
});

describe('Issue #159 – kostenlose Erstbezugsretoure', () => {
  const p = { artikelId: id, groesseId: null, menge: 1, einzelpreis: 25,
    positionsbetrag: 25, verkaufsart: 'direkt' };
  const anspruch = { anspruch: id, rabattId: 'erstbezug', positionsIndex: 0, rabattBetrag: 25 };
  const rabatte = [{ rabattId: 'erstbezug', betrag: 25, einmaligProMitglied: true }];
  const positionsRabatte = [{ bruttoRappen: 2500, regelRabattRappen: 2500,
    manuellerRabattRappen: 0, regelDetails: [{ rabattId: 'erstbezug', rabattRappen: 2500 }] }];
  const sale = { mitgliedId: id, positionen: [p], retouren: [], erstbezugsIds: [id],
    erstbezugsPositionen: [anspruch], rabatte, positionsRabatte, rabattTotal: 25, zusaetzlicherRabatt: 0 };
  const invoice = { _id: id, positionen: [{ ...p, positionsIndex: 0 }],
    rabatte, positionsRabatte, rabattTotal: 25, zusaetzlicherRabatt: 0,
    gesamtbetrag: 0, bezahltBetrag: 0, gutgeschriebenBetrag: 0, rueckerstattungOffen: 0 };
  beforeEach(() => {
    mock.findOne.mockReset().mockResolvedValue(sale);
    mock.updateOne.mockReset().mockResolvedValue({ modifiedCount: 1 });
    mock.find.mockReset().mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [] : [invoice]
    }));
  });
  it('bucht Bestand und Anspruch ohne Gutschrift zurück', async () => {
    const res = await POST(request({}));
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ betrag: 0, gutschriftId: null });
    expect(mock.updateOne).toHaveBeenCalledWith(expect.objectContaining({ vereinId: 'verein-1',
      erstbezugsRabattIds: id }), { $pullAll: { erstbezugsRabattIds: [id] } }, expect.anything());
    expect(mock.insertOne).not.toHaveBeenCalled();
    expect(mock.movement).toHaveBeenCalledOnce();
  });
  it.each([
    { mitgliedId: 'ungueltig' },
    { positionen: [{ ...p, menge: 2 }] },
    { positionen: [{ ...p, storniertMenge: 1 }] },
    { erstbezugsIds: [id, 'weiterer'] },
    { erstbezugsPositionen: [{ ...anspruch, anspruch: 'falsch' }] },
    { erstbezugsPositionen: [{ ...anspruch, rabattId: null }] },
    { erstbezugsPositionen: [{ ...anspruch, rabattBetrag: 24 }] },
    { positionsRabatte: [{ ...positionsRabatte[0], regelRabattRappen: 2400 }] },
    { positionsRabatte: [{ ...positionsRabatte[0], manuellerRabattRappen: 1 }] },
    { positionsRabatte: [{ ...positionsRabatte[0], regelDetails: [] }] },
    { positionsRabatte: [{ ...positionsRabatte[0], regelDetails: [{ rabattId: 'erstbezug', rabattRappen: 2400 }] }] },
    { retouren: [{ positionsIndex: 0, menge: 1, rechnungId: id }] }
  ])('sperrt inkonsistente oder bereits retournierte Erstbezüge %#', async patch => {
    mock.findOne.mockResolvedValue({ ...sale, ...patch });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
  });
  it('sperrt nicht wiederverkaufbare Erstbezugsartikel', async () => {
    expect((await POST(request({ wiederverkaufbar: false }))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
  });
  it('sperrt fehlgeschlagene Anspruchsfreigabe', async () => {
    mock.updateOne.mockResolvedValueOnce({ modifiedCount: 1 })
      .mockResolvedValueOnce({ modifiedCount: 1 }).mockResolvedValueOnce({ modifiedCount: 0 });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.insertOne).not.toHaveBeenCalled();
    expect(mock.movement).not.toHaveBeenCalled();
  });
  it('sperrt eine nicht vollständig rabattierte Rechnung', async () => {
    mock.find.mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [] : [{ ...invoice,
        rabattTotal: 24, gesamtbetrag: 1, rabatte: [{ ...rabatte[0], betrag: 24 }],
        positionsRabatte: [{ ...positionsRabatte[0], regelRabattRappen: 2400,
          regelDetails: [{ rabattId: 'erstbezug', rabattRappen: 2400 }] }] }]
    }));
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
  });
});


describe('Issue #159 – vollständig manuell rabattierte Retoure', () => {
  const p = { artikelId: id, groesseId: null, menge: 1, einzelpreis: 28,
    positionsbetrag: 28, verkaufsart: 'direkt' };
  const positionsRabatte = [{ bruttoRappen: 2800, regelRabattRappen: 0, manuellerRabattRappen: 2800 }];
  const sale = { positionen: [p], retouren: [], rabattTotal: 28, zusaetzlicherRabatt: 28, positionsRabatte };
  const invoice = { _id: id, positionen: [{ ...p, positionsIndex: 0 }],
    positionsRabatte, rabattTotal: 28, zusaetzlicherRabatt: 28,
    gesamtbetrag: 0, bezahltBetrag: 0, gutgeschriebenBetrag: 0, rueckerstattungOffen: 0 };
  beforeEach(() => {
    mock.findOne.mockReset().mockResolvedValue(sale);
    mock.updateOne.mockReset().mockResolvedValue({ modifiedCount: 1 });
    mock.find.mockReset().mockImplementation((filter: { rechnungId?: string }) => ({
      toArray: async () => filter.rechnungId ? [] : [invoice]
    }));
  });
  it('speichert die kostenlose Retoure ohne Gutschrift oder Anspruchsfreigabe', async () => {
    const res = await POST(request({}));
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ betrag: 0, gutschriftId: null });
    expect(mock.insertOne).not.toHaveBeenCalled();
    expect(mock.movement).toHaveBeenCalledOnce();
    expect(mock.updateOne.mock.calls.some(([, update]) => Boolean(update.$pullAll?.erstbezugsRabattIds))).toBe(false);
  });
  it('verhindert die erneute Retoure desselben Artikels', async () => {
    mock.findOne.mockResolvedValue({ ...sale, retouren: [{ positionsIndex: 0, menge: 1, rechnungId: id }] });
    expect((await POST(request({}))).status).toBe(409);
    expect(mock.updateOne).not.toHaveBeenCalled();
    expect(mock.insertOne).not.toHaveBeenCalled();
  });
});
