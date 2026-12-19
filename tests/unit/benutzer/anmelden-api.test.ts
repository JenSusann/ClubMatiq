vi.mock('../../../src/lib/server/auth-limit', () => ({ oeffentlicheAnfrageErlaubt: vi.fn(async () => true), einladungsVersandErlaubt: vi.fn(async () => true) }));
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
const m = vi.hoisted(() => ({
  findOne: vi.fn(), vereinFindOne: vi.fn(), insertOne: vi.fn(), deleteOne: vi.fn(), deleteMany: vi.fn(), updateOne: vi.fn(), createIndex: vi.fn(),
  hash: vi.fn(), verify: vi.fn(), withTransaction: vi.fn(), endSession: vi.fn(),
  set: vi.fn(), get: vi.fn(), del: vi.fn()
}));
vi.mock('../../../src/lib/server/mongodb', () => ({
  db: { collection: vi.fn((name: string) => ({findOne:name === 'vereine' ? m.vereinFindOne : m.findOne, insertOne:m.insertOne, deleteOne:m.deleteOne, deleteMany:m.deleteMany, updateOne:m.updateOne, createIndex:m.createIndex})) },
  client: { withSession: async (cb: (session: { withTransaction: typeof m.withTransaction }) => Promise<unknown>) => cb({ withTransaction: m.withTransaction }), startSession: () => ({withTransaction:m.withTransaction, endSession:m.endSession}) }
}));
vi.mock('argon2', () => ({ hash:m.hash, verify:m.verify, argon2id:2 }));
const id='507f1f77bcf86cd799439011';
const id2='507f1f77bcf86cd799439012';
const cookies={get:m.get,set:m.set,delete:m.del};
const request=(data:unknown)=>new Request('http://localhost/api/test',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
beforeEach(()=>{
  vi.clearAllMocks();m.get.mockReset().mockReturnValue(undefined);m.del.mockReset();m.findOne.mockResolvedValue(null);m.vereinFindOne.mockResolvedValue({_id:new ObjectId(id2)});m.insertOne.mockResolvedValue({insertedId:{toString:()=>id}});
  m.updateOne.mockResolvedValue({matchedCount:1,modifiedCount:1});m.deleteOne.mockResolvedValue({deletedCount:1});m.deleteMany.mockResolvedValue({deletedCount:1});
  m.createIndex.mockResolvedValue('email_1');m.hash.mockResolvedValue('argon-hash');m.verify.mockResolvedValue(true);m.endSession.mockResolvedValue(undefined);
  m.withTransaction.mockImplementation(async (cb:()=>Promise<void>)=>cb());
});
import { POST } from '../../../src/routes/api/anmelden/+server';
import { POST as POSTRegistrieren } from '../../../src/routes/api/registrieren/+server';
import { POST as POSTAbmelden } from '../../../src/routes/api/abmelden/+server';
import { GET as GETEinladung, POST as POSTEinladung } from '../../../src/routes/api/einladung/+server';
const run=(data:unknown)=>POST({request:request(data),cookies} as any);
describe('Anmeldung',()=>{
  it.each([{}, {email:'a@b.ch'}, {passwort:'abc'}, {email:4,passwort:4}])('weist fehlende Zugangsdaten ab: %j',async d=>{expect((await run(d)).status).toBe(400)});
  it.each([null, [], 42, 'text'])('weist ungültigen JSON-Datentyp ab: %j', async d => { expect((await run(d)).status).toBe(400); expect(m.findOne).not.toHaveBeenCalled(); });
  it('normalisiert E-Mail-Adressen',async()=>{await run({email:'  TEST@EXAMPLE.CH  ',passwort:'pass'});expect(m.findOne).toHaveBeenCalledWith({email:'test@example.ch'})});
  it('weist unbekannte Benutzer ab',async()=>{expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(401)});
  it('weist Benutzer ohne Passwort-Hash ab',async()=>{m.findOne.mockResolvedValue({passwortHash:null});expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(401)});
  it.each([undefined, null, 'true', 1])('verweigert Konto ohne expliziten aktiven Status: %s', async aktiv => {
    m.findOne.mockResolvedValue({_id:{toString:()=>id},vereinId:id2,passwortHash:'hash',rolle:'admin',aktiv});
    expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(403);
    expect(m.insertOne).not.toHaveBeenCalled();
    expect(m.set).not.toHaveBeenCalled();
  });
  it('weist falsches Passwort ab',async()=>{m.findOne.mockResolvedValue({passwortHash:'hash'});m.verify.mockResolvedValue(false);expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(401)});
  it('zeigt bei deaktiviertem Konto und richtigem Passwort eine klare Meldung',async()=>{
    m.findOne.mockResolvedValue({passwortHash:'hash',aktiv:false});
    const r=await run({email:'a@b.ch',passwort:'pass'});
    expect(r.status).toBe(403);
    expect((await r.json()).fehler).toContain('deaktiviert');
    expect(m.insertOne).not.toHaveBeenCalled();
    expect(m.set).not.toHaveBeenCalled();
  });
  it('verrät bei deaktiviertem Konto und falschem Passwort keinen Kontostatus',async()=>{
    m.findOne.mockResolvedValue({passwortHash:'hash',aktiv:false});
    m.verify.mockResolvedValue(false);
    const r=await run({email:'a@b.ch',passwort:'falsch'});
    expect(r.status).toBe(401);
    expect((await r.json()).fehler).toBe('E-Mail-Adresse oder Passwort ist falsch.');
  });
  it('legt Session an und setzt Cookie',async()=>{m.findOne.mockResolvedValue({_id:{toString:()=>id},vereinId:id2,passwortHash:'hash',email:'a@b.ch',vorname:'Ada',nachname:'Test',rolle:'admin',aktiv:true});const r=await run({email:'a@b.ch',passwort:'pass'});expect(r.status).toBe(200);expect(r.headers.get('Cache-Control')).toBe('private, no-store');expect((await r.json()).erfolg).toBe(true);expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({vereinId:id2,tokenHash:expect.stringMatching(/^[a-f0-9]{64}$/)}),{session:expect.any(Object)});expect(m.set).toHaveBeenCalledWith('clubmatiq_session',expect.stringMatching(/^[a-f0-9]{64}$/),expect.objectContaining({httpOnly:true,path:'/',sameSite:'lax'}))});
  it.each([undefined, null, '', 123, 'verein-a', 'A'.repeat(24)])('verweigert ungültige Vereinsreferenz %j', async vereinId => {
    m.get.mockReturnValue('a'.repeat(64));
    m.findOne.mockResolvedValue({_id:{toString:()=>id},vereinId,passwortHash:'hash',aktiv:true,rolle:'admin'});
    expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(401);
    expect(m.vereinFindOne).not.toHaveBeenCalled(); expect(m.updateOne).not.toHaveBeenCalled();
    expect(m.insertOne).not.toHaveBeenCalled(); expect(m.deleteOne).not.toHaveBeenCalled(); expect(m.set).not.toHaveBeenCalled();
  });
  it.each(['admin', 'materialverantwortlich', 'leiter', 'mitglied', 'kassier'])('verweigert verwaistes Konto mit Standardrolle %s', async rolle => {
    m.get.mockReturnValue('a'.repeat(64));
    m.findOne.mockResolvedValue({_id:{toString:()=>id},vereinId:id2,passwortHash:'hash',aktiv:true,rolle});
    m.vereinFindOne.mockResolvedValueOnce(null);
    expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(401);
    expect(m.vereinFindOne).toHaveBeenCalledWith({_id:new ObjectId(id2)}, {session:expect.any(Object),projection:{_id:1}});
    expect(m.updateOne).not.toHaveBeenCalled(); expect(m.insertOne).not.toHaveBeenCalled();
    expect(m.deleteOne).not.toHaveBeenCalled(); expect(m.set).not.toHaveBeenCalled();
  });
  it('gibt bei Fehler der Vereinsprüfung keine neue Sitzung frei', async () => {
    m.findOne.mockResolvedValue({_id:{toString:()=>id},vereinId:id2,passwortHash:'hash',aktiv:true,rolle:'admin'});
    m.vereinFindOne.mockRejectedValueOnce(new Error('db'));
    expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(500);
    expect(m.insertOne).not.toHaveBeenCalled(); expect(m.set).not.toHaveBeenCalled();
  });
  it('widerruft nur den bisherigen Browser-Token in derselben Transaktion', async () => {
    const alt = 'a'.repeat(64);
    m.get.mockReturnValue(alt);
    m.findOne.mockResolvedValue({_id:{toString:()=>id},vereinId:id2,passwortHash:'hash',aktiv:true,rolle:'admin'});
    expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(200);
    expect(m.deleteOne).toHaveBeenCalledTimes(1);
    expect(m.deleteOne).toHaveBeenCalledWith({tokenHash:createHash('sha256').update(alt).digest('hex')},{session:m.insertOne.mock.calls[0][1].session});
    expect(m.vereinFindOne).toHaveBeenCalledWith({_id:new ObjectId(id2)},{session:m.insertOne.mock.calls[0][1].session,projection:{_id:1}});
    expect(m.deleteMany).not.toHaveBeenCalled();
    expect(m.set.mock.calls[0][1]).not.toBe(alt);
  });
  it('lässt die bestehende Sitzung bei falschem Passwort bestehen', async () => {
    m.get.mockReturnValue('a'.repeat(64));
    m.findOne.mockResolvedValue({passwortHash:'hash'});
    m.verify.mockResolvedValue(false);
    expect((await run({email:'a@b.ch',passwort:'falsch'})).status).toBe(401);
    expect(m.deleteOne).not.toHaveBeenCalled(); expect(m.set).not.toHaveBeenCalled();
  });
  it('ignoriert ungültige alte Session-Tokens', async () => {
    m.get.mockReturnValue('ungueltig');
    m.findOne.mockResolvedValue({_id:{toString:()=>id},vereinId:id2,passwortHash:'hash',aktiv:true,rolle:'admin'});
    expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(200);
    expect(m.deleteOne).not.toHaveBeenCalled();
  });
  it('setzt kein neues Cookie bei fehlgeschlagenem Widerruf', async () => {
    m.get.mockReturnValue('a'.repeat(64));
    m.findOne.mockResolvedValue({_id:{toString:()=>id},vereinId:id2,passwortHash:'hash',aktiv:true,rolle:'admin'});
    m.deleteOne.mockRejectedValueOnce(new Error('db'));
    expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(500);
    expect(m.set).not.toHaveBeenCalled();
  });
  it('setzt Secure-Cookie auch bei HTTPS ausserhalb der Produktion',async()=>{
    vi.stubEnv('NODE_ENV','development');
    try {
      m.findOne.mockResolvedValue({_id:{toString:()=>id},vereinId:id2,passwortHash:'hash',email:'a@b.ch',rolle:'admin',aktiv:true});
      const r=await POST({request:new Request('https://localhost/api/anmelden',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'a@b.ch',passwort:'pass'})}),cookies} as any);
      expect(r.status).toBe(200);
      expect(m.set).toHaveBeenCalledWith('clubmatiq_session',expect.any(String),expect.objectContaining({secure:true,httpOnly:true,sameSite:'lax'}));
    } finally { vi.unstubAllEnvs(); }
  });
  it('verweigert Session bei konkurrierender Passwortänderung', async () => {
    m.get.mockReturnValue('a'.repeat(64));
    m.findOne.mockResolvedValue({_id:{toString:()=>id},vereinId:id2,passwortHash:'hash',aktiv:true,rolle:'mitglied'});
    m.updateOne.mockResolvedValueOnce({matchedCount:0,modifiedCount:0});
    expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(401);
    expect(m.updateOne).toHaveBeenCalledWith(expect.objectContaining({vereinId:id2,passwortHash:'hash',aktiv:true}),{$inc:{sessionVersion:1}},{session:expect.any(Object)});
    expect(m.deleteOne).not.toHaveBeenCalled();
    expect(m.insertOne).not.toHaveBeenCalled();
    expect(m.set).not.toHaveBeenCalled();
  });
  it.each([undefined, null, 'unbekannt'])('verweigert unbekannte Standardrolle %s', async rolle => {
    m.findOne.mockResolvedValue({_id:{toString:()=>id},vereinId:id2,passwortHash:'hash',aktiv:true,rolle});
    expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(403);
    expect(m.insertOne).not.toHaveBeenCalled();
    expect(m.set).not.toHaveBeenCalled();
  });
  it('behandelt ungültiges JSON',async()=>{const r=await POST({request:new Request('http://localhost',{method:'POST',body:'{'}),cookies} as any);expect(r.status).toBe(400);expect(m.findOne).not.toHaveBeenCalled()});
  it('behandelt Datenbankfehler',async()=>{m.findOne.mockRejectedValue(new Error('db'));expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(500)});
  it('behandelt Fehler beim Passwortvergleich',async()=>{m.findOne.mockResolvedValue({passwortHash:'hash'});m.verify.mockRejectedValue(new Error('argon'));expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(500)});
});

