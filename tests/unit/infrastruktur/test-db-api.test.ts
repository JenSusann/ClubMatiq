import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ command: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { command: m.command } }));
import { GET } from '../../../src/routes/api/test-db/+server';
const admin = { locals: { benutzer: { rolle: 'admin' } } } as Parameters<typeof GET>[0];
beforeEach(() => vi.clearAllMocks());
describe('GET /api/test-db', () => {
  it.each([{ benutzer: null, status: 401 }, { benutzer: { rolle: 'mitglied' }, status: 403 }, { benutzer: { rolle: 'admin', profilrechte: [] }, status: 403 }])('verweigert Diagnose ohne Standardadmin %j', async ({ benutzer, status }) => {
    expect((await GET({ locals: { benutzer } } as Parameters<typeof GET>[0])).status).toBe(status);
    expect(m.command).not.toHaveBeenCalled();
  });
  it('bestätigt funktionierende Verbindung', async () => { m.command.mockResolvedValue({ ok: 1 }); const r = await GET(admin); expect(r.status).toBe(200); expect(await r.json()).toEqual({ erfolg: true, nachricht: 'ClubMatiq ist mit MongoDB verbunden!' }); expect(m.command).toHaveBeenCalledWith({ ping: 1 }); });
  it('meldet fehlgeschlagene Verbindung', async () => { m.command.mockRejectedValue(new Error('offline')); const r = await GET(admin); expect(r.status).toBe(500); expect(await r.json()).toEqual({ erfolg: false, nachricht: 'MongoDB-Verbindung fehlgeschlagen.' }); });
});
