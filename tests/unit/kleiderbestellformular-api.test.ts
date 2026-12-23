import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
const m = vi.hoisted(() => ({ permission: vi.fn(), collection: vi.fn(), find: vi.fn(), sort: vi.fn(), limit: vi.fn(), toArray: vi.fn(), findOne: vi.fn(), insertOne: vi.fn(), updateOne: vi.fn(), deleteOne: vi.fn(), referenzen: vi.fn(), withSession: vi.fn(), withTransaction: vi.fn() }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: m.collection }, client: { withSession: m.withSession } }));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
vi.mock('../../src/lib/server/kleiderbestellformular-referenzen', () => ({ pruefeFormularReferenzen: m.referenzen }));
import { GET, POST, PATCH } from '../../src/routes/api/vereinskleider/bestellformulare/+server';
const id = new ObjectId();
const session = { withTransaction: m.withTransaction };
const vorlage = { titel: 'Bestellung', abschnitte: [] };
const alt = { ...vorlage, _id: id, vereinId: 'a', revision: 1, archiviert: false };
const event = (body: unknown = {}) => ({ locals: { benutzer: { id: 'u', vereinId: 'a' } }, request: new Request('http://localhost', { method: 'POST', body: JSON.stringify(body) }) }) as unknown as Parameters<typeof POST>[0];
const patch = (aktion: string, extra = {}) => event({ id: id.toString(), revision: 1, aktion, ...extra });
beforeEach(() => {
  vi.resetAllMocks();
  m.permission.mockReturnValue(null);
  m.withSession.mockImplementation(async (fn: (s: typeof session) => Promise<unknown>) => fn(session));
  m.withTransaction.mockImplementation(async (fn: () => Promise<unknown>) => fn());
  m.collection.mockReturnValue({ find: m.find, findOne: m.findOne, insertOne: m.insertOne, updateOne: m.updateOne, deleteOne: m.deleteOne });
  m.find.mockReturnValue({ sort: m.sort });
  m.sort.mockReturnValue({ limit: m.limit });
  m.limit.mockReturnValue({ toArray: m.toArray });
  m.toArray.mockResolvedValue([alt]);
  m.findOne.mockResolvedValue(alt);
  m.insertOne.mockResolvedValue({ insertedId: id });
  m.updateOne.mockResolvedValue({ matchedCount: 1 });
  m.deleteOne.mockResolvedValue({ deletedCount: 1 });
  m.referenzen.mockResolvedValue(true);
});
describe('Bestellformular API', () => {
  it.each([GET, POST, PATCH])('verweigert fehlende Berechtigung', async handler => {
    m.permission.mockReturnValue(new Response(null, { status: 403 }));
    expect((await handler(event())).status).toBe(403);
    expect(m.collection).not.toHaveBeenCalled();
  });
  it('listet nur Sitzungsverein', async () => {
    expect((await GET(event())).status).toBe(200);
    expect(m.find).toHaveBeenCalledWith({ vereinId: 'a' }, { projection: expect.objectContaining({ titel: 1, abschnitte: 1 }) });
  });
  it('gibt nur definierte Formularfelder zurück und verhindert Zwischenspeicherung', async () => {
    const mitZusatz = { ...alt, intern: 'geheim', abschnitte: [{ titel: 'TI', riegenIds: [], artikel: [{ artikelId: String(id), variantenIds: [], preisart: 'fix', preis: 12, intern: 'geheim' }], intern: 'geheim' }], felder: { datum: true, intern: 'geheim' }, zahlung: { empfaenger: 'Verein', iban: 'CH9300762011623852957', intern: 'geheim' } };
    m.toArray.mockResolvedValue([mitZusatz]);
    const response = await GET(event());
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    const [daten] = await response.json();
    expect(daten).toMatchObject({ titel: 'Bestellung', abschnitte: [{ titel: 'TI', artikel: [{ preis: 12 }] }], felder: { datum: true }, zahlung: { empfaenger: 'Verein' } });
    expect(JSON.stringify(daten)).not.toContain('geheim');
  });
  it('gibt keine Datenbankfehler preis', async () => {
    m.toArray.mockRejectedValue(new Error('interne Daten'));
    const response = await GET(event());
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ fehler: 'Vorlagen konnten nicht geladen werden.' });
  });
  it('erstellt Vorlage mit serverseitigem Verein', async () => {
    expect((await POST(event({ ...vorlage, vereinId: 'fremd', revision: 99 }))).status).toBe(201);
    expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({ vereinId: 'a', revision: 1, archiviert: false }));
  });
  it('verwirft ungültige Vorlage und Referenzen', async () => {
    expect((await POST(event({}))).status).toBe(400);
    m.referenzen.mockResolvedValue(false);
    expect((await POST(event(vorlage))).status).toBe(400);
    expect(m.insertOne).not.toHaveBeenCalled();
  });
  it.each([{ id: 'x' }, { revision: 0 }, { revision: '1' }])('verwirft ungültige Änderung', async extra => {
    expect((await PATCH(patch('bearbeiten', extra))).status).toBe(400);
  });
  it('verweigert fremde oder fehlende Vorlage', async () => {
    m.findOne.mockResolvedValue(null);
    expect((await PATCH(patch('archivieren'))).status).toBe(404);
    expect(m.findOne).toHaveBeenCalledWith({ _id: id, vereinId: 'a' }, { projection: expect.objectContaining({ revision: 1, abschnitte: 1 }) });
  });
  it('erkennt veraltete Revision', async () => {
    expect((await PATCH(patch('archivieren', { revision: 2 }))).status).toBe(409);
  });
  it('dupliziert ohne alte ID oder interne Zusatzfelder', async () => {
    m.findOne.mockResolvedValue({ ...alt, intern: 'geheim', abschnitte: [{ titel: 'TI', artikel: [{ artikelId: String(id), preisart: 'aktuell', intern: 'geheim' }], intern: 'geheim' }] });
    const response = await PATCH(patch('duplizieren'));
    expect(response.status).toBe(201);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(JSON.stringify(await response.json())).not.toContain('geheim');
    const kopie = m.insertOne.mock.calls[0][0];
    expect(kopie).toMatchObject({ titel: 'Bestellung (Kopie)', revision: 1, archiviert: false });
    expect(kopie).not.toHaveProperty('_id');
    expect(JSON.stringify(kopie)).not.toContain('geheim');
    expect(m.referenzen).toHaveBeenCalledWith('a', expect.objectContaining({ titel: 'Bestellung' }));
  });
  it('verweigert die Kopie einer beschädigten Vorlage oder ungültigen Referenz', async () => {
    m.findOne.mockResolvedValueOnce({ ...alt, abschnitte: null });
    expect((await PATCH(patch('duplizieren'))).status).toBe(409);
    m.referenzen.mockResolvedValue(false);
    expect((await PATCH(patch('duplizieren'))).status).toBe(400);
    expect(m.insertOne).not.toHaveBeenCalled();
  });
  it('verhindert Revisionsüberlauf und unbekannte Aktionen', async () => {
    m.findOne.mockResolvedValue({ ...alt, revision: Number.MAX_SAFE_INTEGER });
    expect((await PATCH(patch('archivieren', { revision: Number.MAX_SAFE_INTEGER }))).status).toBe(409);
    m.findOne.mockClear();
    expect((await PATCH(patch('unbekannt'))).status).toBe(400);
    expect(m.findOne).not.toHaveBeenCalled();
    expect(m.updateOne).not.toHaveBeenCalled();
  });
  it.each(['archivieren','reaktivieren'])('setzt Archivstatus: %s', async aktion => {
    expect((await PATCH(patch(aktion))).status).toBe(200);
    expect(m.updateOne).toHaveBeenCalledWith({ _id: id, vereinId: 'a', revision: 1 }, { $set: { archiviert: aktion === 'archivieren', aktualisiertAm: expect.any(Date) }, $inc: { revision: 1 } });
  });
  it('bearbeitet gültige Vorlage', async () => {
    expect((await PATCH(patch('bearbeiten', { vorlage }))).status).toBe(200);
    expect(m.referenzen).toHaveBeenCalledWith('a', expect.objectContaining(vorlage));
  });
  it('verweigert Bearbeitung archivierter Vorlage', async () => {
    m.findOne.mockResolvedValue({ ...alt, archiviert: true });
    expect((await PATCH(patch('bearbeiten', { vorlage }))).status).toBe(409);
  });
  it('verwirft ungültige Änderungen', async () => {
    expect((await PATCH(patch('bearbeiten'))).status).toBe(400);
    expect((await PATCH(patch('unbekannt'))).status).toBe(400);
    m.referenzen.mockResolvedValue(false);
    expect((await PATCH(patch('bearbeiten', { vorlage }))).status).toBe(400);
  });
  it('prüft beim Löschen gespeicherte Stände und Archivstatus', async () => {
    m.findOne.mockResolvedValueOnce({ ...alt, archiviert: true }).mockResolvedValueOnce({ _id: id });
    expect((await PATCH(patch('loeschen'))).status).toBe(409);
    expect(m.deleteOne).not.toHaveBeenCalled();
    m.findOne.mockResolvedValueOnce({ ...alt, archiviert: true }).mockResolvedValueOnce(null);
    m.deleteOne.mockResolvedValueOnce({ deletedCount: 0 });
    expect((await PATCH(patch('loeschen'))).status).toBe(409);
    m.findOne.mockResolvedValueOnce({ ...alt, archiviert: true }).mockResolvedValueOnce(null);
    const response = await PATCH(patch('loeschen'));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(m.findOne).toHaveBeenCalledWith({ vereinId: 'a', vorlageId: String(id) }, { session, projection: { _id: 1 } });
    expect(m.deleteOne).toHaveBeenCalledWith({ _id: id, vereinId: 'a', revision: 1, archiviert: true }, { session });
    expect(m.withTransaction).toHaveBeenCalledTimes(3);
  });
  it('gibt bei fehlgeschlagener Löschtransaktion keine internen Fehler preis', async () => {
    m.findOne.mockResolvedValue({ ...alt, archiviert: true });
    m.withTransaction.mockRejectedValueOnce(new Error('interne Datenbankdetails'));
    const response = await PATCH(patch('loeschen'));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ fehler: 'Vorlage konnte nicht gelöscht werden.' });
    expect(m.deleteOne).not.toHaveBeenCalled();
  });
  it('erkennt konkurrierende Änderung atomar', async () => {
    m.updateOne.mockResolvedValue({ matchedCount: 0 });
    expect((await PATCH(patch('archivieren'))).status).toBe(409);
  });
});
