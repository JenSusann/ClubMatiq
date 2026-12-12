import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { MongoClient, ObjectId } from 'mongodb';
import { config } from 'dotenv';

config({ path: '.env' });
if (!process.env.MONGODB_TEST_URI) throw new Error('MONGODB_TEST_URI fehlt');
const client = new MongoClient(process.env.MONGODB_TEST_URI);
const db = client.db('clubmatiq_test');
vi.mock('../../../src/lib/server/mongodb', () => ({ get db() { return db; } }));
import { reserviereMailtest } from '../../../src/lib/server/mailtest-limit';

const a = new ObjectId(), b = new ObjectId();
beforeAll(async () => {
  await client.connect();
  await db.collection('vereine').insertMany([{ _id: a }, { _id: b }]);
});
afterAll(async () => {
  try {
    await db.collection('vereine').deleteMany({ _id: { $in: [a, b] } });
  } finally {
    await client.close();
  }
});

describe('Issue #99 – Mailtest-Limit mit MongoDB', () => {
  it('reserviert bei parallelen Anfragen genau einen Versuch pro Verein', async () => {
    const ergebnisse = await Promise.all(
      Array.from({ length: 8 }, () => reserviereMailtest(a.toHexString()))
    );
    expect(ergebnisse.filter(Boolean)).toHaveLength(1);
    expect(await reserviereMailtest(a.toHexString())).toBe(false);
    expect(await reserviereMailtest(b.toHexString())).toBe(true);
    expect(await reserviereMailtest(b.toHexString())).toBe(false);
  });

  it('erlaubt einen neuen Versuch nach Ablauf und verweigert unbekannte Vereine', async () => {
    await db.collection('vereine').updateOne(
      { _id: a }, { $set: { mailtestNaechsterVersuch: new Date(0) } }
    );
    expect(await reserviereMailtest(a.toHexString())).toBe(true);
    expect(await reserviereMailtest(a.toHexString())).toBe(false);
    expect(await reserviereMailtest(new ObjectId().toHexString())).toBe(false);
  });
});
