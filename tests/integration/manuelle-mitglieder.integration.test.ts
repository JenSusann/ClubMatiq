import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MongoClient, ObjectId, type Collection } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017');
const name = 'st72_' + new ObjectId().toHexString();
type TestMitglied = {
  vereinId: string;
  clubdeskId?: string;
  herkunft?: 'manuell';
  vorname?: string;
  aktiv?: boolean;
  erstbezugsRabattIds?: string[];
  erstbezugsAenderungen?: { anspruch: string; beansprucht: boolean }[];
};
let members: Collection<TestMitglied>;
beforeAll(async () => {
  if (process.env.MONGODB_DB_NAME !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  await client.connect();
  members = await client.db('clubmatiq_test').createCollection<TestMitglied>(name);
  await members.createIndex({ vereinId: 1, clubdeskId: 1 }, { unique: true });
  await members.createIndex({ vereinId: 1, clubdeskId: 1 }, {
    name: 'vereinId_clubdeskId_import_unique', unique: true,
    partialFilterExpression: { clubdeskId: { $type: 'string' } }
  });
  await members.dropIndex('vereinId_1_clubdeskId_1');
});
afterAll(async () => {
  try { if (members) await members.drop(); } finally { await client.close(); }
});

describe('MongoDB Mitgliederverwaltung #72', () => {
  it('erlaubt mehrere manuelle Mitglieder ohne ClubDesk-ID im selben Verein', async () => {
    const result = await members.insertMany([
      { vereinId: 'a', herkunft: 'manuell', vorname: 'Anna' },
      { vereinId: 'a', herkunft: 'manuell', vorname: 'Berta' }
    ]);
    expect(result.insertedCount).toBe(2);
    expect(result.insertedIds[0]).not.toEqual(result.insertedIds[1]);
  });
  it('erhält ClubDesk-Eindeutigkeit pro Verein', async () => {
    await members.insertOne({ vereinId: 'a', clubdeskId: '123' });
    await expect(members.insertOne({ vereinId: 'a', clubdeskId: '123' })).rejects.toMatchObject({ code: 11000 });
    expect((await members.insertOne({ vereinId: 'b', clubdeskId: '123' })).acknowledged).toBe(true);
  });
  it('verhindert konkurrierende Erstbezugsänderungen durch atomaren Vergleich', async () => {
    const { insertedId } = await members.insertOne({ vereinId: 'a', herkunft: 'manuell', erstbezugsRabattIds: [] });
    const claim = () => members.updateOne(
      { _id: insertedId, vereinId: 'a', erstbezugsRabattIds: [] },
      { $set: { erstbezugsRabattIds: ['gruppe:shirt'] }, $push: { erstbezugsAenderungen: { anspruch: 'gruppe:shirt', beansprucht: true } } }
    );
    const results = await Promise.all([claim(), claim()]);
    expect(results.reduce((sum, r) => sum + r.matchedCount, 0)).toBe(1);
    const member = await members.findOne({ _id: insertedId });
    expect(member?.erstbezugsRabattIds).toEqual(['gruppe:shirt']);
    expect(member?.erstbezugsAenderungen).toHaveLength(1);
    expect((await members.updateOne({ _id: insertedId, vereinId: 'b' }, { $set: { aktiv: false } })).matchedCount).toBe(0);
  });
});
