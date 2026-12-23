vi.mock('../../../src/lib/server/auth-limit', () => ({ oeffentlicheAnfrageErlaubt: vi.fn(async () => true), einladungsVersandErlaubt: vi.fn(async () => true) }));
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';

const m = vi.hoisted(() => ({
  permission: vi.fn(), collection: vi.fn(), send: vi.fn(), token: vi.fn(), expiry: vi.fn()
}));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: m.collection }, client: { withSession: async (fn: (session: object) => unknown) => fn({ withTransaction: async (aktion: () => unknown) => aktion() }) } }));
vi.mock('../../../src/lib/server/berechtigungen', async (importOriginal) => ({ ...await importOriginal<typeof import('../../../src/lib/server/berechtigungen')>(), pruefeBerechtigung: m.permission }));
vi.mock('../../../src/lib/server/email', () => ({ versendeEinladung: m.send }));
vi.mock('../../../src/lib/server/einladungen', () => ({ erstelleEinladungstoken: m.token, berechneAblaufdatum: m.expiry }));
import { GET, POST } from '../../../src/routes/api/benutzer/einladen/+server';
import { POST as erneutPOST } from '../../../src/routes/api/benutzer/einladen/[id]/erneut/+server';
const vereinId = '507f1f77bcf86cd799439011';
const insertedId = new ObjectId('507f1f77bcf86cd799439012');
const locals = { benutzer: { id: '507f1f77bcf86cd799439013', vereinId, rolle: 'admin' } } as any;
const valid = { vorname: ' Ada ', nachname: ' Lovelace ', email: ' ADA@EXAMPLE.CH ', rolle: 'leiter' };
const post = (data: unknown, raw = false) => POST({ locals, request: new Request('https://clubmatiq.test/api/benutzer/einladen', { method: 'POST', headers: { 'content-type': 'application/json' }, body: raw ? String(data) : JSON.stringify(data) }) } as any);
const get = () => GET({ locals } as any);
let users: any, invites: any, clubs: any;
beforeEach(() => {
  vi.clearAllMocks();
  m.permission.mockReturnValue(null);
  m.token.mockReturnValue({ token: 'my-token', tokenHash: 'my-hash' });
  m.expiry.mockReturnValue(new Date('2030-01-01'));
  m.send.mockResolvedValue({ id: 'resend-123' });
  users = { findOne: vi.fn().mockImplementation(async (filter: { _id?: unknown }) => filter._id ? { rolle: 'admin', aktiv: true } : null) };
  invites = { findOne: vi.fn().mockResolvedValue(null), insertOne: vi.fn().mockResolvedValue({ insertedId }), updateOne: vi.fn().mockResolvedValue({ modifiedCount: 1 }), find: vi.fn() };
  clubs = { findOne: vi.fn().mockResolvedValue({ name: 'Turnverein' }), findOneAndUpdate: vi.fn().mockResolvedValue({ name: 'Turnverein' }) };
  m.collection.mockImplementation((name: string) => ({ benutzer: users, einladungen: invites, vereine: clubs } as any)[name]);
  delete process.env.PUBLIC_APP_URL;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('Benutzereinladungen POST – Validierung', () => {
  it('prüft die Berechtigung zuerst', async () => { m.permission.mockReturnValue(new Response('verboten', { status: 403 })); expect((await post(valid)).status).toBe(403); expect(m.collection).not.toHaveBeenCalled(); });
  it('weist ungültiges JSON zurück', async () => { expect((await post('{', true)).status).toBe(400); });
  it.each([null, [], 123, 'test', true])('weist nicht-objektartige Eingabe %s zurück', async (input) => { expect((await post(input)).status).toBe(400); });
  it.each([
    {}, { ...valid, vorname: '' }, { ...valid, nachname: ' ' }, { ...valid, email: '' }, { ...valid, rolle: null },
    { ...valid, vorname: 12 }, { ...valid, nachname: 12 }, { ...valid, email: 12 },
  ])('weist fehlende Pflichtfelder zurück %#', async (input) => { expect((await post(input)).status).toBe(400); });
  it.each([
    { ...valid, vorname: 'x'.repeat(101) }, { ...valid, nachname: 'x'.repeat(101) }, { ...valid, email: 'a'.repeat(250) + '@b.ch' },
    { ...valid, email: 'kein-at-zeichen' }, { ...valid, email: 'x@y' }
  ])('weist ungültige Namen/E-Mails zurück %#', async (input) => { expect((await post(input)).status).toBe(400); });
  it.each([{ rollenprofilId: '507f1f77bcf86cd799439012', rolle: 'admin' }, { rollenprofilIds: [] }, { rollenprofilId: null }])('verhindert vorzeitige Profilzuweisung %j', async patch => {
    expect((await post({ ...valid, ...patch })).status).toBe(400);
    expect(m.collection).not.toHaveBeenCalled();
    expect(m.send).not.toHaveBeenCalled();
  });
  it('weist unbekannte Rollen zurück', async () => { expect((await post({ ...valid, rolle: 'superuser' })).status).toBe(400); });
  it.each(['admin', 'materialverantwortlich', 'leiter', 'mitglied'])('akzeptiert Rolle %s', async (rolle) => { expect((await post({ ...valid, rolle })).status).toBe(201); });
});

describe('Benutzereinladungen POST – Datenbank und Versand', () => {
  it('weist bestehende Benutzer zurück', async () => { users.findOne.mockResolvedValue({ _id: insertedId }); expect((await post(valid)).status).toBe(409); expect(invites.insertOne).not.toHaveBeenCalled(); });
  it('weist gültige offene Einladungen zurück', async () => { invites.findOne.mockResolvedValue({ _id: insertedId }); expect((await post(valid)).status).toBe(409); expect(invites.insertOne).not.toHaveBeenCalled(); });
  it('speichert und versendet Einladung mit normalisierten Daten', async () => {
    const response = await post(valid);
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ erfolg: true, einladung: { id: insertedId.toString(), email: 'ada@example.ch', rolle: 'leiter', versendet: true }, versandFehler: false });
    expect(invites.insertOne).toHaveBeenCalledWith(expect.objectContaining({ vereinId, email: 'ada@example.ch', vorname: 'Ada', nachname: 'Lovelace', status: 'offen', tokenHash: 'my-hash' }), { session: expect.any(Object) });
    expect(clubs.findOneAndUpdate).toHaveBeenCalledWith({ _id: new ObjectId(vereinId) }, { $inc: { rollenRevision: 1 } }, { session: expect.any(Object), returnDocument: 'after' });
    expect(m.send).toHaveBeenCalledWith(expect.objectContaining({ email: 'ada@example.ch', verein: 'Turnverein', link: 'https://clubmatiq.test/einladung#my-token' }));
    expect(invites.updateOne).toHaveBeenCalledWith(expect.objectContaining({ _id: insertedId, vereinId, tokenHash: 'my-hash', versandReservierungId: expect.any(String) }), { $set: expect.objectContaining({ resendId: 'resend-123' }) });
  });
  it('verwendet PUBLIC_APP_URL ohne abschliessenden Slash', async () => { process.env.PUBLIC_APP_URL = 'https://clubmatiq.example/'; await post(valid); expect(m.send).toHaveBeenCalledWith(expect.objectContaining({ link: 'https://clubmatiq.example/einladung#my-token' })); });
  it('verwendet Ersatzname, falls Vereinsname fehlt', async () => { clubs.findOne.mockResolvedValue({ name: 123 }); await post(valid); expect(m.send).toHaveBeenCalledWith(expect.objectContaining({ verein: 'deinem Verein' })); });
  it('meldet Versandfehler, bewahrt aber die gespeicherte Einladung', async () => { m.send.mockRejectedValue(new Error('mail')); const r = await post(valid); expect(r.status).toBe(201); expect(await r.json()).toMatchObject({ versandFehler: true, einladung: { versendet: false } }); expect(invites.insertOne).toHaveBeenCalled(); });
  it('gibt nach fehlgeschlagenem Erstversand ausschliesslich die eigene offene Reservierung frei', async () => {
    m.send.mockRejectedValue(new Error('mail'));
    expect((await post(valid)).status).toBe(201);
    const versandReservierungId = invites.insertOne.mock.calls[0][0].versandReservierungId;
    expect(invites.updateOne).toHaveBeenCalledOnce();
    expect(invites.updateOne).toHaveBeenCalledWith(
      { _id: insertedId, vereinId, status: 'offen', tokenHash: 'my-hash', versandReservierungId },
      { $unset: { versandReserviertBis: '', versandReservierungId: '' } }
    );
  });
  it('bewahrt Einladung und generischen Versandfehler bei fehlgeschlagener Bereinigung', async () => {
    m.send.mockRejectedValue(new Error('mail intern'));
    invites.updateOne.mockRejectedValueOnce(new Error('db intern'));
    const antwort = await post(valid);
    expect(antwort.status).toBe(201);
    const ergebnis = await antwort.json();
    expect(ergebnis).toMatchObject({ erfolg: true, versandFehler: true, einladung: { versendet: false } });
    expect(JSON.stringify(ergebnis)).not.toContain('intern');
  });
  it('meldet keine erfolgreiche Versandbestätigung nach Verlust der Reservierung', async () => {
    invites.updateOne.mockResolvedValueOnce({ modifiedCount: 0 });
    expect(await (await post(valid)).json()).toMatchObject({ versandFehler: true, einladung: { versendet: false } });
    const reservierung = invites.insertOne.mock.calls[0][0].versandReservierungId;
    expect(invites.updateOne.mock.calls[0][0]).toMatchObject({ versandReservierungId: reservierung, tokenHash: 'my-hash' });
    expect(invites.updateOne.mock.calls[1]).toEqual([{ _id: insertedId, vereinId, status: 'offen', tokenHash: 'my-hash', versandReservierungId: reservierung }, { $unset: { versandReserviertBis: '', versandReservierungId: '' } }]);
  });
  it('meldet Updatefehler als Versandfehler', async () => { invites.updateOne.mockRejectedValue(new Error('update')); const r = await post(valid); expect(r.status).toBe(201); expect((await r.json()).versandFehler).toBe(true); });
  it('meldet Datenbankfehler mit 500', async () => { users.findOne.mockRejectedValue(new Error('db')); expect((await post(valid)).status).toBe(500); });
  it('verweigert Versand bei zwischenzeitlich entzogenen Adminrechten', async () => { users.findOne.mockResolvedValue(null); expect((await post(valid)).status).toBe(403); expect(invites.insertOne).not.toHaveBeenCalled(); expect(m.send).not.toHaveBeenCalled(); });
  it('verweigert Versand bei zwischenzeitlich entferntem Verein', async () => { clubs.findOneAndUpdate.mockResolvedValueOnce(null); expect((await post(valid)).status).toBe(403); expect(invites.insertOne).not.toHaveBeenCalled(); expect(m.send).not.toHaveBeenCalled(); });
  it('verweigert parallel angelegte Einladung in der Transaktion', async () => { invites.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce({ status: 'offen' }); expect((await post(valid)).status).toBe(409); expect(invites.insertOne).not.toHaveBeenCalled(); expect(m.send).not.toHaveBeenCalled(); });
  it('verweigert parallel angelegtes Konto in der Transaktion', async () => { users.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce({ rolle: 'admin', aktiv: true }).mockResolvedValueOnce({ email: 'ada@example.ch' }); expect((await post(valid)).status).toBe(409); expect(invites.insertOne).not.toHaveBeenCalled(); expect(m.send).not.toHaveBeenCalled(); });
  it('meldet Insertfehler mit 500', async () => { invites.insertOne.mockRejectedValue(new Error('db')); expect((await post(valid)).status).toBe(500); });
});

