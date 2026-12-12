import { describe, it, expect, vi } from 'vitest';
import type { Db, MongoClient, ClientSession } from 'mongodb';
import { mitRollenTransaktion, protokolliereRollenAenderung } from '../../src/lib/server/rollentransaktion';
const id = '123456789012345678901234';
function setup(verein: unknown, admin: unknown) {
  const session = { withTransaction: async (fn: () => Promise<unknown>) => fn() };
  const findOneAndUpdate = vi.fn().mockResolvedValue(verein);
  const findOne = vi.fn().mockResolvedValue(admin);
  const insertOne = vi.fn().mockResolvedValue({});
  const db = {collection: vi.fn().mockReturnValue({findOneAndUpdate,findOne,insertOne})} as unknown as Db;
  const client = {withSession: async (fn: (s: unknown) => Promise<unknown>) => fn(session)} as unknown as MongoClient;
  return {db,client,session:session as unknown as ClientSession,findOneAndUpdate,findOne,insertOne};
}
describe('Rollentransaktion', () => {
  it('verweigert deaktivierte Erweiterung', async () => {
    const m=setup(null,{});
    const aktion=vi.fn();
    await expect(mitRollenTransaktion(m.client,m.db,id,id,aktion)).rejects.toThrow('ROLLEN_DEAKTIVIERT');
    expect(aktion).not.toHaveBeenCalled();
  });
  it('verweigert fehlenden geschützten Admin', async () => {
    const m=setup({},null);
    await expect(mitRollenTransaktion(m.client,m.db,id,id,vi.fn())).rejects.toThrow('ROLLEN_ADMIN_ERFORDERLICH');
  });
  it('prüft Verein und Admin in derselben Transaktion', async () => {
    const m=setup({},{});
    const aktion=vi.fn().mockResolvedValue('ok');
    expect(await mitRollenTransaktion(m.client,m.db,id,id,aktion)).toBe('ok');
    expect(m.findOneAndUpdate).toHaveBeenCalledWith(expect.objectContaining({eigeneRollenAktiv:true}),{$inc:{rollenRevision:1}},{session:m.session,returnDocument:'after'});
    expect(m.findOne).toHaveBeenCalledWith(expect.objectContaining({vereinId:id,rolle:'admin',aktiv:true}),{session:m.session});
    expect(aktion).toHaveBeenCalledWith(m.session);
  });
  it('schreibt Historie innerhalb der Transaktion', async () => {
    const m=setup({},{});
    await protokolliereRollenAenderung(m.db,m.session,id,id,id,'bearbeitet',{revision:1},{revision:2});
    expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({vereinId:id,akteur:id,rollenId:id,aktion:'bearbeitet',vorher:{revision:1},nachher:{revision:2},zeitpunkt:expect.any(Date)}),{session:m.session});
  });
});
