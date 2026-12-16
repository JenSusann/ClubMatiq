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

  it.each(['kleiderbestellbedarf:lesen', 'kleiderlieferantenbestellungen:erstellen'])(
    'erlaubt Lieferantenauswahl mit %s allein', async recht => {
      m.erlaubteRechte.add(recht);
      const response = await lieferantenAufruf();
      expect(response.status).toBe(200);
      expect(m.abfragen).toEqual([{ name: 'lieferanten', filter: { vereinId: 'verein-1' } }]);
    }
  );

  it.each(['preiskorrekturen:zukunftspreise', 'inventar:bearbeiten'])(
    'erreicht Eingabevalidierung mit %s allein', async recht => {
      m.erlaubteRechte.add(recht);
      const response = await preisAufruf();
      expect(response.status).toBe(400);
    }
  );
});
