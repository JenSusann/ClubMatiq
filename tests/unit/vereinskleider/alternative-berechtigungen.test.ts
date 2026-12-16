import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  erlaubteRechte: new Set<string>(),
  abfragen: [] as unknown[]
}));
vi.mock('../../../src/lib/server/berechtigungen', () => ({
  pruefeBerechtigung: (benutzer: unknown, recht: string) =>
    !benutzer ? Response.json({ fehler: 'Nicht angemeldet.' }, { status: 401 }) :
    m.erlaubteRechte.has(recht) ? null : Response.json({ fehler: 'Verboten.' }, { status: 403 })
}));
vi.mock('../../../src/lib/server/mongodb', () => ({
  db: { collection: (name: string) => ({
    find: (filter: unknown) => {
      m.abfragen.push({ name, filter });
      return { project: () => ({ sort: () => ({ toArray: async () => [] }) }) };
    }
  }) },
  client: { startSession: () => { throw new Error('Transaktion darf vor Eingabevalidierung nicht beginnen.'); } }
}));

import { GET as lieferanten } from '../../../src/routes/api/vereinskleider/bestellbedarf/lieferanten/+server';
import { POST as zukunftspreise } from '../../../src/routes/api/vereinskleider/preiskorrekturen/zukunftspreise/+server';

const benutzer = { vereinId: 'verein-1', id: 'user-1' };
const lieferantenAufruf = (angemeldet = true) => lieferanten({ locals: { benutzer: angemeldet ? benutzer : null } } as never);
const preisAufruf = (angemeldet = true) => zukunftspreise({
  locals: { benutzer: angemeldet ? benutzer : null },
  request: new Request('http://localhost/api/vereinskleider/preiskorrekturen/zukunftspreise', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}'
  })
} as never);

describe('Alternative Berechtigungen für Vereinskleider-Endpunkte', () => {
  beforeEach(() => { m.erlaubteRechte.clear(); m.abfragen.length = 0; });

  it('verweigert nicht angemeldete Zugriffe auf beide Endpunkte', async () => {
    expect((await lieferantenAufruf(false)).status).toBe(401);
    expect((await preisAufruf(false)).status).toBe(401);
  });

  it('verweigert Zugriffe ohne eines der beiden Rechte vor dem Datenbankzugriff', async () => {
    expect((await lieferantenAufruf()).status).toBe(403);
    expect((await preisAufruf()).status).toBe(403);
    expect(m.abfragen).toHaveLength(0);
  });

  it('verlangt beide Lieferantenrechte und beschränkt die Abfrage auf den Sitzungsverein', async () => {
    m.erlaubteRechte.add('kleiderbestellbedarf:lesen');
    expect((await lieferantenAufruf()).status).toBe(403);
    m.erlaubteRechte.clear();
    m.erlaubteRechte.add('kleiderlieferantenbestellungen:erstellen');
    expect((await lieferantenAufruf()).status).toBe(403);
    expect(m.abfragen).toHaveLength(0);
    m.erlaubteRechte.add('kleiderbestellbedarf:lesen');
    expect((await lieferantenAufruf()).status).toBe(200);
    expect(m.abfragen).toEqual([{ name: 'lieferanten', filter: { vereinId: 'verein-1' } }]);
  });

  it('verlangt beide Zukunftspreisrechte vor der Eingabevalidierung', async () => {
    m.erlaubteRechte.add('preiskorrekturen:zukunftspreise');
    expect((await preisAufruf()).status).toBe(403);
    m.erlaubteRechte.clear();
    m.erlaubteRechte.add('inventar:bearbeiten');
    expect((await preisAufruf()).status).toBe(403);
    m.erlaubteRechte.add('preiskorrekturen:zukunftspreise');
    expect((await preisAufruf()).status).toBe(400);
  });
});
