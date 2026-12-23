vi.mock('../../../src/lib/server/auth-limit', () => ({ oeffentlicheAnfrageErlaubt: vi.fn(async () => true), einladungsVersandErlaubt: vi.fn(async () => true) }));
import { describe, it, expect, vi, beforeEach } from 'vitest';
const m = vi.hoisted(() => ({ findOne: vi.fn(), updateOne: vi.fn(), insertOne: vi.fn(), endSession: vi.fn() }));
vi.mock('argon2', () => ({ hash: async () => 'hash', argon2id: 2 }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: () => m }, client: { startSession: () => ({ withTransaction: async (fn: () => Promise<void>) => fn(), endSession: m.endSession }) } }));
import { POST } from '../../../src/routes/api/einladung/+server';
describe('Profil-Einladungen im Übergang', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it.each([{ rollenprofilId: '507f1f77bcf86cd799439012' }, { rollenprofilIds: [] }, { rollenprofilId: null, rollenprofilIds: ['x'] }])('verhindert Standardrollen-Fallback %j', async profil => {
    m.findOne.mockResolvedValue({ ...profil, rolle: 'admin' });
    const r = await POST({ request: new Request('http://localhost/api/einladung', { method: 'POST', body: JSON.stringify({ token: 'a'.repeat(64), passwort: 'Startpasswort123' }) }) } as never);
    expect(r.status).toBe(410);
    expect(m.updateOne).not.toHaveBeenCalled();
    expect(m.insertOne).not.toHaveBeenCalled();
    expect(m.endSession).toHaveBeenCalled();
  });
});