describe('Abmeldung',()=>{
  it('löscht Cookie auch ohne Session',async()=>{const r=await POSTAbmelden({cookies});expect(r.status).toBe(200);expect(m.deleteOne).not.toHaveBeenCalled();expect(m.del).toHaveBeenCalledWith('clubmatiq_session',{path:'/'})});
  it('löscht den Session-Hash und das Cookie',async()=>{m.get.mockReturnValue('token');const r=await POSTAbmelden({cookies});expect(r.status).toBe(200);expect(r.headers.get('Cache-Control')).toBe('private, no-store');expect(m.deleteOne).toHaveBeenCalledWith({tokenHash:expect.stringMatching(/^[a-f0-9]{64}$/)});expect(m.del).toHaveBeenCalled()});
  it('liefert 500 bei Datenbankfehler',async()=>{m.get.mockReturnValue('token');m.deleteOne.mockRejectedValue(new Error('db'));expect((await POSTAbmelden({cookies})).status).toBe(500)});
  it('protokolliert bei Abmeldefehlern keine technischen Fehlerdetails', async () => {
    const logger = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      m.get.mockReturnValue('token'); m.deleteOne.mockRejectedValueOnce(new Error('synthetisches internes Detail'));
      const r = await POSTAbmelden({ cookies });
      expect(r.status).toBe(500);
      expect(logger).toHaveBeenCalledWith('Fehler beim Abmelden.');
      expect(await r.json()).toEqual({ fehler: 'Abmeldung fehlgeschlagen.' });
    } finally { logger.mockRestore(); }
  });
  it('liefert 500 bei Cookie-Fehler',async()=>{m.del.mockImplementation(()=>{throw new Error('cookie')});expect((await POSTAbmelden({cookies})).status).toBe(500)});
});

