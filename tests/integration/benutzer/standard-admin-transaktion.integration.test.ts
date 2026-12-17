import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';

const m = vi.hoisted(() => ({ mail: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', async () => {
  const { config } = await import('dotenv');
  config({ path: '.env' });
  const { MongoClient } = await import('mongodb');
  if (!process.env.MONGODB_TEST_URI) throw new Error('MONGODB_TEST_URI fehlt');
  const client = new MongoClient(process.env.MONGODB_TEST_URI);
  return { client, db: client.db('clubmatiq_test') };
});
vi.mock('../../../src/lib/server/email', () => ({ versendeEinladung: m.mail }));
vi.mock('../../../src/lib/server/auth-limit', () => ({ einladungsVersandErlaubt: async () => true }));

import { db, client } from '../../../src/lib/server/mongodb';
import { POST as manuell } from '../../../src/routes/api/benutzer/manuell/+server';
import { POST as einladen } from '../../../src/routes/api/benutzer/einladen/+server';
import { POST as erneut } from '../../../src/routes/api/benutzer/einladen/[id]/erneut/+server';
import { DELETE as widerrufen } from '../../../src/routes/api/benutzer/einladen/[id]/+server';

const vereinId = new ObjectId().toHexString();
const adminId = new ObjectId().toHexString();
const entzogenId = new ObjectId().toHexString();
const email = (suffix: string) => `${vereinId}-${suffix}@example.invalid`;
const admin = { id: adminId, vereinId, rolle: 'admin' };
const veraltet = { ...admin, id: entzogenId };
const basis = (suffix: string) => ({ vorname: 'Test', nachname: 'Person', email: email(suffix), rolle: 'mitglied' });
const event = (pfad: string, daten: object, benutzer = admin) => ({
  locals: { benutzer },
  request: new Request('https://clubmatiq.test/api/benutzer/' + pfad, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(daten)
  })
}) as never;

beforeAll(async () => {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Unsichere Testdatenbank');
  await client.connect();
  await db.collection('vereine').insertOne({ _id: new ObjectId(vereinId), name: 'Security-Testverein' });
  await db.collection('benutzer').insertMany([
    { _id: new ObjectId(adminId), vereinId, rolle: 'admin', aktiv: true, email: email('admin') },
    { _id: new ObjectId(entzogenId), vereinId, rolle: 'mitglied', aktiv: true, email: email('entzogen') }
  ]);
});
beforeEach(() => {
  m.mail.mockReset().mockResolvedValue({ id: 'test-versand' });
});
afterAll(async () => {
  if (db.databaseName === 'clubmatiq_test') {
    await db.collection('einladungen').deleteMany({ vereinId });
    await db.collection('benutzer').deleteMany({ vereinId });
    await db.collection('rollenprofile').deleteMany({ vereinId });
    await db.collection('vereine').deleteOne({ _id: new ObjectId(vereinId) });
  }
  await client.close();
});

describe('Standard-Admin-Mutationen mit aktueller Rollenprüfung', () => {
  it('verweigert manuelle Anlage bei zwischenzeitlich entzogener Rolle', async () => {
    const r = await manuell(event('manuell', { ...basis('manuell-entzogen'), passwort: 'Testpasswort123!' }, veraltet));
    expect(r.status).toBe(403);
    expect(await db.collection('benutzer').countDocuments({ vereinId, email: email('manuell-entzogen') })).toBe(0);
  });
  it('verweigert Einladung bei zwischenzeitlich entzogener Rolle ohne Mailversand', async () => {
    const r = await einladen(event('einladen', basis('einladung-entzogen'), veraltet));
    expect(r.status).toBe(403);
    expect(await db.collection('einladungen').countDocuments({ vereinId, email: email('einladung-entzogen') })).toBe(0);
    expect(m.mail).not.toHaveBeenCalled();
  });
  it('erlaubt Standardanlage für aktiven Admin auch ohne eigene Rollen', async () => {
    const r = await manuell(event('manuell', { ...basis('manuell-erfolg'), passwort: 'Testpasswort123!' }));
    expect(r.status).toBe(201);
    expect(await db.collection('benutzer').findOne({ vereinId, email: email('manuell-erfolg') })).toMatchObject({ rolle: 'mitglied', aktiv: true, passwortwechselErforderlich: true });
  });
  it('serialisiert parallele Standard-Einladungen für dieselbe E-Mail', async () => {
    const daten = basis('parallel');
    const antworten = await Promise.all([einladen(event('einladen', daten)), einladen(event('einladen', daten))]);
    expect(antworten.map(r => r.status).sort()).toEqual([201, 409]);
    expect(await db.collection('einladungen').countDocuments({ vereinId, email: daten.email, status: 'offen' })).toBe(1);
    expect(m.mail).toHaveBeenCalledOnce();
  });
});

