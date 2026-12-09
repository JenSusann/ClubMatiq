import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
const m = vi.hoisted(() => ({ permission: vi.fn(), collection: vi.fn(), find: vi.fn(), sort: vi.fn(), limit: vi.fn(), toArray: vi.fn(), findOne: vi.fn(), insertOne: vi.fn(), updateOne: vi.fn(), referenzen: vi.fn() }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: m.collection } }));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
vi.mock('../../src/lib/server/kleiderbestellformular-referenzen', () => ({ pruefeFormularReferenzen: m.referenzen }));
import { GET, POST, PATCH } from '../../src/routes/api/vereinskleider/bestellformulare/+server';
const id = new ObjectId();
const vorlage = { titel: 'Bestellung', abschnitte: [] };
const alt = { ...vorlage, _id: id, vereinId: 'a', revision: 1, archiviert: false };
const event = (body: unknown = {}) => ({ locals: { benutzer: { id: 'u', vereinId: 'a' } }, request: new Request('http://localhost', { method: 'POST', body: JSON.stringify(body) }) }) as unknown as Parameters<typeof POST>[0];
const patch = (aktion: string, extra = {}) => event({ id: id.toString(), revision: 1, aktion, ...extra });
beforeEach(() => {
  vi.resetAllMocks();
  m.permission.mockReturnValue(null);
  m.collection.mockReturnValue({ find: m.find, findOne: m.findOne, insertOne: m.insertOne, updateOne: m.updateOne });
  m.find.mockReturnValue({ sort: m.sort });
  m.sort.mockReturnValue({ limit: m.limit });
  m.limit.mockReturnValue({ toArray: m.toArray });
  m.toArray.mockResolvedValue([alt]);
  m.findOne.mockResolvedValue(alt);
  m.insertOne.mockResolvedValue({ insertedId: id });
  m.updateOne.mockResolvedValue({ matchedCount: 1 });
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
    expect(m.find).toHaveBeenCalledWith({ vereinId: 'a' });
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
    expect(m.findOne).toHaveBeenCalledWith({ _id: id, vereinId: 'a' });
  });
  it('erkennt veraltete Revision', async () => {
    expect((await PATCH(patch('archivieren', { revision: 2 }))).status).toBe(409);
  });
  it('dupliziert ohne alte ID', async () => {
    expect((await PATCH(patch('duplizieren'))).status).toBe(201);
    const kopie = m.insertOne.mock.calls[0][0];
    expect(kopie).toMatchObject({ titel: 'Bestellung (Kopie)', revision: 1, archiviert: false });
    expect(kopie).not.toHaveProperty('_id');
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
  it('erkennt konkurrierende Änderung atomar', async () => {
    m.updateOne.mockResolvedValue({ matchedCount: 0 });
    expect((await PATCH(patch('archivieren'))).status).toBe(409);
  });
});