const token='a'.repeat(64);
const invite={_id:id,vereinId:id2,vorname:'Ada',nachname:'Test',email:'ada@example.ch',rolle:'mitglied'};
const get=(t:string)=>GETEinladung({url:new URL('http://localhost/api/einladung?token='+t)} as any);
const post=(data:unknown)=>POSTEinladung({request:request(data)} as any);
describe('Einladung abrufen',()=>{
  it.each(['','invalid','A'.repeat(64),'a'.repeat(63)])('weist ungültigen Token ab',async t=>{expect((await get(t)).status).toBe(400)});
  it('meldet unbekannte Einladung',async()=>{expect((await get(token)).status).toBe(404)});
  it.each([undefined, null, '', 123, 'verein-a', 'A'.repeat(24)])('verbirgt Einladung mit ungültiger Vereins-ID %j', async vereinId => {
    m.findOne.mockResolvedValueOnce({...invite,vereinId});
    const r=await get(token);
    expect(r.status).toBe(404); expect(r.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await r.json()).toEqual({fehler:'Einladung ungültig oder abgelaufen.'});
    expect(m.vereinFindOne).not.toHaveBeenCalled();
  });
  it('verbirgt Einladungsdaten bei fehlendem Verein', async () => {
    m.findOne.mockResolvedValueOnce(invite); m.vereinFindOne.mockResolvedValueOnce(null);
    const r=await get(token);
    expect(r.status).toBe(404); expect(await r.json()).toEqual({fehler:'Einladung ungültig oder abgelaufen.'});
    expect(m.vereinFindOne).toHaveBeenCalledWith({_id:new ObjectId(id2)},{projection:{_id:1}});
  });
  it('liefert Einladungsdaten ohne geheime Werte',async()=>{m.findOne.mockResolvedValue(invite);const r=await get(token);expect(r.status).toBe(200);expect(await r.json()).toEqual({vorname:'Ada',nachname:'Test',email:'ada@example.ch'})});
});
describe('Einladung annehmen',()=>{
  it.each([null,[],42,'x'])('weist ungültige Daten ab',async d=>{expect((await post(d)).status).toBe(400)});
  it.each([{token:'x',passwort:'SicheresPasswort123!'},{token,passwort:'kurz'},{token,passwort:'x'.repeat(1025)}])('weist ungültigen Token oder Passwort ab',async d=>{expect((await post(d)).status).toBe(400)});
  it('meldet abgelaufene oder unbekannte Einladung',async()=>{expect((await post({token,passwort:'SicheresPasswort123!'})).status).toBe(410);expect(m.endSession).toHaveBeenCalled()});
  it.each([undefined, null, '', 123, 'verein-a', 'A'.repeat(24)])('verweigert Annahme mit ungültiger Vereins-ID %j', async vereinId => {
    m.findOne.mockResolvedValueOnce({...invite,vereinId});
    expect((await post({token,passwort:'SicheresPasswort123!'})).status).toBe(410);
    expect(m.vereinFindOne).not.toHaveBeenCalled(); expect(m.hash).not.toHaveBeenCalled();
    expect(m.updateOne).not.toHaveBeenCalled(); expect(m.insertOne).not.toHaveBeenCalled();
  });
  it('verweigert Annahme bei fehlendem Verein vor Passwortberechnung und Kontoanlage', async () => {
    m.findOne.mockResolvedValueOnce(invite); m.vereinFindOne.mockResolvedValueOnce(null);
    expect((await post({token,passwort:'SicheresPasswort123!'})).status).toBe(410);
    expect(m.vereinFindOne).toHaveBeenCalledWith({_id:new ObjectId(id2)},{session:expect.any(Object),projection:{_id:1}});
    expect(m.hash).not.toHaveBeenCalled(); expect(m.updateOne).not.toHaveBeenCalled(); expect(m.insertOne).not.toHaveBeenCalled();
  });
  it('meldet bereits registrierte E-Mail',async()=>{m.findOne.mockResolvedValueOnce(invite).mockResolvedValueOnce({_id:id});expect((await post({token,passwort:'SicheresPasswort123!'})).status).toBe(409)});
  it('meldet gleichzeitig angenommene Einladung',async()=>{m.findOne.mockResolvedValueOnce(invite).mockResolvedValueOnce(null);m.updateOne.mockResolvedValue({modifiedCount:0});expect((await post({token,passwort:'SicheresPasswort123!'})).status).toBe(410)});
  it('erstellt Konto in Transaktion und beendet Session',async()=>{m.findOne.mockResolvedValueOnce(invite).mockResolvedValueOnce(null);const r=await post({token,passwort:'SicheresPasswort123!'});expect(r.status).toBe(200);expect(m.updateOne).toHaveBeenCalledWith(expect.any(Object),expect.objectContaining({$set:expect.objectContaining({status:'angenommen'})}),expect.any(Object));expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({vereinId:id2,email:invite.email,passwortHash:'argon-hash'}),expect.any(Object));expect(m.endSession).toHaveBeenCalled()});
  it('meldet unerwartete Transaktionsfehler',async()=>{m.withTransaction.mockRejectedValue(new Error('db'));expect((await post({token,passwort:'SicheresPasswort123!'})).status).toBe(500);expect(m.endSession).toHaveBeenCalled()});
});