describe('Einladungsanlage – Mandantentrennung mit MongoDB', () => {
  it.each(['standard', 'profil', 'delegiert'] as const)('meldet ein fremdes Konto nicht als Einladungskonflikt (%s)', async variante => {
    const daten = basis('fremdkonto-' + variante);
    const fremdVerein = new ObjectId();
    const fremdId = new ObjectId();
    const profilId = new ObjectId();
    const delegiertId = new ObjectId();
    const rechte = ['benutzer:lesen', 'benutzer:einladen'];
    const vereine = db.collection('vereine');
    const benutzer = db.collection('benutzer');
    const profile = db.collection('rollenprofile');
    try {
      await vereine.insertOne({ _id: fremdVerein, name: 'Fremder Testverein' });
      await benutzer.insertOne({ _id: fremdId, vereinId: fremdVerein.toHexString(), ...daten, aktiv: true });
      const vorher = await benutzer.findOne({ _id: fremdId });
      await vereine.updateOne({ _id: new ObjectId(vereinId) }, { $set: { eigeneRollenAktiv: true, rollenSessionsFreigegeben: true } });
      await profile.insertOne({ _id: profilId, vereinId, namensschluessel: 'security-einladen-' + profilId, berechtigungen: rechte });
      const delegiert = { id: delegiertId.toHexString(), vereinId, rolle: 'mitglied', profilrechte: rechte };
      await benutzer.insertOne({ _id: delegiertId, vereinId, rolle: 'mitglied', aktiv: true, rollenprofilId: profilId.toHexString(), email: email('delegiert-' + variante) });
      const eingabe = variante === 'profil' ? { ...daten, rollenprofilId: profilId.toHexString() } : daten;
      const r = await einladen(event('einladen', eingabe, variante === 'delegiert' ? delegiert : admin));
      expect(r.status).toBe(201);
      expect(await db.collection('einladungen').countDocuments({ vereinId, email: daten.email, status: 'offen' })).toBe(1);
      expect(await benutzer.findOne({ _id: fremdId })).toEqual(vorher);
      expect(m.mail).toHaveBeenCalledOnce();
      expect(m.mail).toHaveBeenCalledWith(expect.objectContaining({ vereinId, email: daten.email }));
      // Eine zweite Einladung im eigenen Verein bleibt weiterhin gesperrt.
      expect((await einladen(event('einladen', eingabe, variante === 'delegiert' ? delegiert : admin))).status).toBe(409);
      expect(m.mail).toHaveBeenCalledOnce();
    } finally {
      await db.collection('rollenhistorie').deleteMany({ vereinId, akteur: delegiertId.toHexString() });
      await db.collection('einladungen').deleteMany({ vereinId, email: daten.email });
      await profile.deleteOne({ _id: profilId, vereinId });
      await benutzer.deleteOne({ _id: delegiertId, vereinId });
      await benutzer.deleteOne({ _id: fremdId, vereinId: fremdVerein.toHexString() });
      await vereine.deleteOne({ _id: fremdVerein });
      await vereine.updateOne({ _id: new ObjectId(vereinId) }, { $unset: { eigeneRollenAktiv: '', rollenSessionsFreigegeben: '' } });
    }
  });
});

