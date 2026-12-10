import { describe, it, expect, vi } from 'vitest';
import type { Db } from 'mongodb';
import { gueltigeProfilrechte } from '../../../src/lib/server/rollenaufloesung';
const id = '507f1f77bcf86cd799439012';
const basis = { vereinId: id, rolle: 'mitglied', rollenprofilId: id };
function fixture(verein: unknown, profil: unknown) {
  const findOne = vi.fn().mockResolvedValueOnce(verein).mockResolvedValueOnce(profil);
  return { db: { collection: () => ({ findOne }) } as unknown as Db, findOne };
}
describe('Session-Auflösung eigener Profile', () => {
  it.each([{ rollenprofilIds: [] }, { rollenprofilId: null }, { rollenprofilId: 'bad' }, { vereinId: 'bad' }])('verweigert ungültige Zuweisung %j', async patch => {
    const m = fixture({}, {});
    expect(await gueltigeProfilrechte(m.db, { ...basis, ...patch })).toBeNull();
    expect(m.findOne).not.toHaveBeenCalled();
  });
  it('verweigert deaktivierte Vereine', async () => {
    const m = fixture(null, {});
    expect(await gueltigeProfilrechte(m.db, basis)).toBeNull();
  });
  it('verweigert fehlende Profile', async () => {
    const m = fixture({}, null);
    expect(await gueltigeProfilrechte(m.db, basis)).toBeNull();
  });
  it('unterscheidet leere gültige Rechte von ungültigen Rechten', async () => {
    expect(await gueltigeProfilrechte(fixture({}, { berechtigungen: [] }).db, basis)).toEqual([]);
    expect(await gueltigeProfilrechte(fixture({}, { berechtigungen: ['verein:verwalten'] }).db, basis)).toBeNull();
    expect(await gueltigeProfilrechte(fixture({}, { berechtigungen: ['inventar:lesen'] }).db, basis)).toEqual(['inventar:lesen']);
  });
});
