import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import { hash, verify } from 'argon2';
import 'dotenv/config';

let db: typeof import('../../src/lib/server/mongodb').db;
let client: typeof import('../../src/lib/server/mongodb').client;
let resetAusstellen: typeof import('../../src/lib/server/passwort-reset').resetAusstellen;
let resetEinloesen: typeof import('../../src/lib/server/passwort-reset').resetEinloesen;
const vereinId = new ObjectId().toString();
const andererVerein = new ObjectId().toString();
const ids: ObjectId[] = [];
const alt = 'Altes-Testpasswort-123';
const neu = 'Neues-Testpasswort-456';
let alterHash: string;
let id: ObjectId;

beforeAll(async () => {
  if (process.env.MONGODB_DB_NAME !== 'clubmatiq_test') throw new Error('Passwort-Reset-Integration nur in clubmatiq_test erlaubt');
  ({ db, client } = await import('../../src/lib/server/mongodb'));
  ({ resetAusstellen, resetEinloesen } = await import('../../src/lib/server/passwort-reset'));
  alterHash = await hash(alt);
  await db.collection('vereine').insertMany([{ _id: new ObjectId(vereinId), name: 'Reset Testverein' }, { _id: new ObjectId(andererVerein), name: 'Reset Fremdverein' }]);
});

async function konto(verein = vereinId) {
  const _id = new ObjectId();
  ids.push(_id);
  await db.collection('benutzer').insertOne({
    _id, vereinId: verein, aktiv: true, email: _id.toString() + '@example.org',
    vorname: 'Reset', nachname: 'Integration', rolle: 'mitglied',
    passwortHash: alterHash, passwortwechselErforderlich: true
  });
  return _id;
}

async function token() {
  const wert = await resetAusstellen(id, vereinId);
  expect(wert).not.toBeNull();
  return wert!;
}

beforeEach(async () => { id = await konto(); });
afterEach(async () => {
  if (!db || !ids.length) return;
  await db.collection('sessions').deleteMany({ benutzerId: { $in: ids.map(wert => wert.toString()) } });
  await db.collection('benutzer').deleteMany({ _id: { $in: ids } });
  ids.length = 0;
});
afterAll(async () => {
  if (db) await db.collection('vereine').deleteMany({ _id: { $in: [new ObjectId(vereinId), new ObjectId(andererVerein)] } });
  if (client) await client.close();
});

