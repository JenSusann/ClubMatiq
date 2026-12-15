import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
const m = vi.hoisted(() => ({ collection: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: m.collection }, client: {} }));
import { GET as detail } from '../../../src/routes/api/artikel/[id]/+server';
import { GET as uebersicht } from '../../../src/routes/api/inventar-uebersicht/+server';
const id = new ObjectId();
const vereinId = 'verein-test';
const artikel = { _id: id, vereinId, name: 'Shirt', hatGroessen: true, einzelwert: 20, menge: 3 };
const variante = { _id: new ObjectId(), artikelId: id.toString(), vereinId, groesseId: 'g', menge: 3, einzelwert: 25 };
const event = (profilrechte: string[]) => ({ params: { id: id.toString() }, locals: { benutzer: { id: 'u', vereinId, rolle: 'mitglied', profilrechte } } }) as never;
beforeEach(() => {
  vi.resetAllMocks();
  m.collection.mockImplementation((name: string) => {
    const rows = name === 'artikel' ? [artikel] : name === 'artikelvarianten' ? [variante] : [];
    return { findOne: async () => rows[0] ?? null, find: () => ({ sort: () => ({ toArray: async () => rows }), toArray: async () => rows }) };
  });
});
describe('Inventarwertschutz der API', () => {
  it('entfernt Werte aus Artikeldetail und Varianten', async () => {
    const r = await detail(event(['inventar:lesen']));
    expect(r.status).toBe(200);
    const d = await r.json();
    expect(d).not.toHaveProperty('einzelwert');
    expect(d.varianten[0]).not.toHaveProperty('einzelwert');
    expect(d.varianten[0].menge).toBe(3);
  });
  it('entfernt Werte und Preisindikatoren aus Übersicht', async () => {
    const r = await uebersicht(event(['inventar:lesen']));
    expect(r.status).toBe(200);
    const [d] = await r.json();
    for (const key of ['einzelwert','inventarwert','preisFehlt']) expect(d).not.toHaveProperty(key);
    expect(d.varianten[0]).not.toHaveProperty('einzelwert');
    expect(d.varianten[0]).not.toHaveProperty('preisFehlt');
    expect(d.gesamtmenge).toBe(3);
  });
  it.each(['finanzen:lesen','inventar:bearbeiten'])('erhält Werte mit %s', async recht => {
    const e = event(['inventar:lesen', recht]);
    const r = await detail(e);
    expect(r.status).toBe(200);
    expect((await r.json()).varianten[0].einzelwert).toBe(25);
    const u = await uebersicht(e);
    expect(u.status).toBe(200);
    expect((await u.json())[0].inventarwert).toBe(75);
  });
});
