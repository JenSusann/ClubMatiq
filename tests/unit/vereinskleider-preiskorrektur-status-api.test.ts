import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ permission: vi.fn(), findOne: vi.fn(), collection: vi.fn() }));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: m.collection } }));
import { GET } from '../../src/routes/api/vereinskleider/preiskorrekturen/status/+server';
const event = (id?: string) => ({
  locals: { benutzer: { vereinId: 'verein-a', id: 'admin' } },
  url: new URL('http://localhost/?vereinId=fremd' + (id === undefined ? '' : '&auftragId=' + encodeURIComponent(id)))
}) as unknown as Parameters<typeof GET>[0];
const auftrag = { status: 'vorbereitet', erstelltAm: new Date('2026-12-08'), plan: {
  totalRappen: 900, offen: [{ verkaufId: 'v' }], gutschriften: [] as { verkaufId: string }[] } };
beforeEach(() => {
  vi.resetAllMocks();
  m.permission.mockReturnValue(null);
  m.collection.mockReturnValue({ findOne: m.findOne });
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
    expect(m.permission).toHaveBeenCalledWith(expect.anything(), 'finanzen:verwalten');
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
    m.findOne.mockResolvedValue({ ...auftrag, status: 'gebucht', gebuchtAm: auftrag.erstelltAm, gutschriftIds: ['gs'] });
    expect(await (await GET(event('a'))).json()).toMatchObject({ status: 'gebucht', gebuchtAm: auftrag.erstelltAm.toISOString(), gutschriftIds: ['gs'] });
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
