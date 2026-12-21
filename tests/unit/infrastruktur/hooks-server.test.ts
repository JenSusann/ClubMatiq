import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';

const { findOne, vereinFindOne, collection, updateOne } = vi.hoisted(() => ({ findOne: vi.fn(), vereinFindOne: vi.fn(), collection: vi.fn(), updateOne: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection } }));
import { handle } from '../../../src/hooks.server';
import { GET } from '../../../src/routes/api/session/+server';
import { POST } from '../../../src/routes/api/session/aktivitaet/+server';

const uid = '507f1f77bcf86cd799439011';
const sid = '507f1f77bcf86cd799439012';
const vid = '507f1f77bcf86cd799439013';
const user = { _id: new ObjectId(uid), vereinId: vid, vorname: 'Ada', nachname: 'Test', email: 'ada@example.test', rolle: 'admin' };
const session = { _id: new ObjectId(sid), benutzerId: uid, vereinId: vid, erstelltAm: new Date(), ablaufdatum: new Date(Date.now() + 7200000), letzteAktivitaet: new Date() };
function run(path: string, token?: string, init?: RequestInit) {
  const cookies = { get: vi.fn(() => token), delete: vi.fn() };
  const event = { url: new URL('http://localhost' + path), request: new Request('http://localhost' + path, init), cookies, locals: { benutzer: { alt: true }, sessionId: 'alt', effektiveBerechtigungen: ['verein:verwalten'] as readonly string[] | undefined } };
  const resolve = vi.fn(async () => new Response('OK', { status: 200 }));
  return { event, cookies, resolve, response: handle({ event, resolve } as never) };
}
describe('Server-Hook – Authentifizierung und Routing', () => {
  beforeEach(() => { vi.clearAllMocks(); collection.mockImplementation((name: string) => ({ findOne: name === 'vereine' ? vereinFindOne : findOne, updateOne })); updateOne.mockResolvedValue({ matchedCount: 1 }); findOne.mockResolvedValue(null); vereinFindOne.mockResolvedValue({ _id: new ObjectId(vid) }); });
  afterEach(() => vi.unstubAllEnvs());
  it('lässt den Demo-Admin die Seite für die Mailvorschau öffnen', async () => {
    vi.stubEnv('MONGODB_DB_NAME', 'clubmatiq_demo');
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce(user);
    const x = run('/mail-einstellungen', 'token');
    expect((await x.response).status).toBe(200);
    expect(x.resolve).toHaveBeenCalledOnce();
  });
  it.each([
    ['/api/mail-einstellungen', 'GET'],
    ['/api/mail-einstellungen', 'PUT'],
    ['/api/mail-einstellungen/test', 'POST']
  ])('blockiert Demo-Mail-API %s (%s) selbst für Administratoren', async (path, method) => {
    vi.stubEnv('MONGODB_DB_NAME', 'clubmatiq_demo');
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce(user);
    const x = run(path, 'token', { method });
    const r = await x.response;
    expect(r.status).toBe(403);
    expect(await r.json()).toMatchObject({ code: 'DEMO_INTEGRATION_DEAKTIVIERT' });
    expect(x.resolve).not.toHaveBeenCalled();
  });
  it.each(['/', '/anmelden', '/registrieren', '/funktionen', '/einladung', '/docs', '/docs/api', '/api/anmelden', '/api/registrieren', '/api/einladung'])('erlaubt öffentliche Route %s', async (path) => {
    const x = run(path); expect((await x.response).status).toBe(200); expect(x.resolve).toHaveBeenCalledOnce(); expect(x.event.locals.benutzer).toBeNull(); expect(x.event.locals.sessionId).toBeNull();
  });
  it.each([
    { method: 'POST', headers: new Headers({ origin: 'https://fremd.example' }) },
    { method: 'PATCH', headers: new Headers({ origin: 'null' }) },
    { method: 'DELETE', headers: new Headers({ 'sec-fetch-site': 'cross-site' }) },
    { method: 'POST', headers: new Headers({ 'sec-fetch-site': 'same-site' }) }
  ])('blockiert fremde Schreibanfrage vor Sessionzugriff %j', async init => {
    const x = run('/api/artikel', 'token', init);
    const r = await x.response;
    expect(r.status).toBe(403);
    expect(await r.json()).toMatchObject({ code: 'HERKUNFT_NICHT_ERLAUBT' });
    expect(collection).not.toHaveBeenCalled();
    expect(x.resolve).not.toHaveBeenCalled();
  });
  it('schützt auch öffentliche Login-API gegen fremde Schreibanfragen', async () => {
    const x = run('/api/anmelden', undefined, { method: 'POST', headers: { origin: 'https://fremd.example' } });
    expect((await x.response).status).toBe(403);
    expect(x.resolve).not.toHaveBeenCalled();
  });
  it('erlaubt gleichartige Schreibanfrage aus derselben Origin', async () => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce(user);
    const x = run('/api/artikel', 'token', { method: 'PATCH', headers: { origin: 'http://localhost', 'sec-fetch-site': 'same-origin' } });
    expect((await x.response).status).toBe(200);
    expect(x.resolve).toHaveBeenCalledOnce();
  });
  it('setzt Sicherheitsheader auch bei öffentlichen und abgelehnten APIs', async () => {
    for (const path of ['/api/anmelden', '/api/artikel']) {
      const r = await run(path).response;
      expect(r.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(r.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
      expect(r.headers.get('Referrer-Policy')).toBe('no-referrer');
      expect(r.headers.get('Cache-Control')).toContain('no-store');
    }
  });
  it.each(['/api/artikel', '/api/ausleihen', '/api/vereine'])('schützt API %s ohne Anmeldung', async path => {
    const x = run(path); const r = await x.response; expect(r.status).toBe(401); expect(await r.json()).toMatchObject({ code: 'NICHT_ANGEMELDET' }); expect(x.resolve).not.toHaveBeenCalled();
  });
  it.each(['/dashboard', '/inventar', '/ausleihen'])('leitet geschützte Seite %s zur Anmeldung um', async path => {
    const x = run(path); await expect(x.response).rejects.toMatchObject({ status: 303, location: '/anmelden?redirect=' + encodeURIComponent(path) });
  });
  it.each(["/administration","/benutzer","/stammdaten","/stammdaten/mitglieder","/ausleihen","/qr-code","/meldungen","/mail-einstellungen","/vereinseinstellungen","/inventar/neu","/inventar/507f1f77bcf86cd799439011/bearbeiten","/vereinskleider/verkauf","/vereinskleider/retouren","/vereinskleider/sammelbestellungen","/vereinskleider/bestellbedarf","/vereinskleider/bestand"])('Kassier: sperrt direkte Seite %s', async path => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce({...user, rolle:'kassier'});
    const x = run(path, 'token');
    await expect(x.response).rejects.toMatchObject({status:303, location:'/dashboard'});
    expect(x.resolve).not.toHaveBeenCalled();
  });
  it.each(["/dashboard","/inventar","/inventar/507f1f77bcf86cd799439011","/inventar/lagerbewegungen","/inventarbewertung","/inventur","/vereinskleider","/vereinskleider/bestellungen","/vereinskleider/historie","/vereinskleider/verrechnung","/passwort-aendern","/api/vereinskleider/verrechnung"])('Kassier: erlaubt Route %s', async path => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce({...user, rolle:'kassier'});
    expect((await run(path, 'token').response).status).toBe(200);
  });
  it.each([
    { rollenprofilId: uid }, { rollenprofilId: 'ungueltig' },
    { rollenprofilIds: [uid] }, { rollenprofilIds: [] }
  ])('blockiert nicht integrierte Rollenzuweisung %j', async patch => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce({ ...user, ...patch });
    const x = run('/api/artikel', 'token');
    expect((await x.response).status).toBe(401);
    expect(x.event.locals.benutzer).toBeNull();
    expect(x.event.locals.sessionId).toBeNull();
    expect(x.cookies.delete).toHaveBeenCalledWith('clubmatiq_session', { path: '/' });
    expect(updateOne).not.toHaveBeenCalled();
    expect(x.resolve).not.toHaveBeenCalled();
  });
  it('setzt alte Rechte bei fehlender Session zurück', async () => {
    const x = run('/api/artikel');
    expect((await x.response).status).toBe(401);
    expect(x.event.locals.effektiveBerechtigungen).toBeUndefined();
  });
  it('ermittelt Rechte aus der aktuellen Standardrolle statt aus alten Locals', async () => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce({ ...user, rolle: 'mitglied' });
    const x = run('/api/artikel', 'token');
    expect((await x.response).status).toBe(200);
    expect(x.event.locals.effektiveBerechtigungen).toEqual(['inventar:lesen']);
  });
  it('hinterlegt keine Rechte bei widerrufener Session', async () => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce(user);
    updateOne.mockResolvedValueOnce({ matchedCount: 0 });
    const x = run('/api/artikel', 'token');
    expect((await x.response).status).toBe(401);
    expect(x.event.locals.effektiveBerechtigungen).toBeUndefined();
  });
  it('Admin behält Zugriff auf Verwaltungsseiten', async () => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce(user);
    expect((await run('/administration', 'token').response).status).toBe(200);
  });
  it('prüft Session-Token als SHA-256 und lädt angemeldeten Benutzer', async () => {
    findOne.mockImplementation(async (_query: unknown) => collection.mock.calls.at(-1)?.[0] === 'sessions' ? session : user);
    const x = run('/dashboard', 'geheim'); expect((await x.response).status).toBe(200);
    expect(collection).toHaveBeenCalledWith('sessions'); expect(collection).toHaveBeenCalledWith('benutzer');
    expect(vereinFindOne).toHaveBeenCalledWith({ _id: new ObjectId(vid) }, { projection: { _id: 1 } });
    expect(findOne).toHaveBeenCalledWith(expect.objectContaining({ tokenHash: createHash('sha256').update('geheim').digest('hex') }));
    expect(x.event.locals.benutzer).toMatchObject({ id: uid, vereinId: vid, rolle: 'admin' });
    expect(x.event.locals.sessionId).toBe(sid); expect(x.cookies.delete).not.toHaveBeenCalled();
  });
  it('leitet angemeldete Benutzer von /anmelden aufs Dashboard', async () => {
    findOne.mockImplementation(async () => collection.mock.calls.at(-1)?.[0] === 'sessions' ? session : user);
    const x = run('/anmelden', 'token'); await expect(x.response).rejects.toMatchObject({ status: 303, location: '/dashboard' });
  });
  it.each(['/materialsuche', '/materialsuche/', '/materialsuche?suche=Ball'])('leitet alte Materialsuche %s um', async path => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce(user);
    const x = run(path, 'token');
    await expect(x.response).rejects.toMatchObject({ status: 308, location: '/inventar' + new URL('http://localhost' + path).search });
    expect(x.resolve).not.toHaveBeenCalled();
  });
  it('schützt alte Materialsuche ohne Anmeldung', async () => {
    await expect(run('/materialsuche').response).rejects.toMatchObject({ status: 303, location: '/anmelden?redirect=%2Fmaterialsuche' });
  });
  it('erzwingt Passwortwechsel auch bei alter Materialsuche', async () => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce({ ...user, passwortwechselErforderlich: true });
    await expect(run('/materialsuche', 'token').response).rejects.toMatchObject({ status: 303, location: '/passwort-aendern' });
  });
  it('entfernt ungültige Session, wenn kein Datenbankeintrag existiert', async () => {
    const x = run('/'); expect((await x.response).status).toBe(200); // kein Token
    const y = run('/', 'abgelaufen'); expect((await y.response).status).toBe(200);
    expect(y.cookies.delete).toHaveBeenCalledWith('clubmatiq_session', { path: '/' });
  });
  it.each([{ benutzerId: 123 }, { benutzerId: 'ungueltig' }, { benutzerId: null }])('verwirft Session mit ungültiger Benutzer-ID', async bad => {
    findOne.mockResolvedValueOnce({ ...session, ...bad });
    const x = run('/', 'token'); await x.response; expect(x.cookies.delete).toHaveBeenCalledOnce(); expect(collection).not.toHaveBeenCalledWith('benutzer');
  });
  it.each(['/api/artikel', '/api/ausleihen'])('blockiert Geschäfts-API bei Startpasswortwechsel: %s', async path => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce({ ...user, passwortwechselErforderlich: true });
    const x = run(path, 'token');
    const r = await x.response;
    expect(r.status).toBe(403);
    expect(await r.json()).toMatchObject({ code: 'PASSWORTWECHSEL_ERFORDERLICH' });
    expect(x.resolve).not.toHaveBeenCalled();
  });
  it('leitet bei Startpasswortwechsel auf die Passwortseite um', async () => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce({ ...user, passwortwechselErforderlich: true });
    await expect(run('/dashboard', 'token').response).rejects.toMatchObject({ status: 303, location: '/passwort-aendern' });
  });
  it.each(['/passwort-aendern', '/api/passwort-aendern', '/api/abmelden'])('erlaubt notwendige Route bei Startpasswortwechsel: %s', async path => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce({ ...user, passwortwechselErforderlich: true });
    expect((await run(path, 'token').response).status).toBe(200);
  });
  it('Statusabfrage verlängert die Sitzung nicht', async () => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce(user);
    expect((await run('/api/session', 'token').response).status).toBe(200);
    expect(updateOne).not.toHaveBeenCalled();
  });
  it('Aktivität aktualisiert nur die letzte Aktivität', async () => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce(user);
    expect((await run('/api/session/aktivitaet', 'token').response).status).toBe(200);
    expect(updateOne).toHaveBeenCalledWith(expect.objectContaining({ letzteAktivitaet: { $gt: expect.any(Date) }, erstelltAm: { $gt: expect.any(Date) } }), { $max: { letzteAktivitaet: expect.any(Date) } });
  });
  it('verwirft zwischenzeitlich widerrufene Session', async () => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce(user);
    updateOne.mockResolvedValueOnce({ matchedCount: 0 });
    expect((await run('/api/artikel', 'token').response).status).toBe(401);
  });
  it.each([undefined, null, '', 123, 'verein-a', 'A'.repeat(24)])('verwirft Session ohne gültigen Vereinsbezug %j', async vereinId => {
    findOne.mockResolvedValueOnce({ ...session, vereinId });
    const x = run('/api/artikel', 'token');
    expect((await x.response).status).toBe(401);
    expect(x.cookies.delete).toHaveBeenCalledOnce();
    expect(collection).not.toHaveBeenCalledWith('benutzer');
    expect(updateOne).not.toHaveBeenCalled();
  });
  it.each(['admin', 'materialverantwortlich', 'leiter', 'mitglied', 'kassier'])('verwirft Session ohne existierenden Verein bei Standardrolle %s', async rolle => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce({...user, rolle});
    vereinFindOne.mockResolvedValueOnce(null);
    const x = run('/api/artikel', 'token');
    expect((await x.response).status).toBe(401);
    expect(vereinFindOne).toHaveBeenCalledWith({ _id: new ObjectId(vid) }, { projection: { _id: 1 } });
    expect(x.event.locals.benutzer).toBeNull(); expect(x.event.locals.sessionId).toBeNull();
    expect(x.event.locals.effektiveBerechtigungen).toBeUndefined();
    expect(x.cookies.delete).toHaveBeenCalledWith('clubmatiq_session', { path: '/' });
    expect(updateOne).not.toHaveBeenCalled(); expect(x.resolve).not.toHaveBeenCalled();
  });
  it('verwirft Session mit abweichendem Benutzerverein', async () => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce({ ...user, vereinId: '507f1f77bcf86cd799439014' });
    const x = run('/api/artikel', 'token');
    expect((await x.response).status).toBe(401);
    expect(findOne).toHaveBeenCalledWith({ _id: new ObjectId(uid), vereinId: vid, aktiv: true });
    expect(x.cookies.delete).toHaveBeenCalledOnce();
    expect(updateOne).not.toHaveBeenCalled();
    expect(x.resolve).not.toHaveBeenCalled();
  });
  it('verwirft Session ohne aktiven Benutzer', async () => {
    findOne.mockResolvedValueOnce(session).mockResolvedValueOnce(null);
    const x = run('/', 'token'); await x.response; expect(x.cookies.delete).toHaveBeenCalledOnce();
  });
});

describe.each([['GET session', GET], ['POST aktivitaet', POST]] as const)('%s', (_name, handler) => {
  const benutzer = { id: '507f1f77bcf86cd799439011', vereinId: 'verein-1' };
  const sessionFristen = { idleExpiresAt: 123456, absoluteExpiresAt: 234567 };
  const call = (locals: object) => handler({ locals } as Parameters<typeof GET>[0] & Parameters<typeof POST>[0]);

  it('verweigert Zugriff ohne Benutzer', async () => {
    const response = await call({ sessionFristen });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ fehler: 'Nicht angemeldet.' });
  });

  it('verweigert Zugriff ohne Session-Fristen', async () => {
    const response = await call({ benutzer });
    expect(response.status).toBe(401);
  });

  it('liefert Session-Fristen ohne Cache-Freigabe', async () => {
    const response = await call({ benutzer, sessionFristen });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual(sessionFristen);
  });
});
