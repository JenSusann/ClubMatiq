vi.mock('../../../src/lib/server/auth-limit', () => ({ oeffentlicheAnfrageErlaubt: vi.fn(async () => true), einladungsVersandErlaubt: vi.fn(async () => true) }));
import { beforeEach, describe, expect, it, vi } from 'vitest';
const m=vi.hoisted(()=>({collection:vi.fn(),findOne:vi.fn(),findOneAndUpdate:vi.fn(),insertOne:vi.fn(),updateOne:vi.fn(),withSession:vi.fn(),withTransaction:vi.fn(),mail:vi.fn()}));
vi.mock('../../../src/lib/server/mongodb',()=>({db:{collection:m.collection},client:{withSession:m.withSession}}));
vi.mock('../../../src/lib/server/email',()=>({versendeEinladung:m.mail}));
import { POST, GET } from '../../../src/routes/api/benutzer/einladen/+server';
const vereinId='111111111111111111111111',id='222222222222222222222222',profil='333333333333333333333333';
const rechte=['benutzer:lesen','benutzer:einladen'];
const daten={vorname:'A',nachname:'B',email:'a@example.org',rolle:'mitglied'};
const event=(body:unknown=daten,r:string[]|null=rechte)=>({locals:{benutzer:r===null?null:{id,vereinId,rolle:'mitglied',profilrechte:r}},request:new Request('https://example.org/api/benutzer/einladen',{method:'POST',body:JSON.stringify(body)})}) as never;
beforeEach(()=>{
 vi.resetAllMocks();
 m.collection.mockReturnValue({findOne:m.findOne,findOneAndUpdate:m.findOneAndUpdate,insertOne:m.insertOne,updateOne:m.updateOne});
 m.withSession.mockImplementation(fn=>fn({withTransaction:m.withTransaction}));
 m.withTransaction.mockImplementation(fn=>fn());
 m.findOneAndUpdate.mockResolvedValue({});
 m.updateOne.mockResolvedValue({matchedCount:1});
 m.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce({name:'Verein'}).mockResolvedValueOnce({eigeneRollenAktiv:true}).mockResolvedValueOnce({rollenprofilId:profil}).mockResolvedValueOnce({berechtigungen:rechte}).mockResolvedValue(null);
 m.insertOne.mockResolvedValue({insertedId:'einladung'});
 m.mail.mockResolvedValue({id:'mail'});
});
describe('Delegierte Einladungen',()=>{
 it('verweigert fehlende Rechte und Einladungslisten',async()=>{
  expect((await POST(event(daten,null))).status).toBe(401);
  expect((await POST(event(daten,['benutzer:lesen']))).status).toBe(403);
  expect((await GET(event())).status).toBe(403);
  expect(m.collection).not.toHaveBeenCalled();
 });
 it('verweigert einen ungültigen Vereinskontext vor Datenbankzugriff',async()=>{
  const anfrage = {locals:{benutzer:{id,vereinId:'ungueltig',rolle:'mitglied',profilrechte:rechte}},request:new Request('https://example.org/api/benutzer/einladen',{method:'POST',body:JSON.stringify(daten)})} as never;
  expect((await POST(anfrage)).status).toBe(403);
  expect(m.collection).not.toHaveBeenCalled();
  expect(m.mail).not.toHaveBeenCalled();
 });
 it('blockiert privilegierte Rollen und zusätzliche Felder',async()=>{
  for(const rolle of ['admin','leiter','kassier','materialverantwortlich']) expect((await POST(event({...daten,rolle}))).status).toBe(403);
  for(const feld of ['rollenprofilId','rollenprofilIds','aktiv','passwort']) expect((await POST(event({...daten,[feld]:profil}))).status).toBe(403);
  expect(m.collection).not.toHaveBeenCalled();
 });
 it('prüft die Vereinsfreigabe erneut',async()=>{
  m.findOne.mockReset().mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce({name:'Verein'}).mockResolvedValueOnce(null);
  expect((await POST(event())).status).toBe(403);
  expect(m.insertOne).not.toHaveBeenCalled();
  expect(m.updateOne).not.toHaveBeenCalled();
  expect(m.mail).not.toHaveBeenCalled();
 });
 it.each([null,{}, {rollenprofilId:'invalid'}])('blockiert ungültigen Akteur %j',async akteur=>{
  m.findOne.mockReset().mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce({name:'Verein'}).mockResolvedValueOnce({eigeneRollenAktiv:true}).mockResolvedValueOnce(akteur);
  expect((await POST(event())).status).toBe(403);
  expect(m.insertOne).not.toHaveBeenCalled();
 });
 it('blockiert entzogene Rechte',async()=>{
  m.findOne.mockReset().mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce({name:'Verein'}).mockResolvedValueOnce({eigeneRollenAktiv:true}).mockResolvedValueOnce({rollenprofilId:profil}).mockResolvedValueOnce({berechtigungen:['benutzer:lesen']});
  expect((await POST(event())).status).toBe(403);
  expect(m.insertOne).not.toHaveBeenCalled();
 });
 it.each([true,false])('blockiert Konflikt innerhalb der Transaktion: Benutzer=%s',async benutzer=>{
  m.findOne.mockReset().mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce({name:'Verein'}).mockResolvedValueOnce({eigeneRollenAktiv:true}).mockResolvedValueOnce({rollenprofilId:profil}).mockResolvedValueOnce({berechtigungen:rechte}).mockResolvedValueOnce(benutzer?{}:null).mockResolvedValueOnce({});
  expect((await POST(event())).status).toBe(409);
  expect(m.insertOne).not.toHaveBeenCalled();
 });
 it('verändert die Rollenrevision nicht bei entzogenen Rechten',async()=>{
  m.findOne.mockReset().mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce({name:'Verein'}).mockResolvedValueOnce({eigeneRollenAktiv:true}).mockResolvedValueOnce({rollenprofilId:profil}).mockResolvedValueOnce({berechtigungen:['benutzer:lesen']});
  expect((await POST(event())).status).toBe(403);
  expect(m.updateOne).not.toHaveBeenCalled();
 });
 it('verweigert fehlgeschlagene Vereinsrevision vor Audit und Mailversand',async()=>{
  m.updateOne.mockResolvedValueOnce({matchedCount:0});
  expect((await POST(event())).status).toBe(409);
  expect(m.mail).not.toHaveBeenCalled();
 });
 it('erstellt ausschliesslich Mitgliedseinladung und Audit',async()=>{
  expect((await POST(event())).status).toBe(201);
  expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({vereinId,rolle:'mitglied',email:daten.email}),expect.anything());
  expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({vereinId,akteur:id,aktion:'mitglied_eingeladen'}),expect.anything());
  expect(m.updateOne).toHaveBeenCalledWith(expect.objectContaining({eigeneRollenAktiv:true,rollenSessionsFreigegeben:true}),{$inc:{rollenRevision:1}},expect.anything());
  expect(m.findOne).toHaveBeenCalledWith({vereinId,email:daten.email},{session:expect.anything()});
  expect(m.findOne.mock.calls.some(([filter]) => JSON.stringify(filter) === JSON.stringify({email:daten.email}))).toBe(false);
  expect(m.mail).toHaveBeenCalledWith(expect.objectContaining({vereinId,email:daten.email}));
 });
});
