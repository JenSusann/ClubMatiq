import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { MongoClient, ObjectId } from 'mongodb';
import { config } from 'dotenv';
import { speichereRolle, loescheRolle } from '../../../src/lib/server/rollenverwaltung';
import { weiseBenutzerProfilZu, weiseStandardrolleZu } from '../../../src/lib/server/rollenzuweisung';
import { profilSessionRechte } from '../../../src/lib/server/rollenaufloesung';
import { setzeRollenaktivierung } from '../../../src/lib/server/rollenaktivierung';

config({ path: '.env' });
if (!process.env.MONGODB_TEST_URI) throw new Error('MONGODB_TEST_URI fehlt');
const client = new MongoClient(process.env.MONGODB_TEST_URI);
const db = client.db('clubmatiq_test');
const v = new ObjectId(), f = new ObjectId(), a = new ObjectId(), u = new ObjectId();
const vereinId = v.toString(), akteur = a.toString(), ziel = u.toString();
const daten = { name: 'Integration Lesen', beschreibung: '', berechtigungen: ['inventar:lesen'] };

beforeAll(async () => {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Unsichere Testdatenbank');
  await client.connect();
  await db.collection('vereine').insertMany([{ _id: v, eigeneRollenAktiv: true, rollenSessionsFreigegeben: true }, { _id: f, eigeneRollenAktiv: true }]);
  await db.collection('benutzer').insertMany([
    { _id: a, vereinId, rolle: 'admin', aktiv: true, email: akteur + '@example.invalid' },
    { _id: u, vereinId, rolle: 'mitglied', aktiv: true, email: ziel + '@example.invalid' }
  ]);
});
afterAll(async () => {
  try {
    for (const name of ['benutzer', 'sessions', 'rollenprofile', 'rollenhistorie', 'einladungen']) await db.collection(name).deleteMany({ vereinId: { $in: [vereinId, f.toString()] } });
    await db.collection('vereine').deleteMany({ _id: { $in: [v, f] } });
  } finally { await client.close(); }
});

describe('Issue #99 – Rollenlebenszyklus mit MongoDB', () => {
  it('erstellt, weist zu, aktualisiert, schützt und entfernt ein Profil transaktional', async () => {
    const profil = await speichereRolle(client, db, vereinId, akteur, daten);
    const id = profil._id.toString();
    await db.collection('sessions').insertOne({ vereinId, benutzerId: ziel, tokenHash: ziel });
    await expect(weiseBenutzerProfilZu(client, db, vereinId, akteur, akteur, id)).rejects.toThrow('ROLLEN_ZIEL_UNGUELTIG');
    // Unberechtigte Mutationen müssen auch innerhalb der Transaktion scheitern.
    const revisionVorher = (await db.collection('vereine').findOne({ _id: v }))?.rollenRevision;
    const auditVorher = await db.collection('rollenhistorie').countDocuments({ vereinId });
    await expect(speichereRolle(client, db, vereinId, ziel, daten)).rejects.toThrow('ROLLEN_ADMIN_ERFORDERLICH');
    await expect(speichereRolle(client, db, f.toString(), akteur, daten)).rejects.toThrow('ROLLEN_ADMIN_ERFORDERLICH');
    await expect(weiseBenutzerProfilZu(client, db, vereinId, akteur, ziel, new ObjectId().toHexString())).rejects.toThrow('ROLLEN_REFERENZ_UNGUELTIG');
    expect((await db.collection('vereine').findOne({ _id: v }))?.rollenRevision).toBe(revisionVorher);
    expect(await db.collection('rollenhistorie').countDocuments({ vereinId })).toBe(auditVorher);
    expect(await db.collection('sessions').countDocuments({ vereinId, benutzerId: ziel })).toBe(1);
    await weiseBenutzerProfilZu(client, db, vereinId, akteur, ziel, id);
    expect(await db.collection('sessions').countDocuments({ vereinId, benutzerId: ziel })).toBe(0);
    const person = { vereinId, rolle: 'mitglied', rollenprofilId: id };
    expect(await profilSessionRechte(db, person)).toEqual(['inventar:lesen']);
    expect(await profilSessionRechte(db, { ...person, rolle: 'admin' })).toBeNull();
    expect(await profilSessionRechte(db, { ...person, rollenprofilIds: [id] })).toBeNull();
    expect(await profilSessionRechte(db, { ...person, rollenprofilId: new ObjectId().toHexString() })).toBeNull();
    await db.collection('vereine').updateOne({ _id: v }, { $set: { rollenSessionsFreigegeben: false } });
    try {
      expect(await profilSessionRechte(db, person)).toBeNull();
    } finally {
      await db.collection('vereine').updateOne({ _id: v }, { $set: { rollenSessionsFreigegeben: true } });
    }
    expect(await profilSessionRechte(db, { ...person, vereinId: f.toString() })).toBeNull();
    await expect(loescheRolle(client, db, vereinId, akteur, id, 1)).rejects.toThrow('ROLLEN_REFERENZIERT');
    await expect(setzeRollenaktivierung(client, db, vereinId, akteur, false)).rejects.toThrow('ROLLEN_REFERENZIERT');
    const parallel = await Promise.allSettled([
      speichereRolle(client, db, vereinId, akteur, { ...daten, berechtigungen: [] }, { id, revision: 1 }),
      speichereRolle(client, db, vereinId, akteur, { ...daten, berechtigungen: [] }, { id, revision: 1 })
    ]);
    expect(parallel.filter(ergebnis => ergebnis.status === 'fulfilled')).toHaveLength(1);
    const konflikt = parallel.find(ergebnis => ergebnis.status === 'rejected');
    expect(konflikt?.status === 'rejected' && konflikt.reason.message).toBe('ROLLEN_KONFLIKT');
    expect(await profilSessionRechte(db, person)).toEqual([]);
    await expect(speichereRolle(client, db, vereinId, akteur, daten, { id, revision: 1 })).rejects.toThrow('ROLLEN_KONFLIKT');
    await weiseStandardrolleZu(client, db, vereinId, akteur, ziel, 'leiter');
    expect((await db.collection('benutzer').findOne({ _id: u }))?.rollenprofilId).toBeUndefined();
    const einladung = new ObjectId();
    await db.collection('einladungen').insertOne({ _id: einladung, vereinId, rollenprofilId: id, status: 'offen', email: einladung.toHexString() + '@example.invalid' });
    await expect(loescheRolle(client, db, vereinId, akteur, id, 2)).rejects.toThrow('ROLLEN_REFERENZIERT');
    await db.collection('einladungen').deleteOne({ _id: einladung, vereinId });
    await loescheRolle(client, db, vereinId, akteur, id, 2);
    expect(await db.collection('rollenprofile').findOne({ _id: profil._id })).toBeNull();
    expect(await db.collection('rollenhistorie').countDocuments({ vereinId })).toBeGreaterThanOrEqual(5);
    await setzeRollenaktivierung(client, db, vereinId, akteur, false);
    expect((await db.collection('vereine').findOne({ _id: v }))?.eigeneRollenAktiv).toBe(false);
  });
});
