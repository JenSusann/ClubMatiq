import 'dotenv/config';
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { hash } from 'argon2';
import { createHash } from 'node:crypto';
vi.mock('../../../src/lib/server/mongodb', async () => {
  const { MongoClient } = await import('mongodb');
  if (!process.env.MONGODB_TEST_URI) throw new Error('MONGODB_TEST_URI fehlt');
  const client = new MongoClient(process.env.MONGODB_TEST_URI);
  return { client, db: client.db('clubmatiq_test') };
});
import { db, client } from '../../../src/lib/server/mongodb';
import { POST as login } from '../../../src/routes/api/anmelden/+server';
import { POST as logout } from '../../../src/routes/api/abmelden/+server';
import { POST as passwortAendern } from '../../../src/routes/api/passwort-aendern/+server';
import { PATCH as benutzerAendern } from '../../../src/routes/api/benutzer/[id]/+server';
import { handle } from '../../../src/hooks.server';
async function geschuetzterZugriff(sessionToken: string) {
  const cookies = { get: () => sessionToken, delete: vi.fn() };
  const event = { url: new URL('http://localhost/api/artikel'), cookies, locals: { benutzer: null, sessionId: null } };
  const resolve = vi.fn(async () => new Response('OK'));
  const response = await handle({ event, resolve } as never);
  return { response, cookies, resolve };
}
const vereinId = new ObjectId().toString();
const id = new ObjectId();
const email = `test-${id.toString()}@example.invalid`;
let token: string | undefined;
const cookie = { set: (_name: string, value: string) => { token = value; }, get: () => token, delete: () => { token = undefined; } };
function loginEvent(passwort: unknown, adresse: unknown = email) { return { getClientAddress: () => '192.0.2.31', request: new Request('http://localhost/api/anmelden', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: adresse, passwort }) }), cookies: cookie }; }
beforeAll(async () => { if (db.databaseName !== 'clubmatiq_test') throw new Error('Unsichere Testdatenbank'); await client.connect(); await db.collection('vereine').insertOne({ _id: new ObjectId(vereinId), name: 'Testverein Auth-Sessions', rollenRevision: 0 }); await db.collection('benutzer').insertOne({ _id: id, vereinId, email, vorname: 'Test', nachname: 'Login', rolle: 'admin', aktiv: true, passwortHash: await hash('Testpasswort!123') }); });
afterAll(async () => { await db.collection('sessions').deleteMany({ vereinId }); await db.collection('benutzer').deleteOne({ _id: id }); await db.collection('vereine').deleteOne({ _id: new ObjectId(vereinId) }); await client.close(); });
describe('Anmeldung und Session', () => {
  it('verweigert leere Anmeldedaten', async () => { expect((await login(loginEvent('') as never)).status).toBe(400); });
  it('verweigert unbekannte E-Mail', async () => { expect((await login(loginEvent('Testpasswort!123', 'unbekannt@example.invalid') as never)).status).toBe(401); });
  it('verweigert falsches Passwort', async () => { expect((await login(loginEvent('falsch') as never)).status).toBe(401); });
  it('erstellt Session mit gehashtem Token', async () => { const r = await login(loginEvent('Testpasswort!123') as never); expect(r.status).toBe(200); expect(token).toBeTruthy(); const s = await db.collection('sessions').findOne({ tokenHash: createHash('sha256').update(token!).digest('hex') }); expect(s?.vereinId).toBe(vereinId); expect(s?.tokenHash).not.toBe(token); });
  it('löscht Session beim Abmelden', async () => { const old = token!; const r = await logout({ cookies: cookie }); expect(r.status).toBe(200); expect(token).toBeUndefined(); expect(await db.collection('sessions').countDocuments({ tokenHash: createHash('sha256').update(old).digest('hex') })).toBe(0); });
  it('ersetzt bei erneuter Anmeldung nur die Sitzung desselben Browsers', async () => {
    const ziel = new ObjectId();
    const adresse = `rotation-${ziel}@example.invalid`;
    const passwort = 'Testpasswort!123';
    try {
      await db.collection('benutzer').insertOne({ _id: ziel, vereinId, email: adresse, vorname: 'Test', nachname: 'Rotation', rolle: 'admin', aktiv: true, passwortHash: await hash(passwort) });
      token = undefined;
      expect((await login(loginEvent(passwort, adresse) as never)).status).toBe(200);
      const alt = token!;
      token = undefined;
      expect((await login(loginEvent(passwort, adresse) as never)).status).toBe(200);
      const anderesGeraet = token!;
      token = alt;
      expect((await login(loginEvent('falsch', adresse) as never)).status).toBe(401);
      expect(token).toBe(alt);
      expect((await geschuetzterZugriff(alt)).response.status).toBe(200);
      expect((await login(loginEvent(passwort, adresse) as never)).status).toBe(200);
      const neu = token!;
      expect(neu).not.toBe(alt);
      expect(await db.collection('sessions').countDocuments({ tokenHash: createHash('sha256').update(alt).digest('hex') })).toBe(0);
      expect((await geschuetzterZugriff(alt)).response.status).toBe(401);
      expect((await geschuetzterZugriff(anderesGeraet)).response.status).toBe(200);
      expect((await geschuetzterZugriff(neu)).response.status).toBe(200);
    } finally {
      await db.collection('sessions').deleteMany({ vereinId, benutzerId: ziel.toString() });
      await db.collection('benutzer').deleteOne({ _id: ziel, vereinId });
      token = undefined;
    }
  });
  it('verweigert Login ohne Verein und bestehende Sitzung nach Entfernung des Vereins', async () => {
    const ziel = new ObjectId();
    const verein = new ObjectId();
    const verwaisteVereinsId = verein.toHexString();
    const adresse = `verwaist-${ziel}@example.invalid`;
    const passwort = 'Testpasswort!123';
    try {
      await db.collection('benutzer').insertOne({ _id: ziel, vereinId: verwaisteVereinsId, email: adresse, vorname: 'Test', nachname: 'Verwaist', rolle: 'admin', aktiv: true, passwortHash: await hash(passwort) });
      token = undefined;
      expect((await login(loginEvent(passwort, adresse) as never)).status).toBe(401);
      expect(token).toBeUndefined();
      expect(await db.collection('sessions').countDocuments({ benutzerId: ziel.toHexString() })).toBe(0);
      await db.collection('vereine').insertOne({ _id: verein, name: 'Testverein Verwaist', rollenRevision: 0 });
      expect((await login(loginEvent(passwort, adresse) as never)).status).toBe(200);
      const alt = token!;
      expect((await geschuetzterZugriff(alt)).response.status).toBe(200);
      const filter = { benutzerId: ziel.toHexString(), vereinId: verwaisteVereinsId };
      const vorher = await db.collection('sessions').findOne(filter);
      expect(vorher).not.toBeNull();
      await db.collection('vereine').deleteOne({ _id: verein });
      const result = await geschuetzterZugriff(alt);
      expect(result.response.status).toBe(401);
      expect(result.resolve).not.toHaveBeenCalled(); expect(result.cookies.delete).toHaveBeenCalled();
      expect(await db.collection('sessions').findOne(filter)).toEqual(vorher);
      expect((await login(loginEvent(passwort, adresse) as never)).status).toBe(401);
      expect(await db.collection('sessions').countDocuments(filter)).toBe(1);
      expect(await db.collection('benutzer').countDocuments({ _id: ziel, vereinId: verwaisteVereinsId })).toBe(1);
    } finally {
      await db.collection('sessions').deleteMany({ vereinId: verwaisteVereinsId, benutzerId: ziel.toHexString() });
      await db.collection('benutzer').deleteOne({ _id: ziel, vereinId: verwaisteVereinsId });
      await db.collection('vereine').deleteOne({ _id: verein });
      token = undefined;
    }
  });
  it('verweigert wiederverwendete Tokens nach Abmeldung', async () => {
    expect((await login(loginEvent('Testpasswort!123') as never)).status).toBe(200);
    const old = token!;
    expect((await geschuetzterZugriff(old)).response.status).toBe(200);
    expect((await logout({ cookies: cookie })).status).toBe(200);
    const result = await geschuetzterZugriff(old);
    expect(result.response.status).toBe(401);
    expect(result.resolve).not.toHaveBeenCalled();
    expect(result.cookies.delete).toHaveBeenCalled();
  });
  it('verweigert abgelaufene Sessions trotz vorhandenem Datenbankeintrag', async () => {
    expect((await login(loginEvent('Testpasswort!123') as never)).status).toBe(200);
    const old = token!;
    await db.collection('sessions').updateOne({ tokenHash: createHash('sha256').update(old).digest('hex') }, { $set: { ablaufdatum: new Date(Date.now() - 60000) } });
    const result = await geschuetzterZugriff(old);
    expect(result.response.status).toBe(401);
    expect(result.resolve).not.toHaveBeenCalled();
    expect(result.cookies.delete).toHaveBeenCalled();
    await logout({ cookies: cookie });
  });
  it('begrenzt neue Sessions auf zwei Stunden', async () => {
    expect((await login(loginEvent('Testpasswort!123') as never)).status).toBe(200);
    const s = await db.collection('sessions').findOne({ tokenHash: createHash('sha256').update(token!).digest('hex') });
    expect(s!.ablaufdatum.getTime() - s!.erstelltAm.getTime()).toBeGreaterThan(7199000);
    expect(s!.ablaufdatum.getTime() - s!.erstelltAm.getTime()).toBeLessThanOrEqual(7200000);
    await logout({ cookies: cookie });
  });
  it('verweigert Zugriff nach 30 Minuten Inaktivität', async () => {
    expect((await login(loginEvent('Testpasswort!123') as never)).status).toBe(200);
    await db.collection('sessions').updateOne({ tokenHash: createHash('sha256').update(token!).digest('hex') }, { $set: { letzteAktivitaet: new Date(Date.now() - 31 * 60000) } });
    expect((await geschuetzterZugriff(token!)).response.status).toBe(401);
    await logout({ cookies: cookie });
  });
  it('verweigert alte Sessions trotz neuer Aktivität und späterem Ablaufdatum', async () => {
    expect((await login(loginEvent('Testpasswort!123') as never)).status).toBe(200);
    await db.collection('sessions').updateOne({ tokenHash: createHash('sha256').update(token!).digest('hex') }, { $set: { erstelltAm: new Date(Date.now() - 121 * 60000) } });
    expect((await geschuetzterZugriff(token!)).response.status).toBe(401);
    await logout({ cookies: cookie });
  });
  it('widerruft Sessions beim Rollenwechsel zu Kassier (#79)', async () => {
    const ziel = new ObjectId();
    const adresse = `kassier-${ziel}@example.invalid`;
    try {
      await db.collection('benutzer').insertOne({ _id: ziel, vereinId, email: adresse, vorname: 'Test', nachname: 'Kassier', rolle: 'materialverantwortlich', aktiv: true, passwortHash: await hash('Testpasswort!123') });
      expect((await login(loginEvent('Testpasswort!123', adresse) as never)).status).toBe(200);
      const alt = token!;
      expect((await geschuetzterZugriff(alt)).response.status).toBe(200);
      const response = await benutzerAendern({ params: { id: ziel.toString() }, locals: { benutzer: { id: id.toString(), vereinId, rolle: 'admin' } }, request: new Request('http://localhost/api/benutzer/' + ziel, { method: 'PATCH', body: JSON.stringify({ rolle: 'kassier' }) }) } as never);
      expect(response.status).toBe(200);
      expect((await geschuetzterZugriff(alt)).response.status).toBe(401);
      expect((await login(loginEvent('Testpasswort!123', adresse) as never)).status).toBe(200);
      expect((await db.collection('benutzer').findOne({ _id: ziel }))?.rolle).toBe('kassier');
      expect((await geschuetzterZugriff(token!)).response.status).toBe(200);
    } finally {
      await db.collection('sessions').deleteMany({ vereinId, benutzerId: ziel.toString() });
      await db.collection('benutzer').deleteOne({ _id: ziel, vereinId });
      token = undefined;
    }
  });
  it('erlaubt Abmeldung ohne bestehende Session', async () => { expect((await logout({ cookies: cookie })).status).toBe(200); });
  it('widerruft nur andere Sitzungen nach erfolgreichem Passwortwechsel (#62)', async () => {
    const fremdId = new ObjectId();
    const fremdSession = new ObjectId();
    const bisher = 'Testpasswort!123';
    const neu = 'NeuesTestpasswort!456';
    try {
      expect((await login(loginEvent(bisher) as never)).status).toBe(200);
      const erster = token!;
      token = undefined; // Zweites Gerät ohne bisheriges Browser-Cookie.
      expect((await login(loginEvent(bisher) as never)).status).toBe(200);
      const zweiter = token!;
      const aktuell = await db.collection('sessions').findOne({ tokenHash: createHash('sha256').update(erster).digest('hex') });
      await db.collection('sessions').insertOne({ _id: fremdSession, benutzerId: fremdId.toString(), vereinId });
      const event = (alt: string) => ({
        locals: { benutzer: { id: id.toString(), vereinId }, sessionId: aktuell!._id.toString() },
        request: new Request('http://localhost/api/passwort-aendern', { method: 'POST', body: JSON.stringify({ bisher: alt, neu }) })
      });
      expect((await passwortAendern(event('falsch') as never)).status).toBe(401);
      expect((await geschuetzterZugriff(erster)).response.status).toBe(200);
      expect((await geschuetzterZugriff(zweiter)).response.status).toBe(200);
      expect((await passwortAendern(event(bisher) as never)).status).toBe(200);
      expect((await geschuetzterZugriff(erster)).response.status).toBe(200);
      expect((await geschuetzterZugriff(zweiter)).response.status).toBe(401);
      expect(await db.collection('sessions').findOne({ _id: fremdSession })).not.toBeNull();
      expect((await login(loginEvent(bisher) as never)).status).toBe(401);
      expect((await login(loginEvent(neu) as never)).status).toBe(200);
    } finally {
      await db.collection('benutzer').updateOne({ _id: id }, { $set: { passwortHash: await hash(bisher) } });
      await db.collection('sessions').deleteMany({ vereinId });
    }
  });

  it.each(['fehlend', 'abgelaufen', 'inaktiv', 'absolut-abgelaufen', 'fremdes-konto', 'fremder-verein'] as const)(
    'rollt Passwortwechsel bei ungültiger aktueller Sitzung zurück: %s', async grund => {
      const sessionId = new ObjectId();
      const weitere = new ObjectId();
      const jetzt = Date.now();
      const fristen = { erstelltAm: new Date(jetzt - 1000), letzteAktivitaet: new Date(jetzt - 1000), ablaufdatum: new Date(jetzt + 60000) };
      const sessions = db.collection('sessions');
      const konten = db.collection('benutzer');
      const vorher = await konten.findOne({ _id: id, vereinId });
      try {
        await sessions.insertOne({ _id: weitere, benutzerId: id.toHexString(), vereinId, tokenHash: weitere.toHexString(), ...fristen });
        if (grund !== 'fehlend') {
          await sessions.insertOne({
            _id: sessionId,
            benutzerId: grund === 'fremdes-konto' ? new ObjectId().toHexString() : id.toHexString(),
            vereinId: grund === 'fremder-verein' ? new ObjectId().toHexString() : vereinId,
            tokenHash: sessionId.toHexString(), ...fristen,
            ...(grund === 'abgelaufen' ? { ablaufdatum: new Date(jetzt - 1000) } : {}),
            ...(grund === 'inaktiv' ? { letzteAktivitaet: new Date(jetzt - 31 * 60000) } : {}),
            ...(grund === 'absolut-abgelaufen' ? { erstelltAm: new Date(jetzt - 121 * 60000) } : {})
          });
        }
        const r = await passwortAendern({
          locals: { benutzer: { id: id.toHexString(), vereinId }, sessionId: sessionId.toHexString() },
          request: new Request('http://localhost/api/passwort-aendern', { method: 'POST', body: JSON.stringify({ bisher: 'Testpasswort!123', neu: 'NichtGespeichert!456' }) })
        } as never);
        expect(r.status).toBe(401);
        expect(await konten.findOne({ _id: id, vereinId })).toEqual(vorher);
        expect(await sessions.findOne({ _id: weitere })).not.toBeNull();
      } finally {
        await sessions.deleteMany({ _id: { $in: [sessionId, weitere] } });
        // Schutz für nachfolgende Tests bei einer unerwartet erfolgreichen Mutation.
        if (vorher) await konten.updateOne({ _id: id, vereinId }, { $set: { passwortHash: vorher.passwortHash } });
      }
    }
  );

});
