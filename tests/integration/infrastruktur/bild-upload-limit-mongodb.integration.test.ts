import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createHash, randomUUID } from 'node:crypto';

vi.mock('../../../src/lib/server/mongodb', async () => {
  const { MongoClient } = await import('mongodb');
  if (!process.env.MONGODB_TEST_URI) throw new Error('MONGODB_TEST_URI fehlt');
  const client = new MongoClient(process.env.MONGODB_TEST_URI);
  return { client, db: client.db('clubmatiq_test') };
});
import { db, client } from '../../../src/lib/server/mongodb';
import { BILD_UPLOAD_FENSTER_MS, reserviereBildUpload } from '../../../src/lib/server/bild-upload-limit';

const jetzt = new Date();
const fenster = Math.floor(jetzt.getTime() / BILD_UPLOAD_FENSTER_MS);
const a = randomUUID(), b = randomUUID();
const ids = new Set<string>();
function reserviere(art: 'foto' | 'logo', verein: string, benutzer: string) {
  const zweck = art === 'foto' ? 'bild-upload' : 'logo-upload';
  for (const schluessel of [JSON.stringify(['benutzer', verein, benutzer]), JSON.stringify(['verein', verein])]) {
    ids.add(createHash('sha256').update(JSON.stringify([zweck, schluessel, BILD_UPLOAD_FENSTER_MS, fenster])).digest('hex'));
  }
  return reserviereBildUpload(art, verein, benutzer, jetzt);
}
beforeAll(async () => {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Unsichere Testdatenbank');
  await client.connect();
});
afterAll(async () => {
  try { await db.collection<{ _id: string }>('passwort_reset_limits').deleteMany({ _id: { $in: [...ids] } }); }
  finally { await client.close(); }
});
describe('Atomare Bild-Upload-Kontingente in MongoDB', () => {
  it('begrenzt parallele Foto-Anfragen pro Benutzer und trennt Vereine', async () => {
    const result = await Promise.all(Array.from({ length: 25 }, () => reserviere('foto', a, 'u1')));
    expect(result.filter(Boolean)).toHaveLength(20);
    expect(await reserviere('foto', a, 'u1')).toBe(false);
    expect(await reserviere('foto', a, 'u2')).toBe(true);
    expect(await reserviere('foto', b, 'u1')).toBe(true);
  });
  it('begrenzt parallele Logo-Uploads unterschiedlicher Benutzer pro Verein getrennt von Fotos', async () => {
    const result = await Promise.all(Array.from({ length: 12 }, (_, i) => reserviere('logo', a, 'logo-' + i)));
    expect(result.filter(Boolean)).toHaveLength(10);
    expect(await reserviere('logo', a, 'neu')).toBe(false);
    expect(await reserviere('logo', b, 'neu')).toBe(true);
    expect(await reserviere('foto', a, 'neu')).toBe(true);
  });
});
