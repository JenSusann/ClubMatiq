import 'dotenv/config';
import { beforeAll, afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
vi.mock('../../src/lib/server/email', () => ({ versendePasswortResetMail: vi.fn() }));
let mongo: typeof import('../../src/lib/server/mongodb');
let queue: typeof import('../../src/lib/server/passwort-reset-warteschlange');
const vereinId = randomUUID();
const email = vereinId + '@example.org';
beforeAll(async () => {
  if (process.env.MONGODB_DB_NAME !== 'clubmatiq_test') throw new Error('Nur Testdatenbank zulässig');
  mongo = await import('../../src/lib/server/mongodb');
  queue = await import('../../src/lib/server/passwort-reset-warteschlange');
  vi.stubEnv('PASSWORD_RESET_BASE_URL', 'https://example.org');
});
afterEach(async () => {
  if (mongo) await mongo.db.collection('passwort_reset_anfragen').deleteMany({ vereinId });
});
afterAll(async () => { vi.unstubAllEnvs(); if (mongo) await mongo.client.close(); });
describe('Passwort-Reset-Warteschlange MongoDB', () => {
  it('persistiert Anfragen unabhängig von vorhandenen Konten', async () => {
    await queue.resetAnfrageSpeichern(email, vereinId);
    const doc = await mongo.db.collection('passwort_reset_anfragen').findOne({ vereinId, email });
    expect(doc?.status).toBe('offen');
    expect(doc?.ablaufdatum.getTime() - doc?.erstelltAm.getTime()).toBe(600000);
  });
  it('übernimmt dieselbe Anfrage bei konkurrierenden Workern nur einmal', async () => {
    await queue.resetAnfrageSpeichern(email, vereinId);
    const collection = mongo.db.collection('passwort_reset_anfragen');
    // Scope the atomic claim to this test's request, avoiding other test data.
    const claim = () => collection.findOneAndUpdate(
      { vereinId, status: 'offen', ablaufdatum: { $gt: new Date() } },
      { $set: { status: 'verarbeitung' } },
      { returnDocument: 'after' }
    );
    const results = await Promise.all([claim(), claim(), claim()]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await collection.countDocuments({ vereinId, status: 'verarbeitung' })).toBe(1);
  });
  it('schliesst abgelaufene Anfragen von der atomaren Übernahme aus', async () => {
    await queue.resetAnfrageSpeichern(email, vereinId);
    const collection = mongo.db.collection('passwort_reset_anfragen');
    await collection.updateOne({ vereinId }, { $set: { ablaufdatum: new Date(Date.now() - 1000) } });
    const result = await collection.findOneAndUpdate(
      { vereinId, status: 'offen', ablaufdatum: { $gt: new Date() } },
      { $set: { status: 'verarbeitung' } }
    );
    expect(result).toBeNull();
  });
});