describe('Benutzereinladungen GET', () => {
  it('prüft die Berechtigung', async () => { m.permission.mockReturnValue(new Response(null, { status: 403 })); expect((await get()).status).toBe(403); });
  it('liefert offene, abgelaufene und angenommene Einladungen', async () => {
    const toArray = vi.fn().mockResolvedValue([
      { _id: insertedId, vorname: 'A', nachname: 'B', email: 'a@b.ch', rolle: 'leiter', status: 'offen', erstelltAm: new Date('2020-01-01'), ablaufdatum: new Date('2999-01-01'), tokenHash: 'testhash', resendId: 'testid' },
      { _id: insertedId, vorname: 'C', nachname: 'D', email: 'c@d.ch', rolle: 'mitglied', status: 'offen', erstelltAm: new Date('2020-01-01'), ablaufdatum: new Date('2020-01-01'), versendetAm: new Date('2020-01-01') },
      { _id: insertedId, vorname: 'E', nachname: 'F', email: 'e@f.ch', rolle: 'admin', status: 'angenommen', erstelltAm: new Date('2020-01-01'), ablaufdatum: new Date('2020-01-01') }
    ]);
    const sort = vi.fn().mockReturnValue({ toArray }); invites.find.mockReturnValue({ sort });
    const r = await get(); expect(r.status).toBe(200);
    const data = await r.json(); expect(data.map((x: any) => x.status)).toEqual(['offen', 'abgelaufen', 'angenommen']); expect(data[0].versendet).toBe(false); expect(data[1].versendet).toBe(true); expect(data[0].versendetAm).toBeNull(); expect(data[0]).not.toHaveProperty('tokenHash'); expect(data[0]).not.toHaveProperty('resendId');
    expect(invites.find).toHaveBeenCalledWith({ vereinId }, { projection: { vorname: 1, nachname: 1, email: 1, rolle: 1, rollenprofilId: 1, status: 1, erstelltAm: 1, ablaufdatum: 1, versendetAm: 1 } });
    expect(r.headers.get('Cache-Control')).toBe('private, no-store'); expect(sort).toHaveBeenCalledWith({ erstelltAm: -1 });
  });
  it('liefert leere Liste', async () => { invites.find.mockReturnValue({ sort: () => ({ toArray: async () => [] }) }); expect(await (await get()).json()).toEqual([]); });
  it('meldet Datenbankfehler mit 500', async () => { invites.find.mockImplementation(() => { throw new Error('db'); }); expect((await get()).status).toBe(500); });
});


