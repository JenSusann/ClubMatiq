import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
const m = vi.hoisted(() => ({ deleteOne: vi.fn(), permission: vi.fn(), findOne: vi.fn(), collection: vi.fn(), find: vi.fn(), toArray: vi.fn() }));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: m.collection } }));
import { GET, DELETE } from '../../src/routes/api/vereinskleider/preiskorrekturen/status/+server';
const event = (id?: string) => ({
  locals: { benutzer: { vereinId: 'verein-a', id: 'admin' } },
  url: new URL('http://localhost/?vereinId=fremd' + (id === undefined ? '' : '&auftragId=' + encodeURIComponent(id)))
}) as unknown as Parameters<typeof GET>[0];
const auftrag = { status: 'vorbereitet', erstelltAm: new Date('2026-12-08'), plan: {
  totalRappen: 900, offen: [{ verkaufId: 'v' }], gutschriften: [] as { verkaufId: string }[] } };
beforeEach(() => {
  vi.resetAllMocks();
  m.permission.mockReturnValue(null);
  m.collection.mockReturnValue({ findOne: m.findOne, find: m.find, deleteOne: m.deleteOne });
  m.find.mockReturnValue({ toArray: m.toArray });
  m.toArray.mockResolvedValue([]);
  m.findOne.mockResolvedValue(auftrag);
});
describe('Preisauftragsstatus API', () => {
  it('verweigert fehlende Berechtigung', async () => {
    m.permission.mockReturnValue(new Response(null, { status: 403 }));
    expect((await GET(event('a'))).status).toBe(403);
    expect(m.collection).not.toHaveBeenCalled();
  });
  it.each([undefined, '', ' ', 'a'.repeat(129)])('verwirft ungültige ID %s', async id => {
    expect((await GET(event(id))).status).toBe(400);
    expect(m.collection).not.toHaveBeenCalled();
  });
  it('liefert vorbereiteten Auftrag nur aus dem Sitzungsverein', async () => {
    const response = await GET(event('a'));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(m.permission).toHaveBeenCalledWith(expect.anything(), 'preiskorrekturen:lesen');
    expect(m.findOne).toHaveBeenCalledWith({ _id: JSON.stringify(['verein-a', 'a']), vereinId: 'verein-a' });
    expect(await response.json()).toMatchObject({ status: 'vorbereitet', totalRappen: 900,
      buchungsplanVorhanden: true, teilweiseVerrechnet: false, gebuchtAm: null, gutschriftIds: [] });
  });
  it('kennzeichnet gemischte Buchung', async () => {
    m.findOne.mockResolvedValue({ ...auftrag, plan: { ...auftrag.plan, gutschriften: [{ verkaufId: 'v' }] } });
    expect(await (await GET(event('a'))).json()).toMatchObject({ teilweiseVerrechnet: true });
  });
  it('kennzeichnet fehlenden Buchungsplan', async () => {
    m.findOne.mockResolvedValue({ ...auftrag, plan: undefined });
    expect(await (await GET(event('a'))).json()).toMatchObject({ buchungsplanVorhanden: false, totalRappen: null });
  });
  it('kennzeichnet leeren Buchungsplan', async () => {
    m.findOne.mockResolvedValue({ ...auftrag, plan: { totalRappen: 0, offen: [], gutschriften: [] } });
    expect(await (await GET(event('a'))).json()).toMatchObject({ buchungsplanVorhanden: false });
  });
  it('liefert gebuchten Auftrag mit Gutschriften', async () => {
    const id = new ObjectId();
    m.findOne.mockResolvedValue({ ...auftrag, status: 'gebucht', gebuchtAm: auftrag.erstelltAm, gutschriftIds: [id.toString()] });
    m.toArray.mockResolvedValue([{ _id: id, rechnungId: 'r', rechnungsnummer: 'R-1', gutschriftnummer: 'GS-1', betrag: 9 }]);
    const response = await GET(event('a'));
    expect(response.status).toBe(200);
    expect(m.collection).toHaveBeenCalledWith('vereinskleider_gutschriften');
    expect(m.find).toHaveBeenCalledWith({ vereinId: 'verein-a', preiskorrekturAuftragId: 'a', _id: { $in: [id] } });
    expect(await response.json()).toMatchObject({ status: 'gebucht', gebuchtAm: auftrag.erstelltAm.toISOString(), gutschriftIds: [id.toString()], gutschriften: [{ id: id.toString(), rechnungId: 'r', rechnungsnummer: 'R-1', gutschriftnummer: 'GS-1', betrag: 9 }] });
  });
  it.each([{ ids: ['ungueltig'] }, { ids: [123] }, { ids: Array.from({ length: 5001 }, () => '507f1f77bcf86cd799439011') }])('verwirft beschädigte oder übergrosse Gutschriftenreferenzen', async ({ ids }) => {
    m.findOne.mockResolvedValue({ ...auftrag, gutschriftIds: ids });
    const response = await GET(event('a'));
    expect(response.status).toBe(409);
    expect(m.find).not.toHaveBeenCalled();
  });
  it('meldet fehlenden oder fremden Auftrag', async () => {
    m.findOne.mockResolvedValue(null);
    expect((await GET(event('a'))).status).toBe(404);
  });
  it('verbirgt interne Datenbankfehler', async () => {
    m.findOne.mockRejectedValue(new Error('intern'));
    const response = await GET(event('a'));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ fehler: 'Auftragsstatus konnte nicht geladen werden.' });
  });
});

describe('Preisauftrag löschen', () => {
  it('verweigert fehlende Berechtigung', async () => {
    m.permission.mockReturnValue(new Response(null, { status: 403 }));
    expect((await DELETE(event('a'))).status).toBe(403);
    expect(m.deleteOne).not.toHaveBeenCalled();
  });
  it.each([undefined, '', ' ', 'a'.repeat(129)])('verwirft ungültige ID %s', async id => {
    expect((await DELETE(event(id))).status).toBe(400);
    expect(m.deleteOne).not.toHaveBeenCalled();
  });
  it('löscht atomar nur vorbereiteten Auftrag des Sitzungsvereins', async () => {
    m.deleteOne.mockResolvedValue({ deletedCount: 1 });
    const r = await DELETE(event('a'));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ geloescht: true });
    expect(m.deleteOne).toHaveBeenCalledWith({ _id: JSON.stringify(['verein-a','a']), vereinId: 'verein-a', status: 'vorbereitet' });
  });
  it('verweigert gebuchte, fremde oder fehlende Aufträge', async () => {
    m.deleteOne.mockResolvedValue({ deletedCount: 0 });
    expect((await DELETE(event('a'))).status).toBe(409);
  });
  it('verbirgt Datenbankfehler', async () => {
    m.deleteOne.mockRejectedValue(new Error('intern'));
    expect((await DELETE(event('a'))).status).toBe(500);
  });
});
