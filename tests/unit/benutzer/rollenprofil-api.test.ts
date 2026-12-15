import { describe, it, expect, vi, beforeEach } from 'vitest';
const m = vi.hoisted(() => ({ findOne: vi.fn(), profil: vi.fn(), standard: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: () => ({ findOne: m.findOne }) }, client: {} }));
vi.mock('../../../src/lib/server/rollenzuweisung', () => ({ weiseBenutzerProfilZu: m.profil, weiseStandardrolleZu: m.standard }));
import { PATCH } from '../../../src/routes/api/benutzer/[id]/rollenprofil/+server';
const id = '507f1f77bcf86cd799439012';
const admin = { id, vereinId: id, rolle: 'admin' };
const run = (body: unknown, benutzer: unknown = admin) => PATCH({ locals: { benutzer }, params: { id }, request: new Request('http://localhost/api/benutzer/x/rollenprofil', { method: 'PATCH', body: JSON.stringify(body) }) } as never);
describe('Profilzuweisungs-API', () => {
  beforeEach(() => { vi.resetAllMocks(); m.findOne.mockResolvedValue({}); m.profil.mockResolvedValue({ rolle: 'mitglied', rollenprofilId: id }); m.standard.mockResolvedValue({ rolle: 'leiter', rollenprofilId: null }); });
  it('verweigert anonyme Anfragen', async () => { expect((await run({}, null)).status).toBe(401); });
  it('verweigert Mitglieder', async () => { expect((await run({}, { ...admin, rolle: 'mitglied' })).status).toBe(403); });
  it('verweigert Profilrechte mit administrativer Basis', async () => { expect((await run({}, { ...admin, profilrechte: ['benutzer:verwalten'] })).status).toBe(403); });
  it.each([{ body: null }, { body: [] }, { body: 'x' }, { body: {} }, { body: { rolle: 'leiter', rollenprofilId: id } }])('verwirft Eingabe %j', async ({ body }) => { expect((await run(body)).status).toBe(400); expect(m.findOne).not.toHaveBeenCalled(); });
  it('verwirft fehlerhaftes JSON', async () => { const r = await PATCH({ locals: { benutzer: admin }, params: { id }, request: new Request('http://localhost', { method: 'PATCH', body: '{' }) } as never); expect(r.status).toBe(400); });
  it('verweigert fehlende Freigabe', async () => { m.findOne.mockResolvedValue(null); expect((await run({ rollenprofilId: id })).status).toBe(403); expect(m.profil).not.toHaveBeenCalled(); });
  it('weist Profil zu', async () => { expect((await run({ rollenprofilId: id })).status).toBe(200); expect(m.profil).toHaveBeenCalledWith(expect.anything(), expect.anything(), id, id, id, id); });
  it('erlaubt Rückwechsel auch ohne Sessionfreigabe', async () => { m.findOne.mockResolvedValue(null); expect((await run({ rolle: 'leiter' })).status).toBe(200); expect(m.standard).toHaveBeenCalled(); });
  it('verhindert Caching beider Zuweisungsantworten', async () => {
    expect((await run({ rollenprofilId: id })).headers.get('Cache-Control')).toBe('private, no-store');
    expect((await run({ rolle: 'leiter' })).headers.get('Cache-Control')).toBe('private, no-store');
  });
  it('wechselt Standardrolle', async () => { expect((await run({ rolle: 'leiter' })).status).toBe(200); expect(m.standard).toHaveBeenCalled(); });
  it('verwirft unbekanntes Feld', async () => { expect((await run({ fremd: true })).status).toBe(400); });
  it.each([{ code: 'ROLLEN_DEAKTIVIERT', status: 403 }, { code: 'ROLLEN_ADMIN_ERFORDERLICH', status: 403 }, { code: 'ROLLEN_ZIEL_UNGUELTIG', status: 400 }, { code: 'ROLLEN_REFERENZ_UNGUELTIG', status: 400 }, { code: 'DB', status: 500 }])('übersetzt Fehler %j', async ({ code, status }) => { m.profil.mockRejectedValue(new Error(code)); expect((await run({ rollenprofilId: id })).status).toBe(status); });
  it('behandelt unbekannte Fehler', async () => { m.profil.mockRejectedValue(null); expect((await run({ rollenprofilId: id })).status).toBe(500); });
});
