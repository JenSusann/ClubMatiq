vi.mock('../../../src/lib/server/auth-limit', () => ({ oeffentlicheAnfrageErlaubt: vi.fn(async () => true), einladungsVersandErlaubt: vi.fn(async () => true) }));
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
const m = vi.hoisted(() => ({ findOne: vi.fn(), updateOne: vi.fn(), insertOne: vi.fn(), send: vi.fn(), validate: vi.fn(), transaction: vi.fn(), endSession: vi.fn(), audit: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: () => ({ findOne: m.findOne, updateOne: m.updateOne, insertOne: m.insertOne }) }, client: { startSession: () => ({ withTransaction: (fn: () => unknown) => fn(), endSession: m.endSession }) } }));
vi.mock('../../../src/lib/server/rollentransaktion', () => ({ mitRollenTransaktion: m.transaction }));
vi.mock('../../../src/lib/server/rollenzuweisung', () => ({ protokolliereZuweisung: m.audit, pruefeProfilzuweisung: m.validate, profilZuweisungsfelder: (id: string) => ({ rolle: 'mitglied', rollenprofilId: id }) }));
vi.mock('../../../src/lib/server/email', () => ({ versendeEinladung: m.send }));
vi.mock('argon2', () => ({ hash: async () => 'hash', argon2id: 2 }));
import { POST as invite } from '../../../src/routes/api/benutzer/einladen/+server';
import { GET as inspect, POST as accept } from '../../../src/routes/api/einladung/+server';
const id = '507f1f77bcf86cd799439012';
const admin = { id, vereinId: id, rolle: 'admin' };
const body = { vorname: 'Ada', nachname: 'Test', email: 'ada@example.ch', rolle: 'mitglied', rollenprofilId: id };
const req = (data: unknown) => new Request('https://clubmatiq.test/api/einladung', { method: 'POST', body: JSON.stringify(data) });
const create = (data: unknown = body) => invite({ locals: { benutzer: admin }, request: req(data) } as never);
const redeem = () => accept({ request: req({ token: 'a'.repeat(64), passwort: 'Startpasswort123' }) } as never);
describe('Profil-Einladungen', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.findOne.mockResolvedValue(null);
    m.updateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });
    m.insertOne.mockResolvedValue({ insertedId: new ObjectId(id) });
    m.send.mockResolvedValue({ id: 'mail' });
    m.validate.mockResolvedValue(id);
    m.transaction.mockImplementation(async (_c, _d, _v, _a, fn) => fn({}));
  });
  it('speichert und versendet freigegebene Profileinladung', async () => {
    m.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce({ name: 'TV' }).mockResolvedValueOnce({});
    expect((await create()).status).toBe(201);
    expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({ rollenprofilId: id, rolle: 'mitglied', vereinId: id }), expect.any(Object));
    expect(m.findOne).toHaveBeenCalledWith({ vereinId: id, email: body.email }, { session: expect.any(Object) });
    expect(m.findOne).not.toHaveBeenCalledWith({ email: body.email }, { session: expect.any(Object) });
    expect(m.send).toHaveBeenCalledOnce();
  });
  it.each([0, 1])('verweigert parallelen Konflikt innerhalb der Transaktion %s', async position => {
    m.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce({ name: 'TV' }).mockResolvedValueOnce({});
    if (position === 1) m.findOne.mockResolvedValueOnce(null);
    m.findOne.mockResolvedValueOnce({ email: body.email });
    expect((await create()).status).toBe(409);
    expect(m.insertOne).not.toHaveBeenCalled();
    expect(m.send).not.toHaveBeenCalled();
  });
  it('verweigert fehlende Freigabe', async () => {
    expect((await create()).status).toBe(400);
    expect(m.insertOne).not.toHaveBeenCalled();
    expect(m.send).not.toHaveBeenCalled();
  });
  it.each(['ROLLEN_ADMIN_ERFORDERLICH', 'ROLLEN_REFERENZ_UNGUELTIG'])('verweigert %s', async code => {
    m.transaction.mockRejectedValue(new Error(code));
    expect((await create()).status).toBe(400);
  });
  it('verwirft fehlerhafte Profil-ID', async () => { expect((await create({ ...body, rollenprofilId: 'bad' })).status).toBe(400); });
  const stored = { ...body, vereinId: id, _id: new ObjectId(id) };
  it('übernimmt Profil bei Annahme', async () => {
    m.findOne.mockResolvedValueOnce(stored);
    const response = await redeem();
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(m.audit).toHaveBeenCalledWith(expect.any(Object), expect.any(Object), id, id, id, null, { rolle: 'mitglied', rollenprofilId: id });
    expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({ rollenprofilId: id, rolle: 'mitglied' }), expect.any(Object));
  });
  it('verhindert Caching personenbezogener Einladungsdaten', async () => {
    m.findOne.mockResolvedValueOnce(stored).mockResolvedValueOnce({ _id: new ObjectId(id) });
    const response = await inspect({ url: new URL('https://clubmatiq.test/api/einladung?token=' + 'a'.repeat(64)) } as never);
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  });
  it('meldet fehlgeschlagene Audit-Speicherung nicht als erfolgreiche Annahme', async () => {
    m.findOne.mockResolvedValueOnce(stored);
    m.audit.mockRejectedValueOnce(new Error('Audit fehlgeschlagen'));
    expect((await redeem()).status).toBe(500);
    expect(m.endSession).toHaveBeenCalledOnce();
  });
  it.each([{ rolle: 'admin' }, { rolle: 'unbekannt' }, { vereinId: 'bad' }, { rollenprofilIds: [] }])('verweigert inkonsistente Einladung %j', async patch => {
    m.findOne.mockResolvedValueOnce({ ...stored, ...patch });
    expect((await redeem()).status).toBe(410);
    expect(m.insertOne).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
  });
  it('meldet konkurrierende Kontoanlage als Konflikt', async () => {
    m.findOne.mockResolvedValueOnce(stored);
    m.insertOne.mockRejectedValueOnce({ code: 11000 });
    expect((await redeem()).status).toBe(409);
  });
  it('verweigert deaktivierte Profile', async () => {
    m.findOne.mockResolvedValueOnce(stored); m.updateOne.mockResolvedValueOnce({ matchedCount: 0 });
    expect((await redeem()).status).toBe(410);
  });
  it('verweigert gelöschte Profile', async () => {
    m.findOne.mockResolvedValueOnce(stored); m.validate.mockRejectedValue(new Error('ROLLEN_REFERENZ_UNGUELTIG'));
    expect((await redeem()).status).toBe(410);
  });
});
