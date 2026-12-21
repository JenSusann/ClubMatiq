import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';

const mocks = vi.hoisted(() => ({
  withTransaction: vi.fn(), endSession: vi.fn(), collection: vi.fn(), createIndex: vi.fn(), find: vi.fn(), toArray: vi.fn(),
  findOne: vi.fn(), updateOne: vi.fn(), pruefeBerechtigung: vi.fn(), hatBerechtigung: vi.fn()
}));

vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: mocks.collection }, client: { startSession: () => ({ withTransaction: mocks.withTransaction, endSession: mocks.endSession }) } }));
vi.mock('../../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: mocks.pruefeBerechtigung, hatBerechtigung: mocks.hatBerechtigung }));
import { GET, PUT, POST } from '../../../src/routes/api/vereinskleider/preise/+server';

const artikelId = new ObjectId().toHexString();
const groesseId = new ObjectId().toHexString();
const vereinId = 'verein-test';
const benutzer = { vereinId };
const standard = { artikelId, groesseId: null, preistyp: 'fix', druckkosten: 3.5, verkaufspreis: 25 };

function get() {
  return GET({ locals: { benutzer } } as Parameters<typeof GET>[0]);
}
function put(daten: unknown = standard) {
  return PUT({
    locals: { benutzer },
    request: new Request('http://localhost/api/vereinskleider/preise', {
      method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(daten)
    })
  } as Parameters<typeof PUT>[0]);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  mocks.pruefeBerechtigung.mockReturnValue(null);
  mocks.hatBerechtigung.mockReturnValue(false);
  mocks.collection.mockImplementation((name: string) => {
    if (name === 'vereinskleider_preise') return {
      createIndex: mocks.createIndex, find: mocks.find, updateOne: mocks.updateOne
    };
    if (name === 'artikel' || name === 'artikelvarianten') return { findOne: mocks.findOne, find: mocks.find };
    throw new Error(`Unerwartete Collection: ${name}`);
  });
  mocks.createIndex.mockResolvedValue('unique_vereinskleider_preis');
  mocks.find.mockReturnValue({ toArray: mocks.toArray });
  mocks.toArray.mockResolvedValue([]);
  mocks.findOne.mockResolvedValue({ istVereinskleidung: true, hatGroessen: false });
  mocks.updateOne.mockResolvedValue({ acknowledged: true, modifiedCount: 1 });
});

describe('GET /api/vereinskleider/preise', () => {
  it('prüft das Leserecht', async () => {
    const response = await get();
    expect(response.status).toBe(200);
    expect(mocks.pruefeBerechtigung).toHaveBeenCalledWith(benutzer, 'inventar:lesen');
  });
  it('gibt eine Berechtigungssperre direkt zurück', async () => {
    mocks.pruefeBerechtigung.mockReturnValue(new Response('Verboten', { status: 403 }));
    expect((await get()).status).toBe(403);
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it('erstellt einen eindeutigen Preisindex', async () => {
    await get();
    expect(mocks.createIndex).toHaveBeenCalledWith(
      { vereinId: 1, artikelId: 1, groesseId: 1 },
      { unique: true, name: 'unique_vereinskleider_preis' }
    );
  });
  it('filtert nach Verein und gibt eine leere Liste zurück', async () => {
    const response = await get();
    expect(await response.json()).toEqual([]);
    expect(mocks.find).toHaveBeenCalledWith({ vereinId }, { projection: {
      _id: 1, artikelId: 1, groesseId: 1, preistyp: 1, verkaufspreis: 1, preisOffen: 1
    } });
  });
  it('serialisiert Preise und normalisiert fehlende Werte', async () => {
    mocks.hatBerechtigung.mockImplementation((_b, recht) => recht === 'kleiderbestand:einkaufspreise_lesen');
    const id1 = new ObjectId();
    const id2 = new ObjectId();
    mocks.toArray.mockResolvedValue([
      { _id: id1, artikelId, preistyp: 'variabel', druckkosten: 2 },
      { _id: id2, artikelId, groesseId, preistyp: 'fix', druckkosten: 0, verkaufspreis: 10 }
    ]);
    expect(await (await get()).json()).toEqual([
      { _id: id1.toString(), artikelId, groesseId: null, preistyp: 'variabel', druckkosten: 2, verkaufspreis: null, preisOffen: true },
      { _id: id2.toString(), artikelId, groesseId, preistyp: 'fix', druckkosten: 0, verkaufspreis: 10, preisOffen: false }
    ]);
  });
  it.each(['createIndex', 'toArray'] as const)('behandelt Fehler bei %s', async (methode) => {
    mocks[methode].mockRejectedValueOnce(new Error('DB down'));
    const response = await get();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ fehler: 'Preise konnten nicht geladen werden.' });
  });
});