const valid={vereinsname:'  Turnverein  ',vereinskuerzel:' TV ',vorname:' Ada ',nachname:' Test ',email:' TEST@EXAMPLE.CH ',passwort:'SicheresPasswort123!'};
const runRegistrieren=(data:unknown)=>POSTRegistrieren({request:request(data),cookies} as any);
describe('Registrierung',()=>{
  it.each(['vereinsname','vorname','nachname','email','passwort'] as const)('erfordert %s',async feld=>{expect((await runRegistrieren({...valid,[feld]:''})).status).toBe(400)});
  it('weist ungültige E-Mail ab',async()=>{expect((await runRegistrieren({...valid,email:'ungültig'})).status).toBe(400)});
  it('weist kurze Passwörter ab',async()=>{expect((await runRegistrieren({...valid,passwort:'12345678901'})).status).toBe(400)});
  it('weist bereits registrierte E-Mail ab',async()=>{m.findOne.mockResolvedValue({_id:id});expect((await runRegistrieren(valid)).status).toBe(409)});
  it('erstellt Verein, Admin und Session',async()=>{const r=await runRegistrieren(valid);expect(r.status).toBe(201);expect((await r.json()).erfolg).toBe(true);expect(m.hash).toHaveBeenCalledWith(valid.passwort,expect.any(Object));expect(m.insertOne).toHaveBeenCalledTimes(3);expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({name:'Turnverein',kuerzel:'TV'}),expect.objectContaining({session:expect.any(Object)}));expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({email:'test@example.ch',rolle:'admin',passwortHash:'argon-hash'}),expect.objectContaining({session:expect.any(Object)}));expect(m.set).toHaveBeenCalledWith('clubmatiq_session',expect.any(String),expect.objectContaining({httpOnly:true}))});
  it('ersetzt bei Registrierung nur den mitgebrachten Session-Token', async () => {
    const alt = 'b'.repeat(64);
    m.get.mockReturnValue(alt);
    expect((await runRegistrieren(valid)).status).toBe(201);
    expect(m.deleteOne).toHaveBeenCalledTimes(1);
    expect(m.deleteOne).toHaveBeenCalledWith({tokenHash:createHash('sha256').update(alt).digest('hex')},{session:m.insertOne.mock.calls[2][1].session});
    expect(m.deleteMany).not.toHaveBeenCalled();
    expect(m.set.mock.calls[0][1]).not.toBe(alt);
  });
  it('belässt die alte Sitzung bei fehlgeschlagener Registrierung', async () => {
    m.get.mockReturnValue('b'.repeat(64));
    m.findOne.mockResolvedValue({_id:id});
    expect((await runRegistrieren(valid)).status).toBe(409);
    expect(m.deleteOne).not.toHaveBeenCalled(); expect(m.set).not.toHaveBeenCalled();
  });
  it('ignoriert ungültige alte Session-Tokens bei Registrierung', async () => {
    m.get.mockReturnValue('ungueltig');
    expect((await runRegistrieren(valid)).status).toBe(201);
    expect(m.deleteOne).not.toHaveBeenCalled();
  });
  it('setzt bei fehlgeschlagenem Widerruf in der Registrierung kein Cookie', async () => {
    m.get.mockReturnValue('b'.repeat(64));
    m.deleteOne.mockRejectedValueOnce(new Error('db'));
    expect((await runRegistrieren(valid)).status).toBe(500);
    expect(m.set).not.toHaveBeenCalled(); expect(m.endSession).toHaveBeenCalled();
  });
  it.each([['https:', true], ['http:', false]] as const)('setzt Secure bei Registrierung passend zu %s im DEV-Modus', async (protokoll, secure) => {
    vi.stubEnv('NODE_ENV', 'development');
    try {
      const r = await POSTRegistrieren({ request: new Request(protokoll + '//localhost/api/registrieren', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(valid) }), cookies } as any);
      expect(r.status).toBe(201);
      expect(m.set).toHaveBeenCalledWith('clubmatiq_session', expect.any(String), expect.objectContaining({ secure, httpOnly: true, sameSite: 'lax', path: '/' }));
    } finally { vi.unstubAllEnvs(); }
  });
  it('akzeptiert fehlendes Vereinskürzel',async()=>{expect((await runRegistrieren({...valid,vereinskuerzel:undefined})).status).toBe(201)});
  it('behandelt kaputtes JSON als fehlende Pflichtfelder',async()=>{const r=await POSTRegistrieren({request:new Request('http://localhost',{method:'POST',body:'{'}),cookies} as any);expect(r.status).toBe(400)});
  it('behandelt Datenbankfehler',async()=>{m.findOne.mockRejectedValue(new Error('db'));expect((await runRegistrieren(valid)).status).toBe(500)});
  it('behandelt Passwort-Hash-Fehler',async()=>{m.hash.mockRejectedValue(new Error('argon'));expect((await runRegistrieren(valid)).status).toBe(500)});
  it('behandelt Fehler beim Anlegen des Administrators',async()=>{m.insertOne.mockResolvedValueOnce({insertedId:{toString:()=>id}}).mockRejectedValueOnce(new Error('db'));expect((await runRegistrieren(valid)).status).toBe(500)});
  it('behandelt Fehler beim Anlegen der Session',async()=>{m.insertOne.mockResolvedValueOnce({insertedId:{toString:()=>id}}).mockResolvedValueOnce({insertedId:{toString:()=>id2}}).mockRejectedValueOnce(new Error('db'));expect((await runRegistrieren(valid)).status).toBe(500)});
  it('erstellt eindeutigen E-Mail-Index vor der Registrierung', async () => {
    expect((await runRegistrieren(valid)).status).toBe(201);
    expect(m.createIndex).toHaveBeenCalledWith({email:1},{unique:true});
  });
  it('behandelt konkurrierende Doppelregistrierung mit Datenbankfehler 11000', async () => {
    m.insertOne.mockResolvedValueOnce({insertedId:{toString:()=>id}})
      .mockRejectedValueOnce(Object.assign(new Error('duplicate key'),{code:11000}));
    const r=await runRegistrieren(valid);
    expect(r.status).toBe(409);
    expect((await r.json()).fehler).toContain('bereits registriert');
    expect(m.set).not.toHaveBeenCalled();
    expect(m.endSession).toHaveBeenCalledTimes(1);
  });
  it('speichert alle drei Datensätze in einer Transaktion', async () => {
    expect((await runRegistrieren(valid)).status).toBe(201);
    expect(m.withTransaction).toHaveBeenCalledTimes(1);
    expect(m.insertOne).toHaveBeenCalledTimes(3);
    for (const call of m.insertOne.mock.calls) {
      expect(call[1]).toEqual(expect.objectContaining({session:expect.any(Object)}));
    }
    expect(m.endSession).toHaveBeenCalledTimes(1);
  });
  it('gibt bei Sessionfehler keine Anmeldung frei', async () => {
    m.insertOne.mockResolvedValueOnce({insertedId:{toString:()=>id}})
      .mockResolvedValueOnce({insertedId:{toString:()=>id2}})
      .mockRejectedValueOnce(new Error('session insert failed'));
    expect((await runRegistrieren(valid)).status).toBe(500);
    expect(m.set).not.toHaveBeenCalled();
    expect(m.endSession).toHaveBeenCalledTimes(1);
  });
  it('behandelt Fehler beim Erstellen des eindeutigen Index', async () => {
    m.createIndex.mockRejectedValueOnce(new Error('index creation failed'));
    expect((await runRegistrieren(valid)).status).toBe(500);
    expect(m.insertOne).not.toHaveBeenCalled();
  });
});

