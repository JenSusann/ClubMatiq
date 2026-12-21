import { describe, it, expect, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ collection: vi.fn(), find: vi.fn(), sort: vi.fn(), toArray: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: mocks.collection } }));
import { GET, POST, PATCH, DELETE } from '../../../src/routes/api/lieferanten/+server';
import { GET as mitglieder } from '../../../src/routes/api/vereinskleider/mitglieder/+server';
const event = (rechte: string[]) => ({ locals: { benutzer: { rolle: 'admin', vereinId: 'v1' }, effektiveBerechtigungen: rechte }, url: new URL('http://localhost/?suche=Anna') }) as never;
describe('Explizite Profilrechte bei Lieferanten und Mitgliedern', () => {
  it('verweigert alle Zugriffe ohne Rechte trotz Standardrollen-Fallback', async () => {
    mocks.collection.mockClear();
    for (const handler of [GET, POST, PATCH, DELETE, mitglieder]) expect((await handler(event([]))).status).toBe(403);
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it('gibt bei Inventarleserecht nur Lieferanten-ID und Name aus', async () => {
    mocks.collection.mockReturnValue({ find: mocks.find });
    mocks.find.mockReturnValue({ sort: mocks.sort });
    mocks.sort.mockReturnValue({ toArray: mocks.toArray });
    mocks.toArray.mockResolvedValue([{ _id: 'id', name: 'Test', email: 'intern@example.ch' }]);
    const antwort = await GET(event(['inventar:lesen']));
    expect(await antwort.json()).toEqual([{ _id: 'id', name: 'Test' }]);
    expect(antwort.headers.get('Cache-Control')).toBe('private, no-store');
    expect(mocks.find).toHaveBeenCalledWith({ vereinId: 'v1' }, { projection: { _id: 1, name: 1 } });
  });
  it('gibt bei reinem Finanzleserecht keine Riegen oder Rabattdaten aus', async () => {
    mocks.collection.mockClear();
    mocks.toArray.mockResolvedValue([{ _id: 'id', vorname: 'Anna', nachname: 'Test', clubdeskId: '1', erstbezugsRabattIds: ['intern'] }]);
    const response = await mitglieder(event(['finanzen:lesen']));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([{ _id: 'id', vorname: 'Anna', nachname: 'Test', clubdeskId: '1', anzeigename: 'Anna Test', status: '' }]);
    expect(mocks.collection).toHaveBeenCalledTimes(1);
  });
});