describe('PUT /api/vereinskleider/preise', () => {
  it('prüft das Bearbeitungsrecht', async () => {
    await put();
    expect(mocks.pruefeBerechtigung).toHaveBeenCalledWith(benutzer, 'inventar:bearbeiten');
  });
  it('gibt eine Berechtigungssperre direkt zurück', async () => {
    mocks.pruefeBerechtigung.mockReturnValue(new Response('Verboten', { status: 403 }));
    expect((await put()).status).toBe(403);
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it.each([null, [], 'text', 123, true])('lehnt ungültige Eingabestruktur %j ab', async (daten) => {
    const response = await put(daten);
    expect(response.status).toBe(400);
    expect((await response.json()).fehler).toBe('Ungültige Preisdaten.');
  });
  it('lehnt ungültiges JSON ab', async () => {
    const response = await PUT({
      locals: { benutzer }, request: new Request('http://localhost', { method: 'PUT', body: '{kaputt' })
    } as Parameters<typeof PUT>[0]);
    expect(response.status).toBe(400);
  });
  it.each([undefined, null, '', 'keine-id', 42, {}, '00000000000000000000000z'])('lehnt Artikel-ID %j ab', async (wert) => {
    const response = await put({ ...standard, artikelId: wert });
    expect(response.status).toBe(400);
    expect((await response.json()).fehler).toBe('Ungültige Artikel-ID.');
  });
  it.each(['falsch', 12, {}, false, '00000000000000000000000z'])('lehnt Grössen-ID %j ab', async (wert) => {
    const response = await put({ ...standard, groesseId: wert });
    expect(response.status).toBe(400);
    expect((await response.json()).fehler).toBe('Ungültige Grössen-ID.');
  });
  it.each([null, '', 'fest', 0, undefined])('lehnt Preistyp %j ab', async (wert) => {
    const response = await put({ ...standard, preistyp: wert });
    expect(response.status).toBe(400);
    expect((await response.json()).fehler).toBe('Ungültiger Preistyp.');
  });
  it.each([-1, 1.234, null, undefined, '3.50', Infinity, NaN, Number.MAX_SAFE_INTEGER])('lehnt Druckkosten %j ab', async (wert) => {
    const response = await put({ ...standard, druckkosten: wert });
    expect(response.status).toBe(400);
    expect((await response.json()).fehler).toBe('Ungültige Druckkosten.');
  });
  it.each([-1, 1.234, undefined, '20', true, Infinity, NaN, Number.MAX_SAFE_INTEGER])('lehnt Verkaufspreis %j ab', async (wert) => {
    const response = await put({ ...standard, verkaufspreis: wert });
    expect(response.status).toBe(400);
    expect((await response.json()).fehler).toBe(
      typeof wert === 'number' && !Number.isFinite(wert)
        ? 'Bei einem Fixpreis muss ein Verkaufspreis angegeben werden.'
        : 'Ungültiger Verkaufspreis.'
    );
  });
  it('akzeptiert explizit offenen Fixpreis und speichert den Status', async () => {
    const response = await put({ ...standard, verkaufspreis: null, preisOffen: true });
    expect(response.status).toBe(200);
    expect(mocks.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({ vereinId, artikelId }),
      expect.objectContaining({ $set: expect.objectContaining({ preisOffen: true, verkaufspreis: null }) }),
      { upsert: true }
    );
  });
  it('lehnt offenen Preis mit gleichzeitigem Betrag ab', async () => {
    const response = await put({ ...standard, preisOffen: true });
    expect(response.status).toBe(400);
    expect((await response.json()).fehler).toContain('offenem Preis');
  });
  it('lehnt ungültigen Preis-offen-Status ab', async () => {
    const response = await put({ ...standard, preisOffen: 'ja' });
    expect(response.status).toBe(400);
  });
  it('verlangt beim Fixpreis einen Verkaufspreis', async () => {
    const response = await put({ ...standard, verkaufspreis: null });
    expect(response.status).toBe(400);
    expect((await response.json()).fehler).toContain('Fixpreis');
  });
  it('akzeptiert variable Preise ohne Verkaufspreis', async () => {
    const response = await put({ ...standard, preistyp: 'variabel', verkaufspreis: null });
    expect(response.status).toBe(200);
    expect(mocks.updateOne.mock.calls[0][1].$set.verkaufspreis).toBeNull();
  });
  it('akzeptiert Nullbeträge und zwei Nachkommastellen', async () => {
    const response = await put({ ...standard, druckkosten: 0, verkaufspreis: 0.01 });
    expect(response.status).toBe(200);
  });
  it('gibt 404 zurück, wenn der Artikel fehlt', async () => {
    mocks.findOne.mockResolvedValueOnce(null);
    const response = await put();
    expect(response.status).toBe(404);
    expect((await response.json()).fehler).toBe('Artikel nicht gefunden.');
  });
  it('lehnt Artikel ab, die keine Vereinskleidung sind', async () => {
    mocks.findOne.mockResolvedValueOnce({ istVereinskleidung: false, hatGroessen: false });
    const response = await put();
    expect(response.status).toBe(400);
    expect((await response.json()).fehler).toContain('nicht als Vereinskleidung');
  });
  it('verlangt bei Grössenartikeln eine Variante', async () => {
    mocks.findOne.mockResolvedValueOnce({ istVereinskleidung: true, hatGroessen: true });
    const response = await put();
    expect(response.status).toBe(400);
    expect((await response.json()).fehler).toContain('Grössenvariante ausgewählt');
  });
  it('verbietet eine Grössen-ID für Artikel ohne Grössen', async () => {
    const response = await put({ ...standard, groesseId });
    expect(response.status).toBe(400);
    expect((await response.json()).fehler).toContain('keine Grössenvarianten');
  });
  it('prüft, ob die Variante im Verein existiert', async () => {
    mocks.findOne.mockResolvedValueOnce({ istVereinskleidung: true, hatGroessen: true });
    mocks.findOne.mockResolvedValueOnce(null);
    const response = await put({ ...standard, groesseId });
    expect(response.status).toBe(404);
    expect(mocks.findOne).toHaveBeenCalledWith({ artikelId, groesseId, vereinId });
  });
  it('speichert einen Grössenpreis per Upsert', async () => {
    mocks.findOne.mockResolvedValueOnce({ istVereinskleidung: true, hatGroessen: true });
    mocks.findOne.mockResolvedValueOnce({ menge: 5 });
    const response = await put({ ...standard, groesseId });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ erfolg: true, meldung: 'Vereinskleiderpreis gespeichert.' });
    expect(mocks.updateOne).toHaveBeenCalledOnce();
    const [filter, update, options] = mocks.updateOne.mock.calls[0];
    expect(filter).toEqual({ vereinId, artikelId, groesseId });
    expect(update.$set).toMatchObject({ preistyp: 'fix', druckkosten: 3.5, verkaufspreis: 25, aktualisiertAm: expect.any(Date) });
    expect(update.$setOnInsert).toMatchObject({ vereinId, artikelId, groesseId, erstelltAm: expect.any(Date) });
    expect(options).toEqual({ upsert: true });
  });
  it('kanonisiert Artikel- und Grössen-ID vor Variante und Upsert', async () => {
    mocks.findOne.mockResolvedValueOnce({ istVereinskleidung: true, hatGroessen: true });
    mocks.findOne.mockResolvedValueOnce({ menge: 5 });
    const res = await put({ ...standard, artikelId: artikelId.toUpperCase(), groesseId: groesseId.toUpperCase() });
    expect(res.status).toBe(200);
    expect(mocks.findOne).toHaveBeenCalledWith({ artikelId, groesseId, vereinId });
    expect(mocks.updateOne.mock.calls[0][0]).toEqual({ vereinId, artikelId, groesseId });
    expect(mocks.updateOne.mock.calls[0][1].$setOnInsert).toMatchObject({ vereinId, artikelId, groesseId });
  });
  it('speichert einen Preis ohne Grössenvariante', async () => {
    const response = await put();
    expect(response.status).toBe(200);
    expect(mocks.updateOne.mock.calls[0][0]).toEqual({ vereinId, artikelId, groesseId: null });
    expect(mocks.createIndex).toHaveBeenCalledOnce();
  });
  it('filtert die Artikelsuche nach Verein', async () => {
    await put();
    expect(mocks.findOne).toHaveBeenCalledWith({ _id: new ObjectId(artikelId), vereinId });
  });
  it('behandelt einen doppelten Preiseintrag mit 409', async () => {
    mocks.updateOne.mockRejectedValueOnce({ code: 11000 });
    const response = await put();
    expect(response.status).toBe(409);
    expect((await response.json()).fehler).toContain('Preiseintrag existiert bereits');
  });
  it('behandelt Fehler bei der Indexerstellung mit 409, falls Duplicate Key', async () => {
    mocks.createIndex.mockRejectedValueOnce({ code: 11000 });
    expect((await put()).status).toBe(409);
  });
  it.each(['findOne', 'updateOne'] as const)('behandelt Datenbankfehler bei %s mit 500', async (methode) => {
    mocks[methode].mockRejectedValueOnce(new Error('DB down'));
    const response = await put();
    expect(response.status).toBe(500);
    expect((await response.json()).fehler).toBe('Preis konnte nicht gespeichert werden.');
  });
});

