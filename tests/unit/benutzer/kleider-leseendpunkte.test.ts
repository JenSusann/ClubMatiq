import { describe, it, expect, vi, beforeEach } from 'vitest';
const mocks = vi.hoisted(() => ({
  collection: vi.fn(), find: vi.fn(), project: vi.fn(), sort: vi.fn(), toArray: vi.fn(), uebersicht: vi.fn()
}));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: mocks.collection } }));
vi.mock('../../../src/lib/server/bestellbedarf-uebersicht', () => ({ ladeUebersicht: mocks.uebersicht }));
import { GET as artikel } from '../../../src/routes/api/vereinskleider/preiskorrekturen/artikel/+server';
import { GET as groessen } from '../../../src/routes/api/vereinskleider/preiskorrekturen/groessen/+server';
import { GET as preise } from '../../../src/routes/api/vereinskleider/preiskorrekturen/preise/+server';
import { GET as bedarf } from '../../../src/routes/api/vereinskleider/bestellbedarf/+server';
import { GET as lieferanten } from '../../../src/routes/api/vereinskleider/bestellbedarf/lieferanten/+server';
import type { Berechtigung } from '../../../src/lib/server/berechtigungen';
const event = (rechte?: Berechtigung[]) => ({ locals: { benutzer: rechte === undefined ? null : { rolle: 'mitglied', vereinId: 'verein-a', profilrechte: rechte } } });
beforeEach(() => {
  vi.resetAllMocks();
  mocks.collection.mockReturnValue({ find: mocks.find });
  mocks.find.mockReturnValue({ project: mocks.project });
  mocks.project.mockReturnValue({ toArray: mocks.toArray, sort: mocks.sort });
  mocks.sort.mockReturnValue({ toArray: mocks.toArray });
  mocks.toArray.mockResolvedValue([{ _id: 'id-a', name: 'Test', bezeichnung: 'M' }]);
  mocks.uebersicht.mockResolvedValue({ bedarf: [{ offen: 2 }], sammelbestellungen: [{ geheim: true }] });
});
describe('Granulare Vereinskleider-Leseendpunkte', () => {
  for (const [handler, collection, projection] of [
    [artikel, 'artikel', { name: 1, hatGroessen: 1 }],
    [groessen, 'groessen', { bezeichnung: 1 }],
    [preise, 'vereinskleider_preise', { artikelId: 1, groesseId: 1, preistyp: 1, verkaufspreis: 1, preisOffen: 1 }]
  ] as const) {
    it(collection + ': verweigert anonymen und fachfremden Zugriff', async () => {
      expect((await handler(event() as never)).status).toBe(401);
      expect((await handler(event(['kleiderbestellbedarf:lesen']) as never)).status).toBe(403);
      expect(mocks.collection).not.toHaveBeenCalled();
    });
    it(collection + ': liest nur projizierte Daten des Sitzungsvereins', async () => {
      const r = await handler(event(['preiskorrekturen:verwalten']) as never);
      expect(r.status).toBe(200);
      expect(mocks.collection).toHaveBeenCalledWith(collection);
      expect(mocks.find).toHaveBeenCalledWith(collection === 'artikel' ? { vereinId: 'verein-a', istVereinskleidung: true } : { vereinId: 'verein-a' });
      expect(mocks.project).toHaveBeenCalledWith(projection);
      expect(r.headers.get('Cache-Control')).toBe('no-store');
    });
  }
  it('Bestellbedarf: verweigert fremde Rechte und liefert keine Bestelldokumente', async () => {
    expect((await bedarf(event() as never)).status).toBe(401);
    expect((await bedarf(event(['preiskorrekturen:verwalten']) as never)).status).toBe(403);
    expect(mocks.uebersicht).not.toHaveBeenCalled();
    const r = await bedarf(event(['kleiderbestellbedarf:lesen']) as never);
    expect(await r.json()).toEqual({ bedarf: [{ offen: 2 }], groessen: [{ _id: 'id-a', bezeichnung: 'M' }], kategorien: [{ _id: 'id-a', name: 'Test' }] });
    expect(mocks.uebersicht).toHaveBeenCalledWith('verein-a');
    expect(mocks.find).toHaveBeenCalledWith({ vereinId: 'verein-a' });
  });
  it('Lieferantenauswahl verlangt beide Rechte und liefert nur Namen', async () => {
    expect((await lieferanten(event() as never)).status).toBe(401);
    expect((await lieferanten(event(['kleiderbestellbedarf:lesen']) as never)).status).toBe(403);
    expect((await lieferanten(event(['kleiderlieferantenbestellungen:verwalten']) as never)).status).toBe(403);
    expect(mocks.collection).not.toHaveBeenCalled();
    const r = await lieferanten(event(['kleiderbestellbedarf:lesen','kleiderlieferantenbestellungen:verwalten']) as never);
    expect(await r.json()).toEqual([{ _id: 'id-a', name: 'Test' }]);
    expect(mocks.find).toHaveBeenCalledWith({ vereinId: 'verein-a' });
    expect(mocks.project).toHaveBeenCalledWith({ name: 1 });
  });
});
