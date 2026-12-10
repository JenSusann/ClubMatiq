import { describe, it, expect, vi } from 'vitest';
import { ObjectId, type Db, type ClientSession } from 'mongodb';
import { pruefeProfilzuweisung, profilZuweisungsfelder, protokolliereZuweisung } from '../../../src/lib/server/rollenzuweisung';
const id = '507f1f77bcf86cd799439012';
const vereinId = '507f1f77bcf86cd799439011';
const session = {} as ClientSession;
function setup(profil: unknown) {
  const findOne = vi.fn().mockResolvedValue(profil);
  const insertOne = vi.fn().mockResolvedValue({});
  const collection = vi.fn().mockReturnValue({ findOne, insertOne });
  return { db: { collection } as unknown as Db, findOne, insertOne, collection };
}
describe('Transaktionale Profilzuweisung', () => {
  it.each([null, undefined, [], {}, 42, 'bad', id.toUpperCase()])('verwirft ungültige Referenz %j', async wert => {
    const m = setup(null);
    await expect(pruefeProfilzuweisung(m.db, session, vereinId, wert)).rejects.toThrow('ROLLEN_REFERENZ_UNGUELTIG');
    expect(m.collection).not.toHaveBeenCalled();
  });
  it('verweigert fehlende oder vereinsfremde Profile', async () => {
    const m = setup(null);
    await expect(pruefeProfilzuweisung(m.db, session, vereinId, id)).rejects.toThrow('ROLLEN_REFERENZ_UNGUELTIG');
    expect(m.findOne).toHaveBeenCalledWith({ _id: new ObjectId(id), vereinId }, { session });
  });
  it.each([{ berechtigungen: [] }, { berechtigungen: ['inventar:lesen'] }])('akzeptiert gültige Fachrechte %j', async ({ berechtigungen }) => {
    const m = setup({ berechtigungen });
    expect(await pruefeProfilzuweisung(m.db, session, vereinId, id)).toBe(id);
    expect(profilZuweisungsfelder(id)).toEqual({ rolle: 'mitglied', rollenprofilId: id });
  });
  it.each([{ berechtigungen: ['verein:verwalten'] }, { berechtigungen: ['inventar:bearbeiten'] }, { berechtigungen: ['unbekannt'] }])('verwirft ungültige gespeicherte Rechte %j', async ({ berechtigungen }) => {
    const m = setup({ berechtigungen });
    await expect(pruefeProfilzuweisung(m.db, session, vereinId, id)).rejects.toThrow();
  });
  it('protokolliert alte und neue Zuweisung in derselben Transaktion', async () => {
    const m = setup(null);
    await protokolliereZuweisung(m.db, session, vereinId, 'admin', 'ziel', { rolle: 'leiter' }, profilZuweisungsfelder(id));
    expect(m.insertOne).toHaveBeenCalledWith({ vereinId, akteur: 'admin', zielId: 'ziel', aktion: 'zuweisung', vorher: { rolle: 'leiter' }, nachher: profilZuweisungsfelder(id), zeitpunkt: expect.any(Date) }, { session });
  });
});
