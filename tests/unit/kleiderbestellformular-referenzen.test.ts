import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
const m = vi.hoisted(() => ({ collection: vi.fn(), find: vi.fn(), daten: {} as Record<string, unknown[]> }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: m.collection } }));
import { pruefeFormularReferenzen } from '../../src/lib/server/kleiderbestellformular-referenzen';
import { validiereFormularVorlage } from '../../src/lib/server/kleiderbestellformular';
const a = new ObjectId(), v = new ObjectId(), r = new ObjectId();
const vorlage = () => validiereFormularVorlage({ titel: 'Test', abschnitte: [{ titel: 'Jugend', riegenIds: [String(r)], artikel: [{ artikelId: String(a), variantenIds: [String(v)], preisart: 'aktuell' }] }] });
beforeEach(() => {
  vi.resetAllMocks();
  m.daten = { artikel: [{ _id: a }], artikelvarianten: [{ _id: v, artikelId: String(a) }], riegen: [{ _id: r }] };
  m.collection.mockImplementation((name: string) => ({ find: (filter: unknown, options: unknown) => { m.find(name, filter, options); return { toArray: async () => m.daten[name] }; } }));
});
describe('Formularreferenzen', () => {
  it('prüft alle Referenzen im Sitzungsverein', async () => {
    expect(await pruefeFormularReferenzen('a', vorlage())).toBe(true);
    expect(m.find).toHaveBeenCalledWith('artikel', { vereinId: 'a', _id: { $in: [a] }, istVereinskleidung: true, archiviert: { $ne: true } }, { projection: { _id: 1 } });
    expect(m.find).toHaveBeenCalledWith('artikelvarianten', { vereinId: 'a', _id: { $in: [v] }, aktiv: { $ne: false } }, { projection: { _id: 1, artikelId: 1 } });
    expect(m.find).toHaveBeenCalledWith('riegen', { vereinId: 'a', _id: { $in: [r] }, aktiv: { $ne: false } }, { projection: { _id: 1 } });
  });
  it.each(['artikel','artikelvarianten','riegen'])('verweigert fehlende oder fremde Referenz: %s', async name => {
    m.daten[name] = [];
    expect(await pruefeFormularReferenzen('a', vorlage())).toBe(false);
  });
  it('verweigert Variante eines anderen Artikels', async () => {
    m.daten.artikelvarianten = [{ _id: v, artikelId: String(new ObjectId()) }];
    expect(await pruefeFormularReferenzen('a', vorlage())).toBe(false);
  });
  it('verwirft ungültige IDs vor Datenbankzugriff', async () => {
    const f = vorlage();
    f.abschnitte[0].artikel[0].artikelId = 'ungültig';
    expect(await pruefeFormularReferenzen('a', f)).toBe(false);
    expect(m.collection).not.toHaveBeenCalled();
  });
  it('erlaubt leere Vorlage', async () => {
    m.daten = { artikel: [], artikelvarianten: [], riegen: [] };
    expect(await pruefeFormularReferenzen('a', validiereFormularVorlage({ titel: 'Leer', abschnitte: [] }))).toBe(true);
  });
});
