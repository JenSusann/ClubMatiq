import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Db, MongoClient } from 'mongodb';
import { speichereRolle, loescheRolle } from '../../src/lib/server/rollenverwaltung';
const m = vi.hoisted(() => ({ transaktion: vi.fn(), audit: vi.fn(), index: vi.fn(), erstellen: vi.fn(), bearbeiten: vi.fn(), filter: vi.fn() }));
vi.mock('../../src/lib/server/rollentransaktion', () => ({mitRollenTransaktion:m.transaktion,protokolliereRollenAenderung:m.audit}));
vi.mock('../../src/lib/server/rollenpersistenz', () => ({erstelleRollenindizes:m.index,rolleErstellen:m.erstellen,rolleBearbeiten:m.bearbeiten,rollenFilter:m.filter,ROLLEN_COLLECTION:'rollenprofile'}));
const id='123456789012345678901234';
const profil={_id:id,revision:1,berechtigungen:['inventar:lesen']};
const session={};
const client={} as MongoClient;
const rollen={findOne:vi.fn(),deleteOne:vi.fn()};
const benutzer={findOne:vi.fn()};
const einladungen={findOne:vi.fn()};
const db={collection:vi.fn((name:string)=>name==='rollenprofile'?rollen:name==='benutzer'?benutzer:einladungen)} as unknown as Db;
const eingabe={name:'Team',beschreibung:'',berechtigungen:['inventar:lesen']};
beforeEach(()=>{
  vi.resetAllMocks();
  (db.collection as ReturnType<typeof vi.fn>).mockImplementation((name:string)=>name==='rollenprofile'?rollen:name==='benutzer'?benutzer:einladungen);
  m.transaktion.mockImplementation(async (_c,_d,_v,_a,fn)=>fn(session));
  m.filter.mockReturnValue({vereinId:'v',_id:id,revision:1});
  rollen.findOne.mockResolvedValue(profil);
  rollen.deleteOne.mockResolvedValue({deletedCount:1});
  benutzer.findOne.mockResolvedValue(null);
  einladungen.findOne.mockResolvedValue(null);
  m.erstellen.mockResolvedValue(profil);
  m.bearbeiten.mockResolvedValue({...profil,revision:2});
});
describe('Rollenverwaltung',()=>{
  it('erstellt und protokolliert',async()=>{
    expect(await speichereRolle(client,db,'v','a',eingabe)).toEqual(profil);
    expect(m.index).toHaveBeenCalledWith(db);
    expect(m.audit).toHaveBeenCalledWith(db,session,'v','a',id,'erstellt',null,profil);
  });
  it('bearbeitet und protokolliert alte und neue Revision',async()=>{
    const neu=await speichereRolle(client,db,'v','a',eingabe,{id,revision:1});
    expect(neu.revision).toBe(2);
    expect(m.audit).toHaveBeenCalledWith(db,session,'v','a',id,'bearbeitet',profil,neu);
  });
  it('verweigert fehlende alte Revision',async()=>{
    rollen.findOne.mockResolvedValue(null);
    await expect(speichereRolle(client,db,'v','a',eingabe,{id,revision:1})).rejects.toThrow('ROLLEN_KONFLIKT');
    expect(m.bearbeiten).not.toHaveBeenCalled();
  });
  it('verweigert Konflikt beim Update',async()=>{
    m.bearbeiten.mockResolvedValue(null);
    await expect(speichereRolle(client,db,'v','a',eingabe,{id,revision:1})).rejects.toThrow('ROLLEN_KONFLIKT');
    expect(m.audit).not.toHaveBeenCalled();
  });
  it('löscht unreferenzierte Rolle und protokolliert',async()=>{
    expect(await loescheRolle(client,db,'v','a',id,1)).toBe(true);
    expect(benutzer.findOne).toHaveBeenCalledWith({vereinId:'v',$or:[{rollenprofilId:id},{rollenprofilIds:id}]},{session});
    expect(einladungen.findOne).toHaveBeenCalledWith({vereinId:'v',$or:[{rollenprofilId:id},{rollenprofilIds:id}],status:'offen'},{session});
    expect(m.audit).toHaveBeenCalledWith(db,session,'v','a',id,'geloescht',profil,null);
  });
  it('verweigert Benutzerreferenz',async()=>{
    benutzer.findOne.mockResolvedValue({});
    await expect(loescheRolle(client,db,'v','a',id,1)).rejects.toThrow('ROLLEN_REFERENZIERT');
    expect(rollen.deleteOne).not.toHaveBeenCalled();
  });
  it('verweigert Einladungsreferenz',async()=>{
    einladungen.findOne.mockResolvedValue({});
    await expect(loescheRolle(client,db,'v','a',id,1)).rejects.toThrow('ROLLEN_REFERENZIERT');
    expect(rollen.deleteOne).not.toHaveBeenCalled();
  });
  it('verweigert fehlende Rolle',async()=>{
    rollen.findOne.mockResolvedValue(null);
    await expect(loescheRolle(client,db,'v','a',id,1)).rejects.toThrow('ROLLEN_KONFLIKT');
  });
  it('verweigert Löschkonflikt',async()=>{
    rollen.deleteOne.mockResolvedValue({deletedCount:0});
    await expect(loescheRolle(client,db,'v','a',id,1)).rejects.toThrow('ROLLEN_KONFLIKT');
    expect(m.audit).not.toHaveBeenCalled();
  });
});

it('blockiert neue Altberechtigungen vor Persistenz und Audit',async()=>{
  await expect(speichereRolle(client,db,'v','a',{...eingabe,berechtigungen:['mail:verwalten']})).rejects.toThrow('ROLLEN_ALTBERECHTIGUNG');
  expect(m.erstellen).not.toHaveBeenCalled();
  expect(m.audit).not.toHaveBeenCalled();
});
it('erlaubt bestehende Altberechtigung beim Bearbeiten',async()=>{
  rollen.findOne.mockResolvedValue({...profil,berechtigungen:['mail:verwalten']});
  await speichereRolle(client,db,'v','a',{...eingabe,berechtigungen:['mail:verwalten']},{id,revision:1});
  expect(m.bearbeiten).toHaveBeenCalled();
});
