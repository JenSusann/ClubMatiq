import { describe, it, expect, vi } from 'vitest';
import { ObjectId, type Db } from 'mongodb';
import { effektiveRollenrechte } from '../../src/lib/server/rollenaufloesung';
import { standardrollenRechte } from '../../src/lib/server/berechtigungen';

function setup() {
  const vereinId = new ObjectId().toString(), rollenprofilId = new ObjectId().toString();
  const verein = vi.fn().mockResolvedValue({ eigeneRollenAktiv: true });
  const profil = vi.fn().mockResolvedValue({ berechtigungen: ['inventar:lesen'] });
  const db = { collection: (name: string) => ({ findOne: name === 'vereine' ? verein : profil }) } as unknown as Db;
  const user = { vereinId, rollenprofilId, rolle: 'mitglied' };
  return { verein, profil, user, run: (patch: Record<string, unknown> = {}) => effektiveRollenrechte(db, { ...user, ...patch }) };
}
describe('Effektive Rollenrechte', () => {
  it.each([undefined, null])('behält Standardrechte ohne Zuweisung', async rollenprofilId => {
    const s = setup();
    expect(await s.run({ rollenprofilId, rolle: 'admin' })).toEqual(standardrollenRechte('admin'));
    expect(s.verein).not.toHaveBeenCalled();
  });
  it.each([{ rollenprofilIds: [] }, { rollenprofilIds: ['bad'] }, { rollenprofilIds: 'bad' }, { rollenprofilIds: false }])('verweigert Mehrfachreferenzen ohne Standardrollen-Fallback %j', async patch => {
    const s = setup();
    expect(await s.run({ rollenprofilId: null, ...patch })).toEqual([]);
    expect(await s.run(patch)).toEqual([]);
    expect(s.verein).not.toHaveBeenCalled();
    expect(s.profil).not.toHaveBeenCalled();
  });
  it.each(['admin', 'leiter', 'materialverantwortlich', 'kassier', 'unbekannt'])('verweigert Profil mit inkonsistenter Basisrolle %s', async rolle => {
    const s = setup();
    expect(await s.run({ rolle })).toEqual([]);
    expect(s.verein).not.toHaveBeenCalled();
    expect(s.profil).not.toHaveBeenCalled();
  });
  it('akzeptiert null als nicht gesetzte Mehrfachreferenz', async () => {
    const s = setup();
    expect(await s.run({ rollenprofilIds: null })).toEqual(['inventar:lesen']);
  });
  it('ersetzt Standardrechte durch mandantengebundene Profilrechte', async () => {
    const s = setup();
    expect(await s.run()).toEqual(['inventar:lesen']);
    expect(s.verein).toHaveBeenCalledWith({ _id: new ObjectId(s.user.vereinId), eigeneRollenAktiv: true });
    expect(s.profil).toHaveBeenCalledWith({ _id: new ObjectId(s.user.rollenprofilId), vereinId: s.user.vereinId });
  });
  it.each([{ rollenprofilId: 42 }, { rollenprofilId: 'bad' }, { vereinId: 'bad' }])('verweigert ungültige Referenz %j', async patch => {
    const s = setup(); expect(await s.run(patch)).toEqual([]); expect(s.verein).not.toHaveBeenCalled();
  });
  it('verweigert deaktivierte oder fehlende Vereine', async () => {
    const s = setup(); s.verein.mockResolvedValue(null);
    expect(await s.run()).toEqual([]); expect(s.profil).not.toHaveBeenCalled();
  });
  it('verweigert fehlende oder fremde Profile', async () => {
    const s = setup(); s.profil.mockResolvedValue(null); expect(await s.run()).toEqual([]);
  });
  it.each([{ berechtigungen: ['benutzer:verwalten'] }, { berechtigungen: ['unbekannt'] }, { berechtigungen: null }])('verweigert ungültige gespeicherte Rechte', async profil => {
    const s = setup(); s.profil.mockResolvedValue(profil); expect(await s.run()).toEqual([]);
  });
});
