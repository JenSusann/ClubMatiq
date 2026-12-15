import { beforeEach, describe, expect, it, vi } from 'vitest';
const m=vi.hoisted(()=>({collection:vi.fn(),findOne:vi.fn(),findOneAndUpdate:vi.fn(),updateOne:vi.fn(),insertOne:vi.fn(),withSession:vi.fn(),withTransaction:vi.fn()}));
vi.mock('../../../src/lib/server/mongodb',()=>({db:{collection:m.collection},client:{withSession:m.withSession}}));
import { PATCH } from '../../../src/routes/api/vereine/+server';
const vereinId='111111111111111111111111',id='222222222222222222222222',profil='333333333333333333333333';
const rechte=['verein:bearbeiten'];
const daten={name:'Turnverein Test',kuerzel:'TVT',adresse:{strasse:'Teststrasse 1',plz:'8104',ort:'Weiningen'},kontakt:{email:'test@example.org',telefon:'',website:''}};
const event=(body:unknown=daten,r:string[]|null=rechte)=>({locals:{benutzer:r===null?null:{id,vereinId,rolle:'mitglied',profilrechte:r}},request:new Request('https://example.org/api/vereine',{method:'PATCH',body:JSON.stringify(body)})}) as never;
beforeEach(()=>{
 vi.resetAllMocks();
 m.collection.mockReturnValue({findOne:m.findOne,findOneAndUpdate:m.findOneAndUpdate,updateOne:m.updateOne,insertOne:m.insertOne});
 m.withSession.mockImplementation(fn=>fn({withTransaction:m.withTransaction}));
 m.withTransaction.mockImplementation(fn=>fn());
 m.findOne.mockResolvedValueOnce({name:'Alter Verein',kuerzel:'ALT',adresse:{},kontakt:{}}).mockResolvedValueOnce({rollenprofilId:profil}).mockResolvedValueOnce({berechtigungen:rechte});
 m.updateOne.mockResolvedValue({matchedCount:1});
});
describe('Delegierte Vereinsstammdaten',()=>{
 it('verweigert fehlende Anmeldung und fremde Rechte',async()=>{
  expect((await PATCH(event(daten,null))).status).toBe(401);
  expect((await PATCH(event(daten,['benutzer:lesen']))).status).toBe(403);
  expect(m.collection).not.toHaveBeenCalled();
 });
 it('verweigert deaktivierte Rollenfunktion',async()=>{
  m.findOne.mockReset().mockResolvedValueOnce(null);
  expect((await PATCH(event())).status).toBe(403);
  expect(m.updateOne).not.toHaveBeenCalled();
 });
 it.each([null,{}, {rollenprofilId:'invalid'}])('verweigert ungültigen Akteur %j',async akteur=>{
  m.findOne.mockReset().mockResolvedValueOnce({name:'Verein'}).mockResolvedValueOnce(akteur);
  expect((await PATCH(event())).status).toBe(403);
  expect(m.updateOne).not.toHaveBeenCalled();
 });
 it.each([null,{berechtigungen:['verein:verwalten']},{berechtigungen:['benutzer:lesen']}])('verweigert ungültige oder entzogene Rechte %j',async p=>{
  m.findOne.mockReset().mockResolvedValueOnce({name:'Verein'}).mockResolvedValueOnce({rollenprofilId:profil}).mockResolvedValueOnce(p);
  expect((await PATCH(event())).status).toBe(403);
  expect(m.updateOne).not.toHaveBeenCalled();
 });
 it('speichert erlaubte Stammdaten und protokolliert die Änderung',async()=>{
  expect((await PATCH(event())).status).toBe(200);
  expect(m.updateOne).toHaveBeenCalledWith(expect.objectContaining({_id:expect.anything()}),expect.objectContaining({$set:expect.objectContaining({name:daten.name,profilAktualisiertVon:id,ausstellerVorErsterAenderung:expect.anything()}),$inc:{profilRevision:1,rollenRevision:1}}),expect.anything());
  expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({vereinId,akteur:id,aktion:'vereinsstammdaten_bearbeitet'}),expect.anything());
 });
 it('erhöht die Rollenrevision nicht bei entzogenen Rechten',async()=>{
  m.findOne.mockReset().mockResolvedValueOnce({name:'Verein'}).mockResolvedValueOnce({rollenprofilId:profil}).mockResolvedValueOnce({berechtigungen:[]});
  expect((await PATCH(event())).status).toBe(403);
  expect(m.updateOne).not.toHaveBeenCalled();
 });
 it('verweigert konkurrierende Vereinsänderungen ohne Audit-Eintrag',async()=>{
  m.updateOne.mockResolvedValueOnce({matchedCount:0});
  expect((await PATCH(event())).status).toBe(409);
  expect(m.insertOne).not.toHaveBeenCalled();
 });
 it('behandelt Transaktionsfehler kontrolliert',async()=>{
  m.withSession.mockRejectedValue(new Error('DB'));
  expect((await PATCH(event())).status).toBe(500);
 });
});
