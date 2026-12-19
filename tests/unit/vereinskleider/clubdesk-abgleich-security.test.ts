import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ updateOne: vi.fn(), findOne: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({
  db: { collection: () => ({ updateOne: m.updateOne, findOne: m.findOne }) }
}));
import { PATCH } from '../../../src/routes/api/vereinskleider/clubdesk-abgleich/+server';

const id = '507f1f77bcf86cd799439011';
const vereinId = '507f191e810c19729de860ea';
const event = (referenz: string, benutzer: unknown = { id, vereinId, rolle: 'admin' }) => ({
  locals: { benutzer },
  request: new Request('http://localhost/api/vereinskleider/clubdesk-abgleich', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ typ: 'rechnung', id, datum: '2026-12-16', referenz })
  })
}) as never;

beforeEach(() => {
  vi.resetAllMocks();
  m.updateOne.mockResolvedValue({ modifiedCount: 1 });
});

describe('ClubDesk-Buchungsabgleich – Sicherheitsvalidierung', () => {
  it.each(['', ' ', '\t\n', 'x'.repeat(121)])('verweigert leere oder überlange Referenz %j vor Datenbankzugriff', async referenz => {
    expect((await PATCH(event(referenz))).status).toBe(400);
    expect(m.updateOne).not.toHaveBeenCalled();
  });

  it.each([{ typ: ['rechnung'] }, { typ: ['gutschrift'] }, { typ: 1 }, { typ: null }, { typ: { typ: 'rechnung' } }])('verweigert typfremde Belegart %j', async ({ typ }) => {
    const ctx = event('CD-2026-1') as Parameters<typeof PATCH>[0];
    const body = { typ, id, datum: '2026-12-16', referenz: 'CD-2026-1' };
    const response = await PATCH({ ...ctx, request: new Request('http://localhost', { method: 'PATCH', body: JSON.stringify(body) }) });
    expect(response.status).toBe(400);
    expect(m.updateOne).not.toHaveBeenCalled();
  });

  it('verweigert anonyme Zugriffe', async () => {
    expect((await PATCH(event('CD-2026-1', null))).status).toBe(401);
    expect(m.updateOne).not.toHaveBeenCalled();
  });

  it('schreibt nur mit Vereinsfilter und normalisierter Referenz', async () => {
    expect((await PATCH(event('  CD-2026-1  '))).status).toBe(200);
    expect(m.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({ vereinId, clubdeskVerbuchung: { $exists: false } }),
      expect.objectContaining({ $set: expect.objectContaining({ clubdeskVerbuchung: expect.objectContaining({ referenz: 'CD-2026-1' }) }) })
    );
  });
});