describe('Passwort-Reset mit MongoDB', () => {
  it('verweigert Ausstellung und Einlösung für ein Konto ohne existierenden Verein', async () => {
    const verein = new ObjectId();
    const v = verein.toHexString();
    const ziel = await konto(v);
    try {
      expect(await resetAusstellen(ziel, v)).toBeNull();
      expect((await db.collection('benutzer').findOne({_id:ziel}))?.passwortReset).toBeUndefined();
      await db.collection('vereine').insertOne({_id:verein,name:'Reset temporärer Verein'});
      const wert = await resetAusstellen(ziel, v);
      expect(wert).not.toBeNull();
      const vorher = await db.collection('benutzer').findOne({_id:ziel});
      const sessionId = new ObjectId();
      await db.collection('sessions').insertOne({_id:sessionId,vereinId:v,benutzerId:ziel.toHexString(),tokenHash:sessionId.toHexString(),ablaufdatum:new Date(Date.now()+60000)});
      await db.collection('vereine').deleteOne({_id:verein});
      expect(await resetAusstellen(ziel, v)).toBeNull();
      expect(await resetEinloesen(wert!, neu, neu)).toBeNull();
      expect(await db.collection('benutzer').findOne({_id:ziel})).toEqual(vorher);
      expect(await db.collection('sessions').findOne({_id:sessionId})).not.toBeNull();
    } finally {
      await db.collection('vereine').deleteOne({_id:verein});
    }
  });
  it.each(['', 'verein-a', 'A'.repeat(24)])('verweigert ungültige gespeicherte Vereins-ID %j', async v => {
    const wert = await token();
    await db.collection('benutzer').updateOne({_id:id},{$set:{vereinId:v}});
    const vorher = await db.collection('benutzer').findOne({_id:id});
    expect(await resetAusstellen(id,v)).toBeNull();
    expect(await resetEinloesen(wert,neu,neu)).toBeNull();
    expect(await db.collection('benutzer').findOne({_id:id})).toEqual(vorher);
  });
  it('speichert nur den Hash und verbraucht den Token einmalig', async () => {
    const wert = await token();
    const vorher = await db.collection('benutzer').findOne({ _id: id });
    expect(vorher?.passwortReset.tokenHash).not.toBe(wert);
    expect(JSON.stringify(vorher?.passwortReset)).not.toContain(wert);
    expect(await resetEinloesen(wert, neu, neu)).toMatchObject({ benutzerId: id.toString(), vereinId });
    const nachher = await db.collection('benutzer').findOne({ _id: id });
    expect(await verify(nachher!.passwortHash, neu)).toBe(true);
    expect(await verify(nachher!.passwortHash, alt)).toBe(false);
    expect(nachher?.passwortReset).toBeUndefined();
    expect(nachher?.passwortwechselErforderlich).toBe(false);
    expect(await resetEinloesen(wert, neu, neu)).toBeNull();
  });

  it('weist das bisherige Passwort ab ohne den Token zu verbrauchen', async () => {
    const wert = await token();
    expect(await resetEinloesen(wert, alt, alt)).toBeNull();
    expect((await db.collection('benutzer').findOne({ _id: id }))?.passwortHash).toBe(alterHash);
    expect(await resetEinloesen(wert, neu, neu)).not.toBeNull();
  });

  it('invalidiert ältere Links bei erneuter Ausstellung', async () => {
    const erster = await token();
    const zweiter = await token();
    expect(await resetEinloesen(erster, neu, neu)).toBeNull();
    expect(await resetEinloesen(zweiter, neu, neu)).not.toBeNull();
  });

  it('bereinigt abgelaufene Reset-Daten ohne Benutzer zu löschen', async () => {
    const wert = await token();
    await db.collection('benutzer').updateOne({ _id: id }, { $set: { 'passwortReset.ablaufdatum': new Date(0) } });
    const fremd = await konto(andererVerein);
    expect(await resetAusstellen(fremd, andererVerein)).not.toBeNull();
    const gespeichert = await db.collection('benutzer').findOne({ _id: id });
    expect(gespeichert?.passwortHash).toBe(alterHash);
    expect(gespeichert?.passwortReset).toBeUndefined();
    expect(await resetEinloesen(wert, neu, neu)).toBeNull();
  });

  it('weist abgelaufene Tokens ab', async () => {
    const wert = await token();
    await db.collection('benutzer').updateOne({ _id: id }, { $set: { 'passwortReset.ablaufdatum': new Date(0) } });
    expect(await resetEinloesen(wert, neu, neu)).toBeNull();
    expect((await db.collection('benutzer').findOne({ _id: id }))?.passwortHash).toBe(alterHash);
  });

  it('erlaubt bei parallelem Verbrauch höchstens eine Änderung', async () => {
    const wert = await token();
    const ergebnisse = await Promise.all([
      resetEinloesen(wert, neu, neu),
      resetEinloesen(wert, alt + '-anders', alt + '-anders')
    ]);
    expect(ergebnisse.filter(Boolean)).toHaveLength(1);
    const gespeichert = await db.collection('benutzer').findOne({ _id: id });
    expect(await verify(gespeichert!.passwortHash, ergebnisse[0] ? neu : alt + '-anders')).toBe(true);
  });

  it('verhindert Reset nach Deaktivierung', async () => {
    const wert = await token();
    await db.collection('benutzer').updateOne({ _id: id }, { $set: { aktiv: false } });
    expect(await resetEinloesen(wert, neu, neu)).toBeNull();
    expect(await resetAusstellen(id, vereinId)).toBeNull();
  });

  it('isoliert gleichzeitig gültige Reset-Links verschiedener Vereine', async () => {
    const fremd = await konto(andererVerein);
    const erster = await token();
    const zweiter = await resetAusstellen(fremd, andererVerein);
    expect(zweiter).not.toBeNull();
    expect(await resetEinloesen(erster, neu, neu)).toMatchObject({ benutzerId: id.toString(), vereinId });
    expect((await db.collection('benutzer').findOne({ _id: fremd }))?.passwortHash).toBe(alterHash);
    expect(await resetEinloesen(zweiter!, neu, neu)).toMatchObject({ benutzerId: fremd.toString(), vereinId: andererVerein });
  });

  it('verhindert Ausstellung für einen fremden Verein und isoliert Sitzungen', async () => {
    const fremd = await konto(andererVerein);
    expect(await resetAusstellen(id, andererVerein)).toBeNull();
    const jetzt = new Date();
    await db.collection('sessions').insertMany([id, id, fremd].map(wert => ({
      benutzerId: wert.toString(), vereinId: wert.equals(id) ? vereinId : andererVerein,
      tokenHash: new ObjectId().toString(), erstelltAm: jetzt, letzteAktivitaet: jetzt,
      ablaufdatum: new Date(jetzt.getTime() + 3600000)
    })));
    const wert = await token();
    expect(await resetEinloesen(wert, neu, neu)).not.toBeNull();
    expect(await db.collection('sessions').countDocuments({ benutzerId: id.toString() })).toBe(0);
    expect(await db.collection('sessions').countDocuments({ benutzerId: fremd.toString() })).toBe(1);
    expect((await db.collection('benutzer').findOne({ _id: fremd }))?.passwortHash).toBe(alterHash);
  });
});