import { POST as POSTPasswort } from '../../../src/routes/api/passwort-aendern/+server';
import { ObjectId } from 'mongodb';

describe('Passwort ändern', () => {
  const benutzer = { id, vereinId: id2 };
  const daten = { bisher: 'AltesPasswort123!', neu: 'NeuesPasswort456!' };
  const sessionId = '507f1f77bcf86cd799439013';
  const runPasswort = (data: unknown = daten, locals: object = { benutzer, sessionId }) =>
    POSTPasswort({ request: request(data), locals } as any);

  beforeEach(() => {
    m.findOne.mockResolvedValue({ passwortHash: 'alter-hash' });
    m.updateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });
  });

  it('verweigert nicht angemeldeten Zugriff', async () => {
    expect((await runPasswort(daten, {})).status).toBe(401);
    expect(m.findOne).not.toHaveBeenCalled();
  });

  it.each([null, [], 42, 'text'])('weist ungültige Eingabe ab: %j', async data => {
    expect((await runPasswort(data)).status).toBe(400);
    expect(m.findOne).not.toHaveBeenCalled();
  });

  it.each([null, undefined, 'ungueltig'])('verweigert fehlende oder ungültige Session-ID: %s', async sessionId => {
    expect((await runPasswort(daten, { benutzer, sessionId })).status).toBe(401);
    expect(m.findOne).not.toHaveBeenCalled();
    expect(m.deleteMany).not.toHaveBeenCalled();
  });

  it('weist fehlerhaftes JSON ab', async () => {
    const r = await POSTPasswort({ locals: { benutzer, sessionId }, request: new Request('http://localhost', { method: 'POST', body: '{' }) } as any);
    expect(r.status).toBe(400);
    expect(m.findOne).not.toHaveBeenCalled();
  });

  it.each([
    { ...daten, bisher: '' }, { ...daten, bisher: 42 }, { ...daten, bisher: 'x'.repeat(1025) },
    { ...daten, neu: 42 }, { ...daten, neu: 'x'.repeat(11) },
    { ...daten, neu: 'x'.repeat(1025) }, { ...daten, neu: daten.bisher }
  ])('weist ungültiges Passwort ab', async data => {
    expect((await runPasswort(data)).status).toBe(400);
    expect(m.updateOne).not.toHaveBeenCalled();
  });

  it.each([null, { passwortHash: null }])('weist fehlenden Benutzer oder Hash ab', async user => {
    m.findOne.mockResolvedValue(user);
    expect((await runPasswort()).status).toBe(401);
    expect(m.verify).not.toHaveBeenCalled();
    expect(m.updateOne).not.toHaveBeenCalled();
  });

  it('weist falsches bisheriges Passwort ab', async () => {
    m.verify.mockResolvedValue(false);
    expect((await runPasswort()).status).toBe(401);
    expect(m.hash).not.toHaveBeenCalled();
    expect(m.updateOne).not.toHaveBeenCalled();
  });

  it.each([12, 1024])('akzeptiert Passwort mit %i Zeichen und aktualisiert nur eigenes aktives Konto', async length => {
    const neu = 'x'.repeat(length);
    const r = await runPasswort({ ...daten, neu });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ erfolg: true });
    const filter = { _id: new ObjectId(id), vereinId: id2, aktiv: true };
    expect(m.findOne).toHaveBeenCalledWith(filter);
    expect(m.verify).toHaveBeenCalledWith('alter-hash', daten.bisher);
    expect(m.hash).toHaveBeenCalledWith(neu, { type: 2 });
    expect(m.updateOne).toHaveBeenCalledWith({ ...filter, passwortHash: 'alter-hash' }, {
      $set: { passwortHash: 'argon-hash', passwortwechselErforderlich: false, passwortGeaendertAm: expect.any(Date) },
      $unset: { passwortReset: '' }
    }, { session: expect.any(Object) });
    expect(m.updateOne).toHaveBeenCalledWith({
      _id: new ObjectId(sessionId), benutzerId: id, vereinId: id2,
      ablaufdatum: { $gt: expect.any(Date) }, erstelltAm: { $gt: expect.any(Date) }, letzteAktivitaet: { $gt: expect.any(Date) }
    }, { $inc: { passwortwechselRevision: 1 } }, { session: expect.any(Object) });
    expect(m.deleteMany).toHaveBeenCalledWith({ benutzerId: id, vereinId: id2, _id: { $ne: new ObjectId(sessionId) } }, { session: expect.any(Object) });
    expect(r.headers.get('Cache-Control')).toBe('private, no-store');
    expect(m.withTransaction).toHaveBeenCalledTimes(1);
  });

  it('verweigert Passwortwechsel bei zwischenzeitlich ungültiger Sitzung', async () => {
    m.updateOne.mockResolvedValueOnce({ matchedCount: 1 }).mockResolvedValueOnce({ matchedCount: 0 });
    const r = await runPasswort();
    expect(r.status).toBe(401);
    expect(m.deleteMany).not.toHaveBeenCalled();
    expect(m.updateOne).toHaveBeenCalledTimes(2);
    expect(m.updateOne.mock.calls[0][2].session).toBe(m.updateOne.mock.calls[1][2].session);
  });
  it('meldet konkurrierende Passwortänderung', async () => {
    m.updateOne.mockResolvedValue({ matchedCount: 0 });
    expect((await runPasswort()).status).toBe(409);
    expect(m.deleteMany).not.toHaveBeenCalled();
  });

  it.each(['findOne', 'verify', 'hash', 'updateOne', 'deleteMany'] as const)('behandelt Fehler in %s', async method => {
    m[method].mockRejectedValueOnce(new Error('Testfehler'));
    expect((await runPasswort()).status).toBe(500);
  });

  it('behandelt Fehler ohne Error-Instanz', async () => {
    m.findOne.mockRejectedValueOnce('Testfehler');
    expect((await runPasswort()).status).toBe(500);
  });
});


