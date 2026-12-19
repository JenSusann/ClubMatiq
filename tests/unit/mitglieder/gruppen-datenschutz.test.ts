import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ collection: vi.fn(), find: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: m.collection } }));
import { GET as riegen } from '../../../src/routes/api/riegen/+server';
import { GET as zuordnungen } from '../../../src/routes/api/gruppenzuordnungen/+server';
import { GET as gruppen } from '../../../src/routes/api/gruppenzuordnungen/gruppen/+server';

const administrativ = { locals: { benutzer: { rolle: 'admin', vereinId: 'verein-a' } } } as never;
const mitglied = { locals: { benutzer: { rolle: 'mitglied', vereinId: 'verein-a' } } } as never;

beforeEach(() => {
  vi.resetAllMocks();
  m.collection.mockReturnValue({ find: m.find });
});

describe('Security-Audit – Riegen und Gruppenzuordnungen', () => {
  it.each([riegen, zuordnungen, gruppen])('verweigert normalen Mitgliedern den Zugriff vor der Datenbankabfrage', async (get) => {
    expect((await get(mitglied)).status).toBe(403);
    expect(m.collection).not.toHaveBeenCalled();
  });
  it('gibt Riegen ohne unbekannte Datenbankfelder aus und verhindert Caching', async () => {
    const r = { _id: 'r1', name: 'Aktive', aktiv: true, intern: 'Testwert' };
    m.find.mockReturnValue({ sort: () => ({ toArray: async () => [r] }) });
    const antwort = await riegen(administrativ);
    expect(antwort.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await antwort.json()).toEqual([{ _id: 'r1', name: 'Aktive', aktiv: true }]);
    expect(m.find).toHaveBeenCalledWith({ vereinId: 'verein-a' });
  });
  it('gibt Gruppenzuordnungen ohne unbekannte Datenbankfelder aus', async () => {
    const z = { _id: 'z1', gruppe: 'Aktive', funktion: null, riegeId: 'r1', intern: 'Testwert' };
    m.find.mockReturnValue({ sort: () => ({ toArray: async () => [z] }) });
    const antwort = await zuordnungen(administrativ);
    expect(await antwort.json()).toEqual([{ _id: 'z1', gruppe: 'Aktive', funktion: null, riegeId: 'r1' }]);
    expect(m.find).toHaveBeenCalledWith({ vereinId: 'verein-a' });
  });
  it('gibt nur Gruppe und Funktion aus aktiven eigenen ClubDesk-Mitgliedern aus', async () => {
    m.find.mockReturnValue({ toArray: async () => [{ clubdeskGruppendetails: [{ gruppe: 'Aktive', funktion: 'Leitung', intern: 'Testwert' }] }] });
    const antwort = await gruppen(administrativ);
    expect(await antwort.json()).toEqual([{ gruppe: 'Aktive', funktion: 'Leitung' }]);
    expect(m.find).toHaveBeenCalledWith({ vereinId: 'verein-a', aktiv: true }, { projection: { clubdeskHauptgruppe: 1, clubdeskGruppen: 1, clubdeskGruppendetails: 1 } });
  });
});
