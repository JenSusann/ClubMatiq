import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ find: vi.fn(), set: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: () => ({ findOne: m.find }) }, client: {} }));
vi.mock('../../../src/lib/server/rollenaktivierung', () => ({ setzeRollenaktivierung: m.set }));
import { GET, PATCH } from '../../../src/routes/api/rollen/aktivierung/+server';
const id = '507f1f77bcf86cd799439012';
const admin = { id, vereinId: id, rolle: 'admin' };
const get = (benutzer: unknown = admin) => GET({ locals: { benutzer } } as never);
const patch = (d: unknown, benutzer: unknown = admin) => PATCH({ locals: { benutzer }, request: new Request('https://clubmatiq.test', { method: 'PATCH', body: JSON.stringify(d) }) } as never);
describe('Rollenaktivierung API', () => {
  beforeEach(() => { vi.resetAllMocks(); m.find.mockResolvedValue({ eigeneRollenAktiv: true, rollenSessionsFreigegeben: false }); m.set.mockResolvedValue(undefined); });
  it.each([null, { ...admin, rolle: 'mitglied' }, { ...admin, profilrechte: [] }, { ...admin, vereinId: 'bad' }])('verweigert %j', async b => { expect((await get(b)).status).toBe(403); expect((await patch({ aktiv: true }, b)).status).toBe(403); });
  it('verhindert Caching des Rollenstatus und der Aktivierungsantwort', async () => {
    expect((await get()).headers.get('Cache-Control')).toBe('private, no-store');
    expect((await patch({ aktiv: true })).headers.get('Cache-Control')).toBe('private, no-store');
  });
  it('verweigert isolierte Manipulation der technischen Freigabe', async () => {
    expect((await patch({ rollenSessionsFreigegeben: true })).status).toBe(400);
    expect(m.set).not.toHaveBeenCalled();
  });
  it('liefert Status', async () => { expect(await (await get()).json()).toEqual({ aktiv: true, freigegeben: false }); });
  it('liefert Standardstatus', async () => { m.find.mockResolvedValue({ rollenSessionsFreigegeben: true }); expect(await (await get()).json()).toEqual({ aktiv: false, freigegeben: true }); });
  it('fehlender Verein', async () => { m.find.mockResolvedValue(null); expect((await get()).status).toBe(404); });
  it('DB Fehler', async () => { m.find.mockRejectedValue(new Error()); expect((await get()).status).toBe(500); });
  it.each([null, [], true, {}, { aktiv: 'true' }, { aktiv: true, freigegeben: true }])('verwirft %j', async d => { expect((await patch(d)).status).toBe(400); expect(m.set).not.toHaveBeenCalled(); });
  it.each([true,false])('setzt %s', async aktiv => { expect(await (await patch({ aktiv })).json()).toEqual({ aktiv }); expect(m.set).toHaveBeenCalledWith(expect.anything(), expect.anything(), id, id, aktiv); });
  it.each([['ROLLEN_REFERENZIERT',409],['ROLLEN_ADMIN_ERFORDERLICH',403],['ROLLEN_VEREIN_FEHLT',404],['DB',500]] as const)('Fehler %s', async (code,status) => { m.set.mockRejectedValue(new Error(code)); expect((await patch({ aktiv: false })).status).toBe(status); });
});
