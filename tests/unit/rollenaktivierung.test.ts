import { describe, it, expect, vi } from 'vitest';
import { ObjectId, type Db, type MongoClient } from 'mongodb';
import { setzeRollenaktivierung } from '../../src/lib/server/rollenaktivierung';

function setup(aktiv = false) {
  const vereinId = new ObjectId().toString(), akteur = new ObjectId().toString();
  const session = { withTransaction: async (fn: () => Promise<void>) => fn() };
  const client = { withSession: async (fn: (s: typeof session) => Promise<void>) => fn(session) } as unknown as MongoClient;
  const vereine = { findOneAndUpdate: vi.fn().mockResolvedValue({ eigeneRollenAktiv: aktiv }), updateOne: vi.fn().mockResolvedValue({ matchedCount: 1 }) };
  const benutzer = { findOne: vi.fn().mockResolvedValueOnce({ rolle: 'admin' }).mockResolvedValue(null) };
  const einladungen = { findOne: vi.fn().mockResolvedValue(null) };
  const historie = { insertOne: vi.fn().mockResolvedValue({}) };
  const collections = { vereine, benutzer, einladungen, rollenhistorie: historie };
  const db = { collection: (name: keyof typeof collections) => collections[name] } as unknown as Db;
  return { vereine, benutzer, einladungen, historie, session, vereinId, akteur, run: (wert: boolean) => setzeRollenaktivierung(client, db, vereinId, akteur, wert) };
}
describe('Rollenaktivierung', () => {
  it('aktiviert und protokolliert im selben Mandanten und derselben Transaktion', async () => {
    const s = setup();
    await s.run(true);
    expect(s.vereine.updateOne).toHaveBeenCalledWith({ _id: new ObjectId(s.vereinId) }, { $set: { eigeneRollenAktiv: true } }, { session: s.session });
    expect(s.historie.insertOne).toHaveBeenCalledWith(expect.objectContaining({ vereinId: s.vereinId, akteur: s.akteur, vorher: false, nachher: true }), { session: s.session });
  });
  it('verweigert fehlenden Verein', async () => {
    const s = setup(); s.vereine.findOneAndUpdate.mockResolvedValue(null);
    await expect(s.run(true)).rejects.toThrow('ROLLEN_VEREIN_FEHLT');
    expect(s.vereine.updateOne).not.toHaveBeenCalled();
  });
  it('verweigert fehlenden aktiven Admin', async () => {
    const s = setup(); s.benutzer.findOne.mockReset().mockResolvedValue(null);
    await expect(s.run(true)).rejects.toThrow('ROLLEN_ADMIN_ERFORDERLICH');
    expect(s.historie.insertOne).not.toHaveBeenCalled();
  });
  it('ändert unveränderten Status nicht erneut', async () => {
    const s = setup(true); await s.run(true);
    expect(s.vereine.updateOne).not.toHaveBeenCalled();
  });
  it('deaktiviert ohne Referenzen', async () => {
    const s = setup(true); await s.run(false);
    expect(s.vereine.updateOne).toHaveBeenCalledWith({ _id: new ObjectId(s.vereinId) }, { $set: { eigeneRollenAktiv: false } }, { session: s.session });
    expect(s.einladungen.findOne).toHaveBeenCalledWith(expect.objectContaining({ vereinId: s.vereinId, status: 'offen' }), { session: s.session });
  });
  it('blockiert referenzierende Benutzer', async () => {
    const s = setup(true); s.benutzer.findOne.mockResolvedValue({ rollenprofilId: 'id' });
    await expect(s.run(false)).rejects.toThrow('ROLLEN_REFERENZIERT');
    expect(s.vereine.updateOne).not.toHaveBeenCalled();
  });
  it('blockiert referenzierende Einladungen', async () => {
    const s = setup(true); s.einladungen.findOne.mockResolvedValue({ rollenprofilId: 'id' });
    await expect(s.run(false)).rejects.toThrow('ROLLEN_REFERENZIERT');
    expect(s.vereine.updateOne).not.toHaveBeenCalled();
  });
});