describe('POST – Issue #128', () => {
  const zweite = new ObjectId().toHexString();
  const send = (daten: unknown = { artikelId, preistyp: 'fix', verkaufspreis: 115 }) => POST({
    locals: { benutzer }, request: new Request('http://localhost', { method: 'POST', body: JSON.stringify(daten) })
  } as Parameters<typeof POST>[0]);
  beforeEach(() => {
    mocks.withTransaction.mockImplementation(async (cb: () => Promise<unknown>) => cb());
    mocks.endSession.mockResolvedValue(undefined);
    mocks.findOne.mockResolvedValue({ istVereinskleidung: true, hatGroessen: true });
    mocks.toArray.mockResolvedValue([{ groesseId }, { groesseId: zweite }]);
  });
  it('aktualisiert aktive Grössen und erhält Druckkosten', async () => {
    const res = await send();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ erfolg: true, anzahl: 2 });
    expect(mocks.find).toHaveBeenCalledWith({ artikelId, vereinId, aktiv: { $ne: false } }, expect.anything());
    expect(mocks.updateOne).toHaveBeenCalledTimes(2);
    for (const [filter, update, options] of mocks.updateOne.mock.calls) {
      expect(filter).toMatchObject({ vereinId, artikelId });
      expect(update.$set).toMatchObject({ verkaufspreis: 115, preisOffen: false });
      expect(update.$set).not.toHaveProperty('druckkosten');
      expect(update.$setOnInsert.druckkosten).toBe(0);
      expect(options.session).toBeDefined();
    }
    expect(mocks.withTransaction).toHaveBeenCalledOnce();
    expect(mocks.endSession).toHaveBeenCalledOnce();
  });
  it('überschreibt Druckkosten ausdrücklich und akzeptiert Nullpreis', async () => {
    expect((await send({ artikelId, preistyp: 'variabel', verkaufspreis: 0, druckkosten: 5 })).status).toBe(200);
    expect(mocks.updateOne.mock.calls[0][1].$set).toMatchObject({ druckkosten: 5, verkaufspreis: 0, preistyp: 'variabel' });
  });
  it('verweigert fehlende Berechtigung', async () => {
    mocks.pruefeBerechtigung.mockReturnValue(new Response(null,{status:403}));
    expect((await send()).status).toBe(403);
    expect(mocks.withTransaction).not.toHaveBeenCalled();
  });
  it.each([-1, 1.234, null, '115', Number.MAX_SAFE_INTEGER])('verweigert ungültigen VP %j', async verkaufspreis => {
    expect((await send({ artikelId, preistyp:'fix', verkaufspreis })).status).toBe(400);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
  it('verweigert Druckkosten ausserhalb des sicheren Rappenbereichs', async () => {
    expect((await send({ artikelId, preistyp: 'fix', verkaufspreis: 115, druckkosten: Number.MAX_SAFE_INTEGER })).status).toBe(400);
    expect(mocks.withTransaction).not.toHaveBeenCalled();
  });
  it('kanonisiert Artikel und Varianten und dedupliziert Grossschreibung', async () => {
    mocks.toArray.mockResolvedValue([{ groesseId }, { groesseId: groesseId.toUpperCase() }, { groesseId: zweite }]);
    const res = await send({ artikelId: artikelId.toUpperCase(), preistyp: 'fix', verkaufspreis: 115 });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ erfolg: true, anzahl: 2 });
    expect(mocks.find).toHaveBeenCalledWith({ artikelId, vereinId, aktiv: { $ne: false } }, expect.anything());
    expect(mocks.updateOne.mock.calls.map(([filter]) => filter)).toEqual([
      { vereinId, artikelId, groesseId }, { vereinId, artikelId, groesseId: zweite }
    ]);
  });
  it('verweigert inkonsistente Grössenreferenzen vor dem ersten Schreiben', async () => {
    mocks.toArray.mockResolvedValue([{ groesseId }, { groesseId: 'ungueltig' }]);
    expect((await send()).status).toBe(409);
    expect(mocks.updateOne).not.toHaveBeenCalled();
    expect(mocks.endSession).toHaveBeenCalledOnce();
  });
  it('verweigert fehlenden oder fremden Artikel', async () => {
    mocks.findOne.mockResolvedValue(null);
    expect((await send()).status).toBe(404);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
  it('verweigert Artikel ohne aktive Grössen', async () => {
    mocks.toArray.mockResolvedValue([]);
    expect((await send()).status).toBe(409);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
  it('meldet Fehler innerhalb der Transaktion und beendet die Session', async () => {
    mocks.updateOne.mockResolvedValueOnce({ modifiedCount: 1 }).mockRejectedValueOnce(new Error('DB down'));
    expect((await send()).status).toBe(500);
    expect(mocks.withTransaction).toHaveBeenCalledOnce();
    expect(mocks.endSession).toHaveBeenCalledOnce();
  });
});

it('erlaubt Preislesen mit eigenständigem Preisbearbeitungsrecht', async () => {
  mocks.pruefeBerechtigung.mockReturnValue(new Response(null, { status: 403 }));
  mocks.hatBerechtigung.mockReturnValue(true);
  expect((await get()).status).toBe(200);
  expect(mocks.hatBerechtigung).toHaveBeenCalledWith(benutzer, 'kleiderbestand:preise_bearbeiten');
});
it('erlaubt Preisänderung mit eigenständigem Preisbearbeitungsrecht', async () => {
  mocks.pruefeBerechtigung.mockReturnValue(new Response(null, { status: 403 }));
  mocks.hatBerechtigung.mockReturnValue(true);
  expect((await put()).status).toBe(200);
  expect(mocks.hatBerechtigung).toHaveBeenCalledWith(benutzer, 'kleiderbestand:preise_bearbeiten');
});


it.each(['kleiderbestand:einkaufspreise_lesen','kleiderbestand:preise_bearbeiten',null])('schützt Druckkosten bei Recht %s', async recht => {
  mocks.hatBerechtigung.mockImplementation((_b, r) => r === recht);
  mocks.toArray.mockResolvedValue([{ _id: new ObjectId(), ...standard, vereinId, intern: 'nicht freigegeben' }]);
  const response = await get();
  expect(response.status).toBe(200);
  const [preis] = await response.json();
  expect(preis.verkaufspreis).toBe(25);
  expect(preis).not.toHaveProperty('intern');
  expect(preis).not.toHaveProperty('vereinId');
  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  expect(mocks.find).toHaveBeenCalledWith({ vereinId }, { projection: {
    _id: 1, artikelId: 1, groesseId: 1, preistyp: 1, verkaufspreis: 1, preisOffen: 1,
    ...(recht ? { druckkosten: 1 } : {})
  } });
  if (recht) expect(preis.druckkosten).toBe(3.5);
  else expect(preis).not.toHaveProperty('druckkosten');
});