const einladungen = db.collection('einladungen');
async function offeneEinladung(suffix: string, weitereFelder: Record<string, unknown> = {}) {
  const { insertedId } = await einladungen.insertOne({
    ...basis(suffix), vereinId, status: 'offen', erstelltAm: new Date(),
    tokenHash: new ObjectId().toHexString(), ablaufdatum: new Date(Date.now() + 86400000), ...weitereFelder
  });
  return insertedId;
}
const erneutEvent = (id: ObjectId, benutzer = admin) => ({
  params: { id: id.toHexString() }, locals: { benutzer },
  request: new Request('https://clubmatiq.test/api/benutzer/einladen/' + id + '/erneut', { method: 'POST' })
}) as never;
function blockiereErstenVersand() {
  let gestartet!: () => void;
  let freigeben!: () => void;
  const wartet = new Promise<void>(resolve => { gestartet = resolve; });
  const sperre = new Promise<void>(resolve => { freigeben = resolve; });
  m.mail.mockImplementationOnce(async () => { gestartet(); await sperre; return { id: 'alter-versand' }; });
  return { wartet, freigeben };
}

describe('Einladungsreservierung und Widerruf mit MongoDB', () => {
  it('verweigert erneuten Versand und Widerruf bei veralteter Adminrolle', async () => {
    const id = await offeneEinladung('entzogener-versand');
    const vorher = await einladungen.findOne({ _id: id });
    expect((await erneut(erneutEvent(id, veraltet))).status).toBe(403);
    expect((await widerrufen(erneutEvent(id, veraltet))).status).toBe(403);
    expect(await einladungen.findOne({ _id: id })).toEqual(vorher);
    expect(m.mail).not.toHaveBeenCalled();
  });
  it('reserviert nur einen von zwei parallelen erneuten Versandversuchen', async () => {
    const id = await offeneEinladung('erneut-parallel');
    const antworten = await Promise.all([erneut(erneutEvent(id)), erneut(erneutEvent(id))]);
    expect(antworten.map(r => r.status).sort()).toEqual([200, 429]);
    expect(m.mail).toHaveBeenCalledOnce();
  });
  it('überschreibt nach Ablauf der eigenen Reservierung keinen neueren Versand', async () => {
    const id = await offeneEinladung('erneut-verspaetet');
    const sperre = blockiereErstenVersand();
    const alt = erneut(erneutEvent(id));
    try {
      await sperre.wartet;
      await einladungen.updateOne({ _id: id }, { $set: { versandReserviertBis: new Date(0) } });
      expect((await erneut(erneutEvent(id))).status).toBe(200);
      const neuerStand = await einladungen.findOne({ _id: id });
      sperre.freigeben();
      expect((await alt).status).toBe(409);
      expect(await einladungen.findOne({ _id: id })).toEqual(neuerStand);
    } finally { sperre.freigeben(); await alt; }
  });
  it('gibt die Reservierung nach fehlgeschlagenem Erstversand frei und lässt erneuten Versand zu', async () => {
    const daten = basis('erstversand-fehler');
    m.mail.mockRejectedValueOnce(new Error('Testversand fehlgeschlagen'));
    const r = await einladen(event('einladen', daten));
    expect(r.status).toBe(201);
    expect(await r.json()).toMatchObject({ versandFehler: true, einladung: { versendet: false } });
    const doc = await einladungen.findOne({ vereinId, email: daten.email });
    expect(doc).toMatchObject({ status: 'offen' });
    expect(doc).not.toHaveProperty('versandReservierungId');
    expect(doc).not.toHaveProperty('versandReserviertBis');
    expect((await erneut(erneutEvent(doc!._id))).status).toBe(200);
    expect((await einladungen.findOne({ _id: doc!._id }))!.tokenHash).not.toBe(doc!.tokenHash);
  });
  it('überschreibt nach verzögertem Erstversand keine neuere Versandbestätigung', async () => {
    const daten = basis('erstversand-verspaetet');
    const sperre = blockiereErstenVersand();
    const alt = einladen(event('einladen', daten));
    try {
      await sperre.wartet;
      const doc = await einladungen.findOne({ vereinId, email: daten.email });
      expect(doc).not.toBeNull();
      await einladungen.updateOne({ _id: doc!._id }, { $set: { versandReserviertBis: new Date(0) } });
      expect((await erneut(erneutEvent(doc!._id))).status).toBe(200);
      const neuerStand = await einladungen.findOne({ _id: doc!._id });
      sperre.freigeben();
      const antwort = await alt;
      expect(antwort.status).toBe(201);
      expect(await antwort.json()).toMatchObject({ versandFehler: true });
      expect(await einladungen.findOne({ _id: doc!._id })).toEqual(neuerStand);
    } finally { sperre.freigeben(); await alt; }
  });
  it('widerruft auch während eines laufenden Versands und verhindert Tokenersetzung', async () => {
    const id = await offeneEinladung('widerruf-waehrend-versand');
    const sperre = blockiereErstenVersand();
    const alt = erneut(erneutEvent(id));
    try {
      await sperre.wartet;
      expect((await widerrufen(erneutEvent(id))).status).toBe(200);
      const widerrufenStand = await einladungen.findOne({ _id: id });
      expect(widerrufenStand).toMatchObject({ status: 'widerrufen' });
      expect(widerrufenStand).not.toHaveProperty('versandReservierungId');
      sperre.freigeben();
      expect((await alt).status).toBe(409);
      expect(await einladungen.findOne({ _id: id })).toEqual(widerrufenStand);
    } finally { sperre.freigeben(); await alt; }
  });
});

