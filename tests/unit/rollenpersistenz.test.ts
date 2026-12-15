import { describe, it, expect, vi } from 'vitest';
import type { Db, ClientSession } from 'mongodb';
import { rollenFilter, rollenListe, erstelleRollenindizes, rolleErstellen, rolleBearbeiten } from '../../src/lib/server/rollenpersistenz';
const id = '123456789012345678901234';
const daten = {name:'Team',beschreibung:'',berechtigungen:['inventar:lesen']};
const session = {} as ClientSession;
function mockDb() {
  const toArray = vi.fn().mockResolvedValue([]);
  const sort = vi.fn().mockReturnValue({toArray});
  const collection = {find:vi.fn().mockReturnValue({sort}),createIndex:vi.fn().mockResolvedValue('index'),insertOne:vi.fn().mockResolvedValue({insertedId:id}),findOneAndUpdate:vi.fn().mockResolvedValue(null)};
  return {collection,db:{collection:vi.fn().mockReturnValue(collection)} as unknown as Db,sort};
}
describe('Rollenpersistenz', () => {
  it('filtert immer nach Verein und optional Revision', () => {
    expect(rollenFilter('v',id)).toEqual({vereinId:'v',_id:expect.anything()});
    expect(rollenFilter('v',id,2).revision).toBe(2);
  });
  it.each(['', 'abc', 'ABCDEFABCDEFABCDEFABCDEF'])('verweigert ungültige ID %s', wert => expect(() => rollenFilter('v',wert)).toThrow());
  it.each([0,-1,1.5,NaN])('verweigert ungültige Revision %s', wert => expect(() => rollenFilter('v',id,wert)).toThrow());
  it('erstellt eindeutigen Vereinsindex und liest nur eigene Profile', async () => {
    const m=mockDb();
    await erstelleRollenindizes(m.db);
    expect(m.collection.createIndex).toHaveBeenCalledWith({vereinId:1,namensschluessel:1},{unique:true});
    await rollenListe(m.db,'v');
    expect(m.collection.find).toHaveBeenCalledWith({vereinId:'v'});
    expect(m.sort).toHaveBeenCalledWith({namensschluessel:1});
  });
  it('speichert serverseitige Metadaten und verwendet die Transaktion', async () => {
    const m=mockDb();
    const r=await rolleErstellen(m.db,session,'v','admin',daten);
    expect(r).toMatchObject({vereinId:'v',revision:1,erstelltVon:'admin',geaendertVon:'admin'});
    expect(m.collection.insertOne).toHaveBeenCalledWith(expect.objectContaining({vereinId:'v'}),{session});
  });
  it('ändert nur passende Revision und meldet Konflikt als null', async () => {
    const m=mockDb();
    expect(await rolleBearbeiten(m.db,session,'v','admin',id,2,daten)).toBeNull();
    expect(m.collection.findOneAndUpdate).toHaveBeenCalledWith(expect.objectContaining({vereinId:'v',revision:2}),expect.objectContaining({$inc:{revision:1}}),{session,returnDocument:'after'});
  });
});
