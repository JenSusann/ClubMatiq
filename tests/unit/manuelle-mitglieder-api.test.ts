import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({
  permission: vi.fn(), find: vi.fn(), insertOne: vi.fn(), updateOne: vi.fn(), findOne: vi.fn()
}));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: mocks.permission }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: () => ({
  find: mocks.find, insertOne: mocks.insertOne, updateOne: mocks.updateOne, findOne: mocks.findOne
}) } }));
import { POST, PATCH } from '../../src/routes/api/mitglieder/+server';

const id = '507f1f77bcf86cd799439011';
const event = (body: unknown) => ({
  locals: { benutzer: { vereinId: 'verein-a', _id: id } },
  request: new Request('http://localhost/api/mitglieder', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  })
}) as unknown as Parameters<typeof POST>[0];
const person = { vorname: 'Anna', nachname: 'Muster', riegen: [] };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.permission.mockReturnValue(undefined);
  mocks.find.mockImplementation(() => ({ limit: () => ({ toArray: async () => [] }), toArray: async () => [] }));
  mocks.insertOne.mockResolvedValue({ insertedId: id });
  mocks.updateOne.mockResolvedValue({ matchedCount: 1 });
});

describe('Manuelle Mitglieder API', () => {
  it('verweigert Anlage ohne Berechtigung', async () => {
    mocks.permission.mockReturnValue(new Response(null, { status: 403 }));
    expect((await POST(event(person))).status).toBe(403);
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });
  it('speichert ausschliesslich im eigenen Verein ohne ClubDesk-ID', async () => {
    expect((await POST(event({ ...person, vereinId: 'fremd', clubdeskId: '123' }))).status).toBe(201);
    expect(mocks.insertOne).toHaveBeenCalledWith(expect.objectContaining({ vereinId: 'verein-a', herkunft: 'manuell', aktiv: true }));
    expect(mocks.insertOne.mock.calls[0][0]).not.toHaveProperty('clubdeskId');
  });
  it('verlangt Dublettenbestätigung vor Speicherung', async () => {
    mocks.find.mockImplementation(() => ({ toArray: async () => [], limit: () => ({ toArray: async () => [{ _id: id }] }) }));
    expect((await POST(event(person))).status).toBe(409);
    expect(mocks.insertOne).not.toHaveBeenCalled();
    expect((await POST(event({ ...person, dublettenBestaetigt: true }))).status).toBe(201);
  });
  it('verwirft ungültige Riegen', async () => {
    await expect(POST(event({ ...person, riegen: ['fremd'] }))).rejects.toMatchObject({ status: 400 });
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });
  it('beschränkt Statusänderungen auf eigene manuelle Mitglieder', async () => {
    expect((await PATCH(event({ id, aktiv: false }))).status).toBe(200);
    expect(mocks.updateOne).toHaveBeenCalledWith(expect.objectContaining({ vereinId: 'verein-a', herkunft: 'manuell' }), { $set: { aktiv: false } });
  });
  it('verweigert Änderung fremder oder nicht manueller Mitglieder', async () => {
    mocks.updateOne.mockResolvedValue({ matchedCount: 0 });
    await expect(PATCH(event({ id, aktiv: false }))).rejects.toMatchObject({ status: 404 });
  });
  it('verweigert Erstbezugsänderung ohne Berechtigung', async () => {
    mocks.permission.mockReturnValue(new Response(null, { status: 403 }));
    expect((await PATCH(event({ id, erstbezug: { id: 'gruppe:shirt', beansprucht: true } }))).status).toBe(403);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
});