describe('Erneuerung abgelaufener Einladungen und Rollenprofilprüfung', () => {
  const abgelaufen = { ablaufdatum: new Date(0) };
  it('erlaubt eine abgelaufene Einladung, sofern kein Konflikt besteht', async () => {
    const id = await offeneEinladung('abgelaufen-okay', abgelaufen);
    expect((await erneut(erneutEvent(id))).status).toBe(200);
    expect((await einladungen.findOne({ _id: id }))!.ablaufdatum.getTime()).toBeGreaterThan(Date.now());
  });
  it('blockiert eine abgelaufene Einladung neben einer neueren gültigen', async () => {
    const id = await offeneEinladung('abgelaufen-doppelt', abgelaufen);
    await offeneEinladung('abgelaufen-doppelt');
    const vorher = await einladungen.findOne({ _id: id });
    expect((await erneut(erneutEvent(id))).status).toBe(409);
    expect(await einladungen.findOne({ _id: id })).toEqual(vorher);
    expect(m.mail).not.toHaveBeenCalled();
  });
  it('blockiert neue Einladung während laufender Reservierung eines abgelaufenen Links', async () => {
    const suffix = 'abgelaufen-reserviert';
    const id = await offeneEinladung(suffix, abgelaufen);
    const sperre = blockiereErstenVersand();
    const alt = erneut(erneutEvent(id));
    try {
      await Promise.race([sperre.wartet, Promise.resolve(alt).then(() => { throw new Error('Versand nicht gestartet'); })]);
      expect((await einladen(event('einladen', basis(suffix)))).status).toBe(409);
      expect(m.mail).toHaveBeenCalledOnce();
      sperre.freigeben();
      expect((await alt).status).toBe(200);
    } finally { sperre.freigeben(); await alt; }
  });
  it('aktiviert höchstens eine von zwei parallelen abgelaufenen Einladungen', async () => {
    const suffix = 'abgelaufen-parallel';
    const ids = await Promise.all([offeneEinladung(suffix, abgelaufen), offeneEinladung(suffix, abgelaufen)]);
    const antworten = await Promise.all(ids.map(id => erneut(erneutEvent(id))));
    expect(antworten.map(r => r.status).sort()).toEqual([200, 409]);
    expect(await einladungen.countDocuments({ vereinId, email: email(suffix), status: 'offen', ablaufdatum: { $gt: new Date() } })).toBe(1);
    expect(m.mail).toHaveBeenCalledOnce();
  });
  it('verhindert verspätete Tokenerneuerung nach neuerer Einladung', async () => {
    const suffix = 'abgelaufen-verspaetet';
    const id = await offeneEinladung(suffix, abgelaufen);
    const sperre = blockiereErstenVersand();
    const alt = erneut(erneutEvent(id));
    try {
      await Promise.race([sperre.wartet, Promise.resolve(alt).then(() => { throw new Error('Versand nicht gestartet'); })]);
      await einladungen.updateOne({ _id: id }, { $set: { versandReserviertBis: new Date(0) } });
      expect((await einladen(event('einladen', basis(suffix)))).status).toBe(201);
      sperre.freigeben();
      expect((await alt).status).toBe(409);
      expect((await einladungen.findOne({ _id: id }))!.ablaufdatum).toEqual(new Date(0));
    } finally { sperre.freigeben(); await alt; }
  });
  it('berücksichtigt keine konkurrierende Einladung eines fremden Vereins', async () => {
    const suffix = 'abgelaufen-fremdverein';
    const id = await offeneEinladung(suffix, abgelaufen);
    const fremdVerein = new ObjectId().toHexString();
    const fremdId = await offeneEinladung(suffix, { vereinId: fremdVerein });
    try {
      const vorher = await einladungen.findOne({ _id: fremdId, vereinId: fremdVerein });
      expect((await erneut(erneutEvent(id))).status).toBe(200);
      expect(await einladungen.findOne({ _id: fremdId, vereinId: fremdVerein })).toEqual(vorher);
      expect(m.mail).toHaveBeenCalledOnce();
    } finally { await einladungen.deleteOne({ _id: fremdId, vereinId: fremdVerein }); }
  });
  it('verweigert erneuten Versand nach Anlage eines Kontos im eigenen Verein', async () => {
    const suffix = 'konto-vor-versand';
    const id = await offeneEinladung(suffix, abgelaufen);
    await db.collection('benutzer').insertOne({ ...basis(suffix), vereinId, aktiv: true });
    const vorher = await einladungen.findOne({ _id: id });
    expect((await erneut(erneutEvent(id))).status).toBe(409);
    expect(await einladungen.findOne({ _id: id })).toEqual(vorher);
    expect(m.mail).not.toHaveBeenCalled();
  });
  it('verweigert Tokenersetzung bei Kontoanlage während des externen Versands', async () => {
    const suffix = 'konto-waehrend-versand';
    const id = await offeneEinladung(suffix, abgelaufen);
    const vorher = await einladungen.findOne({ _id: id });
    const sperre = blockiereErstenVersand();
    const alt = erneut(erneutEvent(id));
    try {
      await Promise.race([sperre.wartet, Promise.resolve(alt).then(() => { throw new Error('Versand nicht gestartet'); })]);
      expect((await manuell(event('manuell', { ...basis(suffix), passwort: 'Testpasswort123!' }))).status).toBe(201);
      sperre.freigeben();
      expect((await alt).status).toBe(409);
      expect((await einladungen.findOne({ _id: id }))!.tokenHash).toBe(vorher!.tokenHash);
    } finally { sperre.freigeben(); await alt; }
  });
  it('prüft eine noch gültige Profilfreigabe vor und nach dem Versand', async () => {
    const profilId = new ObjectId();
    const id = await offeneEinladung('profil-freigabe', { ...abgelaufen, rollenprofilId: profilId.toHexString() });
    const vereine = db.collection('vereine');
    await db.collection('rollenprofile').insertOne({ _id: profilId, vereinId, namensschluessel: 'security-test-' + profilId, berechtigungen: ['inventar:lesen'] });
    await vereine.updateOne({ _id: new ObjectId(vereinId) }, { $set: { eigeneRollenAktiv: true, rollenSessionsFreigegeben: true } });
    const sperre = blockiereErstenVersand();
    const alt = erneut(erneutEvent(id));
    try {
      await Promise.race([sperre.wartet, Promise.resolve(alt).then(() => { throw new Error('Versand nicht gestartet'); })]);
      await vereine.updateOne({ _id: new ObjectId(vereinId) }, { $set: { rollenSessionsFreigegeben: false }, $inc: { rollenRevision: 1 } });
      sperre.freigeben();
      expect((await alt).status).toBe(409);
      expect((await einladungen.findOne({ _id: id }))!.ablaufdatum).toEqual(new Date(0));
    } finally {
      sperre.freigeben(); await alt;
      await vereine.updateOne({ _id: new ObjectId(vereinId) }, { $unset: { eigeneRollenAktiv: '', rollenSessionsFreigegeben: '' } });
    }
  });
});