const againvereinId = '507f1f77bcf86cd799439011'; const againid = '507f1f77bcf86cd799439012';
const againlocals = { benutzer: { id: locals.benutzer.id, vereinId: againvereinId, rolle: 'admin' } } as any;
const againpost = (theId = againid) => erneutPOST({ locals: againlocals, params: { id: theId }, request: new Request('https://clubmatiq.test/api/benutzer/einladen/' + theId + '/erneut', { method: 'POST' }) } as any);
let againinvites: any, againclubs: any, againinvitation: any, againprofiles: any;
describe('Einladungen – erneut versenden', () => {
 beforeEach(() => {
  vi.clearAllMocks(); vi.spyOn(console, 'error').mockImplementation(() => {});
  m.permission.mockReturnValue(null); m.send.mockResolvedValue({ id: 'resend-new' }); m.token.mockReturnValue({ token: 'new-token', tokenHash: 'new-hash' }); m.expiry.mockReturnValue(new Date('2030-01-01'));
  againinvitation = { _id: new ObjectId(againid), vereinId: againvereinId, email: 'ada@example.ch', vorname: 'Ada', status: 'offen', rolle: 'mitglied', tokenHash: 'old-hash' };
  againinvites = { findOne: vi.fn().mockImplementation(async (filter: { _id?: unknown }) => filter._id instanceof ObjectId ? againinvitation : null), updateOne: vi.fn().mockResolvedValue({ matchedCount: 1, modifiedCount: 1 }) };
  againclubs = { findOne: vi.fn().mockResolvedValue({ name: 'Turnverein' }), findOneAndUpdate: vi.fn().mockResolvedValue({ name: 'Turnverein' }) };
  againprofiles = { findOne: vi.fn().mockResolvedValue({ berechtigungen: ['inventar:lesen'] }) };
  m.collection.mockImplementation((name: string) => ({ einladungen: againinvites, vereine: againclubs, benutzer: users, rollenprofile: againprofiles } as any)[name]);
  delete process.env.PUBLIC_APP_URL;
});
describe('Einladung erneut versenden', () => {
  it('prüft Berechtigung zuerst', async () => { m.permission.mockReturnValue(new Response(null, { status: 403 })); expect((await againpost()).status).toBe(403); expect(m.collection).not.toHaveBeenCalled(); });
  it('weist ungültige ID zurück', async () => { expect((await againpost('invalid')).status).toBe(400); });
  it('weist fehlende offene Einladung zurück', async () => { againinvites.findOne.mockResolvedValue(null); expect((await againpost()).status).toBe(404); });
  it('begrenzt wiederholten Versand innerhalb einer Minute', async () => { againinvitation.versendetAm = new Date(); expect((await againpost()).status).toBe(429); expect(m.send).not.toHaveBeenCalled(); });
  it('versendet ohne früheres Versanddatum', async () => {
    const r = await againpost(); expect(r.status).toBe(200); expect(await r.json()).toMatchObject({ erfolg: true });
    expect(m.send).toHaveBeenCalledWith(expect.objectContaining({ email: 'ada@example.ch', vorname: 'Ada', verein: 'Turnverein', link: 'https://clubmatiq.test/einladung#new-token' }));
    expect(againinvites.updateOne).toHaveBeenCalledWith({ _id: againinvitation._id, vereinId: againvereinId, status: 'offen', tokenHash: 'old-hash', versandReservierungId: expect.any(String) }, { $set: expect.objectContaining({ tokenHash: 'new-hash', resendId: 'resend-new', versendetAm: expect.any(Date) }) }, { session: expect.any(Object) });
  });
  it('reserviert nur mit aktueller Adminberechtigung und eindeutiger Versand-ID', async () => {
    expect((await againpost()).status).toBe(200);
    const [filter, update, optionen] = againinvites.updateOne.mock.calls[0];
    expect(filter).toMatchObject({ _id: againinvitation._id, vereinId: againvereinId, status: 'offen', tokenHash: 'old-hash' });
    expect(optionen.session).toBeDefined();
    expect(update.$set.versandReservierungId).toEqual(expect.any(String));
    expect(againinvites.updateOne.mock.calls[1][0].versandReservierungId).toBe(update.$set.versandReservierungId);
  });
  it('verweigert erneuten Versand bei entzogener Adminrolle', async () => {
    users.findOne.mockResolvedValueOnce(null);
    expect((await againpost()).status).toBe(403);
    expect(againinvites.updateOne).not.toHaveBeenCalled(); expect(m.send).not.toHaveBeenCalled();
  });
  it('verweigert erneuten Versand bei fehlendem Verein', async () => {
    againclubs.findOneAndUpdate.mockResolvedValueOnce(null);
    expect((await againpost()).status).toBe(403);
    expect(againinvites.updateOne).not.toHaveBeenCalled(); expect(m.send).not.toHaveBeenCalled();
  });
  it('erlaubt Versand nach mehr als einer Minute', async () => { againinvitation.versendetAm = new Date(Date.now() - 61_000); expect((await againpost()).status).toBe(200); });
  it('verwendet konfigurierte URL und Vereinsersatzname', async () => { process.env.PUBLIC_APP_URL = 'https://app.example/'; againclubs.findOne.mockResolvedValue(null); expect((await againpost()).status).toBe(200); expect(m.send).toHaveBeenCalledWith(expect.objectContaining({ verein: 'deinem Verein', link: 'https://app.example/einladung#new-token' })); });
  it('blockiert ein inzwischen im eigenen Verein registriertes Konto', async () => {
    users.findOne.mockImplementation(async (filter: { _id?: unknown }) => filter._id ? { rolle: 'admin' } : { email: againinvitation.email });
    expect((await againpost()).status).toBe(409);
    expect(users.findOne).toHaveBeenCalledWith({ vereinId: againvereinId, email: againinvitation.email }, { session: expect.any(Object) });
    expect(againinvites.updateOne).not.toHaveBeenCalled(); expect(m.send).not.toHaveBeenCalled();
  });
  it('blockiert eine andere gültige oder reservierte Einladung im eigenen Verein', async () => {
    againinvites.findOne.mockImplementation(async (filter: { _id?: unknown }) => filter._id instanceof ObjectId ? againinvitation : { status: 'offen' });
    expect((await againpost()).status).toBe(409);
    expect(againinvites.findOne).toHaveBeenCalledWith({
      _id: { $ne: againinvitation._id }, vereinId: againvereinId, email: againinvitation.email, status: 'offen',
      $or: [{ ablaufdatum: { $gt: expect.any(Date) } }, { versandReserviertBis: { $gt: expect.any(Date) } }]
    }, { session: expect.any(Object) });
    expect(m.send).not.toHaveBeenCalled();
  });
  it('blockiert nicht freigegebene Profileinladungen', async () => {
    againinvitation.rollenprofilId = new ObjectId().toHexString();
    againclubs.findOne.mockResolvedValue(null);
    expect((await againpost()).status).toBe(409); expect(m.send).not.toHaveBeenCalled();
  });
  it('blockiert entfernte oder fremde Rollenprofile', async () => {
    againinvitation.rollenprofilId = new ObjectId().toHexString();
    againprofiles.findOne.mockResolvedValue(null);
    expect((await againpost()).status).toBe(409);
    expect(againprofiles.findOne).toHaveBeenCalledWith({ _id: new ObjectId(againinvitation.rollenprofilId), vereinId: againvereinId }, { session: expect.any(Object) });
    expect(m.send).not.toHaveBeenCalled();
  });
  it.each([{ rolle: 'unbekannt' }, { rollenprofilIds: [] }, { rolle: 'admin', rollenprofilId: '507f1f77bcf86cd799439012' }])('verweigert ungültige gespeicherte Rollenfelder %j', async patch => {
    Object.assign(againinvitation, patch);
    expect((await againpost()).status).toBe(409); expect(m.send).not.toHaveBeenCalled();
  });
  it('prüft freigegebenes Rollenprofil vor Reservierung und Tokenersetzung', async () => {
    againinvitation.rollenprofilId = new ObjectId().toHexString();
    againclubs.findOne.mockImplementation(async (filter: { eigeneRollenAktiv?: boolean }) => filter.eigeneRollenAktiv ? { eigeneRollenAktiv: true, rollenSessionsFreigegeben: true } : { name: 'Turnverein' });
    expect((await againpost()).status).toBe(200);
    expect(againprofiles.findOne).toHaveBeenCalledTimes(2);
  });
  it('ersetzt den Token nicht, wenn während des Versands ein Konto angelegt wurde', async () => {
    m.send.mockImplementationOnce(async () => {
      users.findOne.mockImplementation(async (filter: { _id?: unknown }) => filter._id ? { rolle: 'admin' } : { email: againinvitation.email });
      return { id: 'resend-new' };
    });
    expect((await againpost()).status).toBe(409);
    expect(againinvites.updateOne).toHaveBeenCalledTimes(2);
    expect(againinvites.updateOne.mock.calls[1][0]).toMatchObject({ _id: againinvitation._id, vereinId: againvereinId, status: 'offen', versandReservierungId: expect.any(String) });
    expect(againinvites.updateOne.mock.calls[1][1]).toEqual({ $unset: { versandReserviertBis: '', versandReservierungId: '' } });
    expect(againinvites.updateOne.mock.calls[1][0].versandReservierungId).toBe(againinvites.updateOne.mock.calls[0][1].$set.versandReservierungId);
  });
  it('liefert 502 bei Versandfehler und gibt nur die eigene Reservierung frei', async () => {
    m.send.mockRejectedValue(new Error('mail'));
    expect((await againpost()).status).toBe(502);
    expect(againinvites.updateOne).toHaveBeenCalledTimes(2);
    const reservierungId = againinvites.updateOne.mock.calls[0][1].$set.versandReservierungId;
    expect(againinvites.updateOne.mock.calls[1][0]).toMatchObject({ _id: againinvitation._id, vereinId: againvereinId, status: 'offen', versandReservierungId: reservierungId });
    expect(againinvites.updateOne.mock.calls[1][1]).toEqual({ $unset: { versandReserviertBis: '', versandReservierungId: '' } });
  });
  it('überschreibt bei fehlgeschlagener Freigabe keine fremde Reservierung', async () => {
    m.send.mockRejectedValue(new Error('mail'));
    againinvites.updateOne.mockResolvedValueOnce({ matchedCount: 1 }).mockResolvedValueOnce({ matchedCount: 0 });
    expect((await againpost()).status).toBe(502);
    const id = againinvites.updateOne.mock.calls[0][1].$set.versandReservierungId;
    expect(againinvites.updateOne.mock.calls[1][0].versandReservierungId).toBe(id);
    expect(againinvites.updateOne).toHaveBeenCalledTimes(2);
  });
  it('bewahrt die ursprüngliche Fehlermeldung bei Datenbankfehler während der Freigabe', async () => {
    m.send.mockRejectedValue(new Error('mail'));
    againinvites.updateOne.mockResolvedValueOnce({ matchedCount: 1 }).mockRejectedValueOnce(new Error('db'));
    expect((await againpost()).status).toBe(502);
    expect(againinvites.updateOne).toHaveBeenCalledTimes(2);
  });
  it('sendet nicht, wenn eine andere Anfrage bereits reserviert hat', async () => {
    againinvites.updateOne.mockResolvedValueOnce({ matchedCount: 0 });
    expect((await againpost()).status).toBe(429);
    expect(m.send).not.toHaveBeenCalled();
  });
  it('überschreibt keine zwischenzeitlich geänderte Einladung und bereinigt nur eigene Reservierung', async () => {
    againinvites.updateOne.mockResolvedValueOnce({ matchedCount: 1 }).mockResolvedValueOnce({ matchedCount: 0 });
    expect((await againpost()).status).toBe(409);
    expect(againinvites.updateOne).toHaveBeenCalledTimes(3);
    const reservierungId = againinvites.updateOne.mock.calls[0][1].$set.versandReservierungId;
    expect(againinvites.updateOne.mock.calls[2][0]).toMatchObject({ _id: againinvitation._id, vereinId: againvereinId, status: 'offen', versandReservierungId: reservierungId });
    expect(againinvites.updateOne.mock.calls[2][1]).toEqual({ $unset: { versandReserviertBis: '', versandReservierungId: '' } });
  });
  it('liefert 502 bei Updatefehler', async () => { againinvites.updateOne.mockRejectedValue(new Error('db')); expect((await againpost()).status).toBe(502); });
});

});

