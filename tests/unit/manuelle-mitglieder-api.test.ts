import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({
  permission: vi.fn(), find: vi.fn(), insertOne: vi.fn(), updateOne: vi.fn(), findOne: vi.fn()
}));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: mocks.permission }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: () => ({
  find: mocks.find, insertOne: mocks.insertOne, updateOne: mocks.updateOne, findOne: mocks.findOne
}) } }));
import { GET, POST, PATCH } from '../../src/routes/api/mitglieder/+server';

const id = '507f1f77bcf86cd799439011';
const event = (body: unknown) => ({
  locals: { benutzer: { vereinId: 'verein-a', id } },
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

describe('Manuelle Erstbezugsänderung', () => {
  const anspruch = { _id: 'r1', name: 'T-Shirt', anspruchsgruppe: 'shirt', rabattart: 'fixpreis', maximaleMenge: 1 };
  const aenderung = (beansprucht: boolean) => event({ id, erstbezug: { id: 'gruppe:shirt', beansprucht } });
  function vorbereiten(ids: string[] = []) {
    mocks.findOne.mockResolvedValueOnce({ _id: id, vereinId: 'verein-a', aktiv: true, herkunft: 'manuell', erstbezugsRabattIds: ids });
    mocks.find.mockReturnValueOnce({ toArray: async () => [anspruch] });
    mocks.findOne.mockResolvedValue(null);
  }
  it('markiert einen verfügbaren Anspruch ohne Verkauf', async () => {
    vorbereiten();
    expect((await PATCH(aenderung(true))).status).toBe(200);
    expect(mocks.updateOne).toHaveBeenCalledWith(expect.objectContaining({ vereinId: 'verein-a', erstbezugsRabattIds: [] }), expect.objectContaining({
      $set: { erstbezugsRabattIds: ['gruppe:shirt'] },
      $push: { erstbezugsAenderungen: expect.objectContaining({ beansprucht: true, anspruch: 'gruppe:shirt', datum: expect.any(Date), benutzer: id }) }
    }));
  });
  it('gibt einen historischen Anspruch frei und erhält andere Ansprüche', async () => {
    vorbereiten(['r1', 'anderer']);
    expect((await PATCH(aenderung(false))).status).toBe(200);
    expect(mocks.updateOne).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ $set: { erstbezugsRabattIds: ['anderer'] } }));
  });
  it('verhindert doppelte Beanspruchung', async () => {
    vorbereiten(['gruppe:shirt']);
    await expect(PATCH(aenderung(true))).rejects.toMatchObject({ status: 409 });
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
  it('blockiert Freigabe bei bestehendem Verkauf', async () => {
    vorbereiten(['gruppe:shirt']);
    mocks.findOne.mockResolvedValue({ _id: 'verkauf' });
    await expect(PATCH(aenderung(false))).rejects.toMatchObject({ status: 409 });
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
  it('blockiert Freigabe eines Verkaufs auch mit grossgeschriebener Mitglieder-ID', async () => {
    vorbereiten(['gruppe:shirt']);
    mocks.findOne.mockImplementation(async (filter) => filter.mitgliedId === id ? { _id: 'verkauf' } : null);
    await expect(PATCH(event({ id: id.toUpperCase(), erstbezug: { id: 'gruppe:shirt', beansprucht: false } }))).rejects.toMatchObject({ status: 409 });
    expect(mocks.findOne).toHaveBeenLastCalledWith(expect.objectContaining({ vereinId: 'verein-a', mitgliedId: id }));
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
  it('erkennt parallele Änderungen', async () => {
    vorbereiten();
    mocks.updateOne.mockResolvedValue({ matchedCount: 0 });
    await expect(PATCH(aenderung(true))).rejects.toMatchObject({ status: 409 });
  });
  it('verweigert Zugriff auf fremde Mitglieder', async () => {
    mocks.findOne.mockResolvedValue(null);
    await expect(PATCH(aenderung(true))).rejects.toMatchObject({ status: 404 });
    expect(mocks.findOne).toHaveBeenCalledWith(expect.objectContaining({ vereinId: 'verein-a' }));
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
});

describe('Erstbezugsübersicht', () => {
  it('zeigt historische Verkaufsreferenz und manuelles Bezugsdatum mit Statusfilter', async () => {
    const datum = new Date('2026-11-01T10:00:00Z');
    const regel = { _id: 'r1', name: 'Shirt', anspruchsgruppe: 'shirt', rabattart: 'fixpreis', maximaleMenge: 1 };
    const basis = { vorname: 'Anna', nachname: 'Muster', aktiv: true, erstbezugsRabattIds: ['gruppe:shirt'] };
    const zweitesId = '507f1f77bcf86cd799439012';
    const mitglieder = [
      { ...basis, _id: id },
      { ...basis, _id: zweitesId, herkunft: 'manuell', erstbezugsAenderungen: [{ anspruch: 'gruppe:shirt', beansprucht: true, datum }] },
      { ...basis, _id: '507f1f77bcf86cd799439013', erstbezugsRabattIds: [] }
    ];
    mocks.find.mockReturnValueOnce({ sort: () => ({ limit: () => ({ toArray: async () => mitglieder }) }) })
      .mockReturnValueOnce({ toArray: async () => [regel] })
      .mockReturnValueOnce({ toArray: async () => [] })
      .mockReturnValueOnce({ sort: () => ({ toArray: async () => [{ _id: 'verkauf1', mitgliedId: id, erstbezugsIds: ['gruppe:shirt'], erstelltAm: datum }] }) });
    const response = await GET({ locals: { benutzer: { vereinId: 'verein-a', id } }, url: new URL('http://localhost/api/mitglieder?erstbezug=1&erstbezugsstatus=beansprucht') } as unknown as Parameters<typeof GET>[0]);
    const result = await response.json();
    expect(result).toHaveLength(2);
    expect(result[0].erstbezugsstatus[0]).toMatchObject({ status: 'beansprucht', verkaufsId: 'verkauf1', bezugsdatum: datum.toISOString() });
    expect(result[1].erstbezugsstatus[0]).toMatchObject({ status: 'beansprucht', verkaufsId: null, bezugsdatum: datum.toISOString() });
  });
});