describe('Öffentliche Endpunkte – Drosselung und Validierung', () => {
  it('weist gesperrte Anmeldung vor Benutzerabfrage und Hashvergleich ab', async () => {
    const { oeffentlicheAnfrageErlaubt } = await import('../../../src/lib/server/auth-limit');
    vi.mocked(oeffentlicheAnfrageErlaubt).mockResolvedValueOnce(false);
    expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(429);
    expect(m.findOne).not.toHaveBeenCalled();
    expect(m.verify).not.toHaveBeenCalled();
  });
  it('begrenzt Anmelde-Eingabelängen', async () => {
    expect((await run({email:'x'.repeat(255),passwort:'pass'})).status).toBe(400);
    expect((await run({email:'a@b.ch',passwort:'x'.repeat(1025)})).status).toBe(400);
    expect(m.findOne).not.toHaveBeenCalled();
  });
  it('prüft auch für unbekannte E-Mail einen Argon2-Vergleichswert', async () => {
    expect((await run({email:'a@b.ch',passwort:'pass'})).status).toBe(401);
    expect(m.verify).toHaveBeenCalledWith(expect.stringMatching(/^\$argon2id\$/), 'pass');
  });
  it('weist gesperrte Registrierung vor Datenbankzugriff zurück', async () => {
    const { oeffentlicheAnfrageErlaubt } = await import('../../../src/lib/server/auth-limit');
    vi.mocked(oeffentlicheAnfrageErlaubt).mockResolvedValueOnce(false);
    expect((await runRegistrieren(valid)).status).toBe(429);
    expect(m.createIndex).not.toHaveBeenCalled();
    expect(m.hash).not.toHaveBeenCalled();
  });
  it('begrenzt Registrierungslängen und ungültige Typen', async () => {
    expect((await runRegistrieren({...valid,vereinsname:'x'.repeat(201)})).status).toBe(400);
    expect((await runRegistrieren({...valid,email:12})).status).toBe(400);
    expect(m.hash).not.toHaveBeenCalled();
  });
  it('berechnet für eine ungültige Einladung kein Passwort-Hash', async () => {
    expect((await post({token,passwort:'SicheresPasswort123!'})).status).toBe(410);
    expect(m.hash).not.toHaveBeenCalled();
  });
  it('begrenzt Lesen und Annehmen von Einladungen', async () => {
    const { oeffentlicheAnfrageErlaubt } = await import('../../../src/lib/server/auth-limit');
    vi.mocked(oeffentlicheAnfrageErlaubt).mockResolvedValueOnce(false);
    expect((await get(token)).status).toBe(429);
    vi.mocked(oeffentlicheAnfrageErlaubt).mockResolvedValueOnce(false);
    expect((await post({token,passwort:'SicheresPasswort123!'})).status).toBe(429);
    expect(m.findOne).not.toHaveBeenCalled();
    expect(m.hash).not.toHaveBeenCalled();
  });
});
