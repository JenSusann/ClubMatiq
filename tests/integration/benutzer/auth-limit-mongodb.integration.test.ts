import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { randomUUID, createHash } from 'node:crypto';
vi.mock('../../../src/lib/server/mongodb', async () => {
  const { MongoClient } = await import('mongodb');
  if (!process.env.MONGODB_TEST_URI) throw new Error('MONGODB_TEST_URI fehlt');
  const client = new MongoClient(process.env.MONGODB_TEST_URI);
  return { client, db: client.db('clubmatiq_test') };
});
import { db, client } from '../../../src/lib/server/mongodb';
import { resetLimitErlaubt } from '../../../src/lib/server/passwort-reset-limit';

const schluessel = 'security-test:' + randomUUID();
const fensterMs = 900000;
const jetzt = new Date();
const fenster = Math.floor(jetzt.getTime() / fensterMs);
const id = createHash('sha256').update(JSON.stringify(['anmeldung', schluessel, fensterMs, fenster])).digest('hex');
beforeAll(async () => {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Unsichere Testdatenbank');
  await client.connect();
});
afterAll(async () => {
  await db.collection('passwort_reset_limits').deleteOne({ _id: id } as never);
  await client.close();
});
describe('Atomare Authentifizierungs-Drosselung in MongoDB', () => {
  it('lässt bei parallelen Anfragen höchstens drei von zwölf zu', async () => {
    const antworten = await Promise.all(Array.from({ length: 12 }, () => resetLimitErlaubt('anmeldung', schluessel, 3, fensterMs, jetzt)));
    expect(antworten.filter(Boolean)).toHaveLength(3);
    expect(await resetLimitErlaubt('anmeldung', schluessel, 3, fensterMs, jetzt)).toBe(false);
  });
});
