import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createHash, randomUUID } from 'node:crypto';
import { MongoClient } from 'mongodb';

// Die Produktions-Datenbank wird nie initialisiert. Zwei unabhängige Clients
// gegen die explizit ausgewählte Testdatenbank simulieren Funktionsinstanzen.
vi.mock('../../../src/lib/server/mongodb', () => ({ db: {} }));
import { erstelleResetLimiter } from '../../../src/lib/server/passwort-reset-limit';

const uri = process.env.MONGODB_TEST_URI;
if (!uri || process.env.MONGODB_DB_NAME !== 'clubmatiq_test') {
  throw new Error('Explizite MongoDB-Testumgebung erforderlich.');
}
const clients = [new MongoClient(uri), new MongoClient(uri)];
const dbs = clients.map(c => c.db('clubmatiq_test'));
const limiter = dbs.map(erstelleResetLimiter);
const collection = dbs[0].collection<{ _id: string; anzahl: number; ablaufdatum: Date }>('passwort_reset_limits');
const schluessel = randomUUID();
const fensterMs = 900000;
// Aktuelles Fenster, dessen Ablauf durch einen aktiven TTL-Index nicht
// während des Tests gelöscht werden kann. Folgendes Fenster startet neu.
const jetzt = new Date(Math.floor(Date.now() / fensterMs) * fensterMs + fensterMs);
const ids = new Set<string>();
function id(zweck: 'anmeldung' | 'registrierung', key: string, datum: Date) {
  const hash = createHash('sha256').update(JSON.stringify([zweck, key, fensterMs, Math.floor(datum.getTime()/fensterMs)])).digest('hex');
  ids.add(hash);
  return hash;
}
beforeAll(async () => {
  await Promise.all(clients.map(c => c.connect()));
});
afterAll(async () => {
  try { if (ids.size) await collection.deleteMany({ _id: { $in: [...ids] } }); }
  finally { await Promise.all(clients.map(c => c.close())); }
});

describe('Gemeinsamer Rate-Limiter #41 – zwei unabhängige MongoDB-Clients', () => {
  it('erlaubt bei konkurrierenden Erstanfragen exakt das gemeinsame Maximum', async () => {
    const key = 'ip:' + schluessel;
    const dokumentId = id('anmeldung', key, jetzt);
    const ergebnisse = await Promise.all(Array.from({ length: 48 }, (_, i) =>
      limiter[i % 2]('anmeldung', key, 7, fensterMs, jetzt)
    ));
    expect(ergebnisse.filter(Boolean)).toHaveLength(7);
    expect(await collection.findOne({ _id: dokumentId })).toMatchObject({ anzahl: 7, ablaufdatum: new Date(jetzt.getTime() + fensterMs) });
    expect(await limiter[0]('anmeldung', key, 7, fensterMs, jetzt)).toBe(false);
    expect(await limiter[1]('anmeldung', key, 7, fensterMs, jetzt)).toBe(false);
  });
  it('trennt Schlüssel, Zwecke und Zeitfenster zwischen den Instanzen', async () => {
    const key = 'ident:' + schluessel;
    const anderer = 'ident:' + schluessel + '-zweiter';
    const naechstes = new Date(jetzt.getTime() + fensterMs);
    for (const [zweck, k, datum] of [
      ['anmeldung', key, jetzt], ['registrierung', key, jetzt], ['anmeldung', anderer, jetzt], ['anmeldung', key, naechstes]
    ] as const) id(zweck, k, datum);
    expect(await limiter[0]('anmeldung', key, 1, fensterMs, jetzt)).toBe(true);
    expect(await limiter[1]('anmeldung', key, 1, fensterMs, jetzt)).toBe(false);
    expect(await limiter[1]('registrierung', key, 1, fensterMs, jetzt)).toBe(true);
    expect(await limiter[1]('anmeldung', anderer, 1, fensterMs, jetzt)).toBe(true);
    expect(await limiter[1]('anmeldung', key, 1, fensterMs, naechstes)).toBe(true);
  });
});
