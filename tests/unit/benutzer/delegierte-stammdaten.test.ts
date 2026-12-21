import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(()=>({collection:vi.fn(),findOneAndUpdate:vi.fn(),findOne:vi.fn(),updateOne:vi.fn(),insertOne:vi.fn(),withSession:vi.fn(),withTransaction:vi.fn()}));
vi.mock('../../../src/lib/server/mongodb',()=>({db:{collection:m.collection},client:{withSession:m.withSession}}));
import { PATCH } from '../../../src/routes/api/benutzer/uebersicht/[id]/+server';
const id='111111111111111111111111', vereinId='222222222222222222222222', ziel='333333333333333333333333', profil='444444444444444444444444';
const rechte=['benutzer:lesen','benutzer:bearbeiten'];
const event=(body:unknown={vorname:' A ',nachname:' B '}, r:string[]|null=rechte, target=ziel, raw=false)=>({params:{id:target},locals:{benutzer:r===null?null:{id,vereinId,rolle:'mitglied',profilrechte:r}},request:new Request('http://localhost',{method:'PATCH',body:raw?String(body):JSON.stringify(body)})}) as never;
beforeEach(()=>{
 vi.resetAllMocks();
 m.collection.mockReturnValue({findOneAndUpdate:m.findOneAndUpdate,findOne:m.findOne,updateOne:m.updateOne,insertOne:m.insertOne});
 m.withSession.mockImplementation(fn=>fn({withTransaction:m.withTransaction}));
 m.withTransaction.mockImplementation(fn=>fn());
 m.findOneAndUpdate.mockResolvedValue({});
 m.findOne.mockResolvedValueOnce({eigeneRollenAktiv:true}).mockResolvedValueOnce({rollenprofilId:profil}).mockResolvedValueOnce({berechtigungen:rechte}).mockResolvedValueOnce({vorname:'Alt',nachname:'Name'});
 m.updateOne.mockResolvedValue({matchedCount:1});
});
describe('Delegierte Namensänderung',()=>{
 it('verweigert anonymen und lesenden Zugriff',async()=>{
  expect((await PATCH(event({},null))).status).toBe(401);
  expect((await PATCH(event({},['benutzer:lesen']))).status).toBe(403);
  expect(m.collection).not.toHaveBeenCalled();
 });
 it('validiert IDs und JSON vor DB-Zugriff',async()=>{
  expect((await PATCH(event({},rechte,'invalid'))).status).toBe(400);
  expect((await PATCH(event('{',rechte,ziel,true))).status).toBe(400);
  for(const d of [null,[],42,{}, {vorname:'A',nachname:'B',email:'x'}, {vorname:1,nachname:'B'}, {vorname:'A',nachname:1}, {vorname:'',nachname:'B'}, {vorname:'A',nachname:' '}, {vorname:'a'.repeat(101),nachname:'B'}, {vorname:'A',nachname:'b'.repeat(101)}]) expect((await PATCH(event(d))).status).toBe(400);
  expect(m.collection).not.toHaveBeenCalled();
 });
 it('prüft die aktuelle Vereinsfreigabe',async()=>{
  m.findOne.mockReset().mockResolvedValueOnce(null);
  expect((await PATCH(event())).status).toBe(403);
  expect(m.updateOne).not.toHaveBeenCalled();
 });
 it.each([null,{}, {rollenprofilId:'invalid'}])('verweigert ungültigen Akteur %j',async akteur=>{
  m.findOne.mockReset().mockResolvedValueOnce({}).mockResolvedValueOnce(akteur);
  expect((await PATCH(event())).status).toBe(403);
  expect(m.updateOne).not.toHaveBeenCalled();
 });
 it.each([null,{berechtigungen:['benutzer:verwalten']},{berechtigungen:['benutzer:lesen']}])('verweigert entzogene oder ungültige Profilrechte %j',async p=>{
  m.findOne.mockReset().mockResolvedValueOnce({}).mockResolvedValueOnce({rollenprofilId:profil}).mockResolvedValueOnce(p);
  expect((await PATCH(event())).status).toBe(403);
  expect(m.updateOne).not.toHaveBeenCalled();
 });
 it('schützt fremde Vereine und privilegierte Zielkonten',async()=>{
  m.findOne.mockReset().mockResolvedValueOnce({}).mockResolvedValueOnce({rollenprofilId:profil}).mockResolvedValueOnce({berechtigungen:rechte}).mockResolvedValueOnce(null);
  expect((await PATCH(event())).status).toBe(404);
  expect(m.updateOne).not.toHaveBeenCalled();
 });
 it('speichert nur Namen mit Mandantenfilter und Audit',async()=>{
  expect((await PATCH(event())).status).toBe(200);
  expect(m.updateOne).toHaveBeenCalledWith(expect.objectContaining({vereinId,rolle:'mitglied',rollenprofilId:null,rollenprofilIds:null}),{$set:{vorname:'A',nachname:'B'}},expect.anything());
  expect(m.updateOne).toHaveBeenCalledWith(expect.objectContaining({eigeneRollenAktiv:true,rollenSessionsFreigegeben:true}),{$inc:{rollenRevision:1}},expect.anything());
  expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({vereinId,akteur:id,benutzerId:ziel,vorher:{vorname:'Alt',nachname:'Name'},nachher:{vorname:'A',nachname:'B'}}),expect.anything());
 });
 it('erhöht die Rollenrevision nicht bei abgelehntem Ziel oder fehlgeschlagenem Update',async()=>{
  m.findOne.mockReset().mockResolvedValueOnce({}).mockResolvedValueOnce({rollenprofilId:profil}).mockResolvedValueOnce({berechtigungen:rechte}).mockResolvedValueOnce(null);
  expect((await PATCH(event())).status).toBe(404);
  expect(m.updateOne).not.toHaveBeenCalled();
  m.findOne.mockReset().mockResolvedValueOnce({}).mockResolvedValueOnce({rollenprofilId:profil}).mockResolvedValueOnce({berechtigungen:rechte}).mockResolvedValueOnce({vorname:'Alt',nachname:'Name'});
  m.updateOne.mockResolvedValueOnce({matchedCount:0});
  expect((await PATCH(event())).status).toBe(409);
  expect(m.updateOne).toHaveBeenCalledTimes(1);
  expect(m.insertOne).not.toHaveBeenCalled();
 });
 it('rollt bei fehlender Vereinsrevision zurück und schreibt keinen Audit-Eintrag',async()=>{
  m.updateOne.mockResolvedValueOnce({matchedCount:1}).mockResolvedValueOnce({matchedCount:0});
  const antwort = await PATCH(event());
  expect(antwort.status).toBe(409);
  expect(m.updateOne).toHaveBeenCalledTimes(2);
  expect(m.insertOne).not.toHaveBeenCalled();
 });
 it('liefert kontrollierten Fehler bei Transaktionsfehler',async()=>{
  m.withSession.mockRejectedValue(new Error('DB'));
  expect((await PATCH(event())).status).toBe(500);
 });
});