import { DELETE as widerrufen } from '../../../src/routes/api/benutzer/einladen/[id]/+server';
describe('Einladungswiderruf – Status und Fehlerpfade (#38)', () => {
  const del = (id = insertedId.toString()) => widerrufen({locals,params:{id}} as never);
  it('verweigert fehlende Berechtigung', async () => {
    m.permission.mockReturnValue(new Response(null,{status:403}));
    expect((await del()).status).toBe(403); expect(m.collection).not.toHaveBeenCalled();
  });
  it('verwirft ungültige ID', async () => { expect((await del('bad')).status).toBe(400); expect(m.collection).not.toHaveBeenCalled(); });
  it('findet fremde Einladung nicht', async () => { expect((await del()).status).toBe(404); expect(invites.findOne).toHaveBeenCalledWith({_id:insertedId,vereinId}, {session:expect.any(Object)}); });
  it.each(['angenommen','widerrufen'])('verweigert Status %s', async status => {
    invites.findOne.mockResolvedValue({status}); expect((await del()).status).toBe(409); expect(invites.updateOne).not.toHaveBeenCalled();
  });
  it('widerruft offene Einladung atomar', async () => {
    invites.findOne.mockResolvedValue({status:'offen'}); expect((await del()).status).toBe(200);
    expect(invites.updateOne).toHaveBeenCalledWith({_id:insertedId,vereinId,status:'offen'},{$set:{status:'widerrufen',widerrufenAm:expect.any(Date)},$unset:{versandReservierungId:'',versandReserviertBis:''}}, {session:expect.any(Object)});
  });
  it('verweigert Widerruf bei entzogener Adminrolle', async () => {
    users.findOne.mockResolvedValueOnce(null);
    expect((await del()).status).toBe(403);
    expect(invites.findOne).not.toHaveBeenCalled(); expect(invites.updateOne).not.toHaveBeenCalled();
  });
  it('verhindert konkurrierenden Widerruf', async () => {
    invites.findOne.mockResolvedValue({status:'offen'}); invites.updateOne.mockResolvedValue({modifiedCount:0}); expect((await del()).status).toBe(409);
  });
  it.each([new Error('db'),'db'])('meldet Datenbankfehler', async error => {
    invites.findOne.mockRejectedValue(error); expect((await del()).status).toBe(500);
  });
});

